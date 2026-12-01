/**
 * E2E : enroll awa → home → Mes comptes doit lister l'alias payment-alias.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const APP = process.env.APP_URL || 'http://127.0.0.1:4205';
const SHOTS = '/tmp/shots-accounts';
const PIN = ['1', '2', '3', '4'];

await mkdir(SHOTS, { recursive: true });

const logs = [];
const net = [];
function log(msg) {
  logs.push(msg);
  console.log(msg);
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width: 414, height: 896 },
  isMobile: true,
  hasTouch: true,
  locale: 'fr-FR'
});
const page = await context.newPage();

page.on('console', (m) => {
  if (m.type() === 'error') log(`[console.error] ${m.text().slice(0, 400)}`);
});
page.on('response', async (r) => {
  const u = r.url();
  if (
    u.includes(':8094/') ||
    u.includes(':8097/') ||
    u.includes('/aliases') ||
    u.includes('/identity/')
  ) {
    const body = await r.text().catch(() => '');
    net.push({ status: r.status(), method: r.request().method(), url: u, body: body.slice(0, 500) });
    log(`[net] ${r.status()} ${r.request().method()} ${u.replace(/https?:\/\/[^/]+/, '')} → ${body.slice(0, 180)}`);
  }
});

async function tapPin(digits) {
  const pad = page.locator('app-pin-pad');
  await pad.waitFor({ state: 'visible', timeout: 15000 });
  for (const d of digits) {
    await pad.locator('button.key').filter({ hasText: d }).first().click({ force: true });
    await page.waitForTimeout(120);
  }
}

async function shot(name) {
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
}

try {
  await context.clearCookies();
  await page.goto(APP, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.evaluate(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      /* ignore */
    }
  });
  await page.goto(`${APP}/enroll`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('input[name="username"]', { timeout: 20000 });
  await shot('01-enroll');

  await page.locator('input[name="username"]').fill('awa');
  await page.locator('input[name="password"]').fill('Awa@1234');
  await page.locator('button.primary').click();
  await page.waitForSelector('text=Choisissez votre code secret', { timeout: 20000 });
  await shot('02-choose-pin');

  await tapPin(PIN);
  await page.waitForSelector('text=Confirmez votre code secret', { timeout: 15000 });
  await shot('02b-confirm-pin');
  await tapPin(PIN);

  await page.waitForURL(/\/tabs\/home/, { timeout: 45000 });
  // Attendre l'appel alias
  await page.waitForTimeout(2500);
  await shot('03-home');

  const acctPill = page.locator('button.acct-pill').first();
  await acctPill.waitFor({ state: 'visible', timeout: 15000 });
  await acctPill.click();
  await page.waitForSelector('.sheet h3', { timeout: 10000 });
  await page.waitForTimeout(1000);
  await shot('04-mes-comptes');

  const sheetText = await page.locator('.sheet').innerText().catch(() => page.locator('body').innerText());
  log(`\n=== SHEET TEXT ===\n${sheetText}\n==================`);

  const hasWallet = /Wallet Awa|ALIAS-RETAIL-AWA|00111000002612/i.test(sheetText);
  const hasEmpty = /Aucun compte alias|Session expirée|non connecté|Impossible|Chargement/i.test(sheetText);
  const aliasCalls = net.filter((n) => n.url.includes('/aliases'));
  const identityCalls = net.filter((n) => n.url.includes('/identity/'));

  log(`aliasCalls=${aliasCalls.length} identityCalls=${identityCalls.length}`);
  log(`hasWallet=${hasWallet} hasEmptyHint=${hasEmpty}`);

  const ok = hasWallet && aliasCalls.some((c) => c.status === 200);
  await writeFile(
    `${SHOTS}/report.json`,
    JSON.stringify({ ok, sheetText, net, logs }, null, 2)
  );

  if (!ok) {
    console.error('\nFAIL — comptes non visibles depuis alias');
    process.exitCode = 1;
  } else {
    console.log('\nOK — Wallet Awa visible depuis payment-alias');
  }
} catch (e) {
  log(`EXCEPTION ${e?.stack || e}`);
  await shot('99-error').catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
