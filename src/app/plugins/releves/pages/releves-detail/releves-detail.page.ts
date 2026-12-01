import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { RelevesService } from '../../releves.service';

/** Détail d’un relevé — synthèse, mouvements, téléchargement PDF. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './releves-detail.page.html',
  styleUrls: ['./releves-detail.page.scss']
})
export class RelevesDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(RelevesService);

  readonly statement = computed(() => this.store.selected());
  readonly lines = computed(() => {
    const s = this.statement();
    return s ? this.store.linesFor(s.id) : [];
  });

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  formatPts(n: number): string {
    const sign = n > 0 ? '+' : '';
    return `${sign}${formatFcfa(Math.abs(n))}`;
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

  async downloadPdf(): Promise<void> {
    const s = this.statement();
    if (!s) return;
    const message = s.pdfReady
      ? this.i18n.t('releves.pdfDemo')
      : this.i18n.t('releves.pdfNotReady');
    const t = await this.toast.create({ message, duration: 2400, color: 'dark' });
    await t.present();
  }
}
