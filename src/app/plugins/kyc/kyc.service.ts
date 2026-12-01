import { Injectable, computed, signal } from '@angular/core';
import { INITIAL_KYC, type KycDossier, type KycStatus } from './data';

/** État runtime du dossier KYC (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class KycService {
  private readonly dossierSignal = signal<KycDossier>({ ...INITIAL_KYC });

  readonly dossier = this.dossierSignal.asReadonly();
  readonly status = computed(() => this.dossierSignal().status);
  readonly idType = computed(() => this.dossierSignal().idType);
  readonly expiryDate = computed(() => this.dossierSignal().expiryDate);
  readonly address = computed(() => this.dossierSignal().address);

  submitUpdate(input: {
    idType?: string;
    address?: string;
    expiryDate?: string;
  }): KycDossier {
    const current = this.dossierSignal();
    const next: KycDossier = {
      ...current,
      idType: input.idType?.trim() || current.idType,
      address: input.address?.trim() || current.address,
      expiryDate: input.expiryDate?.trim() || current.expiryDate,
      lastUpdate: new Date().toISOString().slice(0, 10),
      status: this.statusFromExpiry(input.expiryDate?.trim() || current.expiryDate)
    };
    this.dossierSignal.set(next);
    return next;
  }

  private statusFromExpiry(iso: string): KycStatus {
    try {
      const exp = new Date(iso + 'T00:00:00');
      const now = new Date();
      const days = Math.ceil((exp.getTime() - now.getTime()) / 86_400_000);
      if (days < 0) return 'EXPIRED';
      if (days <= 90) return 'EXPIRING';
      return 'VALID';
    } catch {
      return 'VALID';
    }
  }
}
