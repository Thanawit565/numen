// วัดสีที่เบราว์เซอร์ใช้จริง (ตัวแปร CSS + สีของการ์ด/ข้อความ) — ใช้ตรวจธีม  รัน: node scripts/probe.mjs <url>
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(process.argv[2] ?? 'http://localhost:5173');
await page.waitForSelector('#phone');
const out = await page.evaluate(() => {
  const root = getComputedStyle(document.documentElement);
  const v = (n) => root.getPropertyValue(n).trim();
  const form = getComputedStyle(document.querySelector('form'));
  return {
    paper: v('--color-paper'), ink: v('--color-ink'), frost: v('--frost-bg'),
    formBg: form.backgroundColor, bodyColor: getComputedStyle(document.body).color,
    htmlBg: root.backgroundColor,
    sheets: [...document.styleSheets].length,
  };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
