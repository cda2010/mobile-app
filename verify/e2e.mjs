/* Test end-to-end jetable : pilote l'app dans Chrome contre le vrai payment-2.
   Vérifie ce que les assertions unitaires ne peuvent pas voir — le rendu réel,
   la résolution du produit depuis le catalogue, et le fait que le compte choisi
   à l'accueil pilote le rail et le préremplissage du transfert.

   Les formulaires sont remplis à partir de la description que payment-2 renvoie
   (codes, types, bornes, motifs), pas de sélecteurs devinés : c'est aussi une
   façon de vérifier que le parcours reste bien piloté par le backend. */
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const APP = 'http://127.0.0.1:4205';
const SHOTS = '/tmp/shots';

/** Ce que les comptes statiques du client doivent produire, par rail. */
const WALLET = { rail: 'CORIS_MONEY', sourceAccount: '0011000003090', msisdn: '22670123456' };
const BANK = { rail: 'CORIS_BANK', sourceAccount: '00047324101', accountName: 'Aminata Traoré' };

const results = [];
const consoleErrors = [];
const failedRequests = [];
const httpErrors = [];
const gatewayRejections = [];
let apiCalls = [];
/** Cumul de toute la session : `apiCalls` est remis à zéro à chaque parcours. */
const allApiCalls = [];
let screens = [];
let starts = [];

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
page.on('requestfailed', (r) => {
  failedRequests.push(`${r.method()} ${r.url()} — ${r.failure()?.errorText}`);
});
page.on('request', (r) => {
  const u = r.url();
  if (!u.includes('127.0.0.1:8080')) return;
  const call = `${r.method()} ${u.replace('http://127.0.0.1:8080/api/v1', '')}`;
  apiCalls.push(call);
  allApiCalls.push(call);
  if (r.method() === 'POST' && u.includes('/gateway/products/')) {
    try {
      starts.push(JSON.parse(r.postData() || '{}'));
    } catch {
      /* corps non JSON : sans intérêt ici */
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
        received: await r.text().catch(() => '')
      });
    }
  }
  if (!u.includes('127.0.0.1:8080') || !u.includes('/gateway/')) return;
  try {
    const body = await r.json();
    const screen = body?.screen ?? body;
    if (screen && (screen.type || screen.fields)) screens.push(screen);
  } catch {
    /* réponse non JSON : sans intérêt ici */
  }
});

/** Champs réellement rendus : le backend décrit aussi des champs cachés. */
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

/** Valeur plausible pour un champ décrit par le backend. */
function valueFor(field) {
  const code = field.code.toLowerCase();
  if (field.type === 'SELECT') return String(field.options?.[0]?.value ?? '');
  if (field.type === 'MONEY' || field.type === 'NUMBER') {
    const min = field.min || 1000;
    const max = field.max || min * 10;
    return String(Math.min(Math.max(min, 5000), max));
  }
  if (field.type === 'PHONE' || code.includes('phone') || code.includes('msisdn')) return '22676543210';
  if (code.includes('account') && code.includes('name')) return 'BENEFICIAIRE TEST';
  if (code.includes('account')) return '0011000003091';
  if (code.includes('name')) return 'BENEFICIAIRE TEST';
  if (code.includes('reference')) return `E2E-${Date.now()}`;
  return 'TEST';
}

/**
 * Ouvre le transfert et avance jusqu'à l'étape du compte émetteur, en
 * remplissant ce que le backend demande. Rend ce qui a été observé.
 */
async function walkToSourceStep(shotPrefix) {
  apiCalls = [];
  screens = [];
  starts = [];
  await openTransfer();
  const title = await page.locator('ion-title').first().innerText().catch(() => '');
  await page.locator('button.cta').click();
  await page.waitForTimeout(6000);
  return { title, ...(await walkForms(shotPrefix)) };
}

/** Avance depuis l'écran courant jusqu'à l'étape du compte émetteur. */
async function walkForms(shotPrefix) {
  const walked = [];
  let sourceStep = null;
  let blocked = null;

  for (let step = 0; step < 6 && !sourceStep; step++) {
    const screen = screens[screens.length - 1];
    const form = await renderedForm();
    const label = `${screen?.formKey || screen?.type}[${form?.fields.map((f) => f.code).join(',') || '—'}]`;
    walked.push(label);
    if (!form || !form.fields.length) {
      blocked = { label, why: 'aucun formulaire rendu' };
      break;
    }

    // Valeurs telles qu'affichées, avant toute saisie : c'est là que se lit le
    // préremplissage. Les champs masqués (cm-debit-account-card) restent dans formValue.
    const shown = { ...(form.formValue || {}) };
    const hasDebitCard = (await page.locator('cm-debit-account-card').count()) > 0;
    const visibleFields = hasDebitCard
      ? form.fields.filter(
          (f) => !['sourceAccount', 'msisdn', 'phoneNumber', 'sourceRail'].includes(f.code)
        )
      : form.fields;
    const controls = await page.locator('form ion-input, form ion-select, form ion-checkbox').all();
    for (const [i, field] of visibleFields.entries()) {
      const el = controls[i];
      if (!el) continue;
      const tag = await el.evaluate((n) => n.tagName.toLowerCase());
      if (tag === 'ion-input') shown[field.code] = await el.locator('input').inputValue().catch(() => '');
      else if (tag === 'ion-checkbox') shown[field.code] = (await el.evaluate((n) => !!n.checked)) ? 'true' : '';
      else shown[field.code] = String(await el.evaluate((n) => n.value ?? ''));
    }

    if (form.fields.some((f) => f.code === 'sourceAccount' || f.code === 'sourceRail' || f.code === 'msisdn')) {
      const card = await page.locator(
        'cm-funding-source .cm-debit-card, cm-debit-account-card .cm-debit-card, .source-pill'
      ).first();
      sourceStep = {
        screen,
        fields: form.fields,
        shown,
        pillText: (await card.innerText().catch(() => '')).replace(/\n+/g, ' · ').trim(),
        pillEnabled: await card.isEnabled().catch(() => false),
        submitReady: await page
          .locator('form button[type="submit"], button.gateway-cta')
          .last()
          .isEnabled()
          .catch(() => false)
      };
      await page.screenshot({ path: `${SHOTS}/${shotPrefix}-source.png` });
      break;
    }

    for (const [i, field] of form.fields.entries()) {
      const el = controls[i];
      if (!el || shown[field.code]) continue;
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

    const submit = page.locator('form button[type="submit"]').last();
    if (!(await submit.isEnabled().catch(() => false))) {
      blocked = { label, why: `saisie refusée (${JSON.stringify(form.formValue)})` };
      break;
    }
    const before = screens.length;
    await submit.click();
    await page.waitForTimeout(5000);
    if (screens.length === before) {
      blocked = { label, why: 'le backend n’a pas renvoyé d’écran suivant' };
      break;
    }
  }

  return {
    walked,
    sourceStep,
    blocked,
    provider: starts[0]?.provider,
    destinationProvider: starts[0]?.destinationProvider
  };
}

/* Navigation interne, par les onglets et les raccourcis de l'accueil : un
   `page.goto` rechargerait l'app et effacerait le compte actif, ce qui ne
   correspond à rien de ce que fait l'utilisateur. */
async function goToTab(label) {
  await page.locator('ion-tab-button', { hasText: label }).first().click();
  await page.waitForTimeout(1800);
}

async function openTransfer() {
  await goToTab('Accueil');
  await page.locator('p2-quick-actions button', { hasText: 'Envoyer' }).first().click();
  await page.waitForTimeout(4500);
}

/** Ligne « compte à débiter » — intro transfert (cm-funding-source via cm-debit-account-card). */
async function debitRow() {
  const card = page.locator('cm-funding-source .cm-debit-card, cm-debit-account-card .cm-debit-card').first();
  await card.waitFor({ state: 'visible', timeout: 15000 });
  return (await card.innerText()).trim().replace(/\s+/g, ' ');
}

/** Sélectionne un compte dans le carrousel de l'accueil. */
async function selectAccountAtHome(index) {
  await goToTab('Accueil');
  await page.locator('p2-account-switcher .chip').nth(index).click();
  await page.waitForTimeout(700);
  return (await page.locator('.acct-pill').first().innerText()).trim();
}

console.log('\n== 1. Démarrage de l’app et page d’accueil ==');
await page.goto(APP, { waitUntil: 'networkidle' });
await page.waitForTimeout(3500);
await page.screenshot({ path: `${SHOTS}/01-home.png` });

const bodyText = await page.locator('body').innerText();
check('l’app rend quelque chose', bodyText.length > 50, `${bodyText.length} caractères`);
const acctPill = await page.locator('.acct-pill').first().innerText().catch(() => '');
check('bandeau compte alimenté par ClientAccountsService', acctPill.includes('Portefeuille'), `« ${acctPill.trim()} »`);

await page.locator('.eye').first().click().catch(() => {});
await page.waitForTimeout(400);
const balance = await page.locator('.balance').first().innerText().catch(() => '');
check('solde du wallet affiché', balance.replace(/\D/g, '').includes('248500'), `« ${balance.trim()} »`);
const metaPill = await page.locator('.meta-pill').first().innerText().catch(() => '');
check('détail dérivé du plafond mensuel', /2\s?000\s?000/.test(metaPill), `« ${metaPill.trim()} »`);

console.log('\n== 2. Le compte actif est partagé entre les écrans ==');
const chips = await page.locator('p2-account-switcher .chip').allInnerTexts().catch(() => []);
check('les 4 comptes sont proposés', chips.length === 4, chips.map((c) => c.trim().replace(/\n/g, ' ')).join(' | '));

const afterSwitch = await selectAccountAtHome(1);
check('changer de compte met à jour le bandeau', afterSwitch.includes('Compte courant'), `« ${afterSwitch} »`);
await page.screenshot({ path: `${SHOTS}/02-switch.png` });

// Le choix doit survivre à un changement d'écran : c'est tout l'intérêt d'un
// compte actif porté par le service plutôt que par chaque page.
await goToTab('Historique');
await goToTab('Accueil');
const afterNav = (await page.locator('.acct-pill').first().innerText()).trim();
check('le choix survit à la navigation', afterNav.includes('Compte courant'), `« ${afterNav} »`);

/* L'onglet transfert reste monté d'une visite à l'autre : il doit se réaligner
   sur le compte actif à chaque retour, sinon il garderait indéfiniment celui
   de sa première ouverture. */
await openTransfer();
check('compte à débiter annoncé avant de lancer le transfert', /Compte courant/.test(await debitRow()), `« ${await debitRow()} »`);
check('changement de compte proposé sur place', (await debitRow()).includes('Changer'), '');
await selectAccountAtHome(0);
await openTransfer();
check('retour sur l’onglet : le compte à débiter suit l’accueil', /Portefeuille/.test(await debitRow()), `« ${await debitRow()} »`);

console.log('\n== 3. La destination est décrite par le produit ==');
/* La section vient de `configuration.presentation` d'ACCOUNT_TRANSFER : c'est
   payment-2 qui dit quoi lister (participants du rôle DESTINATION) et comment
   l'afficher (SHORTCUT_SLIDE). Le mobile n'a plus ni la liste ni la forme. */
check(
  'présentation du produit demandée au gateway',
  allApiCalls.some((c) => c.includes('GET /gateway/products/ACCOUNT_TRANSFER/catalog')),
  ''
);
const slide = page.locator('.trf-destinations cm-shortcut-slide');
check('rendu en carrousel, comme demandé par le displayKind', (await slide.count()) === 1, '');
const cards = (await slide.locator('.fav').allInnerTexts()).map((t) => t.replace(/\n+/g, ' · ').trim());
check(
  'destinations issues du référentiel participants',
  cards.length === 4 && cards.join(' ').includes('Coris Bank'),
  cards.join(' | ')
);
check(
  'bornes de montant portées par la présentation',
  /100/.test(await page.locator('.trf-hint').first().innerText().catch(() => '')),
  (await page.locator('.trf-hint').first().innerText().catch(() => '')).trim()
);
check(
  'destination par défaut marquée dans le carrousel',
  (await slide.locator('.fav.on').first().innerText()).includes('Coris Money'),
  (await slide.locator('.fav.on').first().innerText()).replace(/\n+/g, ' · ')
);

await slide.locator('.fav', { hasText: 'Wave' }).first().click();
await page.waitForTimeout(500);
check(
  'choisir une autre destination déplace la marque',
  (await slide.locator('.fav.on').first().innerText()).includes('Wave'),
  (await slide.locator('.fav.on').first().innerText()).replace(/\n+/g, ' · ')
);
await slide.locator('.fav', { hasText: 'Coris Money' }).first().click();
await page.waitForTimeout(500);

console.log('\n== 4. Transfert avec le wallet comme compte actif ==');
const pillWallet = await selectAccountAtHome(0);
check('wallet redevenu compte actif', pillWallet.includes('Portefeuille'), `« ${pillWallet} »`);

const walletRun = await walkToSourceStep('03-wallet');
check('titre résolu depuis le catalogue payment-2', walletRun.title.includes('Transfert de compte'), `« ${walletRun.title.trim()} »`);
check(
  'appel au catalogue produit émis',
  allApiCalls.some((c) => c.includes('/admin/catalog-services/published')),
  ''
);
check('démarrage via POST /gateway/products/{code}', apiCalls.some((c) => c.includes('POST /gateway/products/ACCOUNT_TRANSFER')), '');
check('l’alias /gateway/account-transfer n’est plus appelé', !apiCalls.some((c) => c.includes('POST /gateway/account-transfer')), '');
console.log(`  écrans traversés : ${walletRun.walked.join(' -> ')}`);
check('rail émetteur envoyé au backend', walletRun.provider === WALLET.rail, `provider=${walletRun.provider}`);
check(
  'destination choisie au carrousel reprise par le paiement',
  walletRun.destinationProvider === 'CORIS_MONEY',
  `destinationProvider=${walletRun.destinationProvider}`
);

if (walletRun.sourceStep) {
  const s = walletRun.sourceStep;
  check('formulaire émetteur servi pour le rail wallet', String(s.screen?.formKey || '').endsWith('coris-money'), s.screen?.formKey || '');
  check('sourceAccount prérempli avec le wallet', s.shown['sourceAccount'] === WALLET.sourceAccount, `« ${s.shown['sourceAccount']} »`);
  check('msisdn prérempli avec le wallet', s.shown['msisdn'] === WALLET.msisdn, `« ${s.shown['msisdn']} »`);
  for (const f of s.fields) {
    if (!f.pattern || !s.shown[f.code]) continue;
    check(`${f.code} respecte le motif imposé par payment-2`, new RegExp(f.pattern).test(s.shown[f.code]), `/${f.pattern}/`);
  }
  check('étape validable sans rien retaper', s.submitReady, '');
  check('pastille du compte à débiter affichée', /Portefeuille/i.test(s.pillText), `« ${s.pillText} »`);
} else {
  check('étape du compte à débiter atteinte (wallet)', false, walletRun.blocked ? `${walletRun.blocked.label} — ${walletRun.blocked.why}` : '');
}

console.log('\n== 5. Changement de compte à débiter vers un autre rail ==');
if (walletRun.sourceStep) {
  const card = page.locator(
    'cm-funding-source .cm-debit-card, cm-debit-account-card .cm-debit-card, .source-pill'
  ).first();
  check('bouton de changement de compte actif', await card.isEnabled().catch(() => false), '');
  await card.click();
  await page.waitForTimeout(700);
  // cm-funding-source ouvre une alerte radio (plus le panneau .source-picker).
  const alert = page.locator('ion-alert').first();
  const alertVisible = await alert.isVisible().catch(() => false);
  check('sélecteur de comptes ouvert', alertVisible, '');
  const alertTextOpen = (await alert.innerText().catch(() => '')).replace(/\n+/g, ' · ');
  check(
    'les comptes débitables éligibles sont proposés',
    /Portefeuille/i.test(alertTextOpen) && /Compte courant/i.test(alertTextOpen),
    `« ${alertTextOpen.slice(0, 120)} »`
  );
  await page.screenshot({ path: `${SHOTS}/04-picker.png` });

  starts = [];
  // Choisir le compte courant dans l'alerte.
  await page.locator('ion-alert button.alert-radio-button', { hasText: 'Compte courant' }).first().click().catch(async () => {
    await page.locator('ion-alert .alert-radio-label', { hasText: 'Compte courant' }).first().click();
  });
  await page.waitForTimeout(400);
  await page.locator('ion-alert button.alert-button', { hasText: 'Choisir' }).first().click();
  await page.waitForTimeout(900);
  const alertText = await page.locator('ion-alert').first().innerText().catch(() => '');
  check('relance confirmée avant de recréer le paiement', /r(e|é)part|recommenc|Continuer/i.test(alertText), `« ${alertText.replace(/\n+/g, ' ').slice(0, 90)} »`);
  await page.screenshot({ path: `${SHOTS}/04-confirm.png` });

  await page.locator('ion-alert button', { hasText: 'Continuer' }).first().click().catch(() => {});
  await page.waitForTimeout(7000);
  check('paiement recréé sur le rail du nouveau compte', starts.some((s) => s.provider === BANK.rail), `provider=${starts.map((s) => s.provider).join(',') || 'aucun'}`);

  // La saisie déjà faite doit être reportée, sinon le client retape tout.
  const carried = (await renderedForm())?.formValue ?? {};
  check('destinataire reporté sur le nouveau parcours', Object.values(carried).some((v) => !!String(v ?? '')), JSON.stringify(carried));

  const switched = await walkForms('04-switched');
  console.log(`  écrans traversés : ${switched.walked.join(' -> ')}`);
  if (switched.sourceStep) {
    const s = switched.sourceStep;
    check('formulaire émetteur servi pour le nouveau rail', String(s.screen?.formKey || '').endsWith('coris-bank'), s.screen?.formKey || '');
    check('compte bancaire prérempli après la bascule', s.shown['sourceAccount'] === BANK.sourceAccount, `« ${s.shown['sourceAccount']} »`);
    check('pastille mise à jour après la bascule', /Compte courant/i.test(s.pillText), `« ${s.pillText} »`);
  } else {
    check('étape émetteur atteinte après la bascule', false, switched.blocked ? `${switched.blocked.label} — ${switched.blocked.why}` : '');
  }
}

console.log('\n== 6. Transfert avec le compte bancaire choisi à l’accueil ==');
/* Les onglets Ionic gardent la page transfert vivante : un parcours entamé y
   reprend là où il s'est arrêté. Il faut donc une app fraîche pour créer un
   second paiement, et le compte est choisi après ce rechargement. */
await page.goto(APP, { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
const pillBank = await selectAccountAtHome(1);
check('compte courant devenu compte actif', pillBank.includes('Compte courant'), `« ${pillBank} »`);

const bankRun = await walkToSourceStep('04-bank');
check('rail émetteur suit le compte de l’accueil', bankRun.provider === BANK.rail, `provider=${bankRun.provider}`);
console.log(`  écrans traversés : ${bankRun.walked.join(' -> ')}`);

if (bankRun.sourceStep) {
  const s = bankRun.sourceStep;
  check('formulaire émetteur servi pour le rail bancaire', String(s.screen?.formKey || '').endsWith('coris-bank'), s.screen?.formKey || '');
  check('sourceAccount prérempli avec le compte bancaire', s.shown['sourceAccount'] === BANK.sourceAccount, `« ${s.shown['sourceAccount']} »`);
  check('accountName prérempli avec le titulaire', s.shown['accountName'] === BANK.accountName, `« ${s.shown['accountName']} »`);
  check('étape validable sans rien retaper', s.submitReady, '');
  check('pastille du compte à débiter affichée', /Compte courant/i.test(s.pillText), `« ${s.pillText} »`);
} else {
  check('étape du compte à débiter atteinte (banque)', false, bankRun.blocked ? `${bankRun.blocked.label} — ${bankRun.blocked.why}` : '');
}

console.log('\n== 7. Rattachement de compte : LINK servi comme plugin ==');
/* Le shell n'écrit nulle part le code `LINK` : la ligne n'apparaît dans la
   liste des comptes que parce que le plugin account-link déclare une action, et
   la route ouverte est celle de sa capability. Le parcours lui-même est décrit
   de bout en bout par le catalogue. */
await page.goto(APP, { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
apiCalls = [];
screens = [];
starts = [];

await page.locator('.acct-pill').first().click();
await page.waitForTimeout(600);
const addRow = page.locator('.add-acct');
check(
  'la liste des comptes propose l’action déclarée par le plugin',
  (await addRow.count()) === 1,
  (await addRow.allInnerTexts()).join(' | ').replace(/\n+/g, ' ').trim()
);
await addRow.first().click();
await page.waitForTimeout(5000);
check('le shell ouvre la route de la capability', page.url().endsWith('/link-account'), page.url().replace(APP, ''));
check('produit démarré par le chemin générique', apiCalls.some((c) => c.includes('POST /gateway/products/LINK')), '');
// `optionalProviderAtStart` : c'est le produit qui propose les réseaux, pas l'app.
check('aucun rail imposé par le mobile', starts[0] && starts[0].provider === undefined, JSON.stringify(starts[0] ?? {}));

const linkScreen = screens[screens.length - 1];
const linkForm = await renderedForm();
check(
  'premier écran décrit par le catalogue',
  linkScreen?.formKey === 'account-link-provider',
  linkScreen?.formKey || linkScreen?.type || ''
);
const railField = (linkForm?.fields ?? []).find((f) => f.code === 'providerRail');
const railOptions = (railField?.options ?? []).map((o) => String(o?.value ?? o?.label ?? o));
check('wallets proposés par le casting du produit', railOptions.length === 3, railOptions.join(' | '));
await page.screenshot({ path: `${SHOTS}/05-link-provider.png` });

await page.locator('form ion-select').first().evaluate((n) => {
  n.value = 'CORIS_MONEY';
  n.dispatchEvent(new CustomEvent('ionChange', { detail: { value: 'CORIS_MONEY' }, bubbles: true }));
});
await page.waitForTimeout(400);
const linkSubmit = page.locator('form button[type="submit"]').last();
check('choix du wallet accepté par le formulaire', await linkSubmit.isEnabled().catch(() => false), '');

const beforeLink = screens.length;
await linkSubmit.click();
await page.waitForTimeout(5000);
/* On s'arrête ici volontairement : l'étape suivante ferait appeler le
   fournisseur (validation du compte, OTP), qui n'est pas joignable en local. */
const captureScreen = screens[screens.length - 1];
const captureFields = ((await renderedForm())?.fields ?? []).map((f) => f.code);
check(
  'écran suivant servi par le produit',
  screens.length > beforeLink && captureScreen?.formKey === 'account-link-account',
  captureScreen?.formKey || captureScreen?.type || ''
);
check('le produit demande le numéro à rattacher', captureFields.includes('phoneNumber'), captureFields.join(','));
await page.screenshot({ path: `${SHOTS}/05-link-capture.png` });

console.log('\n== 8. Santé de l’exécution ==');
await writeFile('/tmp/screens.json', JSON.stringify(screens, null, 2));
const unique = [...new Set(httpErrors)];
if (unique.length) console.log(`  réponses HTTP en erreur :\n    ${unique.join('\n    ')}`);
for (const r of gatewayRejections) {
  console.log(`  refus gateway ${r.status} ${r.url}\n    envoyé  : ${r.sent}\n    réponse : ${r.received.slice(0, 300)}`);
}

// `/mobile/config` n'existe pas côté payment-2 : le client a un repli local, et
// les plugins ont bien été chargés, donc le repli fonctionne.
check(
  'absence de /mobile/config absorbée par le repli local',
  unique.some((e) => e.includes('/mobile/config')),
  'le shell a chargé ses plugins malgré le 404'
);
const expectedNoise = /\/mobile\/config|assets\/icon\.png|favicon|DevTools|sourcemap/i;
const unexpected = unique.filter((e) => !expectedNoise.test(e));
check('aucune autre erreur réseau', unexpected.length === 0, unexpected.join(' | '));
const runtimeErrors = consoleErrors.filter((e) => !/Failed to load resource|favicon|DevTools|sourcemap/i.test(e));
check('aucune erreur d’exécution dans la console', runtimeErrors.length === 0, runtimeErrors.slice(0, 3).join(' | '));
check('aucune requête en échec', failedRequests.length === 0, failedRequests.slice(0, 3).join(' | '));

const failed = results.filter((r) => !r.ok);
console.log(`\n${failed.length ? 'ÉCHECS' : 'TOUT VERT'} — ${results.length - failed.length}/${results.length} vérifications passées`);
for (const f of failed) console.log(`  - ${f.label}${f.detail ? ` (${f.detail})` : ''}`);

await browser.close();
