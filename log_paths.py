"""Shared disk locations and access for live and archived logs."""
import fcntl
import gzip
from hashlib import sha256
import logging
import os
from pathlib import Path
import zlib


PROJECT_ROOT = Path(__file__).resolve().parent
LOGS_ROOT = PROJECT_ROOT / "logs"


def central_log_path(legacy_path: Path) -> Path:
    """Map the former log location without moving its neighboring run artifacts."""
    directory = legacy_path.parent.expanduser().resolve()
    roots = (
        (PROJECT_ROOT / ".local-state/review-center", "review-center"),
        (PROJECT_ROOT / ".local-state", "local-state"),
        (PROJECT_ROOT / ".playwright-cli", "playwright-cli"),
    )
    for root, group in roots:
        if directory.is_relative_to(root):
            return LOGS_ROOT / group / directory.relative_to(root) / legacy_path.name
    if directory.is_relative_to(PROJECT_ROOT):
        return LOGS_ROOT / directory.relative_to(PROJECT_ROOT) / legacy_path.name
    # Custom output and state directories can have the same leaf name.
    digest = sha256(str(directory).encode()).hexdigest()[:16]
    return LOGS_ROOT / "external" / f"{directory.name}-{digest}" / legacy_path.name


def writable_log_path(legacy_path: Path) -> Path:
    path = central_log_path(legacy_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def open_log_writer(path, mode, **kwargs):
    """Keep the writer's file description locked, including inherited worker stdout."""
    while True:
        stream = open(path, mode, **kwargs)
        try:
            fcntl.flock(stream, fcntl.LOCK_SH)
            if os.path.samestat(os.fstat(stream.fileno()), os.stat(path)):
                return stream
        except FileNotFoundError:
            pass  # An archiver removed the old inode while this opener waited.
        except BaseException:
            stream.close()
            raise
        stream.close()


class ActiveLogFileHandler(logging.FileHandler):
    def _open(self):
        return open_log_writer(self.baseFilename, self.mode, encoding=self.encoding, errors=self.errors)


def read_log_tail(legacy_path: Path, limit: int) -> str:
    """Read live, legacy, or archived output while bounding memory to the requested tail."""
    if limit <= 0:
        return ""
    current = central_log_path(legacy_path)
    for path in (current, legacy_path):
        try:
            with path.open("rb") as stream:
                end = stream.seek(0, os.SEEK_END)
                stream.seek(max(0, end - limit))
                return stream.read(limit).decode("utf-8", errors="replace")
        except OSError:
            continue

    try:
        archives = sorted(current.parent.glob(f"{current.name}.*.gz"), reverse=True)
    except OSError:
        return ""
    for archive in archives:
        try:
            if archive.is_symlink():
                continue
            tail = b""
            with gzip.open(archive, "rb") as stream:
                while chunk := stream.read(max(limit, 65536)):
                    tail = (tail + chunk)[-limit:]
            return tail.decode("utf-8", errors="replace")
        except (OSError, EOFError, zlib.error):
            continue
    return ""
