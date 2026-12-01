import {
  MobilePlugin,
  PluginCapability,
  PluginContext,
  PluginFlowEntry,
  PluginHomeWidgetEntry,
  PluginInfoListEntry,
  PluginKind,
  PluginMenuItem,
  PluginMessageBundle,
  PluginProfileEntry,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry,
  PluginTabEntry
} from '@coris/plugin-sdk';

/**
 * Base des plugins outils — non exposés au catalogue UI
 * (Services, home, quick actions, tabs, menu hub).
 * Gardent routes + messages + capabilities.
 */
export abstract class ToolPlugin implements MobilePlugin {
  abstract readonly id: string;
  abstract readonly name: string;
  readonly version = '1.0.0';
  readonly kind: PluginKind = 'tool';

  initialize(_context: PluginContext): Promise<void> {
    return Promise.resolve();
  }

  routes(): PluginRoute[] {
    return [];
  }

  /** Tools : pas de hub métier. */
  menu(): PluginMenuItem[] {
    return [];
  }

  /** Tools : jamais listés dans Services / home. */
  services(): PluginServiceEntry[] {
    return [];
  }

  profileEntries(): PluginProfileEntry[] {
    return [];
  }

  quickActions(): PluginQuickActionEntry[] {
    return [];
  }

  flows(): PluginFlowEntry[] {
    return [];
  }

  tabs(): PluginTabEntry[] {
    return [];
  }

  infoLists(): PluginInfoListEntry[] {
    return [];
  }

  homeWidgets(): PluginHomeWidgetEntry[] {
    return [];
  }

  messages(): PluginMessageBundle {
    return {};
  }

  capabilities(): PluginCapability[] {
    return [];
  }

  permissions(): string[] {
    return [];
  }

  destroy(): Promise<void> {
    return Promise.resolve();
  }
}
