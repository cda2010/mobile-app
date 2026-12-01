import { Injectable } from '@angular/core';
import type { PluginInfoListEntry } from '@coris/plugin-sdk';

export type ListRowData = PluginInfoListEntry['groups'][number]['items'][number];
export type ListDef = PluginInfoListEntry;

@Injectable({ providedIn: 'root' })
export class InfoListRegistryService {
  private readonly map = new Map<string, PluginInfoListEntry>();

  register(entry: PluginInfoListEntry): void {
    this.map.set(entry.id, entry);
  }

  registerAll(entries: PluginInfoListEntry[]): void {
    for (const e of entries) this.register(e);
  }

  has(id: string): boolean {
    return this.map.has(id);
  }

  get(id: string): PluginInfoListEntry | undefined {
    return this.map.get(id);
  }

  ids(): string[] {
    return [...this.map.keys()];
  }
}
