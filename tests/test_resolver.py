import os
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "skills/planning-with-file/scripts"))
from obsidian_note import locate


class ResolverTest(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.vaults = [("Full Name", str(self.root))]
        self.uri = "obsidian://open?vault=Full%20Name&file="
        (self.root / "a").mkdir()
        (self.root / "a/中文 + A.md").write_text("unchanged", encoding="utf-8")

    def test_uri(self):
        for suffix in ("", ".md"):
            result = locate(self.uri + "a%2F%E4%B8%AD%E6%96%87%20%2B%20A" + suffix + "%23Test", self.vaults)
            self.assertEqual(result["path"], "a/中文 + A.md")
            self.assertEqual(result["section"], "Test")
            self.assertEqual(Path(result["local_path"]).read_text(), "unchanged")

    def test_ambiguous_or_absent(self):
        for vaults in ([], self.vaults * 2):
            with self.assertRaises(ValueError):
                locate(self.uri + "a/example", vaults)
        with self.assertRaises(FileNotFoundError):
            locate(self.uri + "missing", self.vaults)

    def test_reject_unsafe_inputs(self):
        for bad in ("../escape", "%2Ftmp%2Ffile", "%2e%2e%2Fnote", ".obsidian/file",
                    "a%5Cb", "a%00b", "a&path=/etc", "%0a", "a&file=b", "a%GG"):
            with self.assertRaises(ValueError):
                locate(self.uri + bad, self.vaults)
        with self.assertRaises(ValueError):
            locate(self.uri.replace("open", "new") + "new", self.vaults)

    def test_refuses_symlinks(self):
        os.symlink(self.root / "a", self.root / "alias")
        with self.assertRaises(ValueError):
            locate(self.uri + "alias/中文%20%2B%20A", self.vaults)


if __name__ == "__main__":
    unittest.main()
