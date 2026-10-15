// ดูผลวิเคราะห์ของเบอร์หนึ่งเบอร์ในรูปแบบที่ผู้ใช้จะอ่าน — ใช้ตรวจโทนเนื้อหา
// รัน: npm run peek -- 0805654594 [single|couple]
import { analyze } from '../src/engine/engine';
import { content } from '../src/engine/content';
import type { Status } from '../src/engine/types';

const phone = process.argv[2] ?? '080-565-4594';
const status = (process.argv[3] === 'couple' ? 'couple' : 'single') as Status;
const a = analyze(phone, status, content);

console.log(`เบอร์ ${a.phone} (${content.tiers.labels.status_names[status]})`);
console.log(`แรงค์ ${a.rank}  คะแนนรวม ${a.score}  (ค่าหัก ${a.penalty})  ผลรวม ${a.sum} = ${a.sumLevel}`);
console.log(`${a.sumMeaning}`);
console.log('แถบสถานะ: ' + (Object.entries(a.axes) as [keyof typeof a.axes, number][]).map(([k, v]) => `${content.tiers.labels.axis_names[k]} ${v}`).join(' · '));
console.log('คู่: ' + a.pairs.map((p) => `${p.digits}[${p.zone} ${p.polarity > 0 ? '+' : ''}${p.polarity}]`).join('  '));
const c = a.character;
console.log(`หน้า ${c.front.name} (${c.front.class}) · หลัง ${c.back.name} (${c.back.class}) · ตรา ${c.badge.symbol} ${c.badge.planet}`);
for (const t of a.topics) {
  console.log(`\n## ${t.title}`);
  for (const p of t.paragraphs) {
    console.log((p.heading ? `[${p.heading}] ` : '') + p.text);
    if (p.remedy) console.log(`   ${content.tiers.labels.remedy_label}: ${p.remedy}`);
  }
  console.log(`${content.tiers.labels.influence_prefix}: ` + t.influence.map((i) => i.label).join(' | '));
  if (t.disclaimer) console.log(`* ${t.disclaimer}`);
  if (t.closing) console.log(`>> ${t.closing}`);
}
console.log(`\n* ${a.disclaimer}`);
