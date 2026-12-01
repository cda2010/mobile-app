import { Component, Input, computed, inject, signal } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { Payment2ApiClient } from '../../core/api/payment2-api.client';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import {
  ApprovalDetail,
  ApprovalStepView,
  candidateGroupCodes,
  humanizeRoleCode,
  stepState,
  stepStateIcon,
  stepStateLabel
} from '../models/approval.models';

/** Texte traduisible : clé i18n + jetons `{{...}}`. */
interface TranslatableText {
  key: string;
  params?: Record<string, string | number>;
}

/**
 * Suivi de validation — position d'une transaction dans son circuit d'approbation.
 * Charge `GET /approvals/by-payment/{paymentId}` à l'affichage (lecture seule).
 */
@Component({
  selector: 'p2-approval-trail',
  standalone: true,
  imports: [IonicModule, TranslatePipe],
  template: `
    @if (loading()) {
      <div class="state">
        <ion-spinner name="crescent" />
        <span>{{ 'Chargement du circuit de validation' | t }}</span>
      </div>
    } @else if (error()) {
      <div class="state err">
        <ion-icon name="alert-circle-outline" />
        <span>{{ error()! | t }}</span>
        <button type="button" class="retry" (click)="reload()">{{ 'Réessayer' | t }}</button>
      </div>
    } @else if (detail()) {
      @let d = detail()!;
      <div class="progress">
        <strong class="progress-head">{{ headline().key | t: headline().params }}</strong>
        <div class="track" [attr.aria-label]="headline().key | t: headline().params">
          @for (s of d.steps; track s.id) {
            <span class="seg" [class]="state(s)"></span>
          }
        </div>
        <p class="hint">{{ hint().key | t: hint().params }}</p>
      </div>

      @if (d.rejectionComment) {
        <div class="reject">
          <ion-icon name="close-circle-outline" />
          <span>{{ d.rejectionComment }}</span>
        </div>
      }

      <div class="steps">
        @for (s of d.steps; track s.id; let last = $last) {
          <div class="step" [class.last]="last" [class]="state(s)">
            <div class="rail">
              <span class="dot"><ion-icon [name]="icon(s)" /></span>
              @if (!last) {
                <span class="line"></span>
              }
            </div>
            <div class="content">
              <div class="line-1">
                <strong>{{ 'Niveau' | t }} {{ s.levelNumber }}</strong>
                <span class="tag">{{ label(s) | t }}</span>
              </div>
              <small class="count">
                {{ s.collectedApprovals }} / {{ s.requiredApprovals }} {{ 'validation(s)' | t }}
              </small>
              @if (groups(s).length) {
                <small class="groups">
                  {{ 'Valideurs' | t }} : {{ groups(s).join(', ') }}
                </small>
              }
              @for (dec of s.decisions; track dec.id) {
                <div class="decision" [class.no]="isReject(dec.outcome)">
                  <ion-icon [name]="isReject(dec.outcome) ? 'close-outline' : 'checkmark-outline'" />
                  <span class="who">{{ dec.approverId || ('Valideur' | t) }}</span>
                  @if (dec.approverRole) {
                    <span class="role">{{ roleLabel(dec.approverRole) }}</span>
                  }
                  @if (dec.decidedAt) {
                    <span class="at">{{ when(dec.decidedAt) }}</span>
                  }
                  @if (dec.comment) {
                    <em class="cmt">« {{ dec.comment }} »</em>
                  }
                </div>
              }
            </div>
          </div>
        }
      </div>
    } @else {
      <div class="state">
        <ion-icon name="information-circle-outline" />
        <span>{{ 'Aucun circuit de validation pour cette opération' | t }}</span>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .state {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.55rem;
        padding: 1.75rem 1rem;
        text-align: center;
        color: var(--cm-label);
        font-size: 0.85rem;
        font-weight: 600;
      }
      .state ion-icon {
        font-size: 1.6rem;
        color: var(--cm-dim);
      }
      .state.err ion-icon {
        color: var(--cm-debit);
      }
      .retry {
        margin-top: 0.35rem;
        padding: 0.45rem 1.1rem;
        border: 1.5px solid var(--cm-line);
        border-radius: 12px;
        background: #fff;
        color: var(--cm-ink);
        font-size: 0.8rem;
        font-weight: 800;
      }

      .progress {
        border-radius: 18px;
        background: var(--cm-canvas);
        padding: 0.85rem 1rem 0.9rem;
        margin-bottom: 1rem;
      }
      .progress-head {
        display: block;
        font-size: 0.95rem;
        font-weight: 800;
        color: var(--cm-ink);
        letter-spacing: -0.02em;
      }
      /* Un segment par niveau — lisible même quand aucun niveau n'est clos. */
      .track {
        margin-top: 0.55rem;
        display: flex;
        gap: 0.3rem;
      }
      .seg {
        flex: 1;
        height: 6px;
        border-radius: 999px;
        background: #dbe8f1;
        transition: background 0.28s var(--cm-ease);
      }
      .seg.done {
        background: var(--cm-mint);
      }
      .seg.current {
        background: #e39a3d;
      }
      .seg.rejected {
        background: var(--cm-debit);
      }
      .hint {
        margin: 0.55rem 0 0;
        font-size: 0.78rem;
        font-weight: 500;
        line-height: 1.4;
        color: var(--cm-label);
      }

      .reject {
        display: flex;
        align-items: flex-start;
        gap: 0.5rem;
        padding: 0.7rem 0.85rem;
        border-radius: 14px;
        background: #fdeee9;
        color: var(--cm-debit);
        font-size: 0.81rem;
        font-weight: 600;
        line-height: 1.4;
        margin-bottom: 1rem;
      }
      .reject ion-icon {
        font-size: 1.1rem;
        flex: none;
        margin-top: 0.05rem;
      }

      .step {
        display: flex;
        gap: 0.75rem;
      }
      .rail {
        display: flex;
        flex-direction: column;
        align-items: center;
        flex: none;
        width: 28px;
      }
      .dot {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        font-size: 0.95rem;
        background: var(--cm-canvas);
        color: var(--cm-dim);
        border: 1.5px solid var(--cm-line);
      }
      .line {
        flex: 1;
        width: 2px;
        min-height: 1.15rem;
        background: var(--cm-line);
      }
      .content {
        flex: 1;
        min-width: 0;
        padding-bottom: 1.05rem;
      }
      .step.last .content {
        padding-bottom: 0;
      }
      .line-1 {
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }
      .line-1 strong {
        font-size: 0.88rem;
        font-weight: 800;
        color: var(--cm-ink);
      }
      .tag {
        padding: 0.18rem 0.55rem;
        border-radius: 999px;
        font-size: 0.68rem;
        font-weight: 800;
        background: var(--cm-canvas);
        color: var(--cm-label);
      }
      .count,
      .groups {
        display: block;
        margin-top: 0.2rem;
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--cm-faint);
      }
      .groups {
        font-weight: 500;
      }

      .decision {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.35rem;
        margin-top: 0.45rem;
        font-size: 0.76rem;
        font-weight: 600;
        color: var(--cm-mint);
      }
      .decision.no {
        color: var(--cm-debit);
      }
      .decision ion-icon {
        font-size: 0.95rem;
      }
      .decision .who {
        color: var(--cm-ink);
        font-weight: 700;
      }
      .decision .role {
        padding: 0.12rem 0.4rem;
        border-radius: 6px;
        background: var(--cm-canvas);
        color: var(--cm-label);
        font-size: 0.68rem;
        font-weight: 700;
      }
      .decision .at {
        color: var(--cm-faint);
        font-weight: 500;
      }
      .decision .cmt {
        flex-basis: 100%;
        color: var(--cm-label);
        font-weight: 500;
        font-style: italic;
        line-height: 1.35;
      }

      /* États du niveau */
      .step.done .dot {
        background: var(--cm-mint-soft);
        color: var(--cm-mint);
        border-color: var(--cm-mint-soft);
      }
      .step.done .tag {
        background: var(--cm-mint-soft);
        color: var(--cm-mint);
      }
      .step.current .dot {
        background: #fff3e2;
        color: #c45c00;
        border-color: #f3d8b4;
      }
      .step.current .tag {
        background: #fff3e2;
        color: #c45c00;
      }
      .step.current .line-1 strong {
        color: #c45c00;
      }
      .step.rejected .dot {
        background: #fdeee9;
        color: var(--cm-debit);
        border-color: #f6d8ce;
      }
      .step.rejected .tag {
        background: #fdeee9;
        color: var(--cm-debit);
      }
      .step.upcoming .dot,
      .step.skipped .dot {
        color: var(--cm-dim);
      }
      .step.skipped .content {
        opacity: 0.6;
      }
    `
  ]
})
export class P2ApprovalTrailComponent {
  private readonly api = inject(Payment2ApiClient);
  private readonly i18n = inject(I18nService);

  /** Identifiant paiement gateway (`CorisTx.ref` / `paymentId`). */
  @Input({ required: true })
  set paymentId(value: string) {
    this.currentId.set(value || '');
    this.reload();
  }

  private readonly currentId = signal('');

  readonly detail = signal<ApprovalDetail | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  /**
   * « Niveau 2 sur 3 » — ou l'état final quand le circuit est clos.
   * Clé + params séparés pour rester traduisible via `| t`.
   */
  readonly headline = computed((): TranslatableText => {
    const d = this.detail();
    if (!d) return { key: '' };
    switch ((d.status || '').toUpperCase()) {
      case 'APPROVED':
        return { key: 'Validation terminée' };
      case 'REJECTED':
        return { key: 'Validation refusée' };
      case 'CANCELLED':
        return { key: 'Validation annulée' };
      case 'INVALIDATED':
        return { key: 'Validation invalidée' };
      default:
        return {
          key: 'Niveau {{level}} sur {{total}}',
          params: { level: d.currentLevel ?? 1, total: d.totalLevels }
        };
    }
  });

  /** Qui doit agir maintenant. */
  readonly hint = computed((): TranslatableText => {
    const d = this.detail();
    if (!d) return { key: '' };
    const step = d.steps.find((s) => stepState(s, d.currentLevel) === 'current');
    if (!step) return { key: 'Aucune action de validation en attente.' };
    const groups = this.groups(step);
    const remaining = Math.max(0, step.requiredApprovals - step.collectedApprovals);
    if (!groups.length) {
      return {
        key: 'En attente de {{count}} validation(s) par un valideur habilité.',
        params: { count: remaining }
      };
    }
    return {
      key: 'En attente de {{count}} validation(s) par {{who}}.',
      params: { count: remaining, who: groups.join(', ') }
    };
  });

  reload(): void {
    const id = this.currentId();
    if (!id) {
      this.detail.set(null);
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.api.getApprovalDetail(id).subscribe({
      next: (d) => {
        this.detail.set(d);
        this.loading.set(false);
      },
      // `err.message` d'Angular expose l'URL interne — on n'affiche que le
      // message métier du backend, sinon un libellé traduisible.
      error: (err: { error?: { message?: string } }) => {
        this.loading.set(false);
        this.detail.set(null);
        this.error.set(err?.error?.message || 'Impossible de charger le circuit de validation');
      }
    });
  }

  state(step: ApprovalStepView): string {
    return stepState(step, this.detail()?.currentLevel);
  }

  label(step: ApprovalStepView): string {
    return stepStateLabel(stepState(step, this.detail()?.currentLevel));
  }

  icon(step: ApprovalStepView): string {
    return stepStateIcon(stepState(step, this.detail()?.currentLevel));
  }

  groups(step: ApprovalStepView): string[] {
    return candidateGroupCodes(step.candidateGroups).map((c) => this.roleLabel(c));
  }

  /** Code rôle traduit, ou rendu lisible faute de traduction. */
  roleLabel(code?: string | null): string {
    if (!code) return '';
    const translated = this.i18n.t(code);
    return translated === code ? humanizeRoleCode(code) : translated;
  }

  isReject(outcome?: string | null): boolean {
    return (outcome || '').toUpperCase() === 'REJECT';
  }

  when(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
