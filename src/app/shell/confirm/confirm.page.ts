import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { AuthService } from '../../core/auth/auth.service';
import { formatAmount, formatFcfa } from '../../core/coris-data/format';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

export interface ConfirmState {
  title: string;
  amount?: number;
  body: string;
  ref: string;
  fee?: number;
  account?: string;
  party?: string;
  rows?: { k: string; v: string }[];
  /** Route de retour (checkout / feature). Défaut : home ou login. */
  returnTo?: string;
}

/** Succès produit — Confirmation A (plein bleu, montant héros). */
@Component({
  standalone: true,
  imports: [IonicModule, TranslatePipe],
  template: `
    <ion-content [fullscreen]="true">
      <div class="cm-gradient pattern wrap">
        <div class="center">
          <div class="check"><ion-icon name="checkmark" /></div>
          <div class="title">{{ data.title | t }}</div>
          @if (data.amount != null && data.amount > 0) {
            <div class="hero">
              {{ formatAmt(data.amount) }} <span>FCFA</span>
            </div>
          }
          <p class="body">{{ data.body | t }}</p>
          <div class="card">
            <div class="row">
              <span class="k">{{ 'Référence' | t }}</span>
              <span class="v">{{ data.ref }}</span>
            </div>
            @if (data.fee != null) {
              <div class="row">
                <span class="k">{{ 'Frais' | t }}</span>
                <span class="v">{{ data.fee ? fcfa(data.fee) : ('Aucun' | t) }}</span>
              </div>
            }
            @if (data.account) {
              <div class="row">
                <span class="k">{{ 'Compte débité' | t }}</span>
                <span class="v">{{ data.account | t }}</span>
              </div>
            }
            @for (r of data.rows || []; track r.k) {
              <div class="row">
                <span class="k">{{ r.k | t }}</span>
                <span class="v">{{ r.v | t }}</span>
              </div>
            }
            <div class="row last">
              <span class="k strong">{{ 'Statut' | t }}</span>
              <span class="v accent">{{ 'Validée' | t }}</span>
            </div>
          </div>
        </div>
        <div class="actions">
          <button type="button" class="solid" (click)="done()">{{ 'Terminé' | t }}</button>
          <button type="button" class="outline" (click)="done()">
            <ion-icon name="share-outline" />
            {{ 'Partager le reçu' | t }}
          </button>
        </div>
      </div>
    </ion-content>
  `,
  styles: `
    .wrap {
      min-height: 100%;
      padding: calc(3.5rem + env(safe-area-inset-top)) 1.5rem calc(2rem + env(safe-area-inset-bottom));
      display: flex; flex-direction: column;
    }
    .center {
      flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 0.85rem; text-align: center;
    }
    .check {
      width: 74px; height: 74px; border-radius: 50%;
      background: rgba(255,255,255,0.16); border: 1.5px solid rgba(255,255,255,0.34);
      display: grid; place-items: center; font-size: 2.4rem; color: var(--cm-accent);
    }
    .title { font-size: 0.95rem; font-weight: 700; color: rgba(255,255,255,0.72); }
    .hero {
      font-size: 2.75rem; font-weight: 800; letter-spacing: -0.04em; line-height: 1; color: #fff;
    }
    .hero span { font-size: 1.2rem; opacity: 0.7; font-weight: 700; }
    .body {
      margin: 0; max-width: 280px; font-size: 0.9rem; font-weight: 600;
      line-height: 1.5; color: rgba(255,255,255,0.8);
    }
    .card {
      width: 100%; margin-top: 0.5rem; border-radius: 20px;
      background: rgba(255,255,255,0.1); padding: 0.35rem 1rem 0.85rem; text-align: left;
    }
    .row {
      display: flex; justify-content: space-between; gap: 0.9rem;
      padding: 0.7rem 0; border-bottom: 1px solid rgba(255,255,255,0.12);
    }
    .row.last { border-bottom: 0; padding-top: 0.75rem; }
    .k { font-size: 0.82rem; font-weight: 600; color: rgba(255,255,255,0.66); }
    .k.strong { font-weight: 800; color: #fff; }
    .v { font-size: 0.88rem; font-weight: 700; color: #fff; text-align: right; }
    .v.accent { color: var(--cm-accent); font-weight: 800; }
    .actions { display: flex; flex-direction: column; gap: 0.55rem; }
    .solid {
      height: 56px; border: 0; border-radius: 16px; background: var(--cm-accent);
      color: var(--cm-on-accent); font-size: 1.05rem; font-weight: 800;
    }
    .outline {
      height: 50px; border-radius: 16px; border: 1.5px solid rgba(255,255,255,0.26);
      background: transparent; color: #fff; font-size: 0.9rem; font-weight: 700;
      display: flex; align-items: center; justify-content: center; gap: 0.45rem;
    }
  `
})
export class ConfirmPage {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  readonly data: ConfirmState;

  constructor() {
    const nav = this.router.getCurrentNavigation();
    const state = (nav?.extras?.state ?? history.state ?? {}) as Partial<ConfirmState> & {
      amount?: number | string;
    };
    const amount =
      typeof state.amount === 'string' ? Number(state.amount) || undefined : state.amount;
    this.data = {
      title: state.title ?? 'Opération réussie',
      body: state.body ?? 'Votre demande a bien été enregistrée.',
      ref: state.ref ?? 'CM' + Math.floor(100000 + Math.random() * 899999),
      amount,
      fee: state.fee,
      account: state.account,
      party: state.party ?? 'Ibrahim Sawadogo',
      rows: state.rows ?? [],
      returnTo: state.returnTo
    };
  }

  formatAmt(n: number): string {
    return formatAmount(n);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  done(): void {
    const fallback = this.auth.isAuthenticated() ? '/tabs/home' : '/login';
    void this.router.navigateByUrl(this.data.returnTo || fallback);
  }
}
