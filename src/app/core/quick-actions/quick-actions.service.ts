import { Injectable, computed, inject, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import {
  DEFAULT_QUICK_IDS,
  QUICK_MAX,
  QUICK_MIN,
  findInCatalog,
  normalizeQuickIds,
  type QuickActionDef
} from '../coris-data/quick-actions';
import { PluginManagerService } from '../plugin/plugin-manager.service';

const STORAGE_KEY = 'cm.quickActions.v1';

@Injectable({ providedIn: 'root' })
export class QuickActionsService {
  private readonly plugins = inject(PluginManagerService);
  private readonly ids = signal<string[]>([...DEFAULT_QUICK_IDS]);
  private readonly ready = signal(false);

  /** Catalogue = fusion des quickActions des plugins chargés. */
  readonly catalog = computed(() => this.plugins.quickActions());

  readonly actions = computed<QuickActionDef[]>(() => {
    const cat = this.catalog();
    return this.ids()
      .map((id) => findInCatalog(cat, id))
      .filter((a): a is QuickActionDef => !!a);
  });

  readonly min = QUICK_MIN;
  readonly max = QUICK_MAX;
  readonly isReady = this.ready.asReadonly();

  readonly canAdd = computed(() => this.ids().length < QUICK_MAX);
  readonly canRemove = computed(() => this.ids().length > QUICK_MIN);
  readonly needsSlide = computed(() => this.ids().length > QUICK_MIN);

  /**
   * À appeler après `PluginManagerService.bootstrap()` pour disposer du catalogue.
   */
  async bootstrap(): Promise<void> {
    const catalog = this.plugins.quickActions();
    try {
      const { value } = await Preferences.get({ key: STORAGE_KEY });
      if (value) {
        const parsed = JSON.parse(value) as string[];
        if (Array.isArray(parsed)) {
          this.ids.set(normalizeQuickIds(parsed, catalog));
          this.ready.set(true);
          return;
        }
      }
    } catch {
      /* ignore corrupt prefs */
    }
    this.ids.set(normalizeQuickIds([...DEFAULT_QUICK_IDS], catalog));
    this.ready.set(true);
  }

  isSelected(id: string): boolean {
    return this.ids().includes(id);
  }

  isLocked(id: string): boolean {
    return !!findInCatalog(this.catalog(), id)?.locked;
  }

  async setIds(next: string[]): Promise<void> {
    const normalized = normalizeQuickIds(next, this.catalog());
    this.ids.set(normalized);
    await Preferences.set({ key: STORAGE_KEY, value: JSON.stringify(normalized) });
  }

  async add(id: string): Promise<boolean> {
    if (!this.canAdd() || this.isSelected(id) || !findInCatalog(this.catalog(), id)) return false;
    await this.setIds([...this.ids(), id]);
    return true;
  }

  async remove(id: string): Promise<boolean> {
    if (this.isLocked(id) || !this.canRemove() || !this.isSelected(id)) return false;
    await this.setIds(this.ids().filter((x) => x !== id));
    return true;
  }

  async toggle(id: string): Promise<boolean> {
    if (this.isSelected(id)) return this.remove(id);
    return this.add(id);
  }

  async move(id: string, direction: -1 | 1): Promise<void> {
    if (this.isLocked(id)) return;
    const list = [...this.ids()];
    const i = list.indexOf(id);
    if (i < 0) return;
    const j = i + direction;
    if (j < 0 || j >= list.length) return;
    if (j === 0 && this.isLocked(list[0])) return;
    [list[i], list[j]] = [list[j], list[i]];
    await this.setIds(list);
  }
}
