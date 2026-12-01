import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../core/api/payment2-api.client';
import { AuthService } from '../../core/auth/auth.service';
import { INITIAL_CONSENTS, type Consents, type Device } from './data';

/** Appareils enregistrés dans l'identité. La biométrie scelle le code sur l'appareil. */
@Injectable({ providedIn: 'root' })
export class SecuriteCompteService {
  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly devicesSignal = signal<Device[]>([]);
  private readonly biometricsSignal = signal(false);
  private readonly consentsSignal = signal<Consents>({ ...INITIAL_CONSENTS });
  readonly chargement = signal(false);
  readonly erreur = signal<string | null>(null);

  readonly devices = this.devicesSignal.asReadonly();
  readonly biometricsEnabled = this.biometricsSignal.asReadonly();
  readonly consents = this.consentsSignal.asReadonly();

  readonly otherDevices = computed(() => this.devicesSignal().filter((d) => !d.current));

  async charger(): Promise<void> {
    this.chargement.set(true);
    this.erreur.set(null);
    this.biometricsSignal.set(await this.auth.biometrieActive());
    try {
      const liste = await firstValueFrom(this.api.listerAppareils());
      this.devicesSignal.set(liste.map(versDevice));
    } catch (err) {
      this.erreur.set(messageDe(err));
    } finally {
      this.chargement.set(false);
    }
  }

  biometrieDisponible(): Promise<boolean> {
    return this.auth.biometrieDisponible();
  }

  async activerBiometrie(pin: string): Promise<void> {
    await this.auth.activerBiometrie(pin);
    this.biometricsSignal.set(true);
  }

  async desactiverBiometrie(): Promise<void> {
    await this.auth.desactiverBiometrie();
    this.biometricsSignal.set(false);
  }

  replierBiometrie(): void {
    this.biometricsSignal.set(false);
  }

  toggleConsent(key: keyof Consents): Consents {
    const next = { ...this.consentsSignal(), [key]: !this.consentsSignal()[key] };
    this.consentsSignal.set(next);
    return next;
  }

  async revokeDevice(id: string): Promise<boolean> {
    const target = this.devicesSignal().find((d) => d.id === id);
    if (!target || target.current) return false;
    await firstValueFrom(this.api.revoquerAppareil(id));
    this.devicesSignal.update((list) => list.filter((d) => d.id !== id));
    return true;
  }
}

function versDevice(vue: {
  id: string;
  nom: string;
  vuLe: string;
  courant: boolean;
  plateforme: string;
}): Device {
  return {
    id: vue.id,
    name: vue.nom,
    lastSeen: vue.vuLe,
    current: vue.courant,
    plateforme: vue.plateforme
  };
}

function messageDe(err: unknown): string {
  const corps = (err as { error?: { message?: string } })?.error;
  return corps?.message || 'Les appareils n’ont pas pu être chargés';
}
