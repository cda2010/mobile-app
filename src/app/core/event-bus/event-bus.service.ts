import { Injectable } from '@angular/core';
import { Observable, Subject, filter, map } from 'rxjs';
import { AppEvent } from '../plugin/plugin.types';

@Injectable({ providedIn: 'root' })
export class EventBusService {
  private readonly bus = new Subject<AppEvent>();

  publish<T>(event: AppEvent<T>): void {
    this.bus.next({ ...event, at: event.at ?? new Date().toISOString() });
  }

  events$(): Observable<AppEvent> {
    return this.bus.asObservable();
  }

  ofType<T = unknown>(type: string): Observable<AppEvent<T>> {
    return this.bus.asObservable().pipe(
      filter((e) => e.type === type),
      map((e) => e as AppEvent<T>)
    );
  }
}
