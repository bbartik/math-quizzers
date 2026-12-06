#!/usr/bin/env python3
"""Sanity-check every question bank listed in data/topics.json.

Usage:  python3 tools/validate_bank.py
Exit code 1 if any problem is found.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REQUIRED = {"id", "unit", "type", "prompt", "answer"}


def check_bank(path: Path) -> list[str]:
    errs = []
    bank = json.loads(path.read_text(encoding="utf-8"))
    units = {u["id"] for u in bank.get("units", [])}
    seen = set()
    for i, q in enumerate(bank.get("questions", [])):
        where = f"{path.name} #{i} ({q.get('id', '?')})"
        missing = REQUIRED - q.keys()
        if missing:
            errs.append(f"{where}: missing {sorted(missing)}")
            continue
        if q["id"] in seen:
            errs.append(f"{where}: duplicate id")
        seen.add(q["id"])
        if q["unit"] not in units:
            errs.append(f"{where}: unknown unit '{q['unit']}'")
        if q["type"] == "mc":
            ch = q.get("choices", [])
            if not 2 <= len(ch) <= 4:
                errs.append(f"{where}: needs 2-4 choices")
            if not isinstance(q["answer"], int) or not 0 <= q["answer"] < len(ch):
                errs.append(f"{where}: answer index out of range")
            if len(set(ch)) != len(ch):
                errs.append(f"{where}: duplicate choices")
        elif q["type"] == "fill":
            if not isinstance(q["answer"], list) or not q["answer"]:
                errs.append(f"{where}: fill answer must be a non-empty list")
        else:
            errs.append(f"{where}: unknown type '{q['type']}'")
    for u in units:
        if not any(q.get("unit") == u for q in bank.get("questions", [])):
            errs.append(f"{path.name}: unit '{u}' has no questions")
    return errs


def main() -> int:
    topics = json.loads((ROOT / "data/topics.json").read_text(encoding="utf-8"))
    problems = []
    for t in topics:
        if not t.get("available"):
            continue
        p = ROOT / t["file"]
        if not p.exists():
            problems.append(f"{t['id']}: missing file {t['file']}")
            continue
        errs = check_bank(p)
        problems += errs
        n = len(json.loads(p.read_text(encoding="utf-8"))["questions"])
        print(f"{t['id']}: {n} questions, {len(errs)} problem(s)")
    for e in problems:
        print("  -", e)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
