import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { ClientAccountsService } from '../../../../core/accounts/client-accounts.service';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { PluginLauncherService } from '../../../../core/plugin/plugin-launcher.service';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';

const QR_SIZE = 21;

function isFinder(x: number, y: number): boolean {
  return (
    (x < 7 && y < 7) ||
    (x >= 14 && y < 7) ||
    (x < 7 && y >= 14)
  );
}

function seeded(x: number, y: number): boolean {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n) > 0.52;
}

function buildQrCells(): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let y = 0; y < QR_SIZE; y++) {
    for (let x = 0; x < QR_SIZE; x++) {
      if (isFinder(x, y)) continue;
      if (seeded(x, y)) out.push({ x, y });
    }
  }
  return out;
}

/** QR — conversion Angular de app/QrScreen.tsx */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './qr.page.html',
  styleUrls: ['./qr.page.scss']
})
export class QrPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly clientAccounts = inject(ClientAccountsService);
  private readonly launcher = inject(PluginLauncherService);

  readonly accounts = this.clientAccounts.accounts;
  readonly cells = buildQrCells();
  readonly finders: [number, number][] = [
    [0, 0],
    [14, 0],
    [0, 14]
  ];

  readonly mode = signal<'scan' | 'show'>('scan');
  readonly acctIndex = this.clientAccounts.activeIndex;
  readonly sheetOpen = signal(false);
  readonly copied = signal(false);

  readonly isScan = computed(() => this.mode() === 'scan');
  readonly acc = this.clientAccounts.active;
  readonly limitPct = computed(() => (this.isScan() ? 9 : 12));
  readonly limitLine = computed(() =>
    this.isScan()
      ? this.i18n.t('qr.limitPay', {
          used: formatFcfa(87400),
          max: formatFcfa(1000000)
        })
      : this.i18n.t('qr.limitReceive', {
          balance: formatFcfa(248500),
          max: formatFcfa(2000000)
        })
  );

  constructor() {
    const m = this.route.snapshot.queryParamMap.get('mode');
    this.mode.set(m === 'show' ? 'show' : 'scan');
    this.route.queryParamMap.subscribe((q) => {
      this.mode.set(q.get('mode') === 'show' ? 'show' : 'scan');
    });
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  /** Le compte choisi ici est celui que verront les autres écrans. */
  selectAccount(index: number): void {
    this.clientAccounts.selectByIndex(index);
  }

  onScanned(): void {
    // Pas de route en dur : le plugin transfer peut changer de chemin.
    void this.launcher.openByPlugin('transfer');
  }

  onShare(): void {
    const state: ConfirmState = {
      title: 'Lien partagé',
      body: 'Votre identifiant de paiement a été partagé. Toute somme reçue est créditée immédiatement.',
      ref: 'CM' + Math.floor(100000 + Math.random() * 899999)
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
