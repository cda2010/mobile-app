import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { LivretService } from '../../livret.service';

/** Accueil livret — solde, taux et intérêts cumulés. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './livret.page.html',
  styleUrls: ['./livret.page.scss']
})
export class LivretPage {
  readonly store = inject(LivretService);

  fcfa(n: number): string {
    return formatFcfa(n);
  }
}
