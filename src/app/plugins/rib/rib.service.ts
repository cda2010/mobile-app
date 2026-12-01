import { Injectable, signal } from '@angular/core';
import { INITIAL_COORDS, type AccountCoords } from './data';

/** Coordonnées bancaires du compte (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class RibService {
  private readonly coordsSignal = signal<AccountCoords>({ ...INITIAL_COORDS });

  readonly coords = this.coordsSignal.asReadonly();

  formattedIban(): string {
    return this.coordsSignal().iban.replace(/\s+/g, ' ').trim();
  }

  compactIban(): string {
    return this.coordsSignal().iban.replace(/\s+/g, '');
  }
}
