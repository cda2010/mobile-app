import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { STATUS_LABELS, type PendingAuth } from '../../data';
import { Validation3dsService } from '../../validation-3ds.service';

/** Liste des authentifications 3DS — détail via query ?id=. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './validation-3ds.page.html',
  styleUrls: ['./validation-3ds.page.scss']
})
export class Validation3dsPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(Validation3dsService);

  readonly detail = computed(() => this.store.selected());
  readonly showDetail = computed(() => this.detail() != null);

  readonly pendingLabel = computed(() => {
    const n = this.store.pendingCount();
    return this.i18n.t(n > 1 ? '3ds.pendingCount' : '3ds.pendingCountOne', {
      count: n
    });
  });

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  statusLabel(a: PendingAuth): string {
    return STATUS_LABELS[a.status];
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

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { id },
      queryParamsHandling: 'merge'
    });
  }

  closeDetail(): void {
    this.store.select(null);
    void this.router.navigate(['/validation-3ds'], { replaceUrl: true });
  }

  async approve(id: string): Promise<void> {
    const result = this.store.approve(id);
    if (!result) return;
    await this.showToast(
      this.i18n.t('3ds.approveOk', {
        amount: formatFcfa(result.amount),
        merchant: result.merchant
      })
    );
    this.closeDetail();
  }

  async decline(id: string): Promise<void> {
    const result = this.store.decline(id);
    if (!result) return;
    await this.showToast(
      this.i18n.t('3ds.declineOk', {
        amount: formatFcfa(result.amount),
        merchant: result.merchant
      })
    );
    this.closeDetail();
  }

  private async showToast(message: string): Promise<void> {
    const t = await this.toast.create({ message, duration: 2600, color: 'dark' });
    await t.present();
  }
}
