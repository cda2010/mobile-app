import {
  AfterViewChecked,
  Component,
  ElementRef,
  ViewChild,
  inject,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { FaqItem } from '../../data';
import { SupportService } from '../../support.service';

/** Chat support in-app avec FAQ rapide. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './support.page.html',
  styleUrls: ['./support.page.scss']
})
export class SupportPage implements AfterViewChecked {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(SupportService);

  @ViewChild('scrollAnchor') private scrollAnchor?: ElementRef<HTMLDivElement>;

  readonly draft = signal('');
  private shouldScroll = false;

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollAnchor?.nativeElement.scrollIntoView({ behavior: 'smooth' });
      this.shouldScroll = false;
    }
  }

  timeLabel(iso: string): string {
    try {
      return new Date(iso).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }

  async send(): Promise<void> {
    const text = this.draft().trim();
    if (!text) return;
    this.store.sendMessage(text);
    this.draft.set('');
    this.shouldScroll = true;

    const t = await this.toast.create({
      message: this.i18n.t('support.sent'),
      duration: 1500,
      color: 'dark'
    });
    await t.present();
  }

  sendFaq(item: FaqItem): void {
    this.store.sendFaq(item);
    this.shouldScroll = true;
  }
}
