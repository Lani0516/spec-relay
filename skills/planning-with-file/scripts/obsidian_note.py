"""Resolve a user-supplied local note link without opening or changing the note."""

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import parse_qs, urlsplit


def locate(uri, vaults):
    if re.search(r"[\x00-\x1f\x7f]|%(?![\da-fA-F]{2})", uri):
        raise ValueError("Malformed link")
    url = urlsplit(uri)
    if (url.scheme, url.netloc, url.path, url.fragment) != ("obsidian", "open", "", ""):
        raise ValueError("Expected an obsidian://open note link")
    params = parse_qs(url.query, keep_blank_values=True, strict_parsing=True, errors="strict")
    if set(params) != {"vault", "file"} or any(len(v) != 1 for v in params.values()):
        raise ValueError("Expected one vault and one file")
    name, target = params["vault"][0], params["file"][0]
    if not name or re.search(r"[\x00-\x1f\x7f\\]", target + name):
        raise ValueError("Unsafe location")
    rel, marker, heading = target.partition("#")
    if marker and not heading.strip():
        raise ValueError("Empty heading")
    if any(not part or part.startswith(".") or ":" in part for part in rel.split("/")):
        raise ValueError("Use a visible vault-relative note path")
    if not rel.lower().endswith(".md"):
        rel += ".md"
    matches = [Path(p) for n, p in vaults if n == name]
    if len(matches) != 1:
        raise ValueError("Vault not found or ambiguous. Use the exact vault name.")
    root = matches[0].resolve(strict=True)
    file = root / rel
    if file.resolve(strict=True) != file or not file.is_file():
        raise ValueError("Not a regular note, or the path contains a symlink")
    return {"vault": name, "path": rel, "local_path": str(file), "section": heading or None}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("link", nargs="?", help="Raw URL, or supply one via stdin")
    args = parser.parse_args()
    link = args.link if args.link is not None else sys.stdin.read().strip()
    output = subprocess.run(["obsidian", "vaults", "verbose"], check=True,
                            capture_output=True, text=True, timeout=8).stdout
    vaults = [line.split("\t", 1) for line in output.splitlines() if "\t" in line]
    print(json.dumps(locate(link, vaults), ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        sys.exit(f"Could not resolve the note. {exc}")
