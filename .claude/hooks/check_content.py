#!/usr/bin/env python3
"""PostToolUse hook: ตรวจคลังเนื้อหา JSON ทุกครั้งที่ Claude เขียน/แก้ไฟล์ใน content/

อ่าน event JSON จาก stdin. ถ้าไฟล์ที่แก้เป็น *.json ใต้โฟลเดอร์ content/
จะตรวจ (1) JSON ถูกต้อง (2) ไม่มีคำต้องห้าม/คำแยกเพศ/วลีที่ห้ามใช้
พบปัญหา -> exit 2 + เขียนรายงานลง stderr (Claude จะเห็นแล้วแก้ต่อเอง)
ไม่เกี่ยวข้อง/ผ่าน -> exit 0 เงียบๆ

รายการคำอยู่ที่ scripts/forbidden-words.json (แหล่งเดียว)
"""
import json
import os
import sys
from pathlib import Path

sys.stderr.reconfigure(encoding="utf-8")


def load_event() -> dict:
    try:
        return json.loads(sys.stdin.buffer.read().decode("utf-8"))
    except Exception:
        return {}


def is_content_json(path: str) -> bool:
    p = Path(path)
    return p.suffix == ".json" and "content" in p.parts


def walk_strings(node, trail=""):
    if isinstance(node, str):
        yield trail, node
    elif isinstance(node, dict):
        for k, v in node.items():
            yield from walk_strings(v, f"{trail}.{k}" if trail else str(k))
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from walk_strings(v, f"{trail}[{i}]")


def find_hits(text: str, words: list[str], allow: list[str]) -> list[str]:
    cleaned = text
    for a in allow:
        cleaned = cleaned.replace(a, "")
    return [w for w in words if w in cleaned]


def main() -> int:
    event = load_event()
    file_path = (event.get("tool_input") or {}).get("file_path", "")
    if not file_path or not is_content_json(file_path):
        return 0

    root = Path(os.environ.get("CLAUDE_PROJECT_DIR") or Path(__file__).resolve().parents[2])
    rules = json.loads((root / "scripts" / "forbidden-words.json").read_text(encoding="utf-8"))

    try:
        data = json.loads(Path(file_path).read_text(encoding="utf-8"))
    except Exception as e:
        print(f"[content-check] {file_path} ไม่ใช่ JSON ที่ถูกต้อง: {e}", file=sys.stderr)
        return 2

    name = Path(file_path).name
    check_gender = name not in rules.get("gender_exempt_files", [])
    allow = rules.get("allow_compounds", [])
    problems: list[str] = []

    for where, text in walk_strings(data):
        for w in find_hits(text, rules["hard"], allow):
            problems.append(f"  {where}: คำต้องห้าม '{w}'")
        if check_gender:
            for w in find_hits(text, rules.get("gender", []), allow):
                problems.append(f"  {where}: คำแยกเพศ '{w}' (ห้ามมีคำทำนายแยกตามเพศ)")
        for item in rules.get("avoid_phrases", []):
            if item["phrase"] in text:
                problems.append(f"  {where}: ห้ามใช้ '{item['phrase']}' ให้ใช้ '{item['use_instead']}'")

    if problems:
        print(f"[content-check] พบปัญหาใน {name} ({len(problems)} จุด) — แก้แล้วเขียนไฟล์ใหม่:", file=sys.stderr)
        print("\n".join(problems[:30]), file=sys.stderr)
        if len(problems) > 30:
            print(f"  ... และอีก {len(problems) - 30} จุด", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
