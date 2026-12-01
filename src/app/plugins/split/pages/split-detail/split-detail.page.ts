import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { SplitService } from '../../split.service';

/** Détail d’un partage de frais. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './split-detail.page.html',
  styleUrls: ['./split-detail.page.scss']
})
export class SplitDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(SplitService);

  readonly split = computed(() => this.store.selected());
  readonly progress = computed(() => {
    const s = this.split();
    return s ? this.store.progress(s) : 0;
  });

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  statusLabel(): string {
    const s = this.split();
    return s ? this.store.statusLabel(s.status) : '';
  }

  progressLabel(): string {
    const s = this.split();
    if (!s) return '';
    return this.i18n.t('split.progress', {
      paid: this.store.paidCount(s),
      total: s.participants.length,
      pct: this.store.progress(s)
    });
  }

  async togglePaid(index: number): Promise<void> {
    const s = this.split();
    if (!s) return;
    const updated = this.store.togglePaid(s.id, index);
    if (!updated) return;
    const p = updated.participants[index];
    const t = await this.toast.create({
      message: this.i18n.t('split.paidToggle', {
        name: p.name,
        state: p.paid ? this.i18n.t('Payé') : this.i18n.t('Non payé')
      }),
      duration: 2200,
      color: 'dark'
    });
    await t.present();
  }
}
