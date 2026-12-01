import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { STATUS_LABELS, type TicketStatus } from '../../data';
import { ReclamationsService } from '../../reclamations.service';

/** Détail d’une réclamation et fil de messages. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './reclamations-detail.page.html',
  styleUrls: ['./reclamations-detail.page.scss']
})
export class ReclamationsDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(ReclamationsService);

  readonly draft = signal('');

  readonly ticket = computed(() => this.store.selected());

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  statusLabel(s: TicketStatus): string {
    return STATUS_LABELS[s];
  }

  authorLabel(author: 'client' | 'bank'): string {
    return author === 'client' ? this.i18n.t('Vous') : this.i18n.t('Banque');
  }

  formatDate(iso: string): string {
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

  async sendMessage(): Promise<void> {
    const t = this.ticket();
    if (!t) return;
    const msg = this.store.addMessage(t.id, this.draft());
    if (!msg) return;
    this.draft.set('');
    const toast = await this.toast.create({
      message: this.i18n.t('rec.messageOk'),
      duration: 2200,
      color: 'dark'
    });
    await toast.present();
  }
}
