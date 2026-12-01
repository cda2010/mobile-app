import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import {
  ALERT_TYPE_ICONS,
  ALERT_TYPE_LABELS,
  THRESHOLD_AMOUNTS,
  type AlertRule,
  type AlertType
} from '../../data';
import { AlertesService } from '../../alertes.service';

/** Alertes — règles et notifications récentes. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './alertes.page.html',
  styleUrls: ['./alertes.page.scss']
})
export class AlertesPage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(AlertesService);

  readonly thresholds = THRESHOLD_AMOUNTS;
  readonly editingRuleId = signal<string | null>(null);

  readonly rulesOnLabel = computed(() => {
    const n = this.store.enabledCount();
    return this.i18n.t(n > 1 ? 'alertes.rulesOn' : 'alertes.rulesOnOne', { count: n });
  });

  readonly notifLabel = computed(() => {
    const n = this.store.recentNotifications().length;
    return this.i18n.t(n > 1 ? 'alertes.count' : 'alertes.countOne', { count: n });
  });

  typeLabel(type: AlertType): string {
    return ALERT_TYPE_LABELS[type];
  }

  typeIcon(type: AlertType): string {
    return ALERT_TYPE_ICONS[type];
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  hasThreshold(rule: AlertRule): boolean {
    return rule.type !== 'BILL_DUE';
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

  async toggleRule(rule: AlertRule): Promise<void> {
    const updated = this.store.toggleRule(rule.id);
    if (!updated) return;
    const key = updated.enabled ? 'alertes.toggleOn' : 'alertes.toggleOff';
    const t = await this.toast.create({
      message: this.i18n.t(key, { label: this.typeLabel(updated.type) }),
      duration: 2000,
      color: 'dark'
    });
    await t.present();
  }

  startEditThreshold(rule: AlertRule): void {
    if (!this.hasThreshold(rule)) return;
    this.editingRuleId.set(this.editingRuleId() === rule.id ? null : rule.id);
  }

  async setThreshold(rule: AlertRule, amount: number): Promise<void> {
    const updated = this.store.updateThreshold(rule.id, amount);
    this.editingRuleId.set(null);
    if (!updated) return;
    const t = await this.toast.create({
      message: this.i18n.t('alertes.thresholdUpdated', {
        amount: formatFcfa(updated.threshold ?? amount)
      }),
      duration: 2200,
      color: 'dark'
    });
    await t.present();
  }

  openNotification(id: string): void {
    this.store.markRead(id);
  }
}
