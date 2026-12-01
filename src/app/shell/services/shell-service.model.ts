/** Service affiché par le Shell — indépendant du plugin concret. */
export interface ShellService {
  id: string;
  label: string;
  icon: string;
  pluginId: string;
  route: string;
  queryParams?: Record<string, string>;
  order: number;
  enabled: boolean;
  group?: string;
  sub?: string;
}

export interface ShellServiceGroup {
  title: string;
  items: ShellService[];
}

export interface ShellProfileEntry {
  id: string;
  label: string;
  icon: string;
  order: number;
  route?: string;
  queryParams?: Record<string, string>;
  value?: string;
  logout?: boolean;
}
