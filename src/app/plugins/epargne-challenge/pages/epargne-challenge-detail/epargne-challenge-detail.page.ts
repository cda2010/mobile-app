import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { DEPOSIT_AMOUNTS } from '../../data';
import { ChallengesService } from '../../challenges.service';

/** Détail d’un défi — versements et progression. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './epargne-challenge-detail.page.html',
  styleUrls: ['./epargne-challenge-detail.page.scss']
})
export class EpargneChallengeDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(ChallengesService);

  readonly amounts = DEPOSIT_AMOUNTS;
  readonly amount = signal(DEPOSIT_AMOUNTS[2]);

  readonly challenge = computed(() => this.store.selected());
  readonly progress = computed(() => {
    const c = this.challenge();
    return c ? this.store.progress(c) : 0;
  });
  readonly history = computed(() => {
    const c = this.challenge();
    return c ? this.store.depositsFor(c.id) : [];
  });

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  daysLabel(): string {
    const c = this.challenge();
    if (!c) return '';
    if (c.status === 'DONE') return this.i18n.t('Terminé');
    if (c.daysLeft <= 0) return this.i18n.t('challenge.expired');
    return this.i18n.t(
      c.daysLeft > 1 ? 'challenge.daysLeft' : 'challenge.daysLeftOne',
      { count: c.daysLeft }
    );
  }

  timeLabel(iso: string): string {
    try {
      return new Date(iso).toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }

  async addDeposit(): Promise<void> {
    const c = this.challenge();
    if (!c || c.status !== 'ACTIVE') return;
    const result = this.store.addDeposit(c.id, this.amount());
    if (!result) return;

    const message = result.completed
      ? this.i18n.t('challenge.completedBody', { title: result.challenge.title })
      : this.i18n.t('challenge.depositBody', {
          amount: formatFcfa(result.deposit.amount),
          title: result.challenge.title,
          pct: this.store.progress(result.challenge)
        });

    const t = await this.toast.create({
      message,
      duration: 2800,
      color: result.completed ? 'success' : 'dark'
    });
    await t.present();
  }
}
