// ถ่ายหน้าผลลัพธ์ของทั้ง 10 ตัวละคร (ตัวละครหน้า = เลข 0-9) ที่ขนาดจอที่กำหนด แล้วบันทึกเป็นไฟล์ <out>/<d>.png
// รัน: node scripts/shot-all.mjs <url> <กว้าง> <สูง> <โฟลเดอร์ออก> [เต็มหน้า=0|1]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [url, w, h, out, full] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ viewport: { width: +w, height: +h } });
for (let d = 0; d < 10; d++) {
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForSelector('#phone');
  await page.fill('#phone', `080${String(d).repeat(3)}1234`); // 7 ตัวท้าย = ddd1234 -> ตัวละครหน้า = d
  await page.click('button[type=submit]');
  await page.waitForSelector('[data-testid=phone-full]');
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: `${out}/${d}.png`, fullPage: full === '1' });
  await page.close();
}
await browser.close();
