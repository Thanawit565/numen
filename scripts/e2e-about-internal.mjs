// ตรวจ "เอกสารกฎของระบบ" (วิธีคำนวณ + การอ่านความหมาย) ที่แสดงเฉพาะตอนพัฒนา — ต้องรัน dev server ก่อน (npm run dev)
// รัน: node scripts/e2e-about-internal.mjs [http://localhost:5173]
// เป้าหมาย: ตารางทุกตัวต้องดึงจากไฟล์ข้อมูลจริง (ถ้าแก้ config/pairs/planets/sums หน้านี้ต้องตามเอง ไม่คลาดกับ engine)
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const ORIGIN = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '');
const cfg = JSON.parse(readFileSync('src/content/config.json', 'utf-8'));
const pairs = JSON.parse(readFileSync('src/content/pairs.json', 'utf-8'));
const results = [];
const check = (name, ok, detail = '') => {
  results.push(ok);
  console.log(`${ok ? 'ผ่าน' : 'ไม่ผ่าน'}  ${name}${detail ? '  — ' + detail : ''}`);
};

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`${ORIGIN}/#/about`);
try {
  await page.getByTestId('about-internal').waitFor({ timeout: 10000 });
} catch {
  console.log('ไม่พบส่วนภายใน — ต้องรันกับ dev server (npm run dev) ไม่ใช่เว็บที่ build แล้ว');
  process.exit(2);
}

const byPol = (p) => Object.values(pairs).filter((e) => e.polarity === p).length;
const n = async (sel) => page.locator(sel).count();
check('ส่วนภายในมีป้ายเตือนว่าเฉพาะตอนพัฒนา', (await page.getByTestId('about-internal').textContent()).includes('ไม่ถูกบรรจุในเว็บจริง'));
check('ตารางดาว 10 ดวง + ตารางน้ำหนัก 4 ด้าน + ตารางตัวละคร 10 ตัว', (await n('#m-planets tbody tr')) === 10 && (await n('#m-axes tbody tr')) === 4 && (await n('#m-characters tbody tr')) === 10);
const pc = {};
for (const k of ['2', '1', '-1', '-2']) pc[k] = await n(`[data-testid="pairs-${k}"] li`);
check('รายการคู่เลขดี/เสียตรงกับ pairs.json (55 ชุด)', pc['2'] === byPol(2) && pc['1'] === byPol(1) && pc['-1'] === byPol(-1) && pc['-2'] === byPol(-2) && pc['2'] + pc['1'] + pc['-1'] + pc['-2'] === 55, JSON.stringify(pc));
check('รายการผลรวมครบ 76 ค่า', (await n('[data-testid^="sums-"] li')) === 76);
const formula = await page.getByTestId('formula').textContent();
check('สูตรคะแนนรวมแสดงน้ำหนักจาก config', formula.includes(`${Math.round(cfg.axisWeight * 100)}%`) && formula.includes(`${Math.round(cfg.sumWeight * 100)}%`), formula);
const rankRows = await page.locator('#m-rank tbody tr').allTextContents();
check('ตารางแรงค์ 6 แถว เกณฑ์ตรงกับ config', rankRows.length === 6 && rankRows[0].includes(`≥ ${cfg.rankCutoffs.S}`) && rankRows[4].includes(`≥ ${cfg.rankCutoffs.D}`) && rankRows[5].includes(String(cfg.rankCutoffs.D)));
const srcs = await page.$$eval('#m-sources_full a', (as) => as.map((a) => ({ href: a.href, rel: a.rel, target: a.target })));
check('แหล่งอ้างอิงฉบับเต็ม 12 ลิงก์ https เปิดแท็บใหม่แบบ noopener', srcs.length === 12 && srcs.every((x) => x.href.startsWith('https://') && x.rel.includes('noopener') && x.target === '_blank'));
check('ไม่มี error ในหน้าเว็บ', errors.length === 0, errors.join(' || '));

await browser.close();
const failed = results.filter((r) => !r).length;
console.log(`\nสรุป: ผ่าน ${results.length - failed} / ${results.length}`);
process.exit(failed ? 1 : 0);
