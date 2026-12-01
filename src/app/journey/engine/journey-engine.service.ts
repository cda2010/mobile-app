import { Injectable, inject } from '@angular/core';
import { JourneySessionService } from '../state/journey-state.service';
import type { ProductJourney } from '@coris/payment2-sdk';

/**
 * Moteur de parcours — façade CDC sur la session.
 * Les steps gateway sont pilotés par les plugins via Payment2ApiClient.
 */
@Injectable({ providedIn: 'root' })
export class JourneyEngineService {
  private readonly session = inject(JourneySessionService);

  start(journey: ProductJourney, attemptId: string): void {
    this.session.start(journey, attemptId);
  }

  next(): boolean {
    return this.session.next();
  }

  back(): boolean {
    return this.session.back();
  }

  goToType(type: string): boolean {
    return this.session.goToType(type);
  }

  patchAnswers(partial: Record<string, unknown>): void {
    this.session.patchAnswers(partial);
  }

  reset(): void {
    this.session.reset();
  }

  get sessionRef(): JourneySessionService {
    return this.session;
  }
}
