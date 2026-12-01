import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CreditImmoService } from '../../credit-immo.service';

/** Détail d’un prêt immobilier — échéancier. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './credit-immo-detail.page.html',
  styleUrls: ['./credit-immo-detail.page.scss']
})
export class CreditImmoDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  readonly store = inject(CreditImmoService);

  readonly loan = computed(() => this.store.selected());
  readonly schedule = computed(() => this.loan()?.schedule ?? []);

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  dateLabel(iso: string): string {
    try {
      return new Date(iso).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return iso;
    }
  }
}
