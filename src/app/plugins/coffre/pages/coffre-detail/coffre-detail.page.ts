import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { DEPOSIT_AMOUNTS, GOAL_LABELS } from '../../data';
import { CoffresService } from '../../coffres.service';

/** Détail d’un coffre — lance le dépôt via le produit payment-2 `COFFRE`. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './coffre-detail.page.html',
  styleUrls: ['./coffre-detail.page.scss']
})
export class CoffreDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(CoffresService);

  readonly amounts = DEPOSIT_AMOUNTS;
  readonly amount = signal(DEPOSIT_AMOUNTS[1]);

  readonly coffre = computed(() => this.store.selected());
  readonly progress = computed(() => {
    const c = this.coffre();
    return c ? this.store.progress(c) : 0;
  });

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  goalLabel(): string {
    const c = this.coffre();
    return c ? GOAL_LABELS[c.goal] : '';
  }

  /** Démarre le parcours gateway (moyen de paiement + OTP), comme une facture. */
  pay(): void {
    const c = this.coffre();
    if (!c) return;
    if (c.locked) {
      void this.showToast(this.i18n.t('coffre.lockedBody'));
      return;
    }
    void this.router.navigate(['/coffre-pay'], {
      queryParams: {
        coffreId: c.id,
        coffreName: c.name,
        amount: this.amount()
      }
    });
  }

  toggleLock(): void {
    const c = this.coffre();
    if (!c) return;
    const updated = this.store.toggleLock(c.id);
    if (!updated) return;
    void this.showToast(
      this.i18n.t(updated.locked ? 'coffre.lockedBody' : 'coffre.unlockedBody')
    );
  }

  private async showToast(message: string): Promise<void> {
    const t = await this.toast.create({
      message: this.i18n.t(message),
      duration: 2600,
      color: 'dark'
    });
    await t.present();
  }
}
