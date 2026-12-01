import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { STATUS_LABELS, TYPE_LABELS } from '../../data';
import { CardsService } from '../../cards.service';

/** Détail carte — gel, renouvellement, type. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './multi-cartes-detail.page.html',
  styleUrls: ['./multi-cartes-detail.page.scss']
})
export class MultiCartesDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(CardsService);

  readonly card = computed(() => this.store.selected());

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  typeLabel(): string {
    const c = this.card();
    return c ? TYPE_LABELS[c.type] : '';
  }

  statusLabel(): string {
    const c = this.card();
    return c ? STATUS_LABELS[c.status] : '';
  }

  masked(): string {
    const c = this.card();
    return c ? `•••• •••• •••• ${c.last4}` : '';
  }

  isFrozen(): boolean {
    return this.card()?.status === 'FROZEN';
  }

  isExpired(): boolean {
    return this.card()?.status === 'EXPIRED';
  }

  async toggleFreeze(checked: boolean): Promise<void> {
    const c = this.card();
    if (!c || c.status === 'EXPIRED') return;
    this.store.setStatus(c.id, checked ? 'FROZEN' : 'ACTIVE');
    const t = await this.toast.create({
      message: this.i18n.t(checked ? 'cards.freezeOn' : 'cards.freezeOff'),
      duration: 2200,
      color: 'dark'
    });
    await t.present();
  }

  async renew(): Promise<void> {
    const c = this.card();
    if (!c || !this.store.requestRenew(c.id)) return;
    const t = await this.toast.create({
      message: this.i18n.t('cards.renewOk', { label: c.label }),
      duration: 2800,
      color: 'dark'
    });
    await t.present();
  }
}
