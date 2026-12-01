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

/** Base minimale — plugins feature / catalogue. */
export abstract class CatalogPlugin implements MobilePlugin {
  abstract readonly id: string;
  abstract readonly name: string;
  readonly version = '1.0.0';
  readonly kind: PluginKind = 'feature';

  initialize(_context: PluginContext): Promise<void> {
    return Promise.resolve();
  }

  routes(): PluginRoute[] {
    return [];
  }

  menu(): PluginMenuItem[] {
    return [];
  }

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

  /** Override dans chaque plugin : `plugins/<id>/i18n.ts`. */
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
