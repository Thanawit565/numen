import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { analyze, normalizePhone, PhoneError, pairKey, round1 } from './engine';
import { content } from './content';
import { AXES, type Status } from './types';

const forbidden = JSON.parse(readFileSync(new URL('../../scripts/forbidden-words.json', import.meta.url), 'utf-8')) as {
  hard: string[];
  allow_compounds: string[];
  gender: string[];
  avoid_phrases: { phrase: string }[];
};

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomPhones(count: number, seed: number): string[] {
  const rnd = mulberry32(seed);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const second = [6, 8, 9][Math.floor(rnd() * 3)];
    let s = `0${second}`;
    for (let j = 0; j < 8; j++) s += Math.floor(rnd() * 10);
    out.push(s);
  }
  return out;
}

/** สูตร v0 ตาม PRD ส่วน 6 (ใช้คะแนนคู่รวมแทนค่าเฉลี่ย 4 ด้าน) — ใช้ยืนยันความเข้าใจสูตรเท่านั้น ไม่ได้ใช้ใน engine */
function v0Score(phone: string): number {
  const d = phone.split('').map(Number);
  const last7 = d.slice(3);
  const pols: number[] = [];
  for (let i = 0; i < 6; i++) {
    const entry = content.pairs[pairKey(last7[i]!, last7[i + 1]!)] ?? Object.values(content.pairs).find((e) => e.same_as?.includes(`${last7[i]}${last7[i + 1]}`))!;
    pols.push(entry.polarity);
  }
  const avg = pols.map((p) => ((p + 2) / 4) * 100).reduce((a, b) => a + b, 0) / 6;
  const sum = d.reduce((a, b) => a + b, 0);
  const sumScore = content.config.sumScores[content.sums[String(sum)]!.level];
  let pen = 0;
  if (last7.filter((x) => x === 0).length > 1) pen += 5;
  if (pols[5] === -2) pen += 5;
  return round1(0.7 * avg + 0.3 * sumScore - pen);
}

describe('normalizePhone (FR-1)', () => {
  it('ตัดขีดและช่องว่าง', () => {
    expect(normalizePhone('080-565-4594')).toEqual({ ok: true, digits: '0805654594' });
    expect(normalizePhone(' 080 565 4594 ')).toEqual({ ok: true, digits: '0805654594' });
    expect(normalizePhone('0805654594')).toEqual({ ok: true, digits: '0805654594' });
  });
  it('รับ 06 / 08 / 09 เท่านั้น', () => {
    for (const p of ['0612345678', '0812345678', '0912345678']) expect(normalizePhone(p).ok).toBe(true);
    expect(normalizePhone('0712345678')).toEqual({ ok: false, code: 'prefix' });
    expect(normalizePhone('0212345678')).toEqual({ ok: false, code: 'prefix' });
    expect(normalizePhone('1812345678')).toEqual({ ok: false, code: 'prefix' });
  });
  it('ปฏิเสธเบอร์ผิดรูปแบบพร้อมรหัสที่ชัดเจน', () => {
    expect(normalizePhone('')).toEqual({ ok: false, code: 'empty' });
    expect(normalizePhone('  - ')).toEqual({ ok: false, code: 'empty' });
    expect(normalizePhone('08123456')).toEqual({ ok: false, code: 'length' });
    expect(normalizePhone('08123456789')).toEqual({ ok: false, code: 'length' });
    expect(normalizePhone('08abc45678')).toEqual({ ok: false, code: 'not_digits' });
    expect(normalizePhone('+66812345678')).toEqual({ ok: false, code: 'not_digits' });
  });
  it('analyze โยน PhoneError เมื่อเบอร์ไม่ถูกต้อง', () => {
    expect(() => analyze('123', 'single', content)).toThrow(PhoneError);
  });
});

describe('คลังเนื้อหาครบ (PRD ส่วน 9)', () => {
  it('ทุกคู่ 00–99 หาได้ (ผ่าน key หรือ same_as)', () => {
    for (let a = 0; a < 10; a++) {
      for (let b = 0; b < 10; b++) {
        const hit = Object.entries(content.pairs).some(([k, e]) => k === `${a}${b}` || e.same_as?.includes(`${a}${b}`));
        expect(hit, `ไม่พบคู่ ${a}${b}`).toBe(true);
      }
    }
  });
  it('ผลรวม 6–81 ครบ 76 ค่า, ดาว 10, ตัวละคร 10', () => {
    for (let s = 6; s <= 81; s++) expect(content.sums[String(s)], `sum ${s}`).toBeDefined();
    expect(Object.keys(content.sums)).toHaveLength(76);
    expect(Object.keys(content.planets)).toHaveLength(10);
    expect(Object.keys(content.characters)).toHaveLength(10);
  });
  it('คู่ติดลบมี caution + remedy + seek, คู่ไม่ติดลบไม่มี', () => {
    for (const [k, e] of Object.entries(content.pairs)) {
      if (e.polarity < 0) {
        expect(e.caution, k).toBeTruthy();
        expect(e.remedy, k).toBeTruthy();
        expect(e.seek?.length, k).toBeGreaterThan(0);
        for (const s of e.seek!) expect(content.pairs[s]?.polarity ?? 0, `${k}->${s}`).toBeGreaterThan(0);
      } else {
        expect(e.caution, k).toBeNull();
      }
      for (const a of AXES) {
        expect(e.scores[a]).toBeGreaterThanOrEqual(-2);
        expect(e.scores[a]).toBeLessThanOrEqual(2);
      }
    }
  });
});

describe('สูตร v0 ของ PRD (ยืนยันความเข้าใจสูตร)', () => {
  it.each([
    ['0805654594', 97.1],
    ['0812345678', 76.7],
    ['0899999999', 67.5],
    ['0800000000', 5.0],
    ['0613713713', 23.3],
  ])('%s -> %s', (phone, expected) => {
    expect(v0Score(phone)).toBe(expected);
  });
});

describe('Acceptance: 080-565-4594 (PRD ส่วน 13)', () => {
  const a = analyze('080-565-4594', 'single', content);

  it('7 ตัวท้ายและคู่/โซน', () => {
    expect(a.last7).toEqual([5, 6, 5, 4, 5, 9, 4]);
    expect(a.pairs.map((p) => [p.digits, p.zone])).toEqual([
      ['56', 'outer'],
      ['65', 'outer'],
      ['54', 'work'],
      ['45', 'work'],
      ['59', 'work'],
      ['94', 'inner'],
    ]);
  });
  it('ไม่มีคู่เสีย และผลรวม 46 = ดีมาก', () => {
    expect(a.pairs.every((p) => p.polarity > 0)).toBe(true);
    expect(a.sum).toBe(46);
    expect(a.sumLevel).toBe('excellent');
  });
  it('ตัวละครหน้า/หลัง/ตรา', () => {
    expect(a.character.front).toMatchObject({ digit: 5, name: 'Athena' });
    expect(a.character.back).toMatchObject({ digit: 4, name: 'Hermes' });
    expect(a.character.badge).toMatchObject({ digit: 9, planet: 'เกตุ' });
    expect(a.character.sameFrontBack).toBe(false);
  });
  it('แรงค์ S และด้านคะแนนต่ำสุดคือความรัก', () => {
    expect(a.rank).toBe('S');
    const lowest = [...AXES].sort((x, y) => a.axes[x] - a.axes[y])[0];
    expect(lowest).toBe('love');
  });
  it('หัวข้อ 6: ≥ 2 ข้อ = พลังซ้ำเลข 5 (3 ตัว) + ด้านต่ำสุด(ความรัก) + ปิดท้าย "ไม่จำเป็น"', () => {
    const t = a.topics[5]!;
    expect(t.id).toBe('caution');
    expect(t.paragraphs.length).toBeGreaterThanOrEqual(2);
    expect(t.paragraphs[0]!.heading).toContain('เลข 5');
    expect(t.paragraphs[0]!.heading).toContain('3 ตัว');
    expect(t.paragraphs[1]!.heading).toContain('ความรัก');
    expect(t.closing).toBe('เปลี่ยนเบอร์ไหม: ไม่จำเป็น');
  });
});

describe('กรณีขอบ', () => {
  it('ไม่มีเลขซ้ำใน 4-5-6 -> ใช้ตำแหน่ง 6', () => {
    const a = analyze('0801234567', 'single', content); // 7 ตัวท้าย 1234567
    expect(a.character.frontRule).toBe('position6');
    expect(a.character.front.digit).toBe(3);
  });
  it('หน้า = หลัง -> ข้อความพิเศษ', () => {
    const a = analyze('0805655955', 'single', content); // 5 6 5 5 9 5 5: หน้า 5, หลัง 5
    expect(a.character.front.digit).toBe(5);
    expect(a.character.back.digit).toBe(5);
    expect(a.character.sameMessage).toBe('ข้างนอกกับข้างในเป็นคนเดียวกัน');
    expect(a.topics[0]!.paragraphs.at(-1)!.text).toBe('ข้างนอกกับข้างในเป็นคนเดียวกัน');
  });
  it('คู่สุดท้ายเป็นคู่เสีย -> แสดงคู่เลขที่ควรมองหา', () => {
    const a = analyze('0812345667', 'single', content); // คู่สุดท้าย 67 (-2)
    expect(a.pairs[5]!.key).toBe('67');
    const t = a.topics[5]!;
    expect(t.closing).toContain('ถ้าจะเปลี่ยนเบอร์');
    expect(t.closing).toContain('36');
    expect(a.penalty).toBeGreaterThanOrEqual(5);
  });
  it('คู่เสียที่โผล่หลายตำแหน่งคนละโซน ต้องระบุโซนถูกทุกตำแหน่ง', () => {
    const a = analyze('0613713713', 'single', content); // 37 อยู่ตำแหน่ง 4-5 (ภาพลักษณ์) และ 7-8 (การทำงาน)
    expect(a.pairs.map((p) => `${p.key}@${p.positions}:${p.zone}`)).toEqual([
      '37@4-5:outer', '17@5-6:outer', '13@6-7:work', '37@7-8:work', '17@8-9:work', '13@9-0:inner',
    ]);
    const item = a.topics[5]!.paragraphs.find((p) => p.heading?.includes('37'))!;
    expect(item.heading).toContain('โซนภาพลักษณ์ และโซนการทำงาน');
    const inf = a.topics[5]!.influence.find((i) => i.pair === '37')!;
    expect(inf.positions).toEqual(['4-5', '7-8']);
    expect(inf.zones).toEqual(['outer', 'work']);
    expect(inf.label).toBe('เลข 37 (ตำแหน่ง 4-5 · โซนภาพลักษณ์ และ ตำแหน่ง 7-8 · โซนการทำงาน)');
  });
  it('เลข 0 เกิน 1 ตัวใน 7 ตัวท้าย -> หัก 5', () => {
    const a = analyze('0812340056', 'single', content); // 7 ตัวท้าย 2340056 มี 0 สองตัว
    expect(a.last7.filter((d) => d === 0)).toHaveLength(2);
    expect(a.penalty).toBe(5);
  });
  it('ความรัก: โสด กับ มีคู่ ได้ประโยคเปิดต่างกัน', () => {
    const s = analyze('0805654594', 'single', content).topics[4]!.paragraphs[0]!.text;
    const c = analyze('0805654594', 'couple', content).topics[4]!.paragraphs[0]!.text;
    expect(s).not.toBe(c);
    expect(s).toContain('คนโสด');
    expect(c).toContain('คนมีคู่');
  });
  it('สถานะไม่กระทบแรงค์/คะแนน', () => {
    const s = analyze('0805654594', 'single', content);
    const c = analyze('0805654594', 'couple', content);
    expect(c.score).toBe(s.score);
    expect(c.rank).toBe(s.rank);
  });
});

describe('เวกเตอร์ข้ามภาษา (engine.ts == calibrate_rank.py)', () => {
  it('คะแนน/ด้าน/ค่าหัก/ผลรวม ตรงกับ scripts/vectors.json ทั้ง 1,000 เบอร์', () => {
    const vectors = JSON.parse(readFileSync(new URL('../../scripts/vectors.json', import.meta.url), 'utf-8')) as {
      phone: string;
      sum: number;
      penalty: number;
      axes: Record<string, number>;
      score: number;
    }[];
    expect(vectors.length).toBe(1000);
    for (const v of vectors) {
      const a = analyze(v.phone, 'single', content);
      expect({ sum: a.sum, penalty: a.penalty, axes: a.axes, score: a.score }, v.phone).toEqual({
        sum: v.sum,
        penalty: v.penalty,
        axes: v.axes,
        score: v.score,
      });
    }
  });
});

describe('Deterministic (เบอร์เดิมได้ผลเดิมทุกตัวอักษร)', () => {
  it('รันซ้ำได้ JSON เหมือนกันทุกไบต์', () => {
    for (const phone of randomPhones(200, 7)) {
      const x = JSON.stringify(analyze(phone, 'single', content));
      const y = JSON.stringify(analyze(phone, 'single', content));
      expect(y).toBe(x);
    }
  });
});

describe('กฎทั่วไปบน 3,000 เบอร์สุ่ม (seed คงที่)', () => {
  const phones = randomPhones(3000, 20261015);
  const statuses: Status[] = ['single', 'couple'];

  it('ทุกหัวข้อมีป้ายเลขที่มีอิทธิพล ≥ 1, หัวข้อ 6 มี 2–4 ข้อ, ไม่ว่าง', () => {
    phones.forEach((phone, i) => {
      const a = analyze(phone, statuses[i % 2]!, content);
      expect(a.topics).toHaveLength(6);
      for (const t of a.topics) {
        expect(t.influence.length, `${phone} ${t.id}`).toBeGreaterThanOrEqual(1);
        expect(t.paragraphs.length, `${phone} ${t.id}`).toBeGreaterThanOrEqual(1);
        for (const p of t.paragraphs) expect(p.text.trim().length, `${phone} ${t.id}`).toBeGreaterThan(0);
      }
      const c = a.topics[5]!;
      expect(c.paragraphs.length, phone).toBeGreaterThanOrEqual(2);
      expect(c.paragraphs.length, phone).toBeLessThanOrEqual(4);
      expect(a.topics[2]!.disclaimer).toBe('ไม่ใช่คำแนะนำทางการแพทย์');
      expect(a.score).toBeGreaterThanOrEqual(0);
      expect(a.score).toBeLessThanOrEqual(100);
    });
  });

  it('ไม่มีคำต้องห้าม / คำแยกเพศ / "จะเกิด" ในผลลัพธ์ใดๆ', () => {
    const bad: string[] = [];
    for (const phone of phones) {
      let text = JSON.stringify(analyze(phone, 'single', content)) + JSON.stringify(analyze(phone, 'couple', content));
      for (const allow of forbidden.allow_compounds) text = text.split(allow).join('');
      for (const w of [...forbidden.hard, ...forbidden.gender, ...forbidden.avoid_phrases.map((x) => x.phrase)]) {
        if (text.includes(w)) bad.push(`${phone}: ${w}`);
      }
      if (bad.length > 5) break;
    }
    expect(bad).toEqual([]);
  });

  it('แรงค์สอดคล้องกับเกณฑ์ใน config', () => {
    const cut = content.config.rankCutoffs;
    for (const phone of phones.slice(0, 500)) {
      const a = analyze(phone, 'single', content);
      const expected = a.score >= cut.S ? 'S' : a.score >= cut.A ? 'A' : a.score >= cut.B ? 'B' : a.score >= cut.C ? 'C' : a.score >= cut.D ? 'D' : 'E';
      expect(a.rank).toBe(expected);
    }
  });
});
