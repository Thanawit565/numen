// ถ่ายภาพหน้าจอหน้าเว็บที่ขนาดจอต่างๆ (ใช้ตรวจเลย์เอาต์) — รัน: node scripts/shot.mjs <url> <เบอร์> <กว้าง> <สูง> <ไฟล์ออก>
import { chromium } from 'playwright-core';
const [url, phone, w, h, out] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await (await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 })).newPage();
await page.goto(url);
await page.waitForSelector('#phone');
if (phone && phone !== '-') {
  await page.fill('#phone', phone);
  await page.click('button[type=submit]');
  await page.waitForSelector('text=Athena, text=Helios', { timeout: 5000 }).catch(() => {});
  await page.waitForLoadState('networkidle');
}
await page.screenshot({ path: out, fullPage: true });
await browser.close();
