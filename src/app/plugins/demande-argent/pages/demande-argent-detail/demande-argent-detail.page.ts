import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { DemandeArgentService } from '../../demande-argent.service';

/** Détail d’une demande d’argent. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './demande-argent-detail.page.html',
  styleUrls: ['./demande-argent-detail.page.scss']
})
export class DemandeArgentDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(DemandeArgentService);

  readonly request = computed(() => this.store.selected());

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  statusLabel(): string {
    const r = this.request();
    return r ? this.store.statusLabel(r.status) : '';
  }

  timeLabel(iso: string): string {
    try {
      return new Date(iso).toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }

  async cancel(): Promise<void> {
    const r = this.request();
    if (!r || r.status !== 'PENDING') {
      const t = await this.toast.create({
        message: this.i18n.t('demande.cancelFail'),
        duration: 2400,
        color: 'warning'
      });
      await t.present();
      return;
    }
    const updated = this.store.cancel(r.id);
    if (!updated) return;
    const t = await this.toast.create({
      message: this.i18n.t('demande.cancelOk', { label: updated.label }),
      duration: 2600,
      color: 'dark'
    });
    await t.present();
    void this.router.navigate(['/demande-argent']);
  }
}
