// ส่งออกเวกเตอร์ทดสอบจาก engine -> scripts/vectors.json
// ใช้เทียบว่า calibrate_rank.py (Python) กับ engine.ts (TypeScript) ให้คะแนนตรงกันทุกเบอร์
// รัน: npm run export-vectors   แล้ว   python scripts/calibrate_rank.py --verify
import { writeFileSync } from 'node:fs';
import { analyze } from '../src/engine/engine';
import { content } from '../src/engine/content';

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fixed = ['0805654594', '0812345678', '0899999999', '0800000000', '0613713713', '0612345667', '0812340056'];
const rnd = mulberry32(424242);
const phones = [...fixed];
while (phones.length < 1000) {
  let s = `0${[6, 8, 9][Math.floor(rnd() * 3)]}`;
  for (let j = 0; j < 8; j++) s += Math.floor(rnd() * 10);
  phones.push(s);
}

const vectors = phones.map((phone) => {
  const a = analyze(phone, 'single', content);
  return { phone, sum: a.sum, penalty: a.penalty, axes: a.axes, score: a.score };
});

writeFileSync(new URL('./vectors.json', import.meta.url), JSON.stringify(vectors) + '\n');
console.log(`เขียน ${vectors.length} เวกเตอร์ -> scripts/vectors.json`);
