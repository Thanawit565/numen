// ถ่ายการ์ดแรงค์ S–E ทั้งหน้าและหลัง + เฟรมของฉากเปิดการ์ด (ใช้ตรวจหน้าตา)
// รัน: node scripts/shot-cards.mjs <url> <โฟลเดอร์ออก>
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [url, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const ranks = { S: '0605691455', A: '0899644246', B: '0907906439', C: '0697473757', D: '0608304259', E: '0812837707' };
const browser = await chromium.launch({ channel: 'msedge', headless: true });

// 1) การ์ดแต่ละแรงค์ (ปิดฉากเปิดด้วย reduced motion)
const ctx = await browser.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' });
for (const [r, phone] of Object.entries(ranks)) {
  const page = await ctx.newPage();
  await page.goto(url); await page.waitForSelector('#phone');
  await page.fill('#phone', phone); await page.click('button[type=submit]');
  await page.waitForSelector('[data-testid=flip-card]');
  await page.waitForFunction(() => [...document.querySelectorAll('[data-testid=flip-card] img')].every((i) => i.complete && i.naturalWidth > 0));
  const card = page.locator('[data-testid=flip-card]');
  await card.screenshot({ path: `${out}/${r}-front.png` });
  await page.getByRole('button', { name: /พลิกดูร่างที่ซ่อนอยู่/ }).click();
  await page.waitForTimeout(1000);
  await card.screenshot({ path: `${out}/${r}-back.png` });
  await page.close();
}
await ctx.close();

// 2) ฉากเปิดการ์ด (ไม่ลดการเคลื่อนไหว) ถ่ายเป็นเฟรมที่เวลาต่างๆ
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
const page = await ctx2.newPage();
await page.goto(url); await page.waitForSelector('#phone');
await page.fill('#phone', ranks.S); await page.click('button[type=submit]');
const t0 = Date.now();
for (const t of [350, 900, 1250, 1700, 2100, 2500, 3300]) {
  const wait = t - (Date.now() - t0); if (wait > 0) await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/intro-${t}.png` });
}
await browser.close();
