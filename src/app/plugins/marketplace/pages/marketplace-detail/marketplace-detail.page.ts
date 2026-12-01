import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { MarketplaceService } from '../../marketplace.service';

/** Détail d’une offre — Acheter lance le checkout gateway payment-2. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './marketplace-detail.page.html',
  styleUrls: ['./marketplace-detail.page.scss']
})
export class MarketplaceDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastController);
  private readonly i18n = inject(I18nService);
  readonly store = inject(MarketplaceService);

  readonly offer = computed(() => this.store.selected());

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  async buy(): Promise<void> {
    const o = this.offer();
    if (!o) {
      const t = await this.toast.create({
        message: this.i18n.t('marketplace.buyFail'),
        duration: 2000,
        color: 'warning'
      });
      await t.present();
      return;
    }

    void this.router.navigate(['/marketplace-pay'], {
      queryParams: {
        offerId: o.id,
        offerTitle: o.title,
        merchant: o.merchant,
        offerCategory: o.category,
        amount: o.price
      }
    });
  }

  toggleFav(): void {
    const o = this.offer();
    if (o) this.store.toggleFavorite(o.id);
  }
}
