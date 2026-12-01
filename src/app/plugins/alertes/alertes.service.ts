import { Injectable, computed, signal } from '@angular/core';
import {
  INITIAL_NOTIFICATIONS,
  INITIAL_RULES,
  type AlertNotification,
  type AlertRule,
  type AlertType
} from './data';

/** État runtime des alertes intelligentes (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class AlertesService {
  private readonly rulesSignal = signal<AlertRule[]>(
    INITIAL_RULES.map((r) => ({ ...r }))
  );
  private readonly notificationsSignal = signal<AlertNotification[]>(
    INITIAL_NOTIFICATIONS.map((n) => ({ ...n }))
  );

  readonly rules = this.rulesSignal.asReadonly();
  readonly notifications = this.notificationsSignal.asReadonly();

  readonly enabledCount = computed(
    () => this.rulesSignal().filter((r) => r.enabled).length
  );

  readonly unreadCount = computed(
    () => this.notificationsSignal().filter((n) => !n.read).length
  );

  readonly recentNotifications = computed(() =>
    this.notificationsSignal()
      .slice()
      .sort((a, b) => b.at.localeCompare(a.at))
  );

  toggleRule(id: string): AlertRule | null {
    let updated: AlertRule | null = null;
    this.rulesSignal.update((list) =>
      list.map((r) => {
        if (r.id !== id) return r;
        updated = { ...r, enabled: !r.enabled };
        return updated;
      })
    );
    return updated;
  }

  updateThreshold(id: string, threshold: number): AlertRule | null {
    const value = Math.max(1_000, Math.round(threshold));
    let updated: AlertRule | null = null;
    this.rulesSignal.update((list) =>
      list.map((r) => {
        if (r.id !== id) return r;
        updated = { ...r, threshold: value };
        return updated;
      })
    );
    return updated;
  }

  markRead(id: string): void {
    this.notificationsSignal.update((list) =>
      list.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }

  markAllRead(): void {
    this.notificationsSignal.update((list) => list.map((n) => ({ ...n, read: true })));
  }

  ruleByType(type: AlertType): AlertRule | undefined {
    return this.rulesSignal().find((r) => r.type === type);
  }
}
