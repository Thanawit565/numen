#!/usr/bin/env python3
"""ตรวจคลังเนื้อหา src/content/*.json ก่อน deploy (PRD ส่วน 11, 13)

ตรวจ: ครบ 100 คู่ · ผลรวม 6-81 ครบ 76 ค่าและระดับตรง PRD 5.5 · ดาว/ตัวละคร 10 ตัว · tiers ครบ ·
config สมเหตุสมผล · ไม่มีคำต้องห้าม/คำแยกเพศ/"จะเกิด" (รายการคำอยู่ที่ scripts/forbidden-words.json)

ใช้:
  python scripts/check_content.py            ตรวจทั้งหมด (exit 1 ถ้ามี error)
  python scripts/check_content.py --sample   พิมพ์ 15 คู่ที่ควรให้เจ้าของโปรเจกต์สุ่มตรวจโทน
"""
import argparse
import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "src" / "content"
AXES = ["finance", "health", "work", "love"]

# PRD 5.5 (ร่างระดับ v0)
SUM_EXCELLENT = set(map(int, "14 15 24 36 40 41 42 44 45 46 50 51 54 55 56 59 63 65".split()))
SUM_GOOD = set(map(int, "16 19 20 22 23 25 32 35 47 53 64 69".split()))
SUM_CAUTION = set(map(int, "10 11 12 13 17 18 21 26 28 29 30 31 33 34 37 38 39 43 48 49".split()))

errors: list[str] = []
warnings: list[str] = []


def err(msg):
    errors.append(msg)


def warn(msg):
    warnings.append(msg)


def load(name):
    p = CONTENT / name
    if not p.exists():
        err(f"ไม่พบไฟล์ {name}")
        return None
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        err(f"{name} ไม่ใช่ JSON ที่ถูกต้อง: {e}")
        return None


def walk_strings(node, trail=""):
    if isinstance(node, str):
        yield trail, node
    elif isinstance(node, dict):
        for k, v in node.items():
            yield from walk_strings(v, f"{trail}.{k}" if trail else str(k))
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from walk_strings(v, f"{trail}[{i}]")


def check_words(name, data, rules):
    allow = rules.get("allow_compounds", [])
    check_gender = name not in rules.get("gender_exempt_files", [])
    for where, text in walk_strings(data):
        cleaned = text
        for a in allow:
            cleaned = cleaned.replace(a, "")
        for w in rules["hard"]:
            if w in cleaned:
                err(f"{name} {where}: คำต้องห้าม '{w}'")
        if check_gender:
            for w in rules.get("gender", []):
                if w in cleaned:
                    err(f"{name} {where}: คำแยกเพศ '{w}'")
        for item in rules.get("avoid_phrases", []):
            if item["phrase"] in text:
                err(f"{name} {where}: ห้ามใช้ '{item['phrase']}' ให้ใช้ '{item['use_instead']}'")


def check_pairs(pairs):
    covered = {}
    text_fields = ["keyword", "zone_outer", "zone_work", "zone_inner", *AXES]
    for key, e in pairs.items():
        if len(key) != 2 or not key.isdigit():
            err(f"pairs: คีย์ไม่ถูกต้อง '{key}'")
            continue
        if key[0] > key[1]:
            err(f"pairs[{key}]: คีย์ต้องเรียงเลขน้อยไปมาก")
        aliases = e.get("same_as", [])
        if key[0] != key[1] and aliases != [key[1] + key[0]]:
            err(f"pairs[{key}]: same_as ต้องเป็น ['{key[1] + key[0]}']")
        if key[0] == key[1] and aliases:
            err(f"pairs[{key}]: คู่เลขซ้ำไม่ต้องมี same_as")
        for k in [key] + aliases:
            if k in covered:
                err(f"pairs: คู่ {k} ซ้ำ ({covered[k]} และ {key})")
            covered[k] = key
        for f in text_fields:
            v = e.get(f)
            if not isinstance(v, str) or not v.strip():
                err(f"pairs[{key}].{f}: ว่างหรือไม่ใช่ข้อความ")
            elif len(v) > 150:
                warn(f"pairs[{key}].{f}: ยาว {len(v)} ตัวอักษร (ควรสั้นกว่านี้)")
        pol = e.get("polarity")
        if pol not in (-2, -1, 0, 1, 2):
            err(f"pairs[{key}].polarity ต้องอยู่ใน -2..2")
        sc = e.get("scores", {})
        for ax in AXES:
            if not isinstance(sc.get(ax), int) or not -2 <= sc[ax] <= 2:
                err(f"pairs[{key}].scores.{ax} ต้องเป็นจำนวนเต็ม -2..2")
        if isinstance(pol, int) and all(isinstance(sc.get(a), int) for a in AXES):
            total = sum(sc[a] for a in AXES)
            if (pol > 0 and total < 0) or (pol < 0 and total > 0):
                warn(f"pairs[{key}]: polarity {pol} ขัดกับผลรวมคะแนน 4 ด้าน {total}")
        neg = isinstance(pol, int) and pol < 0
        for f in ("caution", "remedy"):
            v = e.get(f)
            if neg and not (isinstance(v, str) and v.strip()):
                err(f"pairs[{key}].{f}: คู่ติดลบต้องมี")
            if not neg and v is not None:
                err(f"pairs[{key}].{f}: คู่ที่ไม่ติดลบต้องเป็น null")
        seek = e.get("seek", [])
        if neg and not seek:
            err(f"pairs[{key}].seek: คู่ติดลบต้องมีคู่เลขที่ควรมองหา")
        if not neg and seek:
            err(f"pairs[{key}].seek: คู่ที่ไม่ติดลบไม่ควรมี seek")
        for s in seek:
            tgt = pairs.get(s) or pairs.get(s[::-1])
            if not tgt or tgt.get("polarity", 0) <= 0:
                err(f"pairs[{key}].seek '{s}': ต้องเป็นคู่ที่ polarity เป็นบวก")
    missing = [f"{a}{b}" for a in range(10) for b in range(10) if f"{a}{b}" not in covered]
    if missing:
        err(f"pairs: ไม่ครอบคลุมครบ 100 คู่ ขาด {len(missing)}: {' '.join(missing[:20])}")


def check_sums(sums):
    expected = set(str(s) for s in range(6, 82))
    if set(sums) != expected:
        err(f"sums: ต้องมีคีย์ 6-81 ครบ 76 ค่า (ขาด {sorted(expected - set(sums), key=int)[:10]}, เกิน {sorted(set(sums) - expected)[:10]})")
    for s, e in sums.items():
        if not s.isdigit():
            continue
        n = int(s)
        want = "excellent" if n in SUM_EXCELLENT else "good" if n in SUM_GOOD else "caution" if n in SUM_CAUTION else "neutral"
        if e.get("level") != want:
            err(f"sums[{s}].level = {e.get('level')} แต่ PRD 5.5 กำหนด {want}")
        if not str(e.get("meaning", "")).strip():
            err(f"sums[{s}].meaning ว่าง")


def check_image(d, name, ratio=0.75):
    """ภาพต้องมีใน public/ และเป็น JPEG ตามที่ตั้งไว้ (ขนาดจริง 896x1200 = 3:4; ถ้ามี Pillow จะตรวจขนาดด้วย)"""
    path = ROOT / "public" / name
    if not path.exists():
        err(f"characters[{d}]: ไม่พบไฟล์ภาพ public/{name}")
        return
    if path.read_bytes()[:3] != bytes([0xFF, 0xD8, 0xFF]):
        err(f"public/{name}: ไม่ใช่ไฟล์ JPEG จริง")
        return
    try:
        from PIL import Image

        with Image.open(path) as im:
            w, h = im.size
        if abs(w / h - ratio) > 0.02:
            warn(f"public/{name}: อัตราส่วน {w}x{h} ไม่ตรงกับภาพชุดเดียวกัน")
    except ImportError:
        pass


def check_planets_characters(planets, chars):
    for d in map(str, range(10)):
        p = planets.get(d)
        if not p:
            err(f"planets: ไม่มีดาวเลข {d}")
        else:
            for f in ("name", "symbol", "essence", "overflow_caution", "overflow_remedy"):
                if not str(p.get(f, "")).strip():
                    err(f"planets[{d}].{f} ว่าง")
        c = chars.get(d)
        if not c:
            err(f"characters: ไม่มีตัวละครเลข {d}")
            continue
        for f in ("name", "class", "gender", "traits", "outer_text", "inner_text", "image"):
            if not str(c.get(f, "")).strip():
                err(f"characters[{d}].{f} ว่าง")
        if c.get("gender") not in ("ชาย", "หญิง"):
            err(f"characters[{d}].gender ต้องเป็น ชาย/หญิง")
        if c.get("image") != f"char-{d}.jpg":
            err(f"characters[{d}].image ต้องเป็น char-{d}.jpg")
        else:
            check_image(d, c["image"])
        if c.get("background") != f"bg/bg-{d}.jpg":
            err(f"characters[{d}].background ต้องเป็น bg/bg-{d}.jpg")
        else:
            check_image(d, c["background"], ratio=960 / 717)
        if c.get("thumb") != f"thumb/char-{d}.jpg":
            err(f"characters[{d}].thumb ต้องเป็น thumb/char-{d}.jpg")
        else:
            check_image(d, c["thumb"])
        if not isinstance(c.get("colors"), list) or not c["colors"]:
            err(f"characters[{d}].colors ว่าง")


def check_tiers(t):
    for ax in ("finance", "health", "work"):
        lv = t.get("levels", {}).get(ax, [])
        if len(lv) != 5 or not all(isinstance(x, str) and x.strip() for x in lv):
            err(f"tiers.levels.{ax}: ต้องมี 5 ระดับ")
    for st in ("single", "couple"):
        lv = t.get("love", {}).get(st, [])
        if len(lv) != 5 or not all(isinstance(x, str) and x.strip() for x in lv):
            err(f"tiers.love.{st}: ต้องมี 5 ระดับ")
    for ax in AXES:
        if not str(t.get("lowest_tips", {}).get(ax, "")).strip():
            err(f"tiers.lowest_tips.{ax} ว่าง")
    lab = t.get("labels", {})
    if len(lab.get("topic_names", [])) != 6:
        err("tiers.labels.topic_names ต้องมี 6 หัวข้อ")
    for k in ("disclaimer_health", "disclaimer_general", "closing_no_change", "closing_seek_prefix", "same_character"):
        if not str(lab.get(k, "")).strip():
            err(f"tiers.labels.{k} ว่าง")
    for r in "SABCDE":
        if not str(lab.get("rank_meanings", {}).get(r, "")).strip():
            err(f"tiers.labels.rank_meanings.{r} ว่าง")
    ui_keys = ("app_name tagline input_label input_placeholder status_label submit privacy_line back_button "
               "front_label back_label badge_label rank_label score_label axes_title summary_title summary_pairs "
               "summary_sum predictions_title footer_note phone_label cast_title cast_note flip_to_back flip_to_front flip_hint intro_title skip_intro about_link about_back").split()
    for k in ui_keys:
        if not str(lab.get("ui", {}).get(k, "")).strip():
            err(f"tiers.labels.ui.{k} ว่าง")
    if lab.get("disclaimer_health") != "ไม่ใช่คำแนะนำทางการแพทย์":
        err("tiers.labels.disclaimer_health ต้องเป็น 'ไม่ใช่คำแนะนำทางการแพทย์' (PRD ส่วน 7)")
    for code in ("empty", "not_digits", "length", "prefix"):
        if not str(lab.get("errors", {}).get(code, "")).strip():
            err(f"tiers.labels.errors.{code} ว่าง")


def check_config(c):
    cut = c.get("rankCutoffs", {})
    vals = [cut.get(r) for r in "SABCD"]
    if None in vals or any(a <= b for a, b in zip(vals, vals[1:])):
        err("config.rankCutoffs ต้องมี S A B C D และเรียงจากมากไปน้อยอย่างเคร่งครัด")
    if abs(c.get("axisWeight", 0) + c.get("sumWeight", 0) - 1) > 1e-9:
        err("config: axisWeight + sumWeight ต้องเท่ากับ 1 (PRD: 0.7 + 0.3)")
    if sum(c.get("rankTargets", {}).values()) != 100:
        err("config.rankTargets ต้องรวมเป็น 100")
    covered = sorted(i for idxs in c.get("zones", {}).values() for i in idxs)
    if covered != list(range(6)):
        err("config.zones ต้องครอบคลุมคู่ 0-5 ครบและไม่ซ้ำ (PRD 5.1)")


def check_about(a, cfg):
    """หน้าสาธารณะ 'เกี่ยวกับ NUMEN' — ต้องครบหัวข้อที่ตกลงกัน และห้ามมีรายละเอียดวิธีคำนวณ/การอ่านความหมายหลุดเข้ามา"""
    ids = [s.get("id") for s in a.get("sections", [])]
    want = ["about", "principles", "cast", "ranks", "privacy", "limits", "faq", "sources"]
    if ids != want:
        err(f"about.json: หัวข้อต้องเป็น {want} ตามที่ตกลง (ตอนนี้ {ids})")
    for s in a.get("sections", []):
        if s.get("id") == "faq" and len(s.get("qa", [])) < 5:
            err("about.json: คำถามที่พบบ่อยควรมีอย่างน้อย 5 ข้อ")
    # กันรายละเอียดที่ตั้งใจซ่อนหลุดเข้าหน้าสาธารณะ
    text = " ".join(t for _, t in walk_strings(a))
    for v in (cfg.get("rankCutoffs") or {}).values():
        if str(v) in text:
            err(f"about.json: พบเกณฑ์คะแนนแรงค์ {v} ในหน้าสาธารณะ (ต้องซ่อน)")
    for w in ("น้ำหนักโซน", "สูตร", "300 ล้าน", "ดาวผู้คุม", "โซนภาพลักษณ์", "โซนตัวตน", "calibrate", "เปอร์เซ็นไทล์", "ค่าหัก"):
        if w in text:
            err(f"about.json: พบคำที่เป็นรายละเอียดวิธีคำนวณ/ความหมาย '{w}' ในหน้าสาธารณะ (ต้องซ่อน — ย้ายไป about-internal.json)")


def print_sample(pairs):
    """15 คู่สำหรับให้เจ้าของโปรเจกต์ตรวจโทน: คู่เสียหนักก่อน แล้วกระจายตามระดับ"""
    groups = {-2: [], -1: [], 1: [], 2: []}
    for k in sorted(pairs):
        groups[pairs[k]["polarity"]].append(k)
    quota = {-2: 5, -1: 4, 1: 3, 2: 3}
    chosen = []
    for pol, n in quota.items():
        g = groups[pol]
        step = len(g) / n
        chosen += [g[int(i * step)] for i in range(n)]
    print(f"คู่ที่ควรสุ่มตรวจโทน {len(chosen)} คู่: {' '.join(chosen)}\n")
    for k in chosen:
        e = pairs[k]
        print(f"=== {k} ({e['keyword']}) polarity {e['polarity']:+d}  คะแนน {e['scores']}")
        for lab, f in (("ภายนอก", "zone_outer"), ("การทำงาน", "zone_work"), ("ตัวตนลึกๆ", "zone_inner"),
                       ("การเงิน", "finance"), ("สุขภาพ", "health"), ("งาน", "work"), ("ความรัก", "love")):
            print(f"  {lab}: {e[f]}")
        if e["caution"]:
            print(f"  ระวัง: {e['caution']}\n  แก้: {e['remedy']}\n  คู่ที่ควรมองหา: {' '.join(e['seek'])}")
        print()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sample", action="store_true", help="พิมพ์ 15 คู่ให้เจ้าของโปรเจกต์ตรวจโทน")
    args = ap.parse_args()

    rules = json.loads((ROOT / "scripts" / "forbidden-words.json").read_text(encoding="utf-8"))
    data = {n: load(f"{n}.json") for n in ("pairs", "sums", "planets", "tiers", "characters", "config", "about", "about-internal")}
    if args.sample:
        if data["pairs"]:
            print_sample(data["pairs"])
        return

    if data["pairs"]:
        check_pairs(data["pairs"])
    if data["sums"]:
        check_sums(data["sums"])
    if data["planets"] and data["characters"]:
        check_planets_characters(data["planets"], data["characters"])
    if data["tiers"]:
        check_tiers(data["tiers"])
    if data["config"]:
        check_config(data["config"])
    if data["about"]:
        check_about(data["about"], data["config"] or {})
    for name, d in data.items():
        if d is not None:
            check_words(f"{name}.json", d, rules)

    for w in warnings:
        print("เตือน:", w)
    for e in errors:
        print("ผิดพลาด:", e)
    if errors:
        print(f"\nไม่ผ่าน: {len(errors)} ข้อผิดพลาด, {len(warnings)} คำเตือน")
        sys.exit(1)
    n_pairs = len(data["pairs"]) if data["pairs"] else 0
    print(f"ผ่านทั้งหมด: {n_pairs} ชุดคู่ (ครอบคลุม 100 คู่), 76 ผลรวม, 10 ดาว, 10 ตัวละคร, {len(warnings)} คำเตือน")


if __name__ == "__main__":
    main()
