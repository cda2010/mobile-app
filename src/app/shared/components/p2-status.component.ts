import { Component, Input } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import {
  PaymentOrderStatus,
  isAmbiguousStatus,
  isFailureStatus,
  statusLabel
} from '../models/payment.models';

@Component({
  selector: 'p2-status',
  standalone: true,
  imports: [IonicModule],
  template: `
    <ion-chip [color]="color">
      <ion-label>{{ statusLabel(status) }}</ion-label>
    </ion-chip>
  `
})
export class P2StatusComponent {
  @Input({ required: true }) status!: PaymentOrderStatus;

  readonly statusLabel = statusLabel;

  get color(): string {
    if (this.status === 'SUCCESS') return 'success';
    if (isFailureStatus(this.status)) return 'danger';
    if (isAmbiguousStatus(this.status)) return 'warning';
    return 'medium';
  }
}
