import { Component, Input } from '@angular/core';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'p2-loader',
  standalone: true,
  imports: [IonicModule],
  template: `
    <div class="wrap">
      <ion-spinner name="crescent" color="primary" />
      @if (label) {
        <p>{{ label }}</p>
      }
    </div>
  `,
  styles: `
    .wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.85rem;
      padding: 3rem 1rem;
      color: var(--cm-muted);
      font-weight: 500;
    }
  `
})
export class P2LoaderComponent {
  @Input() label = 'Chargement…';
}
