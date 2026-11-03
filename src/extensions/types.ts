export type ExtensionCategory = 'trigger' | 'processor' | 'forwarder';

export type ExtensionRuntime = 'local' | 'cloud' | 'hybrid';

export interface ExtensionManifest {
  id: string;
  name: string;
  nameVi: string;
  description: string;
  category: ExtensionCategory;
  runtime: ExtensionRuntime;
  version: string;
  icon: string;
  enabled: boolean;
  author: string;
  capabilities: string[];
  standaloneSupported: boolean;
  selfHostSupported: boolean;
}

export interface ExtensionRegistryState {
  extensions: ExtensionManifest[];
  activeCount: number;
}

