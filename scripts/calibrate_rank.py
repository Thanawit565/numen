#!/usr/bin/env python3
"""ตั้งเกณฑ์แรงค์ S–E ด้วยเปอร์เซ็นไทลของ "ทุกเบอร์ที่เป็นไปได้" (PRD ส่วน 6)

เบอร์ทั้งหมด = 7 ตัวท้าย 10,000,000 แบบ x รหัสนำหน้า 30 แบบ (0 + 6/8/9 + 0-9) = 300 ล้านเบอร์
สูตรต้องตรงกับ src/engine/engine.ts (ลำดับการคำนวณทศนิยมเท่ากัน) — ตรวจด้วย --verify

ใช้:
  python scripts/calibrate_rank.py            คำนวณและแสดงผล ไม่แก้ไฟล์
  python scripts/calibrate_rank.py --write    เขียน rankCutoffs ลง src/content/config.json
  python scripts/calibrate_rank.py --verify   เทียบกับ scripts/vectors.json (สร้างด้วย npm run export-vectors)
"""
import argparse
import json
import sys
from collections import Counter
from pathlib import Path

import numpy as np

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "src" / "content"
AXES = ["finance", "health", "work", "love"]
RANKS = ["S", "A", "B", "C", "D", "E"]


def load_json(name):
    return json.loads((CONTENT / name).read_text(encoding="utf-8"))


class Model:
    """ตารางคะแนนและน้ำหนักทั้งหมด อ่านจาก JSON เดียวกับที่ engine ใช้"""

    def __init__(self):
        self.cfg = load_json("config.json")
        pairs = load_json("pairs.json")
        sums = load_json("sums.json")

        self.pol = np.zeros((10, 10), dtype=np.int16)
        self.score = {ax: np.zeros((10, 10), dtype=np.float64) for ax in AXES}
        filled = np.zeros((10, 10), dtype=bool)
        for key, e in pairs.items():
            for k in [key] + e.get("same_as", []):
                a, b = int(k[0]), int(k[1])
                self.pol[a, b] = e["polarity"]
                for ax in AXES:
                    self.score[ax][a, b] = e["scores"][ax]
                filled[a, b] = True
        if not filled.all():
            raise SystemExit("pairs.json ไม่ครอบคลุมครบ 100 คู่ — รัน python scripts/check_content.py")

        zone_of = {}
        for zone, idxs in self.cfg["zones"].items():
            for i in idxs:
                zone_of[i] = zone
        self.weights = {ax: [float(self.cfg["zoneWeights"][ax][zone_of[i]]) for i in range(6)] for ax in AXES}

        self.sum_score = np.full(100, np.nan, dtype=np.float64)
        for s, e in sums.items():
            self.sum_score[int(s)] = float(self.cfg["sumScores"][e["level"]])

    def axis_raw(self, D, ax):
        w = self.weights[ax]
        s = np.zeros(D.shape[0], dtype=np.float64)
        wsum = 0.0
        for i in range(6):
            s += self.score[ax][D[:, i], D[:, i + 1]] * w[i]
            wsum += w[i]
        r = 2 * wsum
        if r == 0:
            return np.full(D.shape[0], 50.0)
        return ((s + r) / (2 * r)) * 100

    def penalty(self, D):
        p = self.cfg["penalties"]
        zeros = (D == 0).sum(axis=1)
        pen = np.where(zeros > p["zeroLimit"], float(p["zerosOverLimit"]), 0.0)
        pen = pen + np.where(self.pol[D[:, 5], D[:, 6]] == -2, float(p["lastPairWorst"]), 0.0)
        return pen

    def total_bins(self, D, prefix_sum, raws=None, pen=None):
        """คืน (bin ของคะแนนรวม หน่วย 0.1) ต่อเบอร์ — D คือ 7 ตัวท้าย, prefix_sum คือผลรวม 3 ตัวแรก"""
        raws = raws or {ax: self.axis_raw(D, ax) for ax in AXES}
        pen = self.penalty(D) if pen is None else pen
        avg = (((raws["finance"] + raws["health"]) + raws["work"]) + raws["love"]) / 4
        ss = self.sum_score[D.sum(axis=1) + prefix_sum]
        total = self.cfg["axisWeight"] * avg + self.cfg["sumWeight"] * ss - pen
        total = np.clip(total, 0, 100)
        return np.floor(total * 10 + 0.5).astype(np.int64)


def enumerate_hist(model, chunk=500_000):
    prefix_counts = Counter(d2 + d3 for d2 in (6, 8, 9) for d3 in range(10))  # รหัสนำหน้า 0,d2,d3
    hist = np.zeros(1001, dtype=np.int64)
    total_numbers = 0
    n_all = 10_000_000
    for start in range(0, n_all, chunk):
        n = np.arange(start, min(start + chunk, n_all), dtype=np.int64)
        D = np.empty((n.size, 7), dtype=np.int64)
        rem = n.copy()
        for col in range(6, -1, -1):
            D[:, col] = rem % 10
            rem //= 10
        raws = {ax: model.axis_raw(D, ax) for ax in AXES}
        pen = model.penalty(D)
        for off, mult in prefix_counts.items():
            bins = model.total_bins(D, off, raws, pen)
            hist += np.bincount(bins, minlength=1001) * mult
        total_numbers += n.size * sum(prefix_counts.values())
    return hist, total_numbers


def choose_cutoffs(hist, total, targets):
    cum_ge = np.cumsum(hist[::-1])[::-1] / total  # สัดส่วนเบอร์ที่คะแนน >= bin
    order = ["S", "A", "B", "C", "D"]
    target_cum, acc = {}, 0.0
    for r in order:
        acc += targets[r] / 100
        target_cum[r] = acc
    chosen, prev = {}, 1001
    for r in order:
        cand = np.arange(1, prev)
        best = cand[np.argmin(np.abs(cum_ge[cand] - target_cum[r]))]
        chosen[r] = int(best)
        prev = int(best)
    shares, last = {}, 0.0
    for r in order:
        shares[r] = cum_ge[chosen[r]] - last
        last = cum_ge[chosen[r]]
    shares["E"] = 1.0 - last
    return {r: chosen[r] / 10 for r in order}, shares


def report(model, cutoffs, shares):
    t = model.cfg["rankTargets"]
    print(f"{'แรงค์':<6}{'เกณฑ์ (>=)':>12}{'เป้า %':>9}{'จริง %':>9}{'ห่าง':>8}")
    worst = 0.0
    for r in RANKS:
        cut = f"{cutoffs[r]:.1f}" if r in cutoffs else "ต่ำกว่า " + f"{cutoffs['D']:.1f}"
        diff = shares[r] * 100 - t[r]
        worst = max(worst, abs(diff))
        print(f"{r:<6}{cut:>12}{t[r]:>9.1f}{shares[r] * 100:>9.1f}{diff:>+8.1f}")
    ok = worst <= 3.0
    print(f"\nห่างเป้าสูงสุด {worst:.1f} จุด -> {'ผ่าน (<= ±3)' if ok else 'ไม่ผ่านเกณฑ์ ±3 จุด'}")
    return ok


def verify(model, path):
    vectors = json.loads(Path(path).read_text(encoding="utf-8"))
    bad = []
    for v in vectors:
        digits = [int(c) for c in v["phone"]]
        D = np.array([digits[3:]], dtype=np.int64)
        raws = {ax: model.axis_raw(D, ax) for ax in AXES}
        axes = {ax: float(np.floor(raws[ax][0] * 10 + 0.5) / 10) for ax in AXES}
        pen = float(model.penalty(D)[0])
        score = float(model.total_bins(D, sum(digits[:3]), raws)[0]) / 10
        got = {"sum": sum(digits), "penalty": pen, "axes": axes, "score": score}
        want = {k: v[k] for k in got}
        if got != want:
            bad.append((v["phone"], want, got))
    print(f"เทียบ {len(vectors)} เบอร์: ตรง {len(vectors) - len(bad)} / ไม่ตรง {len(bad)}")
    for phone, want, got in bad[:10]:
        print("  ไม่ตรง", phone, "\n   engine.ts:", want, "\n   python   :", got)
    return not bad


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--write", action="store_true", help="เขียน rankCutoffs ลง config.json")
    ap.add_argument("--verify", nargs="?", const=str(ROOT / "scripts" / "vectors.json"), help="เทียบกับ vectors.json")
    args = ap.parse_args()

    model = Model()
    if args.verify:
        sys.exit(0 if verify(model, args.verify) else 1)

    hist, total = enumerate_hist(model)
    assert total == 300_000_000, total
    cutoffs, shares = choose_cutoffs(hist, total, model.cfg["rankTargets"])
    ok = report(model, cutoffs, shares)

    if args.write:
        cfg = load_json("config.json")
        cfg["rankCutoffs"] = {r: cutoffs[r] for r in ["S", "A", "B", "C", "D"]}
        cfg["note"] = "rankCutoffs ได้จาก scripts/calibrate_rank.py --write (300 ล้านเบอร์) — รันใหม่ทุกครั้งที่คลังคะแนนหรือน้ำหนักเปลี่ยน"
        cfg["version"] = "m1-calibrated-4axis"
        (CONTENT / "config.json").write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("เขียน rankCutoffs ลง src/content/config.json แล้ว")
    sys.exit(0 if ok else 2)


if __name__ == "__main__":
    main()
