import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { TYPE_ICONS } from '../../data';
import { AgencesGabService } from '../../agences-gab.service';

/** Détail d’un point — services et itinéraire (démo). */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './agences-gab-detail.page.html',
  styleUrls: ['./agences-gab-detail.page.scss']
})
export class AgencesGabDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(AgencesGabService);

  readonly location = computed(() => this.store.selected());

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  typeIcon(): string {
    const loc = this.location();
    return loc ? TYPE_ICONS[loc.type] : 'location-outline';
  }

  typeLabel(): string {
    const loc = this.location();
    return loc ? this.store.typeLabel(loc.type) : '';
  }

  openStatus(openNow: boolean): string {
    return this.i18n.t(openNow ? 'agences.open' : 'agences.closed');
  }

  async showRoute(): Promise<void> {
    const t = await this.toast.create({
      message: this.i18n.t('agences.routeDemo'),
      duration: 2600,
      color: 'dark'
    });
    await t.present();
  }
}
