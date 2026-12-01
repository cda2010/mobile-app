import { Component, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../../../core/api/payment2-api.client';
import { AuthService } from '../../../../core/auth/auth.service';
import { ProductCatalogService } from '../../../../core/catalog/product-catalog.service';
import { ErrorNormalizerService } from '../../../../core/error/error-normalizer.service';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { IdempotencyService } from '../../../../core/idempotency/idempotency.service';
import {
  GatewayScreenDriverService,
  type GatewayDriveOptions
} from '../../../../core/journey/gateway-screen-driver.service';
import { JourneySessionService } from '../../../../core/journey/journey-session.service';
import { CmJourneyBackButtonComponent } from '../../../../shell/presentation/cm-journey-back-button.component';
import { P2JourneyRendererComponent } from '../../../../shared/components/p2-journey-renderer.component';
import { P2LoaderComponent } from '../../../../shared/components/p2-loader.component';
import type { JourneyStep } from '../../../../shared/models/payment.models';
import {
  ADD_BENEFICIARY_FALLBACK_NAME,
  ADD_BENEFICIARY_PRODUCT_CODE
} from '../../product';

const DISPLAY_STEPS: JourneyStep[] = [
  { code: 'GATEWAY', type: 'GATEWAY_FORM', title: 'Saisie' },
  { code: 'PIN', type: 'PIN', title: 'Confirmation' },
  { code: 'RESULT', type: 'RESULT', title: 'Résultat' }
];

/**
 * Ajout de bénéficiaire — produit `ADD_BENEFICIARY`.
 *
 * Parcours gateway : écran produit (slide réseau + champs) → INFOCLIENT →
 * récap → save. Édition (`?id=`) reste en CRUD local.
 */
@Component({
  standalone: true,
  imports: [
    IonicModule,
    FormsModule,
    RouterLink,
    TranslatePipe,
    P2LoaderComponent,
    P2JourneyRendererComponent,
    CmJourneyBackButtonComponent
  ],
  templateUrl: './beneficiaires-add.page.html',
  styleUrls: ['./beneficiaires-add.page.scss']
})
export class BeneficiairesAddPage implements OnInit, OnDestroy {
  @ViewChild('renderer') renderer?: P2JourneyRendererComponent;

  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly catalog = inject(ProductCatalogService);
  private readonly driver = inject(GatewayScreenDriverService);
  private readonly idempotency = inject(IdempotencyService);
  private readonly errors = inject(ErrorNormalizerService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly alerts = inject(AlertController);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly session = inject(JourneySessionService);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly started = signal(false);
  readonly editId = signal<string | null>(null);
  readonly productName = signal(ADD_BENEFICIARY_FALLBACK_NAME);

  readonly label = signal('');
  readonly phone = signal('');
  readonly accountNumber = signal('');
  readonly agencyCode = signal('');
  readonly destinationProvider = signal('');

  get isEdit(): boolean {
    return !!this.editId();
  }

  private get stepType(): string {
    return String(this.session.currentStep()?.type || '').toUpperCase();
  }

  get hideHeader(): boolean {
    return !this.isEdit && this.started() && this.stepType === 'RESULT';
  }

  get minimalChrome(): boolean {
    return !this.isEdit && this.started() && this.stepType === 'GATEWAY_FORM';
  }

  get immersive(): boolean {
    if (this.isEdit || !this.started()) return false;
    return this.stepType === 'GATEWAY_FORM' || this.stepType === 'PIN' || this.stepType === 'RESULT';
  }

  get title(): string {
    if (this.isEdit) return 'Modifier le bénéficiaire';
    if (!this.started()) return this.productName();
    if (this.stepType === 'GATEWAY_FORM') {
      return this.session.gatewayScreen()?.title || 'Saisie';
    }
    return this.session.currentStep()?.title || this.productName();
  }

  async ngOnInit(): Promise<void> {
    try {
      await this.auth.ensurePayment2Session();
      const id = this.route.snapshot.queryParamMap.get('id')?.trim() || null;
      this.editId.set(id);
      if (id) {
        await this.loadForEdit(id);
      } else {
        await this.startJourney();
      }
    } catch (e) {
      await this.showToast(this.errors.normalize(e).message);
      if (this.editId()) {
        await this.router.navigateByUrl('/beneficiaires');
      }
    } finally {
      this.loading.set(false);
    }
  }

  ngOnDestroy(): void {
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.session.reset();
  }

  async abandonJourney(): Promise<void> {
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.session.setGatewayScreen(null);
    this.started.set(false);
    await this.router.navigateByUrl('/beneficiaires');
  }

  onJourneyRestored(step: 'GATEWAY_FORM' | 'PIN'): void {
    if (step === 'PIN') {
      this.renderer?.clearPin();
    }
  }

  async startJourney(): Promise<void> {
    this.busy.set(true);
    try {
      const { attemptId } = this.idempotency.newAttempt();
      const journey = await this.catalog.journey(
        ADD_BENEFICIARY_PRODUCT_CODE,
        DISPLAY_STEPS,
        ADD_BENEFICIARY_FALLBACK_NAME
      );
      this.productName.set(journey.name);
      this.session.start(journey, attemptId);

      const screen = await firstValueFrom(
        this.api.startProduct(ADD_BENEFICIARY_PRODUCT_CODE, {
          customerReference: `MOB-BEN-${Date.now()}`,
          idempotencyKey: this.idempotency.keyFor(attemptId)
        })
      );
      this.session.patchAnswers({ productName: this.productName() });
      this.started.set(true);
      this.driver.clearHistory();
      await this.driver.drive(screen, this.driveOptions);
    } catch (e) {
      await this.showToast(
        this.errors.normalize(e).message || 'Ajout impossible à démarrer'
      );
      this.started.set(false);
    } finally {
      this.busy.set(false);
    }
  }

  async onGatewayFormSubmit(values: Record<string, unknown>): Promise<void> {
    this.session.patchAnswers(values);
    await this.send('SUBMIT_FORM', values, 'Validation échouée');
  }

  async onConfirmOtp(otp: string): Promise<void> {
    await this.send('SUBMIT_OTP', { otp }, 'Code refusé');
  }

  async onDone(): Promise<void> {
    this.driver.stopPolling();
    const ok = this.session.paymentOrder()?.status === 'SUCCESS';
    if (ok) {
      await this.showToast(this.i18n.t('beneficiaires.added'), 'success');
    }
    await this.router.navigateByUrl('/beneficiaires');
  }

  async saveEdit(): Promise<void> {
    const id = this.editId();
    if (!id || !this.label().trim() || !this.destinationProvider()) return;
    this.busy.set(true);
    try {
      await firstValueFrom(
        this.api.updateTransferBeneficiary(id, {
          label: this.label().trim(),
          phone: this.phone().trim() || undefined,
          accountNumber: this.accountNumber().trim() || undefined,
          agencyCode: this.agencyCode().trim() || undefined,
          destinationProvider: this.destinationProvider()
        })
      );
      await this.showToast(this.i18n.t('beneficiaires.updated'), 'success');
      await this.router.navigateByUrl('/beneficiaires');
    } catch (e) {
      await this.showToast(
        this.errors.normalize(e).message || this.i18n.t('beneficiaires.updateFailed')
      );
    } finally {
      this.busy.set(false);
    }
  }

  transfer(): void {
    const id = this.editId();
    if (!id) return;
    void this.router.navigate(['/tabs/transfer'], {
      queryParams: {
        beneficiaryId: id,
        destinationProvider: this.destinationProvider() || undefined
      }
    });
  }

  async remove(): Promise<void> {
    const id = this.editId();
    if (!id || this.busy()) return;

    const alert = await this.alerts.create({
      header: this.i18n.t('Supprimer le bénéficiaire'),
      message: this.i18n.t('beneficiaires.deleteConfirm', {
        name: this.label().trim() || '…'
      }),
      buttons: [
        { text: this.i18n.t('Annuler'), role: 'cancel' },
        { text: this.i18n.t('Supprimer'), role: 'destructive' }
      ]
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'destructive') return;

    this.busy.set(true);
    try {
      await firstValueFrom(this.api.deleteTransferBeneficiary(id));
      await this.showToast(this.i18n.t('beneficiaires.deleted'), 'success');
      await this.router.navigateByUrl('/beneficiaires');
    } catch (e) {
      await this.showToast(
        this.errors.normalize(e).message || this.i18n.t('beneficiaires.deleteFailed')
      );
    } finally {
      this.busy.set(false);
    }
  }

  private async loadForEdit(id: string): Promise<void> {
    const row = await firstValueFrom(this.api.getTransferBeneficiary(id));
    this.label.set(String(row['label'] ?? ''));
    this.phone.set(String(row['phone'] ?? ''));
    this.accountNumber.set(String(row['accountNumber'] ?? row['numeroCompte'] ?? ''));
    this.agencyCode.set(String(row['agencyCode'] ?? row['agence'] ?? ''));
    this.destinationProvider.set(String(row['destinationProvider'] ?? '').trim());
  }

  private async send(
    action: string,
    data: Record<string, unknown>,
    fallbackMessage: string
  ): Promise<void> {
    const paymentId = this.session.paymentOrder()?.paymentOrderId;
    if (!paymentId) return;

    this.busy.set(true);
    try {
      await this.driver.submit(paymentId, action, data, this.driveOptions);
    } catch (e) {
      await this.showToast(this.errors.normalize(e).message || fallbackMessage);
      this.renderer?.clearPin();
    } finally {
      this.busy.set(false);
    }
  }

  private get driveOptions(): GatewayDriveOptions {
    return {
      announceCreation: true,
      onOtpPrompt: () => this.renderer?.clearPin(),
      onTooDeep: () => void this.showToast('Parcours trop long — réessayez')
    };
  }

  private async showToast(message: string, color = 'danger'): Promise<void> {
    const t = await this.toast.create({
      message: this.i18n.t(message),
      duration: 3200,
      color
    });
    await t.present();
  }
}
