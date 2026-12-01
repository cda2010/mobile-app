import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { RISK_LABELS } from '../../data';
import { PlacementsService } from '../../placements.service';

/** Détail d’un fond OPCVM. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './placements-detail.page.html',
  styleUrls: ['./placements-detail.page.scss']
})
export class PlacementsDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  readonly store = inject(PlacementsService);

  readonly fund = computed(() => this.store.selected());

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  riskLabel(): string {
    const f = this.fund();
    return f ? RISK_LABELS[f.risk] : '';
  }
}
