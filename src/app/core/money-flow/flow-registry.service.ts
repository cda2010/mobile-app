import { Injectable } from '@angular/core';
import type { Flow, FlowId, FlowLimit, MoneyFlowRegistration } from './types';

const FALLBACK_LIMIT: FlowLimit = { used: 0, max: 1, verb: 'utilisés' };

@Injectable({ providedIn: 'root' })
export class FlowRegistryService {
  private readonly map = new Map<FlowId, MoneyFlowRegistration>();

  register(entry: MoneyFlowRegistration): void {
    this.map.set(entry.id, entry);
  }

  registerAll(entries: MoneyFlowRegistration[]): void {
    for (const e of entries) this.register(e);
  }

  has(id: string): boolean {
    return this.map.has(id);
  }

  get(id: string): MoneyFlowRegistration | undefined {
    return this.map.get(id);
  }

  /** Résout un id connu, sinon fallback `send` puis premier enregistré. */
  resolve(id: string | null | undefined): MoneyFlowRegistration {
    if (id && this.map.has(id)) return this.map.get(id)!;
    if (this.map.has('send')) return this.map.get('send')!;
    const first = this.map.values().next().value;
    if (first) return first;
    throw new Error('FlowRegistry: aucun flow enregistré');
  }

  getFlow(id: string): Flow {
    return this.resolve(id).flow;
  }

  getLimit(id: string): FlowLimit {
    return this.resolve(id).limit ?? FALLBACK_LIMIT;
  }

  ids(): FlowId[] {
    return [...this.map.keys()];
  }
}
