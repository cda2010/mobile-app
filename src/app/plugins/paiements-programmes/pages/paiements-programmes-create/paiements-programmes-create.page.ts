import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../../../core/api/payment2-api.client';
import { AuthService } from '../../../../core/auth/auth.service';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { ScheduleFrequency } from '../../schedule.model';

const FREQUENCIES: ScheduleFrequency[] = ['ONCE', 'WEEKLY', 'MONTHLY', 'QUARTERLY'];

/** Création depuis RESULT (deep-link prérempli) — hors menu plugin. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './paiements-programmes-create.page.html',
  styleUrls: ['./paiements-programmes-create.page.scss']
})
export class PaiementsProgrammesCreatePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);

  readonly frequencies = FREQUENCIES;
  readonly busy = signal(false);

  readonly label = signal('');
  readonly productCode = signal('');
  readonly amount = signal(0);
  readonly currency = signal('XOF');
  readonly frequency = signal<ScheduleFrequency>('MONTHLY');
  readonly nextRunAt = signal(this.defaultNextDate());
  readonly destinationProvider = signal('');
  readonly destPhone = signal('');
  readonly destAccount = signal('');
  readonly beneficiaryLabel = signal('');
  readonly billerCode = signal('');
  readonly subscriberReference = signal('');
  readonly sourceRail = signal('');
  readonly sourcePaymentOrderId = signal('');

  readonly canSave = computed(
    () =>
      !!this.productCode().trim() &&
      this.amount() > 0 &&
      !!this.nextRunAt() &&
      !this.busy()
  );

  readonly amountLabel = computed(() => formatFcfa(this.amount()));

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    const num = (k: string): number => {
      const v = Number(q.get(k) || 0);
      return Number.isFinite(v) ? v : 0;
    };
    const str = (k: string): string => (q.get(k) || '').trim();

    this.productCode.set(str('productCode'));
    this.amount.set(num('amount'));
    this.currency.set(str('currency') || 'XOF');
    this.destinationProvider.set(str('destinationProvider'));
    this.destPhone.set(str('destPhone') || str('phoneNumber'));
    this.destAccount.set(str('destAccount') || str('accountNumber'));
    this.beneficiaryLabel.set(str('beneficiaryLabel') || str('beneficiaryName') || str('name'));
    this.billerCode.set(str('billerCode'));
    this.subscriberReference.set(str('subscriberReference') || str('reference'));
    this.sourceRail.set(str('sourceRail'));
    this.sourcePaymentOrderId.set(str('sourcePaymentOrderId') || str('paymentOrderId'));

    const freq = str('frequency').toUpperCase() as ScheduleFrequency;
    if (FREQUENCIES.includes(freq)) this.frequency.set(freq);

    const next = str('nextRunAt');
    if (next) this.nextRunAt.set(next);

    const label =
      str('label') ||
      this.beneficiaryLabel() ||
      this.billerCode() ||
      this.productCode() ||
      'Paiement programmé';
    this.label.set(label);
  }

  freqLabel(f: ScheduleFrequency): string {
    return this.i18n.t(`schedule.freq.${f}`);
  }

  setFrequency(f: ScheduleFrequency): void {
    this.frequency.set(f);
  }

  onNextChange(value: string | null | undefined): void {
    this.nextRunAt.set((value || '').trim());
  }

  onLabelChange(value: string | null | undefined): void {
    this.label.set(value ?? '');
  }

  async save(): Promise<void> {
    if (!this.canSave()) return;
    this.busy.set(true);
    try {
      await this.auth.ensurePayment2Session();
      await firstValueFrom(
        this.api.createScheduledPayment({
          label: this.label().trim() || this.productCode(),
          productCode: this.productCode(),
          amount: this.amount(),
          currency: this.currency(),
          frequency: this.frequency(),
          nextRunAt: this.nextRunAt(),
          destinationProvider: this.destinationProvider() || undefined,
          destPhone: this.destPhone() || undefined,
          destAccount: this.destAccount() || undefined,
          beneficiaryLabel: this.beneficiaryLabel() || undefined,
          billerCode: this.billerCode() || undefined,
          subscriberReference: this.subscriberReference() || undefined,
          sourceRail: this.sourceRail() || undefined,
          sourcePaymentOrderId: this.sourcePaymentOrderId() || undefined
        })
      );
      const t = await this.toast.create({
        message: this.i18n.t('schedule.createOk'),
        duration: 2200,
        color: 'dark'
      });
      await t.present();
      void this.router.navigate(['/paiements-programmes'], { replaceUrl: true });
    } finally {
      this.busy.set(false);
    }
  }

  private defaultNextDate(): string {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  }
}
