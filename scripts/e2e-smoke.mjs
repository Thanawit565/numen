// ทดสอบปลายทางจริงในเบราว์เซอร์ (Microsoft Edge ที่ติดตั้งในเครื่อง ผ่าน playwright-core ไม่ต้องดาวน์โหลดเบราว์เซอร์)
// รัน: npm run build && npm run e2e      ภาพหน้าจอเก็บที่ e2e-output/ (หรือโฟลเดอร์ใน E2E_OUT)
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

// ตั้ง E2E_URL=https://… เพื่อทดสอบเว็บจริงที่ deploy แล้ว (ไม่เปิดเซิร์ฟเวอร์ในเครื่อง) ไม่ตั้ง = ทดสอบ dist/ ในเครื่อง
const REMOTE = process.env.E2E_URL ? process.env.E2E_URL.replace(/\/$/, '') : null;
const PORT = 4173;
const ORIGIN = REMOTE ?? `http://localhost:${PORT}`;
const OUT = process.env.E2E_OUT || 'e2e-output';
const PHONE = '0805654594';
mkdirSync(OUT, { recursive: true });

// รอให้ภาพที่เลือกโหลดเสร็จ (ภาพบางส่วนโหลดแบบ lazy และเครือข่ายจริงช้ากว่าในเครื่อง) คืน true ถ้าครบภายในเวลา
async function imagesLoaded(page, selector, timeout = 15000) {
  return page
    .waitForFunction((sel) => { const els = [...document.querySelectorAll(sel)]; return els.length > 0 && els.every((e) => e.complete && e.naturalWidth > 0); }, selector, { timeout })
    .then(() => true, () => false);
}

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'ผ่าน' : 'ไม่ผ่าน'}  ${name}${detail ? '  — ' + detail : ''}`);
};

const server = REMOTE
  ? null
  : spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const stop = () => server?.kill();
process.on('exit', stop);

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(ORIGIN)).ok) return;
    } catch {
      /* ยังไม่พร้อม */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('preview server ไม่ขึ้น — รัน npm run build ก่อนหรือยัง');
}

try {
  await waitForServer();
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'th-TH',
    reducedMotion: 'reduce', // ข้ามฉากเปิดการ์ด (ทดสอบแยกท้ายไฟล์)
  });
  const page = await context.newPage();

  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  // ข้อความ CSP ที่มี via= มาจากตัวตรวจของสคริปต์นี้เองที่จงใจยิงทดสอบ (เป็นหลักฐานว่า CSP บล็อกจริง) ไม่นับเป็น error ของเว็บ
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('via=') && pageErrors.push(m.text()));

  // ---------- หน้าแรก ----------
  const homeResp = await page.goto(ORIGIN);
  await page.waitForSelector('#phone');
  await page.screenshot({ path: `${OUT}/01-home.png`, fullPage: true });
  if (REMOTE) {
    const h = homeResp.headers();
    check('เว็บจริง: ส่ง header ความปลอดภัย (nosniff, no-referrer, DENY)',
      h['x-content-type-options'] === 'nosniff' && h['referrer-policy'] === 'no-referrer' && h['x-frame-options'] === 'DENY', JSON.stringify({ nosniff: h['x-content-type-options'], ref: h['referrer-policy'], xfo: h['x-frame-options'] }));
    check('เว็บจริง: ช่วงทดสอบมี X-Robots-Tag noindex', (h['x-robots-tag'] ?? '').includes('noindex'), h['x-robots-tag'] ?? '(ไม่มี)');
    check('เว็บจริง: ใช้ HTTPS', ORIGIN.startsWith('https://'));
    const csp = await page.$eval('meta[http-equiv="Content-Security-Policy"]', (m) => m.content).catch(() => '');
    check("เว็บจริง: มี CSP connect-src 'none' ใน build จริง", csp.includes("connect-src 'none'"), csp ? 'พบ' : 'ไม่พบ');
    const jsUrl = await page.$eval('script[type=module]', (e) => e.src);
    const jsHeaders = (await page.request.head(jsUrl)).headers(); // ขอผ่านเครื่องมือทดสอบ ไม่ผ่าน JS ของหน้า (ซึ่งถูก CSP บล็อก)
    check('เว็บจริง: ไฟล์ JS ที่มีแฮชแคชถาวร (immutable)', (jsHeaders['cache-control'] ?? '').includes('immutable'), jsHeaders['cache-control'] ?? '(ไม่มี)');
  }
  check('หน้าแรกแสดงชื่อ NUMEN และข้อความความเป็นส่วนตัว',
    (await page.textContent('h1')) === 'NUMEN' && (await page.textContent('body')).includes('เบอร์ของคุณคำนวณในเครื่อง ไม่ถูกส่งไปที่ไหน'));
  const homeBg = await page.$eval('img[src$="bg/home.jpg"]', (e) => e.complete && e.naturalWidth > 0).catch(() => false);
  check('พื้นหลังหน้าแรก (ต้นไม้โลก) โหลดแล้ว', homeBg);
  check('lang=th', (await page.getAttribute('html', 'lang')) === 'th');

  // CSP: JavaScript ต้องส่งคำขอเครือข่ายไม่ได้เลย — ดักที่ชั้นเครือข่าย ถ้าคำขอไปถึงตรงนี้แปลว่า CSP ไม่ได้บล็อก
  const reachedNetwork = [];
  await context.route(/^https?:\/\/example\.(com|org)\//, (route) => {
    reachedNetwork.push(route.request().url());
    return route.abort();
  });
  const fetchResult = await page.evaluate(async () => {
    try { await fetch('https://example.com/?via=fetch'); return 'ส่งได้'; } catch { return 'ถูกบล็อก'; }
  });
  check('CSP: fetch ไปเว็บภายนอกถูกบล็อก', fetchResult === 'ถูกบล็อก', fetchResult);
  await page.evaluate(() => { try { navigator.sendBeacon('https://example.com/?via=beacon', 'x'); } catch { /* ไม่เป็นไร */ } });
  await page.evaluate(() => { try { new Image().src = 'https://example.org/?via=img'; } catch { /* ไม่เป็นไร */ } });
  await page.waitForTimeout(600);
  const control = await context.newPage();
  await control.goto('about:blank');
  await control.evaluate(() => fetch('https://example.com/?via=control').catch(() => {}));
  await control.waitForTimeout(400);
  await control.close();
  check('ตัวควบคุม: หน้าที่ไม่มี CSP ส่งคำขอไปถึงตัวดักเครือข่ายได้ (ตัวดักทำงานจริง)', reachedNetwork.some((u) => u.includes('via=control')), reachedNetwork.join(', '));
  const probeLeaks = reachedNetwork.filter((u) => !u.includes('via=control'));
  check('CSP: sendBeacon และรูปภาพจากเว็บภายนอก ไปไม่ถึงเครือข่ายเลย', probeLeaks.length === 0, probeLeaks.join(', ') || 'ไม่มีคำขอหลุดออกไป');

  // ---------- ตรวจรูปแบบเบอร์ ----------
  const errText = async () => (await page.locator('#phone-error').textContent().catch(() => null)) ?? '';
  await page.fill('#phone', '123');
  await page.click('button[type=submit]');
  check('เบอร์สั้น -> แจ้ง "ต้องมี 10 หลัก"', (await errText()).includes('10 หลัก'), await errText());
  await page.fill('#phone', '0712345678');
  await page.click('button[type=submit]');
  check('ขึ้นต้นผิด -> แจ้งต้องขึ้นต้น 06/08/09', (await errText()).includes('06 08 หรือ 09'), await errText());
  await page.fill('#phone', '');
  await page.click('button[type=submit]');
  check('ช่องว่าง -> แจ้งให้ใส่เบอร์', (await errText()).includes('กรุณาใส่เบอร์'), await errText());

  // ---------- กรอกเบอร์ตัวอย่าง (PRD ส่วน 13) ----------
  await page.fill('#phone', '');
  await page.locator('#phone').pressSequentially(PHONE, { delay: 15 });
  check('จัดรูปแบบขณะพิมพ์เป็น 080-565-4594', (await page.inputValue('#phone')) === '080-565-4594', await page.inputValue('#phone'));
  await page.screenshot({ path: `${OUT}/02-home-filled.png` });
  await page.click('button[type=submit]');
  await page.waitForSelector('text=Athena');
  await page.waitForLoadState('networkidle');

  const body = await page.textContent('body');
  check('ตัวละครหน้า Athena / หลัง Hermes / ตรา เกตุ', body.includes('Athena') && body.includes('Hermes') && body.includes('เกตุ'));
  check('แรงค์ S และคะแนน 84.8', (await page.locator('[aria-label="แรงค์ S"]').count()) === 1 && body.includes('84.8'));
  check('แถบสถานะ 4 ด้าน', (await page.locator('[role=progressbar]').count()) === 4);
  check('สรุป 6 คู่ + ผลรวม 46', (await page.locator('details').first().locator('ul.grid > li').count()) === 6 && body.includes('46'));
  const topicTitles = await page.locator('h3').allTextContents();
  check('คำทำนายครบ 6 หัวข้อ', topicTitles.length === 6, topicTitles.join(' | '));
  check('ทุกหัวข้อมีป้ายเลขที่มีอิทธิพล', (await page.getByText('เลขที่มีอิทธิพล', { exact: true }).count()) === 6);
  check('หัวข้อสุขภาพมี "ไม่ใช่คำแนะนำทางการแพทย์"', body.includes('ไม่ใช่คำแนะนำทางการแพทย์'));
  check('ข้อความ "เพื่อความบันเทิง" ท้ายหน้า', body.includes('เพื่อความบันเทิง'));
  check('หัวข้อ 6 ปิดท้ายด้วย "เปลี่ยนเบอร์ไหม: ไม่จำเป็น"', body.includes('เปลี่ยนเบอร์ไหม: ไม่จำเป็น'));

  // เปิดทุกหัวข้อแล้วถ่ายภาพเต็มหน้า
  const closed = page.locator('details:not([open]) > summary');
  while ((await closed.count()) > 0) await closed.first().click();
  await page.screenshot({ path: `${OUT}/03-result-full.png`, fullPage: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/04-result-top.png` });

  // ---------- ภาพ / เลย์เอาต์มือถือ ----------
  await imagesLoaded(page, 'img');
  const imgs = await page.$$eval('img', (els) => els.map((e) => ({ ok: e.complete && e.naturalWidth > 0, src: e.src })));
  const imgNames = imgs.map((i) => i.src.split('/').pop()).sort();
  check('รูปตัวละคร 2 (หน้า Athena=5 / หลัง Hermes=4) + ฉากหลังของตัวละครหน้าโหลดครบ',
    imgs.every((i) => i.ok) && JSON.stringify(imgNames) === JSON.stringify(['bg-5.jpg', 'char-4.jpg', 'char-5.jpg']), imgNames.join(', '));
  check('แสดงเบอร์เต็มให้ผู้ใช้ดูระหว่างอ่านผล (080-565-4594) พร้อมสถานะ',
    (await page.getByTestId('phone-full').textContent()) === '080-565-4594' && (await page.locator('section[aria-label="เบอร์ที่วิเคราะห์"]').textContent()).includes('โสด'));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('ไม่มีการเลื่อนแนวนอนบนจอ 390px', overflow <= 0, `เกิน ${overflow}px`);
  const small = await page.$$eval('button, summary, input', (els) =>
    els.filter((e) => e.getBoundingClientRect().height < 44 && e.getBoundingClientRect().height > 0).map((e) => e.textContent?.trim().slice(0, 20)));
  check('ปุ่ม/ช่อง/หัวข้อพับ สูง ≥ 44px (แตะง่ายบนมือถือ)', small.length === 0, small.join(', '));

  // ---------- ความเป็นส่วนตัว ----------
  const state = await page.evaluate(() => ({
    href: location.href,
    ls: JSON.stringify({ ...localStorage }),
    ss: JSON.stringify({ ...sessionStorage }),
    cookie: document.cookie,
    hist: JSON.stringify(history.state),
  }));
  const hasNumber = (s) => /0805654594|080-?565-?4594|5654594/.test(s);
  check('เบอร์ไม่อยู่ใน URL', !hasNumber(state.href), state.href);
  check('เบอร์ไม่อยู่ใน localStorage / sessionStorage / cookie / history.state',
    !hasNumber(state.ls + state.ss + state.cookie + state.hist) && state.ls === '{}' && state.ss === '{}' && state.cookie === '');
  const external = requests.filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.includes('via='));
  check('ไม่มีคำขอเครือข่ายออกนอกเซิร์ฟเวอร์ของเราเลย', external.length === 0, external.join(', ') || `${requests.length} คำขอทั้งหมดเป็น same-origin`);
  check('ไม่มีคำขอใดมีเบอร์', !requests.some(hasNumber));
  check('คำขอทั้งหมดของแอป', true, requests.filter((u) => !u.includes('via=')).map((u) => u.replace(ORIGIN, '')).join(' '));

  // ---------- เลย์เอาต์มือถือ: คอลัมน์เดียว ----------
  const m = await page.evaluate(() => {
    const box = (sel) => document.querySelector(sel)?.getBoundingClientRect();
    const hero = box('section[aria-label^="แรงค์"]');
    const topic = box('details h3')?.left;
    return { heroLeft: hero.left, heroRight: hero.right, topicLeft: topic };
  });
  check('มือถือ: เนื้อหาเรียงคอลัมน์เดียวเต็มความกว้าง', m.heroLeft < 24 && m.heroRight > 390 - 24, `hero ${Math.round(m.heroLeft)}–${Math.round(m.heroRight)}px`);

  // ---------- การ์ดพลิก 2 หน้า + กรอบแรงค์ ----------
  const flipBtn = page.getByRole('button', { name: /พลิกดูร่างที่ซ่อนอยู่/ });
  const card = page.getByTestId('flip-card');
  check('การ์ดเริ่มที่ด้านหน้า (ยังไม่พลิก) และมีกรอบแรงค์ S', (await card.getAttribute('data-flipped')) === 'false' && (await card.locator('svg[data-rank="S"]').count()) === 2);
  check('หน้าการ์ด: Athena + แรงค์ S + คะแนน 84.8 + ตราดาว เกตุ', await card.evaluate((el) => { const t = el.querySelector('.flip-face').textContent; return t.includes('Athena') && t.includes('84.8') && t.includes('เกตุ'); }));
  await flipBtn.click();
  await page.waitForTimeout(900);
  check('กดปุ่มแล้วการ์ดพลิกไปด้านหลัง (aria-pressed=true)', (await card.getAttribute('data-flipped')) === 'true' && (await page.getByRole('button', { name: /พลิกกลับด้านหน้า/ }).getAttribute('aria-pressed')) === 'true');
  check('หลังการ์ด: Hermes ร่างที่ซ่อนอยู่ พร้อมข้อความของตัวละคร', await card.evaluate((el) => { const t = el.querySelector('.flip-back').textContent; return t.includes('Hermes') && t.includes('ร่างที่ซ่อนอยู่') && t.includes('ลึกๆ'); }));
  await card.click(); // แตะที่การ์ดก็พลิกกลับได้
  await page.waitForTimeout(900);
  check('แตะที่ตัวการ์ดพลิกกลับด้านหน้าได้', (await card.getAttribute('data-flipped')) === 'false');

  // ---------- ปุ่มย้อนกลับ ----------
  await page.goBack();
  await page.waitForSelector('#phone');
  check('ปุ่มย้อนกลับของเบราว์เซอร์กลับหน้าแรก และช่องเบอร์ว่าง', (await page.inputValue('#phone')) === '');

  // ---------- มีคู่ + ปุ่ม "ลองเบอร์อื่น" ----------
  await page.locator('#phone').pressSequentially(PHONE, { delay: 5 });
  await page.getByRole('radio', { name: 'มีคู่' }).click();
  await page.click('button[type=submit]');
  await page.waitForSelector('text=Athena');
  const love = await page.locator('details', { hasText: 'ความรัก' }).first().textContent();
  check('สถานะ "มีคู่" -> ความรักใช้ข้อความคนมีคู่', love.includes('คนมีคู่') && !love.includes('คนโสด'));
  await page.getByRole('button', { name: 'ลองเบอร์อื่น' }).click();
  await page.waitForSelector('#phone');
  check('ปุ่ม "ลองเบอร์อื่น" กลับหน้าแรก', (await page.inputValue('#phone')) === '');

  // ---------- หน้า "วิธีคำนวณ" (M4) ----------
  const cfg = JSON.parse(readFileSync('src/content/config.json', 'utf-8'));
  const pairsJson = JSON.parse(readFileSync('src/content/pairs.json', 'utf-8'));
  const byPol = (p) => Object.values(pairsJson).filter((e) => e.polarity === p).length;
  await page.getByRole('link', { name: 'วิธีคำนวณและที่มา' }).click();
  await page.getByTestId('method-title').waitFor();
  check('หน้าแรก -> ลิงก์ "วิธีคำนวณและที่มา" เปิดหน้าวิธีคำนวณ (hash ไม่มีเบอร์ ชื่อแท็บถูก)',
    (await page.getByTestId('method-title').textContent()) === 'วิธีคำนวณ' && page.url().endsWith('#/method') && (await page.title()).includes('วิธีคำนวณ'), page.url());
  check('หน้าวิธีคำนวณมี 13 หัวข้อ', (await page.locator('main section').count()) === 13);
  check('ตารางดาว 10 ดวง + ตารางน้ำหนัก 4 ด้าน', (await page.locator('#m-planets tbody tr').count()) === 10 && (await page.locator('#m-axes tbody tr').count()) === 4);
  const pc = {};
  for (const k of ['2', '1', '-1', '-2']) pc[k] = await page.locator(`[data-testid="pairs-${k}"] li`).count();
  check('รายการคู่เลขดี/เสียตรงกับ pairs.json (55 ชุด)', pc['2'] === byPol(2) && pc['1'] === byPol(1) && pc['-1'] === byPol(-1) && pc['-2'] === byPol(-2) && pc['2'] + pc['1'] + pc['-1'] + pc['-2'] === 55, JSON.stringify(pc));
  check('รายการผลรวมครบ 76 ค่า', (await page.locator('[data-testid^="sums-"] li').count()) === 76);
  const formula = await page.getByTestId('formula').textContent();
  check('สูตรคะแนนรวมแสดงน้ำหนักจาก config', formula.includes(`${Math.round(cfg.axisWeight * 100)}%`) && formula.includes(`${Math.round(cfg.sumWeight * 100)}%`), formula);
  const rankRows = await page.locator('#m-rank tbody tr').allTextContents();
  check('ตารางแรงค์ 6 แถว เกณฑ์ตรงกับ config (แก้ config แล้วหน้านี้ตามเอง)',
    rankRows.length === 6 && rankRows[0].includes(`≥ ${cfg.rankCutoffs.S}`) && rankRows[4].includes(`≥ ${cfg.rankCutoffs.D}`) && rankRows[5].includes(String(cfg.rankCutoffs.D)), rankRows.map((r) => r.slice(0, 22)).join(' | '));
  const srcs = await page.$$eval('#m-sources a', (as) => as.map((a) => ({ href: a.href, rel: a.rel, target: a.target })));
  check('แหล่งอ้างอิง 12 ลิงก์ https เปิดแท็บใหม่แบบ noopener', srcs.length === 12 && srcs.every((x) => x.href.startsWith('https://') && x.rel.includes('noopener') && x.target === '_blank'));
  await page.locator('#m-characters').scrollIntoViewIfNeeded();
  check('ภาพย่อตัวละครในตารางโหลดเมื่อเลื่อนถึง (10 ภาพ)', await imagesLoaded(page, '#m-characters img', 15000));
  const mOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check('หน้าวิธีคำนวณไม่เลื่อนแนวนอนบนจอ 390px', mOverflow <= 0, `เกิน ${mOverflow}px`);
  await page.getByRole('button', { name: /กลับ/ }).first().click();
  await page.waitForSelector('#phone');
  check('ปุ่ม "กลับ" จากวิธีคำนวณ -> หน้าแรก (hash หาย ชื่อแท็บคืน)', !page.url().includes('#/method') && (await page.title()).startsWith('NUMEN'), `${page.url()} | ${await page.title()}`);

  // เปิดวิธีคำนวณจากหน้าผลลัพธ์ แล้วย้อนกลับ ผลลัพธ์ต้องไม่หาย (เบอร์อยู่ในหน่วยความจำเท่านั้น ไม่ให้ผู้ใช้กรอกใหม่)
  await page.locator('#phone').pressSequentially(PHONE, { delay: 5 });
  await page.click('button[type=submit]');
  await page.getByTestId('phone-full').waitFor();
  await page.getByRole('link', { name: 'วิธีคำนวณและที่มา' }).click();
  await page.getByTestId('method-title').waitFor();
  await page.getByRole('button', { name: /กลับ/ }).first().click();
  await page.getByTestId('phone-full').waitFor({ timeout: 3000 });
  check('ผลลัพธ์ -> วิธีคำนวณ -> ปุ่มกลับ: ผลลัพธ์เดิมยังอยู่ (080-565-4594)', (await page.getByTestId('phone-full').textContent()) === '080-565-4594');
  await page.getByRole('link', { name: 'วิธีคำนวณและที่มา' }).click();
  await page.getByTestId('method-title').waitFor();
  await page.goBack();
  await page.getByTestId('phone-full').waitFor({ timeout: 3000 });
  check('ปุ่มย้อนกลับของเบราว์เซอร์จากวิธีคำนวณ: ผลลัพธ์เดิมยังอยู่', (await page.getByTestId('phone-full').textContent()) === '080-565-4594');
  await page.goBack(); // กลับหน้าแรก
  await page.waitForSelector('#phone');

  // เปิดลิงก์ #/method ตรงๆ (เช่นเพื่อนส่งลิงก์ให้)
  const p2 = await context.newPage();
  await p2.goto(`${ORIGIN}/#/method`);
  await p2.getByTestId('method-title').waitFor();
  await p2.getByRole('button', { name: /กลับ/ }).first().click();
  await p2.waitForSelector('#phone');
  check('เปิดลิงก์ /#/method ตรงๆ ได้ และปุ่มกลับไปหน้าแรก (ล้าง hash)', !p2.url().includes('#/method'), p2.url());
  await p2.close();

  // ---------- ผลคงที่ + เบอร์ที่มีคู่เสีย ----------
  await page.locator('#phone').pressSequentially('0613713713', { delay: 5 });
  await page.click('button[type=submit]');
  const t6 = page.locator('details', { hasText: 'สิ่งที่ต้องระวัง + แนวทางแก้' });
  await t6.locator('summary').click();
  await page.getByText('ถ้าจะเปลี่ยนเบอร์').waitFor({ state: 'visible' });
  const bad = await page.textContent('body');
  check('เบอร์คู่เสีย 061-371-3713: แรงค์ D และแสดงคู่เลขที่ควรมองหา', (await page.locator('[aria-label="แรงค์ D"]').count()) === 1 && bad.includes('15 · 36'));
  await page.screenshot({ path: `${OUT}/05-result-bad-number.png`, fullPage: true });

  // ---------- จอคอมพิวเตอร์ 1440x900: ใช้พื้นที่เต็ม ไม่ใช่แถบแคบกลางจอ ----------
  await page.close();
  const desk = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'th-TH', reducedMotion: 'reduce' })).newPage();
  const deskErrors = [];
  desk.on('pageerror', (e) => deskErrors.push(String(e)));
  await desk.goto(ORIGIN);
  await desk.waitForSelector('#phone');
  const cast = desk.locator('aside[aria-label="ตัวละครทั้ง 10 ดาว"]');
  check('จอคอม: หน้าแรกแสดงตัวละครทั้ง 10 ข้างฟอร์ม', (await cast.isVisible()) && (await cast.locator('img').count()) === 10);
  await imagesLoaded(desk, 'aside img');
  const castImgs = await cast.locator('img').evaluateAll((els) => els.map((e) => e.complete && e.naturalWidth > 0));
  check('จอคอม: ภาพย่อตัวละครโหลดครบ', castImgs.every(Boolean), String(castImgs.length));
  const homeBox = await desk.evaluate(() => {
    const f = document.querySelector('form').getBoundingClientRect();
    const c = document.querySelector('aside').getBoundingClientRect();
    return { formRight: f.right, castLeft: c.left, castWidth: c.width };
  });
  check('จอคอม: ฟอร์มกับแผงตัวละครอยู่เคียงข้างกัน', homeBox.formRight < homeBox.castLeft && homeBox.castWidth > 500, JSON.stringify(homeBox));
  await desk.screenshot({ path: `${OUT}/06-desktop-home.png` });

  await desk.locator('#phone').pressSequentially(PHONE, { delay: 5 });
  await desk.click('button[type=submit]');
  await desk.waitForSelector('text=Athena');
  await desk.waitForLoadState('networkidle');
  const lay = await desk.evaluate(() => {
    const r = (sel) => document.querySelector(sel).getBoundingClientRect();
    const hero = r('section[aria-label^="แรงค์"]');
    const summary = r('details');
    return {
      heroRight: hero.right, summaryLeft: summary.left, summaryTop: summary.top, heroTop: hero.top,
      overflow: document.documentElement.scrollWidth - innerWidth,
      openTopics: [...document.querySelectorAll('details')].filter((d) => d.open).length,
      totalDetails: document.querySelectorAll('details').length,
      textWidth: document.querySelector('details p.leading-relaxed')?.getBoundingClientRect().width ?? 0,
    };
  });
  check('จอคอม: การ์ดตัวละคร (ซ้าย) กับสรุป/คำทำนาย (ขวา) อยู่เคียงข้างกัน', lay.heroRight < lay.summaryLeft && Math.abs(lay.summaryTop - lay.heroTop) < 120, JSON.stringify(lay));
  check('จอคอม: เปิดคำทำนายครบทุกหัวข้อ (สรุป + 6 หัวข้อ = 7 กล่อง)', lay.openTopics === 7 && lay.totalDetails === 7, `${lay.openTopics}/${lay.totalDetails}`);
  check('จอคอม: ไม่มีการเลื่อนแนวนอน', lay.overflow <= 0, `เกิน ${lay.overflow}px`);
  check('จอคอม: ย่อหน้าคำทำนายกว้างพออ่านสบาย (> 400px)', lay.textWidth > 400, `${Math.round(lay.textWidth)}px`);
  await desk.screenshot({ path: `${OUT}/07-desktop-result.png`, fullPage: true });
  check('จอคอม: ไม่มี error ในหน้าเว็บ', deskErrors.length === 0, deskErrors.join(' || '));

  // ---------- ฉากเปิดการ์ดแบบกาชา (ผู้ใช้ปกติ ไม่ได้ลดการเคลื่อนไหว) ----------
  const ictx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'th-TH', reducedMotion: 'no-preference' });
  const ip = await ictx.newPage();
  await ip.goto(ORIGIN);
  await ip.waitForSelector('#phone');
  await ip.locator('#phone').pressSequentially(PHONE, { delay: 5 });
  await ip.click('button[type=submit]');
  const dlg = ip.getByRole('dialog');
  await dlg.waitFor({ state: 'visible', timeout: 3000 });
  check('ฉากเปิดการ์ดขึ้นหลังกดดูผล พร้อมปุ่มข้าม', (await dlg.isVisible()) && (await dlg.getByRole('button', { name: /ข้าม/ }).isVisible()));
  check('ฉากเปิดแสดงเลข 7 ตัวท้ายและดาวครบ 7 คู่', (await dlg.locator('.gacha-digit').count()) === 7 && (await dlg.locator('.gacha-symbol').count()) === 7 && (await dlg.locator('.gacha-digit').allTextContents()).join('') === '5654594');
  await dlg.getByRole('button', { name: /ข้าม/ }).click();
  await dlg.waitFor({ state: 'detached', timeout: 2000 });
  check('กดข้ามแล้วฉากเปิดหายทันที และเห็นการ์ด', await ip.getByTestId('flip-card').isVisible());
  await ip.getByRole('button', { name: 'ลองเบอร์อื่น' }).click();
  await ip.waitForSelector('#phone');
  await ip.locator('#phone').pressSequentially(PHONE, { delay: 5 });
  const t0 = Date.now();
  await ip.click('button[type=submit]');
  await ip.getByRole('dialog').waitFor({ state: 'visible', timeout: 3000 });
  await ip.getByRole('dialog').waitFor({ state: 'detached', timeout: 6000 });
  const introMs = Date.now() - t0;
  check('ฉากเปิดจบเองภายใน 2–3.5 วินาที (PRD: 2–3 วินาที)', introMs >= 2000 && introMs <= 3500, `${introMs} มิลลิวินาที`);
  await ip.waitForTimeout(1000);
  check('หลังฉากเปิด การ์ดแสดงผลครบ (Athena, 84.8)', (await ip.getByTestId('flip-card').textContent()).includes('Athena'));
  await ip.keyboard.press('Escape');
  await ictx.close();

  check('ไม่มี error ใน console / หน้าเว็บ', pageErrors.length === 0, pageErrors.join(' || '));
  await browser.close();
} catch (e) {
  check('สคริปต์ทดสอบรันจบโดยไม่พัง', false, String(e));
} finally {
  stop();
}

const failed = results.filter((r) => !r.ok);
console.log(`\nสรุป: ผ่าน ${results.length - failed.length} / ${results.length}`);
process.exit(failed.length ? 1 : 0);
