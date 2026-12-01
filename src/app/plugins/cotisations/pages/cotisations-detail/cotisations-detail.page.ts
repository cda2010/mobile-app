import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { PERIOD_LABELS } from '../../data';
import { CotisationsService } from '../../cotisations.service';

/** Détail d’une association — règlement de cotisation. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './cotisations-detail.page.html',
  styleUrls: ['./cotisations-detail.page.scss']
})
export class CotisationsDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(CotisationsService);

  readonly association = computed(() => this.store.selected());

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  periodLabel(): string {
    const a = this.association();
    return a ? PERIOD_LABELS[a.period] : '';
  }

  statusLabel(): string {
    const a = this.association();
    return a ? this.i18n.t(`cotisations.status.${a.myStatus}`) : '';
  }

  async payDues(): Promise<void> {
    const a = this.association();
    if (!a || a.myStatus === 'PAID') return;
    const updated = this.store.payDues(a.id);
    if (!updated) return;
    const t = await this.toast.create({
      message: this.i18n.t('cotisations.payOk', { name: updated.name }),
      duration: 2600,
      color: 'dark'
    });
    await t.present();
  }
}
