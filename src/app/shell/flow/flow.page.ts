import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { map } from 'rxjs/operators';
import { ClientAccountsService } from '../../core/accounts/client-accounts.service';
import { CONTACTS, computeFee, FlowRegistryService } from '../../core/money-flow';
import { formatAmount, formatFcfa } from '../../core/coris-data/format';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'];

/** Flow / Transfer — conversion Angular de app/TransferScreen.tsx */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    <ion-content [fullscreen]="true">
      <header class="cm-gradient pattern head">
        <button type="button" class="back" (click)="goBack()" [attr.aria-label]="'Retour' | t">
          <ion-icon name="arrow-back" />
        </button>
        <h1>{{ flow().title | t }}</h1>
        <p>{{ flow().sub | t }}</p>

        @if (showSource()) {
          <button type="button" class="source" (click)="cycleAcct()">
            <ion-icon [name]="acc()?.icon || 'wallet-outline'" />
            <span class="src-txt">
              <span class="kicker">{{ 'Depuis' | t }} · {{ acc()?.name || '—' | t }}</span>
            </span>
            <ion-icon name="chevron-expand-outline" class="unfold" />
          </button>
        }

        <div class="track"><div [style.width.%]="limitPct()"></div></div>
        <div class="limit">
          {{ fcfa(limit().used) }} {{ limit().verb | t }} · {{ 'plafond' | t }}
          {{ fcfa(limit().max) }}
        </div>
      </header>

      <div class="body">
        @if (flow().channelCards?.length) {
          <div class="ch-slides-wrap">
            <div
              class="ch-slides"
              #chSlides
              (scroll)="onChannelScroll(chSlides)"
            >
              @for (c of flow().channelCards!; track c.label; let i = $index) {
                <button
                  type="button"
                  class="ch-card"
                  [class.on]="channel() === i"
                  (click)="selectChannel(i, chSlides)"
                >
                  <ion-icon [name]="c.icon" />
                  <span>{{ c.label | t }}</span>
                </button>
              }
            </div>
          </div>
        } @else {
          <div class="chips">
            @for (c of flow().chips; track c; let i = $index) {
              <button type="button" class="chip" [class.on]="channel() === i" (click)="channel.set(i)">
                {{ c | t }}
              </button>
            }
          </div>
        }

        @if (flow().refLabel) {
          <div class="field-label">{{ flow().refLabel | t }}</div>
          <div class="field">
            <ion-icon [name]="flow().refIcon || 'phone-portrait-outline'" />
            <span>{{ flow().refValue | t }}</span>
          </div>
        }

        @if (flow().contacts) {
          <div class="field-label">{{ 'Bénéficiaire' | t }}</div>
          <div class="contacts">
            @for (c of contacts; track c.name; let i = $index) {
              <button type="button" class="contact" (click)="contact.set(i)">
                <span class="avatar" [class.on]="contact() === i">{{ c.ini }}</span>
                <span class="cname">{{ c.name }}</span>
              </button>
            }
          </div>
        }

        <div class="amount-block">
          <div class="amount-label">{{ flow().label | t }}</div>
          <div class="amount-row">
            <span class="amount" [class.empty]="!amt()">{{ amt() ? formatAmt(amt()) : '0' }}</span>
            <span class="unit">F</span>
          </div>
          <div class="fee-pill">
            <ion-icon name="time-outline" />
            <span>{{ feeLine() }}</span>
          </div>
        </div>

        <div class="numpad">
          @for (k of keys; track k) {
            <button type="button" class="key" (click)="onKey(k)">{{ k }}</button>
          }
        </div>

        <button
          type="button"
          class="cta"
          [class.on]="amt() > 0"
          [disabled]="amt() <= 0"
          (click)="continue()"
        >
          {{ 'Continuer' | t }}
        </button>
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
    .source {
      width: 100%; display: flex; align-items: center; gap: 0.7rem;
      padding: 0.8rem; border: 0; border-radius: 14px; background: rgba(255,255,255,0.12);
      color: #fff; text-align: left;
    }
    .source > ion-icon:first-child { font-size: 1.3rem; color: var(--cm-accent); flex-shrink: 0; }
    .src-txt { flex: 1; min-width: 0; }
    .kicker {
      display: block; font-size: 0.66rem; font-weight: 800; letter-spacing: 0.06em;
      text-transform: uppercase; color: rgba(255,255,255,0.66);
    }
    .src-txt strong { display: block; margin-top: 0.15rem; font-size: 1.05rem; font-weight: 800; }
    .unfold { font-size: 1.2rem; color: rgba(255,255,255,0.8); }
    .track {
      height: 5px; border-radius: 3px; background: rgba(255,255,255,0.2);
      overflow: hidden; margin-top: 0.9rem;
    }
    .track > div { height: 100%; background: var(--cm-accent); border-radius: 3px; }
    .limit { margin-top: 0.45rem; font-size: 0.7rem; font-weight: 600; color: rgba(255,255,255,0.76); }
    .body {
      padding: 1.15rem 1.25rem calc(1.5rem + env(safe-area-inset-bottom));
      display: flex; flex-direction: column; min-height: calc(100% - 220px);
      background: #fff;
    }
    .ch-slides-wrap { margin: 0 -1.25rem 1.1rem; }
    .ch-slides {
      display: flex; gap: 0.65rem; overflow-x: auto; scroll-snap-type: x mandatory;
      padding: 0.15rem 1.25rem 0.35rem; scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }
    .ch-slides::-webkit-scrollbar { display: none; }
    .ch-card {
      flex: none; width: min(58vw, 180px); scroll-snap-align: center;
      padding: 0.7rem 0.65rem; border-radius: 14px; border: 1.5px solid var(--cm-line);
      background: #fff; color: #3c4a54; text-align: center; font-size: 0.7rem; font-weight: 800;
      line-height: 1.2; min-height: 72px; box-shadow: 0 2px 8px rgba(6, 40, 58, 0.05);
    }
    .ch-card ion-icon { display: block; margin: 0 auto 0.35rem; font-size: 1.25rem; }
    .ch-card.on {
      background: var(--cm-blue); border-color: var(--cm-blue); color: #fff;
      box-shadow: 0 6px 16px rgba(0, 159, 227, 0.28);
    }
    .chips { display: flex; gap: 0.5rem; overflow-x: auto; margin: 0 -1.25rem 1.1rem; padding: 0 1.25rem; scrollbar-width: none; }
    .chips::-webkit-scrollbar { display: none; }
    .chip {
      flex: none; padding: 0.55rem 0.9rem; border-radius: 12px; border: 1px solid var(--cm-line);
      background: #fff; color: #3c4a54; font-size: 0.78rem; font-weight: 800; white-space: nowrap;
    }
    .chip.on { background: var(--cm-blue); border-color: var(--cm-blue); color: #fff; }
    .field-label {
      font-size: 0.72rem; font-weight: 800; letter-spacing: 0.05em;
      text-transform: uppercase; color: var(--cm-label); margin-bottom: 0.45rem;
    }
    .field {
      height: 54px; border-radius: 14px; background: var(--cm-canvas); border: 1.5px solid var(--cm-line);
      display: flex; align-items: center; gap: 0.55rem; padding: 0 0.95rem;
      font-size: 1rem; font-weight: 700; color: var(--cm-ink); margin-bottom: 1rem;
    }
    .field ion-icon { color: var(--cm-faint); font-size: 1.15rem; }
    .contacts { display: flex; gap: 0.65rem; margin-bottom: 1.1rem; }
    .contact {
      flex: 1; border: 0; background: transparent; display: flex; flex-direction: column;
      align-items: center; gap: 0.35rem; min-width: 0;
    }
    .avatar {
      width: 46px; height: 46px; border-radius: 50%; background: #fff4b8; color: #6b5a00;
      display: grid; place-items: center; font-size: 0.88rem; font-weight: 800;
      border: 2px solid transparent;
    }
    .avatar.on { border-color: var(--cm-blue); }
    .cname { font-size: 0.68rem; font-weight: 600; color: #3c4a54; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .amount-block { text-align: center; padding: 0.4rem 0; }
    .amount-label { font-size: 0.78rem; font-weight: 700; letter-spacing: 0.04em; color: var(--cm-label); }
    .amount-row { display: flex; align-items: flex-end; justify-content: center; gap: 0.35rem; margin-top: 0.5rem; }
    .amount { font-size: 3.1rem; font-weight: 800; letter-spacing: -0.04em; line-height: 1; color: var(--cm-ink); }
    .amount.empty { color: var(--cm-line); }
    .unit { font-size: 1.2rem; font-weight: 700; color: var(--cm-label); padding-bottom: 0.3rem; }
    .fee-pill {
      display: inline-flex; align-items: center; gap: 0.35rem; margin-top: 0.75rem;
      padding: 0.5rem 0.75rem; border-radius: 999px; background: var(--cm-canvas);
      font-size: 0.75rem; font-weight: 700; color: #4a5a66;
    }
    .fee-pill ion-icon { color: var(--cm-link); font-size: 1rem; }
    .numpad {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.3rem;
      margin-top: auto; padding-top: 0.9rem;
    }
    .key {
      height: 54px; border: 0; border-radius: 14px; background: transparent;
      font-size: 1.4rem; font-weight: 700; color: var(--cm-ink);
    }
    .cta {
      width: 100%; height: 56px; margin-top: 0.65rem; border: 0; border-radius: 16px;
      background: var(--cm-line); color: var(--cm-faint); font-size: 1.05rem; font-weight: 800;
    }
    .cta.on { background: var(--cm-blue); color: var(--cm-on-blue); }
  `
})
export class FlowPage {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly flowRegistry = inject(FlowRegistryService);
  private readonly clientAccounts = inject(ClientAccountsService);
  private readonly i18n = inject(I18nService);

  readonly keys = KEYS;
  readonly contacts = CONTACTS;
  readonly amount = signal('');
  readonly channel = signal(0);
  readonly contact = signal(0);
  readonly acctIndex = this.clientAccounts.activeIndex;

  private readonly idParam = toSignal(
    this.route.queryParamMap.pipe(map((q) => q.get('id') ?? 'send')),
    { initialValue: this.route.snapshot.queryParamMap.get('id') ?? 'send' }
  );

  constructor() {
    const q = this.route.snapshot.queryParamMap;
    const amount = (q.get('amount') ?? '').replace(/\D/g, '').slice(0, 8);
    if (amount) this.amount.set(amount);
    const contact = Number(q.get('contact') ?? '');
    if (Number.isFinite(contact) && contact >= 0 && contact < CONTACTS.length) {
      this.contact.set(contact);
    }
    const channel = Number(q.get('channel') ?? '');
    if (Number.isFinite(channel) && channel >= 0) this.channel.set(channel);
  }

  readonly flowId = computed(() => this.flowRegistry.resolve(this.idParam()).id);
  readonly flow = computed(() => this.flowRegistry.resolve(this.flowId()).flow);
  readonly limit = computed(() => this.flowRegistry.resolve(this.flowId()).limit);
  readonly acc = this.clientAccounts.active;
  readonly showSource = computed(() => this.flowId() !== 'request');
  readonly amt = computed(() => {
    const raw = this.amount();
    return raw ? parseInt(raw, 10) : 0;
  });
  readonly fee = computed(() => computeFee(this.flow(), this.amt()));
  readonly limitPct = computed(() => {
    const l = this.limit();
    return Math.min(100, Math.round((l.used / l.max) * 100));
  });
  readonly feeLine = computed(() => {
    const f = this.flow();
    const a = this.amt();
    const fee = this.fee();
    if (!a) return this.i18n.t(f.feeNote);
    const delay = this.i18n.t(f.delay);
    return fee
      ? `${this.i18n.t('Frais')} ${formatFcfa(fee)} · ${delay}`
      : `${this.i18n.t('Sans frais')} · ${delay}`;
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  formatAmt(n: number): string {
    return formatAmount(n);
  }

  goBack(): void {
    void this.router.navigateByUrl('/tabs/home');
  }

  cycleAcct(): void {
    const count = Math.max(1, this.clientAccounts.count);
    this.clientAccounts.selectByIndex((this.acctIndex() + 1) % count);
  }

  selectChannel(i: number, el?: HTMLElement): void {
    this.channel.set(i);
    if (!el) return;
    const card = el.children.item(i) as HTMLElement | null;
    if (!card) return;
    const left = card.offsetLeft - (el.clientWidth - card.clientWidth) / 2;
    el.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }

  onChannelScroll(el: HTMLElement): void {
    const cards = Array.from(el.children) as HTMLElement[];
    if (!cards.length) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    cards.forEach((card, i) => {
      const center = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(center - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    if (best !== this.channel()) this.channel.set(best);
  }

  onKey(k: string): void {
    if (k === '⌫') {
      this.amount.update((a) => a.slice(0, -1));
      return;
    }
    this.amount.update((a) => (a + k).slice(0, 8));
  }

  continue(): void {
    if (this.amt() <= 0) return;
    void this.router.navigate(['/pin-confirm'], {
      queryParams: {
        flow: this.flowId(),
        amount: this.amount(),
        channel: String(this.channel()),
        contact: String(this.contact())
      }
    });
  }
}
