"""Archive old, closed log files without discarding their contents."""
from argparse import ArgumentParser
from calendar import monthrange
from datetime import datetime
import fcntl
import gzip
from hashlib import sha256
import os
from pathlib import Path
import stat
import subprocess
import sys
from typing import Optional
from uuid import uuid4
import zlib

from log_paths import LOGS_ROOT


RETENTION_MONTHS = 3
CHUNK_SIZE = 128 * 1024
READ_FLAGS = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
# These filenames can be reopened by the service supervisor at any time.
SERVICE_LOGS = frozenset({
    "review-center/review-center-service.log",
    "review-center/launchd-center.log",
    "review-center/launchd-center.error.log",
    "review-center/launchd-tunnel.log",
    "review-center/launchd-tunnel.error.log",
})


def _cutoff(now: datetime) -> float:
    year, month_index = divmod(now.year * 12 + now.month - 1 - RETENTION_MONTHS, 12)
    month = month_index + 1
    day = min(now.day, monthrange(year, month)[1])
    return now.replace(year=year, month=month, day=day).timestamp()


def _open_files(root: Path) -> set[tuple[int, int]]:
    # lsof also detects manually redirected logs and workers from older builds.
    result = subprocess.run(
        ["lsof", "-nP", "-F0Di", "+D", str(root)], capture_output=True, timeout=15,
    )
    # lsof can return 1 with valid output, or when it found no open files.
    if result.returncode not in (0, 1) or result.stderr:
        raise RuntimeError("无法确认哪些日志正在使用")
    identities = set()
    for record in result.stdout.split(b"\n"):
        fields = {field[:1]: field[1:] for field in record.split(b"\0") if field}
        if b"D" in fields and b"i" in fields:
            identities.add((int(fields[b"D"], 16), int(fields[b"i"])))
    return identities


def _version(info: os.stat_result) -> tuple:
    return info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns, info.st_ctime_ns


def _verify_archive(stream, expected_digest: str) -> None:
    digest = sha256()
    try:
        with gzip.GzipFile(fileobj=stream, mode="rb") as archive:
            while chunk := archive.read(CHUNK_SIZE):
                digest.update(chunk)
    except (EOFError, zlib.error) as error:
        raise OSError("日志归档校验失败") from error
    if digest.hexdigest() != expected_digest:
        raise OSError("日志归档校验失败")


def _archive_log(name: str, directory_fd: int, info: os.stat_result) -> bool:
    """Publish a verified archive before unlinking the exact source we read."""
    with os.fdopen(os.open(name, READ_FLAGS, dir_fd=directory_fd), "rb") as source:
        try:
            fcntl.flock(source, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return False
        if _version(os.fstat(source.fileno())) != _version(info):
            return False

        temporary = f".archiving-{uuid4().hex}"
        fd = os.open(temporary, os.O_CREAT | os.O_EXCL | os.O_RDWR, 0o600, dir_fd=directory_fd)
        try:
            digest = sha256()
            with os.fdopen(fd, "w+b") as compressed:
                with gzip.GzipFile(filename="", mode="wb", fileobj=compressed, mtime=0) as archive:
                    while chunk := source.read(CHUNK_SIZE):
                        digest.update(chunk)
                        archive.write(chunk)
                compressed.flush()
                compressed.seek(0)
                checksum = digest.hexdigest()
                _verify_archive(compressed, checksum)
                os.fsync(compressed.fileno())

            if _version(os.stat(name, dir_fd=directory_fd, follow_symlinks=False)) != _version(info):
                return False
            archive_name = f"{name}.{info.st_mtime_ns:020d}.{checksum}.gz"
            try:
                os.link(temporary, archive_name, src_dir_fd=directory_fd, dst_dir_fd=directory_fd)
            except FileExistsError:
                # Retrying an interrupted sweep can find a published archive and its source.
                with os.fdopen(os.open(archive_name, READ_FLAGS, dir_fd=directory_fd), "rb") as existing:
                    _verify_archive(existing, checksum)
                    os.fsync(existing.fileno())
            os.fsync(directory_fd)
            if _version(os.stat(name, dir_fd=directory_fd, follow_symlinks=False)) != _version(info):
                return False
            os.unlink(name, dir_fd=directory_fd)
            return True
        finally:
            os.unlink(temporary, dir_fd=directory_fd)


def cleanup_old_logs(
    root: Path = LOGS_ROOT, *, apply: bool = False, now: Optional[datetime] = None,
) -> list[tuple[Path, int]]:
    """Return the paths and original sizes of logs eligible for or moved to archives."""
    if root.is_symlink() or not root.is_dir():
        return []
    root = root.resolve()
    cutoff = _cutoff(now if now is not None else datetime.now())
    opened = _open_files(root)
    matches = []
    failures = []
    for directory, _, filenames, dir_fd in os.fwalk(root, follow_symlinks=False):
        for name in filenames:
            if not name.endswith(".log") or name[:-4].isdecimal():
                continue
            relative = (Path(directory) / name).relative_to(root)
            if relative.as_posix() in SERVICE_LOGS:
                continue
            try:
                info = os.stat(name, dir_fd=dir_fd, follow_symlinks=False)
                if (not stat.S_ISREG(info.st_mode) or info.st_mtime >= cutoff
                        or (info.st_dev, info.st_ino) in opened):
                    continue
                if apply and not _archive_log(name, dir_fd, info):
                    continue
            except FileNotFoundError:
                continue
            except OSError as error:
                failures.append((relative, str(error)))
                continue
            matches.append((relative, info.st_size))
    if failures:
        path, error = failures[0]
        action = "成功归档" if apply else "符合归档条件"
        raise OSError(
            f"{len(matches)} 个文件{action}，{len(failures)} 个文件处理失败。首个失败文件 {path}（{error}）"
        )
    return matches


def main(argv=None) -> int:
    parser = ArgumentParser(description="预览或归档超过三个自然月的项目日志。")
    parser.add_argument("--apply", action="store_true", help="无损压缩命中的日志")
    args = parser.parse_args(argv)
    try:
        matches = cleanup_old_logs(apply=args.apply)
    except (OSError, RuntimeError, subprocess.TimeoutExpired, ValueError) as error:
        print(f"日志归档遇到错误（{error}）", file=sys.stderr)
        return 1
    for path, _ in sorted(matches):
        print(path)
    size = sum(size for _, size in matches) / 1024**2
    action = "已归档" if args.apply else "预计归档"
    print(f"{action} {len(matches)} 个旧日志，原始大小 {size:.2f} MiB。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
