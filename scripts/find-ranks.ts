// หาเบอร์ตัวอย่างของแต่ละแรงค์ (ใช้ดูกรอบการ์ดทั้ง 6 แบบ)  รัน: npx vite-node scripts/find-ranks.ts
import { analyze } from '../src/engine/engine';
import { content } from '../src/engine/content';
const found: Record<string, string> = {};
let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
for (let i = 0; i < 200000 && Object.keys(found).length < 6; i++) {
  let s = `0${[6, 8, 9][Math.floor(rnd() * 3)]}`;
  for (let j = 0; j < 8; j++) s += Math.floor(rnd() * 10);
  const a = analyze(s, 'single', content);
  if (!found[a.rank]) found[a.rank] = s;
}
console.log(JSON.stringify(found));
