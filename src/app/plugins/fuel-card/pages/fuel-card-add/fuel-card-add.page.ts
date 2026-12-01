import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';
import { FUEL_NETWORKS } from '../../data';
import { FuelCardsService } from '../../fuel-cards.service';

/** Ajout d’une nouvelle carte carburant. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './fuel-card-add.page.html',
  styleUrls: ['./fuel-card-add.page.scss']
})
export class FuelCardAddPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly store = inject(FuelCardsService);

  readonly networks = FUEL_NETWORKS;
  readonly label = signal('');
  readonly plate = signal('');
  readonly networkIdx = signal(0);

  readonly network = computed(
    () => this.networks[this.networkIdx()] ?? this.networks[0]
  );
  readonly canSubmit = computed(() => this.label().trim().length >= 2);

  submit(): void {
    if (!this.canSubmit()) return;
    const net = this.network();
    const card = this.store.add({
      label: this.label(),
      network: net.label,
      plate: this.plate()
    });
    const state: ConfirmState = {
      title: 'Carte ajoutée',
      body: this.i18n.t('fuel.addBody', { label: card.label }),
      ref: 'FC' + card.last4 + Math.floor(10 + Math.random() * 89),
      fee: 0,
      rows: [
        { k: 'Nom de la carte', v: card.label },
        { k: 'Réseau de stations', v: card.network },
        ...(card.plate ? [{ k: 'Plaque d’immatriculation', v: card.plate }] : [])
      ]
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
