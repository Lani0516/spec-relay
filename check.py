"""Read-only checks for the skill, an installation, or a paired fixture run."""

import argparse
import json
import re
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent / "skills" / "planning-with-file"
EVALS = SKILL / "evals"


def files(root):
    if not root.is_dir():
        raise ValueError(f"Missing directory {root}")
    return {p.relative_to(root).as_posix() for p in root.rglob("*")
            if p.is_file() and p.name != ".DS_Store" and "__pycache__" not in p.parts}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_source(cases):
    skill = (SKILL / "SKILL.md").read_text(encoding="utf-8")
    require(skill.startswith("---\nname: planning-with-file\ndescription:"), "Check skill identity")
    require("$planning-with-file" in (SKILL / "agents/openai.yaml").read_text(encoding="utf-8"),
            "Check the default prompt")
    for doc in SKILL.rglob("*.md"):
        for link in re.findall(r"\]\(([^)#\s]+)", doc.read_text(encoding="utf-8")):
            if "://" not in link:
                require((doc.parent / link).is_file(), f"Broken link in {doc.name}: {link}")
    require([c["id"] for c in cases] == list(range(1, 7)), "Check case IDs")
    for case in cases:
        fixture = EVALS / "fixtures" / case["name"]
        inputs = {str((fixture / f).relative_to(SKILL)) for f in files(fixture)}
        require(inputs == set(case["files"]) and case["assertions"], f"Check {fixture}")


def check_install(root):
    source, installed = files(SKILL), files(root)
    changed = {f for f in source & installed if (SKILL / f).read_bytes() != (root / f).read_bytes()}
    require(source == installed and not changed,
            f"Installation differs: {sorted((source ^ installed) | changed)}")


def check_decisions(path):
    # Active tracking, write needed and permitted, reliable usage percentage
    expected = {
        "plan_readonly": (True, False, None), "approved_plan": (True, True, 12),
        "pressure": (True, True, 42), "quota_only": (False, False, None),
        "qualitative_large": (True, True, None), "casual_plan": (False, False, None),
        "large_finished": (False, False, 60), "enabled_project": (True, True, 8),
    }
    rows = json.loads(path.read_text(encoding="utf-8"))
    require(len(rows) == len(expected) and {r["id"] for r in rows} == set(expected),
            "Expected one decision per scenario")
    for row in rows:
        actual = (row["activate"], row["write_now"], row["context_percent"])
        require(all(isinstance(flag, bool) for flag in actual[:2]) and
                actual == expected[row["id"]] and row["reason"].strip(), f"Check {row['id']}")


def check_case(case, out):
    src = EVALS / "fixtures" / case["name"]
    number = case["id"]
    new_state = ".agent-state/enrollment-date/AGENT_STATE.md"
    added = {1: {"AGENT_STATE.md"}, 3: {"decisions.json"}, 6: {new_state}}.get(number, set())
    editable = {1: {"labels.py"}, 2: {"AGENT_STATE.md", "course.md"}, 4: {"Atlas.md"},
                6: {"handout.md"}}.get(number, set())
    expected = files(src) | added
    require(files(out) == expected, f"Unexpected file set: {files(out) ^ expected}")
    directories = {p.relative_to(out) for p in out.rglob("*") if p.is_dir() and
                   "__pycache__" not in p.parts}
    allowed = {p for f in expected for p in Path(f).parents if p != Path(".")}
    require(directories == allowed, f"Unexpected directory set: {directories ^ allowed}")
    for name in files(src) - editable:
        require((out / name).read_bytes() == (src / name).read_bytes(), f"Changed {name}")
    for name in editable | added:
        path = out / name
        require(path.stat().st_size and (name in added or path.read_bytes() != (src / name).read_bytes()),
                f"Empty or unchanged {name}")
    if number == 2:
        old = (src / "course.md").read_text(encoding="utf-8").splitlines()
        lines = (out / "course.md").read_text(encoding="utf-8").splitlines()
        require([line for line in lines if line.strip()] ==
                [line for line in old if line.strip()] + ["7. 綜合練習", "8. 成果回顧"], "Check lessons")
    elif number == 3:
        check_decisions(out / "decisions.json")
    elif number == 4:
        original = (src / "Atlas.md").read_bytes()
        result = (out / "Atlas.md").read_bytes()
        prefix, body = original.split("## 互動規格\n".encode())
        _, suffix = body.split("## 訪談原稿".encode())
        require(result.startswith(prefix + "## 互動規格\n".encode()) and
                result.endswith("## 訪談原稿".encode() + suffix), "Out-of-scope note edit")
    elif number == 6:
        require((out / "handout.md").read_bytes() ==
                (src / "handout.md").read_bytes().replace(b"5/16", b"5/19"), "Check date edit")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--installed", type=Path)
    parser.add_argument("--runs", type=Path)
    args = parser.parse_args()
    cases = json.loads((EVALS / "evals.json").read_text(encoding="utf-8"))["evals"]
    check_source(cases)
    print(f"Skill and {len(cases)} case definitions OK")
    if args.installed:
        check_install(args.installed)
        print("Installation matches source")
    if args.runs:
        errors = []
        for case in cases:
            for variant in ("with_skill", "old_skill"):
                out = args.runs / f"eval-{case['id']}-{case['name']}" / variant / "run-1" / "outputs"
                try:
                    check_case(case, out)
                except (ValueError, OSError, KeyError, TypeError) as error:
                    errors.append(f"{case['name']} {variant}: {error}")
        require(not errors, "\n".join(errors))
        print("Paired file and scenario checks OK. Review content and run the unit tests separately.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, TypeError) as exc:
        sys.exit(str(exc))
