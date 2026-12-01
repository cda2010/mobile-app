import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import { VaultLockedError } from '../../../../core/auth/pin-vault';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { Consents } from '../../data';
import { SecuriteCompteService } from '../../securite-compte.service';

/** Appareils, biométrie et consentements. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './securite-compte.page.html',
  styleUrls: ['./securite-compte.page.scss']
})
export class SecuriteComptePage implements OnInit {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly alerts = inject(AlertController);
  readonly store = inject(SecuriteCompteService);
  readonly bioVisible = signal(true);

  ngOnInit(): void {
    void this.store.charger();
  }

  formatDate(iso: string): string {
    try {
      return new Date(iso).toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }

  async toggleBiometrics(event: CustomEvent<{ checked: boolean }>): Promise<void> {
    const voulu = !!event.detail?.checked;
    if (voulu === this.store.biometricsEnabled()) return;
    if (!voulu) {
      await this.store.desactiverBiometrie();
      await this.toastBio('sec.biometricsOff');
      return;
    }
    if (!(await this.store.biometrieDisponible())) {
      await this.replier();
      await this.toastBio("La biométrie n'est pas disponible sur cet appareil");
      return;
    }
    const pin = await this.demanderCode();
    if (!pin) {
      await this.replier();
      return;
    }
    try {
      await this.store.activerBiometrie(pin);
      await this.toastBio('sec.biometricsOn');
    } catch (err) {
      await this.replier();
      if (err instanceof VaultLockedError) return;
      const message = err instanceof Error ? err.message : "La biométrie n'a pas pu être activée";
      await this.toastBio(message);
    }
  }

  async toggleConsent(key: keyof Consents): Promise<void> {
    this.store.toggleConsent(key);
    const t = await this.toast.create({
      message: this.i18n.t('sec.consentUpdated'),
      duration: 2000,
      color: 'dark'
    });
    await t.present();
  }

  async revoke(id: string, name: string): Promise<void> {
    const alert = await this.alerts.create({
      header: this.i18n.t('Révoquer'),
      message: name,
      buttons: [
        { text: this.i18n.t('Annuler') || 'Annuler', role: 'cancel' },
        {
          text: this.i18n.t('Révoquer'),
          role: 'destructive',
          handler: () => {
            void this.doRevoke(id, name);
          }
        }
      ]
    });
    await alert.present();
  }

  private async demanderCode(): Promise<string | null> {
    const alert = await this.alerts.create({
      header: this.i18n.t('Code secret'),
      message: this.i18n.t('Confirmez votre code pour activer la biométrie.'),
      inputs: [
        {
          name: 'pin',
          type: 'password',
          attributes: { maxlength: 4, inputmode: 'numeric', autocomplete: 'off' }
        }
      ],
      buttons: [
        { text: this.i18n.t('Annuler'), role: 'cancel' },
        { text: this.i18n.t('Activer'), role: 'confirm' }
      ]
    });
    await alert.present();
    const resultat = await alert.onDidDismiss();
    if (resultat.role !== 'confirm') return null;
    const pin = String(resultat.data?.values?.pin ?? '');
    if (!/^\d{4}$/.test(pin)) {
      await this.toastBio('Saisissez les 4 chiffres du code secret.');
      return null;
    }
    return pin;
  }

  private async replier(): Promise<void> {
    this.store.replierBiometrie();
    this.bioVisible.set(false);
    setTimeout(() => this.bioVisible.set(true));
  }

  private async toastBio(cle: string): Promise<void> {
    const t = await this.toast.create({
      message: this.i18n.t(cle),
      duration: 2200,
      color: 'dark'
    });
    await t.present();
  }

  private async doRevoke(id: string, name: string): Promise<void> {
    try {
      if (!(await this.store.revokeDevice(id))) return;
    } catch (err) {
      const corps = (err as { error?: { message?: string } })?.error;
      const t = await this.toast.create({
        message: corps?.message || 'La révocation a échoué',
        duration: 2400,
        color: 'dark'
      });
      await t.present();
      return;
    }
    const t = await this.toast.create({
      message: this.i18n.t('sec.deviceRevoked', { name }),
      duration: 2400,
      color: 'dark'
    });
    await t.present();
  }
}
