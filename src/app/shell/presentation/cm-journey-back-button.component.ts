import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { GatewayScreenDriverService } from '../../core/journey/gateway-screen-driver.service';

/**
 * Remplace `ion-back-button` sur les parcours paiement :
 * 1. pile gateway → écran précédent
 * 2. sinon parcours démarré → `abandon` (intro / catalogue)
 * 3. sinon → quitte la route (`defaultHref`)
 */
@Component({
  selector: 'cm-journey-back-button',
  standalone: true,
  imports: [IonicModule],
  template: `
    <ion-button fill="clear" class="cm-journey-back" aria-label="Retour" (click)="onClick()">
      <ion-icon slot="icon-only" name="chevron-back-outline" />
    </ion-button>
  `,
  styles: `
    :host { display: contents; }
    .cm-journey-back {
      margin: 0;
      --padding-start: 4px;
      --padding-end: 4px;
      color: var(--ion-text-color, inherit);
    }
  `
})
export class CmJourneyBackButtonComponent {
  private readonly driver = inject(GatewayScreenDriverService);
  private readonly router = inject(Router);

  @Input() defaultHref = '/tabs/home';
  /**
   * True dès qu'un paiement est en cours (gateway / PIN).
   * Le retour quitte alors le parcours plutôt que la page.
   */
  @Input() inJourney = false;
  @Output() readonly abandon = new EventEmitter<void>();
  /** Émis après restauration d'un écran (ex. vider le pavé PIN). */
  @Output() readonly restored = new EventEmitter<'GATEWAY_FORM' | 'PIN'>();

  async onClick(): Promise<void> {
    if (this.driver.canGoBack()) {
      const step = this.driver.goBack();
      if (step) this.restored.emit(step);
      return;
    }
    if (this.inJourney) {
      this.abandon.emit();
      return;
    }
    await this.router.navigateByUrl(this.defaultHref);
  }
}
