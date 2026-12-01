import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../../../core/api/payment2-api.client';
import { AuthService } from '../../../../core/auth/auth.service';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { P2LoaderComponent } from '../../../../shared/components/p2-loader.component';
import { BENEFICIAIRES_PRODUCT_CODE } from '../../product';

export interface BeneficiaryRow {
  id: string;
  label: string;
  sub?: string;
  icon: string;
  destinationProvider?: string;
  phone?: string;
  accountNumber?: string;
}

/** Liste du carnet — hydratée via catalogue MES_BENEFICIAIRES. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, P2LoaderComponent],
  templateUrl: './beneficiaires.page.html',
  styleUrls: ['./beneficiaires.page.scss']
})
export class BeneficiairesPage implements OnInit {
  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly items = signal<BeneficiaryRow[]>([]);
  readonly query = signal('');

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.items();
    if (!q) return list;
    return list.filter((b) => {
      const hay = [
        b.label,
        b.sub,
        b.destinationProvider,
        b.phone,
        b.accountNumber
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  });

  readonly countLabel = computed(() => {
    const total = this.items().length;
    const shown = this.filtered().length;
    const q = this.query().trim();
    if (q && shown !== total) {
      return this.i18n.t('beneficiaires.filteredCount', {
        shown,
        total
      });
    }
    return this.i18n.t(total > 1 ? 'beneficiaires.count' : 'beneficiaires.countOne', {
      count: total
    });
  });

  async ngOnInit(): Promise<void> {
    try {
      await this.auth.ensurePayment2Session();
      await this.reload();
    } finally {
      this.loading.set(false);
    }
  }

  async ionViewWillEnter(): Promise<void> {
    if (this.loading()) return;
    await this.reload();
  }

  onSearch(value: string | null | undefined): void {
    this.query.set(value ?? '');
  }

  private async reload(): Promise<void> {
    const layout = await firstValueFrom(
      this.api.getProductCatalog(BENEFICIAIRES_PRODUCT_CODE, { size: 50 })
    );
    const section =
      (layout.sections || []).find((s) => s.bindsTo === 'beneficiaryId') ||
      (layout.sections || [])[0];
    const rows = (section?.items || []).map((it) => {
      const meta = it.meta ?? {};
      const str = (k: string): string | undefined => {
        const v = meta[k];
        return typeof v === 'string' && v.trim() ? v.trim() : undefined;
      };
      return {
        id: it.id,
        label: it.label,
        sub: it.sub || undefined,
        icon: it.icon || 'person-outline',
        destinationProvider: str('destinationProvider'),
        phone: str('phone') || str('destPhone'),
        accountNumber: str('accountNumber') || str('destAccount')
      } satisfies BeneficiaryRow;
    });
    this.items.set(rows);
  }

  openEdit(row: BeneficiaryRow): void {
    void this.router.navigate(['/beneficiaires-add'], {
      queryParams: { id: row.id }
    });
  }

  openTransfer(row: BeneficiaryRow): void {
    void this.router.navigate(['/tabs/transfer'], {
      queryParams: {
        beneficiaryId: row.id,
        destinationProvider: row.destinationProvider || undefined
      }
    });
  }
}
