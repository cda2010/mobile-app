import { Component, computed, inject, signal } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

/** Carte — conversion Angular de app/CardScreen.tsx */
@Component({
  standalone: true,
  imports: [IonicModule, TranslatePipe],
  templateUrl: './card.page.html',
  styleUrls: ['./card.page.scss']
})
export class CardPage {
  private readonly i18n = inject(I18nService);

  readonly spent = 87400;
  readonly locked = signal(false);
  readonly nfc = signal(true);
  readonly online = signal(true);
  readonly cap = signal(300000);

  readonly txs = [
    { icon: 'bag-outline', name: 'Jumia Burkina', sub: 'En ligne · 3 sept.', amount: '−24 900 F' },
    { icon: 'cafe-outline', name: 'Café Bilbalogo', sub: 'Sans contact · 2 sept.', amount: '−3 500 F' },
    { icon: 'play-outline', name: 'Abonnement streaming', sub: 'Récurrent · 1 sept.', amount: '−5 900 F' }
  ];

  readonly usedLine = computed(() =>
    this.i18n.t('card.usedLine', {
      used: formatFcfa(this.spent),
      cap: formatFcfa(this.cap())
    })
  );

  get usedPct(): number {
    return Math.min(100, Math.round((this.spent / this.cap()) * 100));
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }
}
