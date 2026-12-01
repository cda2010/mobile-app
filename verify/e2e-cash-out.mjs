/**
 * E2E cash-out mobile : enroll awa → /retrait → canal → parcours gateway.
 * Pilote les formulaires d’après la description backend (comme e2e.mjs).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const APP = process.env.APP_URL || 'http://127.0.0.1:4205';
const SHOTS = '/tmp/shots-cash-out';
const PIN = ['1', '2', '3', '4'];
const OTP_CANDIDATES = ['000000', '123456', '111111'];

await mkdir(SHOTS, { recursive: true });

const results = [];
const consoleErrors = [];
const httpErrors = [];
const gatewayRejections = [];
const starts = [];
const startUrls = [];
const screens = [];
const actions = [];

function check(label, ok, detail = '') {
  results.push({ label, ok, detail });
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`);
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
  if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
});
page.on('request', (r) => {
  const u = r.url();
  if (!u.includes('127.0.0.1:8080')) return;
  if (
    r.method() === 'POST' &&
    (u.includes('/gateway/products/') || u.includes('/gateway/cash-out'))
  ) {
    startUrls.push(u);
    try {
      starts.push(JSON.parse(r.postData() || '{}'));
    } catch {
      /* ignore */
    }
  }
  if (r.method() === 'POST' && u.includes('/actions')) {
    try {
      actions.push(JSON.parse(r.postData() || '{}'));
    } catch {
      /* ignore */
    }
  }
});
page.on('response', async (r) => {
  const u = r.url();
  if (r.status() >= 400) {
    httpErrors.push(`${r.status()} ${r.request().method()} ${u}`);
    if (u.includes('/gateway/')) {
      gatewayRejections.push({
        url: u.replace('http://127.0.0.1:8080/api/v1', ''),
        status: r.status(),
        sent: r.request().postData()?.slice(0, 400) ?? '',
        received: (await r.text().catch(() => '')).slice(0, 400)
      });
    }
  }
  if (!u.includes('127.0.0.1:8080') || !u.includes('/gateway/')) return;
  try {
    const body = await r.json();
    const screen = body?.screen ?? body;
    if (screen && (screen.type || screen.fields || screen.formSchema)) {
      screens.push(screen);
    }
  } catch {
    /* ignore */
  }
});

async function shot(name) {
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
}

async function tapPin(digits) {
  const pad = page.locator('app-pin-pad');
  await pad.waitFor({ state: 'visible', timeout: 15000 });
  for (const d of digits) {
    await pad.locator('button.key').filter({ hasText: d }).first().click({ force: true });
    await page.waitForTimeout(120);
  }
}

const renderedForm = () =>
  page.evaluate(() => {
    const el = document.querySelector('p2-dynamic-form');
    const c = el && window.ng?.getComponent?.(el);
    if (!c) return null;
    return {
      fields: (c.fields || []).map((f) => ({
        code: String(f.code ?? ''),
        type: String(f.type ?? 'TEXT').toUpperCase(),
        min: Number(f.min ?? 0) || 0,
        max: Number(f.max ?? 0) || 0,
        pattern: f.pattern ? String(f.pattern) : '',
        options: f.options || []
      })),
      formValue: c.form?.value ?? {}
    };
  });

function valueFor(field) {
  const code = field.code.toLowerCase();
  if (field.type === 'SELECT') return String(field.options?.[0]?.value ?? '');
  if (field.type === 'MONEY' || field.type === 'NUMBER') {
    const min = field.min || 1000;
    const max = field.max || min * 10;
    return String(Math.min(Math.max(min, 5000), max));
  }
  if (field.type === 'PHONE' || code.includes('phone') || code.includes('msisdn')) return '22670123456';
  if (code.includes('account') && code.includes('name')) return 'AWA OUEDRAOGO';
  if (code.includes('account') || code.includes('source')) return '00111000002612';
  if (code.includes('agent') || code.includes('unite')) return 'AGENT-01';
  if (code.includes('name')) return 'AWA OUEDRAOGO';
  if (code.includes('reference')) return `E2E-CO-${Date.now()}`;
  return 'TEST';
}

async function enroll() {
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
  await page.locator('input[name="username"]').fill('awa');
  await page.locator('input[name="password"]').fill('Awa@1234');
  await page.locator('button.primary').click();
  await page.waitForSelector('text=Choisissez votre code secret', { timeout: 25000 });
  await tapPin(PIN);
  await page.waitForSelector('text=Confirmez votre code secret', { timeout: 15000 });
  await tapPin(PIN);
  await page.waitForURL(/\/tabs\/home/, { timeout: 45000 });
  await page.waitForTimeout(2000);
}

async function openCashOut() {
  // Quick action « Retrait » si présent, sinon navigation directe.
  const qa = page.locator('p2-quick-actions button', { hasText: 'Retrait' });
  if ((await qa.count()) > 0) {
    await qa.first().click();
  } else {
    await page.goto(`${APP}/retrait`, { waitUntil: 'domcontentloaded' });
  }
  await page.waitForTimeout(3500);
}

async function selectChannel(label) {
  const item = page.locator('cm-catalog-sections .fav, cm-catalog-sections button, .entry, .tile', {
    hasText: label
  });
  if ((await item.count()) > 0) {
    await item.first().click();
    await page.waitForTimeout(400);
    return true;
  }
  // Fallback : clic texte
  const byText = page.getByText(label, { exact: false }).first();
  if (await byText.isVisible().catch(() => false)) {
    await byText.click();
    await page.waitForTimeout(400);
    return true;
  }
  return false;
}

async function submitOtpIfPresent() {
  const otpInput = page.locator('input[autocomplete="one-time-code"], .otp input, p2-otp-input input').first();
  if (!(await otpInput.isVisible().catch(() => false))) return false;
  for (const otp of OTP_CANDIDATES) {
    const before = screens.length;
    await otpInput.fill(otp);
    const btn = page.locator('button', { hasText: /Valider|Continuer|Confirmer/i }).last();
    if (await btn.isEnabled().catch(() => false)) await btn.click();
    await page.waitForTimeout(4000);
    if (screens.length > before) return true;
  }
  return true;
}

async function walkJourney(maxSteps = 10) {
  const walked = [];
  let terminal = null;

  for (let step = 0; step < maxSteps; step++) {
    const screen = screens[screens.length - 1];
    const type = String(screen?.type || '').toUpperCase();
    if (type === 'SUCCESS' || type === 'FAILURE') {
      terminal = type;
      walked.push(type);
      break;
    }
    if (type === 'ENTER_OTP' || type === 'OTP') {
      walked.push(type);
      await submitOtpIfPresent();
      await shot(`step-${step}-otp`);
      continue;
    }
    if (type === 'WAIT') {
      walked.push('WAIT');
      await page.waitForTimeout(4000);
      continue;
    }

    // PIN parcours (renderer)
    const pinPad = page.locator('app-pin-pad, p2-pin-pad');
    if ((await pinPad.count()) > 0 && (await pinPad.first().isVisible().catch(() => false))) {
      walked.push('PIN');
      await tapPin(PIN);
      await page.waitForTimeout(4000);
      await shot(`step-${step}-pin`);
      continue;
    }

    const form = await renderedForm();
    const label = `${screen?.formKey || screen?.type || '?'}[${(form?.fields || []).map((f) => f.code).join(',') || '—'}]`;
    walked.push(label);
    await shot(`step-${step}`);

    if (!form || !form.fields.length) {
      // Peut-être DISPLAY_MESSAGE / récap avec CTA seul
      const cta = page.locator('form button[type="submit"], button.gateway-cta, button.cta.on').last();
      if (await cta.isEnabled().catch(() => false)) {
        const before = screens.length;
        await cta.click();
        await page.waitForTimeout(5000);
        if (screens.length === before) break;
        continue;
      }
      break;
    }

    const shown = { ...(form.formValue || {}) };
    const hasDebitCard = (await page.locator('cm-debit-account-card, cm-funding-source').count()) > 0;
    const visibleFields = hasDebitCard
      ? form.fields.filter(
          (f) => !['sourceAccount', 'msisdn', 'phoneNumber', 'sourceRail'].includes(f.code)
        )
      : form.fields;
    const controls = await page.locator('form ion-input, form ion-select, form ion-checkbox').all();

    for (const [i, field] of visibleFields.entries()) {
      const el = controls[i];
      if (!el) continue;
      const existing = shown[field.code];
      if (existing !== undefined && existing !== null && String(existing) !== '') continue;
      const tag = await el.evaluate((n) => n.tagName.toLowerCase());
      if (tag === 'ion-checkbox') {
        await el.click();
        continue;
      }
      const v = valueFor(field);
      if (!v) continue;
      if (tag === 'ion-input') await el.locator('input').fill(v);
      else if (tag === 'ion-select') {
        await el.evaluate((n, val) => {
          n.value = val;
          n.dispatchEvent(new CustomEvent('ionChange', { detail: { value: val }, bubbles: true }));
        }, v);
      }
    }
    await page.waitForTimeout(400);

    const submit = page.locator('form button[type="submit"], button.gateway-cta').last();
    if (!(await submit.isEnabled().catch(() => false))) {
      walked.push(`BLOCKED:${label}`);
      break;
    }
    const before = screens.length;
    await submit.click();
    await page.waitForTimeout(5500);
    if (screens.length === before) {
      // Peut-être passage PIN local sans nouvel écran gateway
      if ((await pinPad.count()) > 0) continue;
      walked.push(`NO_NEXT:${label}`);
      break;
    }
  }

  return { walked, terminal, lastScreen: screens[screens.length - 1] || null };
}

console.log('\n== 1. Enrôlement awa ==');
await enroll();
await shot('01-home');
check('home atteinte', /\/tabs\/home/.test(page.url()), page.url());

console.log('\n== 2. Ouverture retrait ==');
await openCashOut();
await shot('02-intro');
const introText = await page.locator('body').innerText();
check(
  'écran intro retrait',
  /Où retirer|GAB|Agent|Agence|Continuer|Retrait/i.test(introText),
  introText.slice(0, 120).replace(/\n+/g, ' ')
);

const channelOk = (await selectChannel('Agent')) || (await selectChannel('GAB'));
check('canal sélectionné', channelOk, '');
await shot('03-channel');

await page.locator('button.cta').click();
await page.waitForTimeout(7000);
await shot('04-started');

check(
  'POST /gateway/products/CASH_OUT',
  startUrls.some((u) => u.includes('/products/CASH_OUT') || u.includes('/cash-out')),
  startUrls.map((u) => u.replace('http://127.0.0.1:8080/api/v1', '')).join(' | ') || 'aucun'
);

const cashStart = starts.find((s) => s.withdrawalChannel || s.provider);
check(
  'corps start mobile (provider + withdrawalChannel)',
  !!(cashStart?.provider && cashStart?.withdrawalChannel),
  JSON.stringify(cashStart ?? starts[0] ?? {})
);
check('canal MOBILE', cashStart?.channel === 'MOBILE' || cashStart?.accessChannel === 'MOBILE', '');

console.log('\n== 3. Parcours gateway ==');
const run = await walkJourney(12);
console.log(`  écrans : ${run.walked.join(' -> ')}`);
await shot('05-final');
await writeFile(`${SHOTS}/screens.json`, JSON.stringify(screens, null, 2));
await writeFile(`${SHOTS}/starts.json`, JSON.stringify(starts, null, 2));
await writeFile(`${SHOTS}/actions.json`, JSON.stringify(actions, null, 2));

check('au moins un écran gateway reçu', screens.length >= 1, `n=${screens.length}`);
check(
  'parcours avancé (formulaire ou terminal)',
  run.walked.length >= 1 && !String(run.walked[0]).startsWith('BLOCKED'),
  run.walked.join(' -> ')
);

const lastType = String(run.lastScreen?.type || '').toUpperCase();
const paymentId = run.lastScreen?.meta?.paymentId || run.lastScreen?.paymentId;
check('paymentId présent', !!paymentId, String(paymentId || ''));

if (run.terminal) {
  check(`terminé ${run.terminal}`, run.terminal === 'SUCCESS', lastType);
} else {
  check(
    'arrivé au-delà du start (étape métier)',
    run.walked.length >= 2 || ['FORM', 'ENTER_OTP', 'WAIT', 'DISPLAY_MESSAGE', 'PIN'].includes(lastType),
    `last=${lastType} walked=${run.walked.length}`
  );
}

console.log('\n== 4. Santé ==');
for (const r of gatewayRejections) {
  console.log(`  refus ${r.status} ${r.url}\n    envoyé  : ${r.sent}\n    réponse : ${r.received}`);
}
const expectedNoise = /\/mobile\/config|assets\/icon\.png|favicon|DevTools|sourcemap/i;
const unexpected = [...new Set(httpErrors)].filter((e) => !expectedNoise.test(e));
check('pas d’erreur gateway inattendue', unexpected.filter((e) => e.includes('/gateway/')).length === 0, unexpected.join(' | '));
const runtimeErrors = consoleErrors.filter((e) => !/Failed to load resource|favicon|DevTools|sourcemap/i.test(e));
check('pas d’erreur console critique', runtimeErrors.length === 0, runtimeErrors.slice(0, 2).join(' | '));

const failed = results.filter((r) => !r.ok);
console.log(`\n${failed.length ? 'ÉCHECS' : 'TOUT VERT'} — ${results.length - failed.length}/${results.length}`);
for (const f of failed) console.log(`  - ${f.label}${f.detail ? ` (${f.detail})` : ''}`);
console.log(`Captures : ${SHOTS}`);

await browser.close();
process.exit(failed.length ? 1 : 0);
