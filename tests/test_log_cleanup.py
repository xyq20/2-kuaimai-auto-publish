from datetime import datetime
import gzip
from hashlib import sha256
import os
from pathlib import Path
import shutil
import stat
import tempfile
import unittest
from unittest.mock import patch

from log_cleanup import _cutoff, cleanup_old_logs
from log_paths import open_log_writer


class LogCleanupTests(unittest.TestCase):
    def test_cutoff_leap_year_month_end_and_year_boundary(self):
        self.assertEqual(_cutoff(datetime(2024, 5, 31, 9)), datetime(2024, 2, 29, 9).timestamp())
        self.assertEqual(_cutoff(datetime(2026, 1, 15, 9)), datetime(2025, 10, 15, 9).timestamp())

    @unittest.skipUnless(shutil.which("lsof"), "lsof required for the open-file check")
    def test_only_old_closed_regular_logs_are_archived(self):
        now = datetime(2026, 11, 20, 12)
        cutoff = datetime(2026, 8, 20, 12).timestamp()
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory) / "logs"

            def write(parent, name, mtime=cutoff - 1):
                path = parent / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(b"test")
                os.utime(path, (mtime, mtime))
                return path

            old = write(root, "output/run.log")
            recent = write(root, "recent.log", cutoff)
            busy = write(root, "busy.log")
            service = write(root, "review-center/launchd-center.log")
            journal = write(root, "000003.log")
            report = write(root, "report.json")
            outside = write(root.parent, "outside/private.log")
            (root / "linked-file.log").symlink_to(outside)
            (root / "linked-dir").symlink_to(outside.parent, target_is_directory=True)

            with busy.open("rb"):
                expected = [(Path("output/run.log"), 4)]
                self.assertEqual(cleanup_old_logs(root, now=now), expected)
                self.assertTrue(old.is_file())
                self.assertEqual(cleanup_old_logs(root, apply=True, now=now), expected)
                self.assertEqual(cleanup_old_logs(root, apply=True, now=now), [])

            self.assertFalse(old.exists())
            archive, = old.parent.glob("run.log.*.gz")
            self.assertEqual(gzip.decompress(archive.read_bytes()), b"test")
            for path in (recent, busy, service, journal, report, outside):
                self.assertTrue(path.is_file(), path)

    def test_scan_failure_does_not_delete(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            log = root / "old.log"
            log.touch()
            os.utime(log, (1, 1))
            with patch("log_cleanup._open_files", side_effect=RuntimeError("scan failed")):
                with self.assertRaises(RuntimeError):
                    cleanup_old_logs(root, apply=True)
            self.assertTrue(log.is_file())

    def test_active_writer_lock_covers_logs_opened_after_the_scan(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            log = root / "run.log"
            log.write_bytes("正在写入".encode("utf-8"))
            os.utime(log, (1, 1))
            with open_log_writer(log, "ab"), patch("log_cleanup._open_files", return_value=set()):
                self.assertEqual(cleanup_old_logs(root, apply=True), [])
            self.assertTrue(log.is_file())

    def test_failed_publish_preserves_original_and_retries_without_duplicates(self):
        with tempfile.TemporaryDirectory() as directory, patch("log_cleanup._open_files", return_value=set()):
            root = Path(directory)
            source = root / "run.log"
            source.write_bytes(b"original")
            os.utime(source, (1, 1))
            fsync = os.fsync

            def fail_directory_sync(fd):
                if stat.S_ISDIR(os.fstat(fd).st_mode):
                    raise OSError("simulated directory fsync failure")
                fsync(fd)

            with patch("log_cleanup.os.fsync", side_effect=fail_directory_sync):
                with self.assertRaisesRegex(OSError, "simulated directory fsync failure"):
                    cleanup_old_logs(root, apply=True)
            self.assertEqual(source.read_bytes(), b"original")
            archive, = root.glob("run.log.*.gz")
            self.assertEqual(gzip.decompress(archive.read_bytes()), b"original")

            self.assertEqual(cleanup_old_logs(root, apply=True), [(Path("run.log"), 8)])
            self.assertFalse(source.exists())
            self.assertEqual(list(root.iterdir()), [archive])

    def test_corrupt_existing_archive_does_not_block_other_logs(self):
        with tempfile.TemporaryDirectory() as directory, patch("log_cleanup._open_files", return_value=set()):
            root = Path(directory)
            source = root / "failed.log"
            source.write_bytes(b"original bytes")
            os.utime(source, (1, 1))
            checksum = sha256(source.read_bytes()).hexdigest()
            invalid = source.with_name(f"{source.name}.{source.stat().st_mtime_ns:020d}.{checksum}.gz")
            invalid.write_bytes(b"corrupt gzip")
            other = root / "next" / "run.log"
            other.parent.mkdir()
            other.write_bytes(b"other log")
            os.utime(other, (1, 1))

            with self.assertRaisesRegex(OSError, "首个失败文件 failed.log"):
                cleanup_old_logs(root, apply=True)

            self.assertEqual(source.read_bytes(), b"original bytes")
            self.assertEqual(invalid.read_bytes(), b"corrupt gzip")
            self.assertFalse(other.exists())
            archive, = other.parent.glob("run.log.*.gz")
            self.assertEqual(gzip.decompress(archive.read_bytes()), b"other log")
