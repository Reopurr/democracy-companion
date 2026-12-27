import type { ShipModuleDepartmentId } from './armory';
import type {
  ArmorySubTab,
  LanguageMode,
  ResourceBalances,
  TabId,
} from './common';

export interface UserProfile {
  id: string;
  name: string;
  isBuiltIn?: boolean;
  unlockAll?: boolean;
  createdAt: string;
  updatedAt: string;
  resources: ResourceBalances;
  ownedWarbonds: string[];
  unlockedWarbondItems: string[];
  unlockedStratagems: string[];
  shipModuleTiers: Record<ShipModuleDepartmentId, number>;
}

export interface AppSettings {
  languageMode: LanguageMode;
  activeTab: TabId;
  armorySubTab: ArmorySubTab;
  deductCurrencyOnPurchase: boolean;
  crtScanlines: boolean;
  hideCosmetics: boolean;
}

export interface AppStoreState {
  schemaVersion: number;
  activeProfileId: string;
  profiles: UserProfile[];
  settings: AppSettings;
}

export interface ProfileExportPayload {
  app: 'super-destroyer-tactical-companion';
  schemaVersion: number;
  exportedAt: string;
  state: AppStoreState;
}
