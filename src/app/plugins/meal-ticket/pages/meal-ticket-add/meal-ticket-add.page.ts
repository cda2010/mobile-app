import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';
import { MEAL_ISSUERS } from '../../data';
import { MealTicketsService } from '../../meal-tickets.service';

/** Ajout / liaison d’un ticket restaurant. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './meal-ticket-add.page.html',
  styleUrls: ['./meal-ticket-add.page.scss']
})
export class MealTicketAddPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly store = inject(MealTicketsService);

  readonly issuers = MEAL_ISSUERS;
  readonly label = signal('');
  readonly issuerIdx = signal(3);

  readonly issuer = computed(() => this.issuers[this.issuerIdx()] ?? this.issuers[0]);
  readonly canSubmit = computed(() => this.label().trim().length >= 2);

  submit(): void {
    if (!this.canSubmit()) return;
    const card = this.store.add({
      label: this.label(),
      issuer: this.issuer().label
    });
    const state: ConfirmState = {
      title: 'Ticket ajouté',
      body: this.i18n.t('meal.addBody', {
        label: card.label,
        last4: card.last4
      }),
      ref: 'MT' + card.last4,
      fee: 0,
      rows: [
        { k: 'Nom du ticket', v: card.label },
        { k: 'Émetteur', v: card.issuer }
      ]
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
