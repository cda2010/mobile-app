import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import {
  CHANNEL_HINTS,
  CHANNEL_LABELS,
  type ChannelLimits,
  type LimitChannel
} from '../../data';
import { PlafondsCarteService } from '../../plafonds-carte.service';

const CHANNELS: LimitChannel[] = ['atm', 'pos', 'ecommerce', 'dailyTotal'];

/** Édition des plafonds carte par canal. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './plafonds-carte.page.html',
  styleUrls: ['./plafonds-carte.page.scss']
})
export class PlafondsCartePage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(PlafondsCarteService);

  readonly channels = CHANNELS;
  readonly draft = signal<ChannelLimits>({ ...this.store.limits() });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  channelLabel(ch: LimitChannel): string {
    return CHANNEL_LABELS[ch];
  }

  channelHint(ch: LimitChannel): string {
    return CHANNEL_HINTS[ch];
  }

  setChannel(ch: LimitChannel, value: number): void {
    this.draft.update((d) => ({ ...d, [ch]: value }));
  }

  async save(): Promise<void> {
    this.store.saveAll(this.draft());
    const t = await this.toast.create({
      message: this.i18n.t('limits.saved'),
      duration: 2200,
      color: 'dark'
    });
    await t.present();
  }
}
