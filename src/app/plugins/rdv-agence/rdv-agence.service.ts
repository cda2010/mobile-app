import { Injectable, computed, signal } from '@angular/core';
import {
  DEMO_BRANCHES,
  INITIAL_APPOINTMENTS,
  type Appointment,
  type Branch
} from './data';

/** Rendez-vous en agence (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class RdvAgenceService {
  private readonly appointmentsSignal = signal<Appointment[]>(
    INITIAL_APPOINTMENTS.map((a) => ({ ...a }))
  );

  readonly appointments = this.appointmentsSignal.asReadonly();
  readonly branches = DEMO_BRANCHES;

  readonly upcoming = computed(() =>
    this.appointmentsSignal()
      .filter((a) => a.status === 'PENDING' || a.status === 'CONFIRMED')
      .slice()
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  );

  readonly past = computed(() =>
    this.appointmentsSignal()
      .filter((a) => a.status === 'DONE' || a.status === 'CANCELLED')
      .slice()
      .reverse()
  );

  branchById(id: string): Branch | undefined {
    return DEMO_BRANCHES.find((b) => b.id === id);
  }

  book(input: {
    branchId: string;
    date: string;
    time: string;
    motif: string;
  }): Appointment | null {
    const branch = this.branchById(input.branchId);
    if (!branch || !input.date.trim() || !input.time.trim()) return null;

    const appt: Appointment = {
      id: 'rdv-' + Date.now(),
      branch: branch.name,
      branchId: branch.id,
      date: input.date.trim(),
      time: input.time.trim(),
      motif: input.motif.trim() || 'Autre',
      status: 'PENDING'
    };
    this.appointmentsSignal.update((list) => [appt, ...list]);
    return appt;
  }
}
