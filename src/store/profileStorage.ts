import {
  DEFAULT_MAIN_PROFILE_ID,
  PRESET_SANDBOX_ID,
  RESOURCE_ORDER,
  SCHEMA_VERSION,
  SHIP_DEPARTMENTS,
  STARTER_UNLOCKED_ITEMS,
  STARTER_UNLOCKED_STRATAGEMS,
  STARTER_UNLOCKED_WARBONDS,
  STORAGE_KEY,
  clampResourceValue,
} from '@/data/constants';
import type {
  AppSettings,
  AppStoreState,
  ProfileExportPayload,
  ResourceBalances,
  ShipModuleDepartmentId,
  UserProfile,
} from '@/types';

function makeShipTiers(tier: number): Record<ShipModuleDepartmentId, number> {
  return SHIP_DEPARTMENTS.reduce(
    (acc, dept) => {
      acc[dept] = tier;
      return acc;
    },
    {} as Record<ShipModuleDepartmentId, number>
  );
}

export function createCleanProfile(name: string, id?: string): UserProfile {
  const now = new Date().toISOString();
  return {
    id: id ?? `profile-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim() || 'Новый профиль',
    isBuiltIn: false,
    unlockAll: false,
    createdAt: now,
    updatedAt: now,
    resources: {
      level: 1,
      requisition: 0,
      medals: 0,
      superCredits: 0,
      commonSamples: 0,
      rareSamples: 0,
      superSamples: 0,
    },
    ownedWarbonds: [...STARTER_UNLOCKED_WARBONDS],
    unlockedWarbondItems: [...STARTER_UNLOCKED_ITEMS],
    unlockedStratagems: [...STARTER_UNLOCKED_STRATAGEMS],
    shipModuleTiers: makeShipTiers(0),
  };
}

export function createSandboxPreset(): UserProfile {
  const now = new Date().toISOString();
  return {
    id: PRESET_SANDBOX_ID,
    name: 'Песочница 100% (Всё открыто)',
    isBuiltIn: true,
    unlockAll: true,
    createdAt: now,
    updatedAt: now,
    resources: {
      level: 150,
      requisition: 50000,
      medals: 350,
      superCredits: 10000,
      commonSamples: 500,
      rareSamples: 250,
      superSamples: 100,
    },
    ownedWarbonds: [...STARTER_UNLOCKED_WARBONDS],
    unlockedWarbondItems: [...STARTER_UNLOCKED_ITEMS],
    unlockedStratagems: [...STARTER_UNLOCKED_STRATAGEMS],
    shipModuleTiers: makeShipTiers(5),
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  languageMode: 'en-ru',
  activeTab: 'loadout',
  armorySubTab: 'stratagems',
  deductCurrencyOnPurchase: false,
  crtScanlines: false,
  hideCosmetics: false,
};

function normalizeResources(raw: Partial<ResourceBalances> | undefined): ResourceBalances {
  const base: ResourceBalances = {
    level: 1,
    requisition: 0,
    medals: 0,
    superCredits: 0,
    commonSamples: 0,
    rareSamples: 0,
    superSamples: 0,
  };
  if (!raw) return base;
  for (const key of RESOURCE_ORDER) {
    const value = raw[key];
    if (typeof value === 'number') {
      base[key] = clampResourceValue(key, value);
    }
  }
  return base;
}

function normalizeProfile(raw: Partial<UserProfile>): UserProfile {
  if (raw.id === PRESET_SANDBOX_ID) {
    const base = createSandboxPreset();
    const migratedResources = raw.resources
      ? {
          ...raw.resources,
          medals: raw.resources.medals === 250 ? 350 : raw.resources.medals,
        }
      : base.resources;
    return {
      ...base,
      resources: normalizeResources(migratedResources),
      updatedAt: raw.updatedAt ?? base.updatedAt,
    };
  }
  const fallback = createCleanProfile(raw.name ?? 'Основной', raw.id);
  const shipTiers = makeShipTiers(0);
  if (raw.shipModuleTiers) {
    for (const dept of SHIP_DEPARTMENTS) {
      const t = raw.shipModuleTiers[dept];
      if (typeof t === 'number') {
        shipTiers[dept] = Math.min(5, Math.max(0, Math.round(t)));
      }
    }
  }
  return {
    ...fallback,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : fallback.name,
    isBuiltIn: false,
    unlockAll: Boolean(raw.unlockAll),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : fallback.createdAt,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : fallback.updatedAt,
    resources: normalizeResources(raw.resources),
    ownedWarbonds: Array.isArray(raw.ownedWarbonds)
      ? Array.from(new Set(raw.ownedWarbonds.filter((x): x is string => typeof x === 'string')))
      : fallback.ownedWarbonds,
    unlockedWarbondItems: Array.isArray(raw.unlockedWarbondItems)
      ? Array.from(
          new Set(raw.unlockedWarbondItems.filter((x): x is string => typeof x === 'string'))
        )
      : fallback.unlockedWarbondItems,
    unlockedStratagems: Array.isArray(raw.unlockedStratagems)
      ? Array.from(
          new Set(raw.unlockedStratagems.filter((x): x is string => typeof x === 'string'))
        )
      : fallback.unlockedStratagems,
    shipModuleTiers: shipTiers,
  };
}

export function createInitialAppState(): AppStoreState {
  const main = createCleanProfile('Основной', DEFAULT_MAIN_PROFILE_ID);
  const sandbox = createSandboxPreset();
  return {
    schemaVersion: SCHEMA_VERSION,
    activeProfileId: main.id,
    profiles: [main, sandbox],
    settings: { ...DEFAULT_SETTINGS },
  };
}

function normalizeState(raw: Partial<AppStoreState>): AppStoreState {
  const rawProfiles = Array.isArray(raw.profiles) ? raw.profiles : [];
  let profiles = rawProfiles.map((p) => normalizeProfile(p));

  const userProfiles = profiles.filter((p) => !p.isBuiltIn);
  if (userProfiles.length === 0) {
    profiles = [createCleanProfile('Основной', DEFAULT_MAIN_PROFILE_ID), ...profiles];
  }

  const sandboxIdx = profiles.findIndex((p) => p.id === PRESET_SANDBOX_ID);
  if (sandboxIdx === -1) {
    profiles.push(createSandboxPreset());
  }

  const validTabIds = new Set(['lobby', 'loadout', 'armory', 'roadmap']);
  const validArmorySubTabs = new Set(['warbonds', 'stratagems', 'ship-modules']);
  const validLangs = new Set(['en-ru', 'en', 'ru']);

  const settings: AppSettings = {
    languageMode:
      raw.settings && validLangs.has(raw.settings.languageMode)
        ? raw.settings.languageMode
        : DEFAULT_SETTINGS.languageMode,
    activeTab:
      raw.settings && validTabIds.has(raw.settings.activeTab)
        ? raw.settings.activeTab
        : DEFAULT_SETTINGS.activeTab,
    armorySubTab:
      raw.settings && validArmorySubTabs.has(raw.settings.armorySubTab)
        ? raw.settings.armorySubTab
        : DEFAULT_SETTINGS.armorySubTab,
    deductCurrencyOnPurchase:
      typeof raw.settings?.deductCurrencyOnPurchase === 'boolean'
        ? raw.settings.deductCurrencyOnPurchase
        : DEFAULT_SETTINGS.deductCurrencyOnPurchase,
    crtScanlines:
      typeof raw.settings?.crtScanlines === 'boolean'
        ? raw.settings.crtScanlines
        : DEFAULT_SETTINGS.crtScanlines,
    hideCosmetics:
      typeof raw.settings?.hideCosmetics === 'boolean'
        ? raw.settings.hideCosmetics
        : DEFAULT_SETTINGS.hideCosmetics,
  };

  const activeExists = profiles.some((p) => p.id === raw.activeProfileId);

  return {
    schemaVersion: SCHEMA_VERSION,
    activeProfileId: activeExists && raw.activeProfileId ? raw.activeProfileId : profiles[0].id,
    profiles,
    settings,
  };
}

export function loadAppState(): AppStoreState {
  if (typeof window === 'undefined') {
    return createInitialAppState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as Partial<AppStoreState>;
    return normalizeState(parsed);
  } catch {
    return createInitialAppState();
  }
}

export function saveAppState(state: AppStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}

export function exportAppStateJson(state: AppStoreState): string {
  const payload: ProfileExportPayload = {
    app: 'super-destroyer-tactical-companion',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    state,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedAppState(
  json: string
): { ok: true; state: AppStoreState } | { ok: false; error: string } {
  if (!json.trim()) {
    return { ok: false, error: 'Файл или строка JSON пусты.' };
  }
  try {
    const parsed = JSON.parse(json) as Partial<ProfileExportPayload & AppStoreState>;
    const candidate =
      parsed.app === 'super-destroyer-tactical-companion' && parsed.state
        ? parsed.state
        : parsed;

    if (!candidate || !Array.isArray(candidate.profiles)) {
      return { ok: false, error: 'Неверная структура бэкапа: отсутствует массив profiles.' };
    }

    return { ok: true, state: normalizeState(candidate) };
  } catch {
    return { ok: false, error: 'Ошибка синтаксиса JSON. Проверьте целостность файла.' };
  }
}
