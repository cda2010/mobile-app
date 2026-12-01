import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { map } from 'rxjs/operators';
import { ClientAccountsService } from '../../core/accounts/client-accounts.service';
import { CONTACTS, computeFee, FlowRegistryService } from '../../core/money-flow';
import { formatFcfa } from '../../core/coris-data/format';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'];

/** Pin confirm — conversion Angular de app/ConfirmScreen.tsx (saisie PIN) */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    <ion-content [fullscreen]="true">
      <header class="cm-gradient head">
        <button type="button" class="back" (click)="goBack()" [attr.aria-label]="'Retour' | t">
          <ion-icon name="arrow-back" />
        </button>
        <h1>{{ "Confirmez l'opération" | t }}</h1>
        <p>{{ 'Vérifiez le récapitulatif, puis validez avec votre code secret.' | t }}</p>
        <div class="total-pill">
          <div>
            <div class="kicker">{{ 'Total débité' | t }}</div>
            <div class="total">{{ fcfa(total()) }}</div>
          </div>
          <div class="from">{{ 'Depuis' | t }} {{ sourceName() | t }}</div>
        </div>
      </header>

      <div class="body">
        <div class="party">
          <span class="pi"><ion-icon [name]="partyIcon()" /></span>
          <div class="pt">
            <div class="pk">{{ partyLabel() | t }}</div>
            <strong>{{ partyName() | t }}</strong>
            <small>{{ partySub() | t }}</small>
          </div>
        </div>

        <div class="rows">
          @for (r of rows(); track r.k) {
            <div class="row">
              <span class="k">{{ r.k | t }}</span>
              <span class="v">{{ r.v | t }}</span>
            </div>
          }
          <div class="row total-row">
            <span class="k strong">{{ 'Total débité' | t }}</span>
            <span class="v accent">{{ fcfa(total()) }}</span>
          </div>
        </div>

        <div class="note">
          <ion-icon name="shield-checkmark-outline" />
          <span>{{ note() | t }}</span>
        </div>

        <div class="pin-sec">
          <div class="pin-label">{{ 'Saisissez votre code secret' | t }}</div>
          <div class="dots">
            @for (_ of [0, 1, 2, 3]; track _; let i = $index) {
              <span class="dot" [class.on]="pinLen() > i"></span>
            }
          </div>
          <button type="button" class="bio" (click)="onBiometric()">
            <ion-icon name="finger-print-outline" />
            {{ 'Valider par Face ID' | t }}
          </button>
        </div>

        <div class="numpad">
          @for (k of keys; track k) {
            <button type="button" class="key" (click)="onPinKey(k)">{{ k }}</button>
          }
        </div>
      </div>
    </ion-content>
  `,
  styles: `
    ion-content { --background: #fff; }
    .head { padding: calc(1.2rem + env(safe-area-inset-top)) 1.25rem 1.35rem; }
    .back {
      width: 40px; height: 40px; border-radius: 20px; border: 0;
      background: rgba(255,255,255,0.16); color: #fff; display: grid; place-items: center; font-size: 1.15rem;
    }
    h1 { margin: 0.85rem 0 0.25rem; font-size: 1.55rem; font-weight: 800; letter-spacing: -0.03em; color: #fff; }
    p { margin: 0 0 0.85rem; font-size: 0.78rem; font-weight: 500; color: rgba(255,255,255,0.72); line-height: 1.4; }
    .total-pill {
      display: flex; align-items: flex-end; justify-content: space-between; gap: 0.75rem;
      padding: 0.8rem; border-radius: 14px; background: rgba(255,255,255,0.12);
    }
    .kicker {
      font-size: 0.66rem; font-weight: 800; letter-spacing: 0.06em;
      text-transform: uppercase; color: rgba(255,255,255,0.66);
    }
    .total { margin-top: 0.2rem; font-size: 1.6rem; font-weight: 800; letter-spacing: -0.03em; color: #fff; }
    .from { font-size: 0.72rem; font-weight: 600; color: rgba(255,255,255,0.76); text-align: right; padding-bottom: 0.2rem; }
    .body {
      padding: 1.15rem 1.25rem calc(1.5rem + env(safe-area-inset-bottom));
      background: #fff;
    }
    .party {
      display: flex; align-items: center; gap: 0.8rem; padding: 1rem;
      border-radius: 20px; background: var(--cm-canvas);
    }
    .pi {
      width: 44px; height: 44px; border-radius: 14px; background: #fff;
      color: var(--cm-link); display: grid; place-items: center; font-size: 1.35rem; flex-shrink: 0;
    }
    .pt { flex: 1; min-width: 0; }
    .pk {
      font-size: 0.7rem; font-weight: 800; letter-spacing: 0.05em;
      text-transform: uppercase; color: var(--cm-label);
    }
    .pt strong { display: block; margin-top: 0.1rem; font-size: 0.98rem; font-weight: 800; color: var(--cm-ink); }
    .pt small { display: block; margin-top: 0.1rem; font-size: 0.75rem; font-weight: 500; color: var(--cm-faint); }
    .rows {
      margin-top: 0.75rem; border: 1px solid var(--cm-line); border-radius: 20px;
      padding: 0.35rem 1rem 1rem;
    }
    .row {
      display: flex; justify-content: space-between; gap: 1rem;
      padding: 0.75rem 0; border-bottom: 1px solid var(--cm-line-soft);
    }
    .row.total-row { border-bottom: 0; padding-top: 1rem; }
    .k { font-size: 0.85rem; font-weight: 600; color: var(--cm-faint); }
    .k.strong { font-weight: 800; color: var(--cm-ink); }
    .v { font-size: 0.9rem; font-weight: 700; color: var(--cm-ink); text-align: right; }
    .v.accent { font-size: 1.2rem; font-weight: 800; color: var(--cm-link); letter-spacing: -0.02em; }
    .note {
      display: flex; align-items: flex-start; gap: 0.55rem; margin-top: 0.75rem;
      padding: 0.8rem; border-radius: 14px; background: var(--cm-canvas);
      font-size: 0.72rem; font-weight: 500; line-height: 1.45; color: #4a5a66;
    }
    .note ion-icon { color: var(--cm-link); font-size: 1.1rem; flex-shrink: 0; margin-top: 0.05rem; }
    .pin-sec { margin-top: 1.35rem; display: flex; flex-direction: column; align-items: center; gap: 0.75rem; }
    .pin-label { font-size: 0.85rem; font-weight: 700; color: #4a5a66; }
    .dots { display: flex; gap: 0.75rem; }
    .dot {
      width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid var(--cm-line);
      background: transparent;
    }
    .dot.on { background: var(--cm-blue); border-color: var(--cm-blue); }
    .bio {
      display: inline-flex; align-items: center; gap: 0.4rem; border: 0;
      padding: 0.5rem 0.9rem; border-radius: 999px; background: var(--cm-canvas);
      color: var(--cm-link); font-size: 0.78rem; font-weight: 800;
    }
    .bio ion-icon { font-size: 1.15rem; }
    .numpad {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.3rem; margin-top: 1.25rem;
    }
    .key {
      height: 54px; border: 0; border-radius: 14px; background: transparent;
      font-size: 1.4rem; font-weight: 700; color: var(--cm-ink);
    }
  `
})
export class PinConfirmPage {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly flowRegistry = inject(FlowRegistryService);
  private readonly clientAccounts = inject(ClientAccountsService);
  private finishing = false;

  readonly keys = KEYS;
  readonly pinLen = signal(0);

  private readonly qp = toSignal(
    this.route.queryParamMap.pipe(
      map((q) => ({
        flow: q.get('flow') ?? 'send',
        amount: q.get('amount') ?? '',
        channel: parseInt(q.get('channel') ?? '0', 10) || 0,
        contact: parseInt(q.get('contact') ?? '0', 10) || 0
      }))
    ),
    {
      initialValue: {
        flow: this.route.snapshot.queryParamMap.get('flow') ?? 'send',
        amount: this.route.snapshot.queryParamMap.get('amount') ?? '',
        channel: parseInt(this.route.snapshot.queryParamMap.get('channel') ?? '0', 10) || 0,
        contact: parseInt(this.route.snapshot.queryParamMap.get('contact') ?? '0', 10) || 0
      }
    }
  );

  readonly flowId = computed(() => this.flowRegistry.resolve(this.qp().flow).id);
  readonly registration = computed(() => this.flowRegistry.resolve(this.flowId()));
  readonly flow = computed(() => this.registration().flow);
  readonly amt = computed(() => {
    const raw = this.qp().amount;
    return raw ? parseInt(raw, 10) : 0;
  });
  readonly fee = computed(() => computeFee(this.flow(), this.amt()));
  readonly total = computed(() => this.amt() + this.fee());
  /** Le compte débité est le compte actif, pas un index transporté par l'URL. */
  readonly acc = this.clientAccounts.active;
  readonly contact = computed(() => CONTACTS[this.qp().contact] ?? CONTACTS[0]);
  readonly w2bRev = computed(() => this.flowId() === 'w2b' && this.qp().channel === 1);
  /** Sens inversé banque → wallet : la source est le compte bancaire. */
  readonly bankAccount = computed(() => this.clientAccounts.firstOfKind('BANK'));
  readonly sourceName = computed(() =>
    this.w2bRev() ? this.bankAccount()?.sub || '—' : this.acc()?.name || '—'
  );

  readonly partyIcon = computed(() => {
    const f = this.flow();
    if (f.contacts) return 'person-outline';
    if (f.refLabel) return 'phone-portrait-outline';
    return f.partyIcon || 'business-outline';
  });
  readonly partyLabel = computed(() => {
    const f = this.flow();
    if (f.contacts) return 'Bénéficiaire';
    if (this.w2bRev()) return 'Compte crédité';
    return f.partyLabel || f.refLabel || 'Compte crédité';
  });
  readonly partyName = computed(() => {
    const f = this.flow();
    if (f.contacts) return this.contact().name;
    if (this.w2bRev()) return this.clientAccounts.primary()?.name || '—';
    return f.partyName || f.refValue || this.acc()?.name || '—';
  });
  readonly partySub = computed(() => {
    const f = this.flow();
    if (f.contacts) return 'Wallet Coris Money · +226 70 •• •• ••';
    return f.partySub || 'Ligne à recharger';
  });
  readonly note = computed(() =>
    this.flow().contacts
      ? 'Vérifiez le bénéficiaire : une opération validée est irrévocable. Ne communiquez jamais votre code secret.'
      : 'Vérifiez le récapitulatif avant de valider. Ne communiquez jamais votre code secret, même à un agent.'
  );

  readonly rows = computed(() => {
    const f = this.flow();
    const fee = this.fee();
    return [
      { k: 'Compte débité', v: this.sourceName() },
      { k: 'Canal', v: f.chips[this.qp().channel] ?? f.chips[0] },
      { k: 'Montant', v: formatFcfa(this.amt()) },
      { k: 'Frais', v: fee ? formatFcfa(fee) : 'Aucun' },
      { k: 'Délai', v: f.delayShort }
    ];
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  goBack(): void {
    void this.router.navigateByUrl('/tabs/home');
  }

  onPinKey(k: string): void {
    if (this.finishing) return;
    if (k === '⌫') {
      this.pinLen.update((n) => Math.max(0, n - 1));
      return;
    }
    if (k === '00') return;
    this.pinLen.update((n) => {
      const next = Math.min(4, n + 1);
      if (next === 4) this.scheduleFinish();
      return next;
    });
  }

  onBiometric(): void {
    if (this.finishing) return;
    this.pinLen.set(4);
    this.scheduleFinish();
  }

  private scheduleFinish(): void {
    if (this.finishing) return;
    this.finishing = true;
    setTimeout(() => this.finish(), 260);
  }

  private finish(): void {
    const f = this.flow();
    const amt = this.amt();
    const fee = this.fee();
    const body = this.successBody();
    void this.router.navigate(['/confirm'], {
      state: {
        title: f.okTitle,
        amount: amt,
        body,
        ref: 'CM' + Math.floor(100000 + Math.random() * 899999),
        fee,
        account: this.sourceName(),
        party: this.partyName()
      }
    });
  }

  private successBody(): string {
    const reg = this.registration();
    const ctx = {
      amount: this.amt(),
      contactName: this.contact().name,
      channel: this.qp().channel,
      w2bReversed: this.w2bRev(),
      formatFcfa
    };
    if (reg.successBody) return reg.successBody(ctx);
    return `${formatFcfa(this.amt())} — opération confirmée.`;
  }
}

