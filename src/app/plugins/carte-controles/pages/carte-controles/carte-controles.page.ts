import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CarteControlesService } from '../../carte-controles.service';

/** Accueil contrôles carte — gel, usages, PAN masqué. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './carte-controles.page.html',
  styleUrls: ['./carte-controles.page.scss']
})
export class CarteControlesPage {
  readonly store = inject(CarteControlesService);

  fcfa(n: number): string {
    return formatFcfa(n);
  }
}
