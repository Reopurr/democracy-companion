import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  LOBBY_SESSION_STORAGE_KEY,
  PRESET_SANDBOX_ID,
  SHIP_DEPARTMENTS,
  STARTER_UNLOCKED_ITEMS,
  clampResourceValue,
} from '@/data/constants';
import { STRATAGEM_BY_ID, STRATAGEMS } from '@/data/stratagems';
import {
  ALL_WARBOND_ITEMS,
  WARBOND_BY_ID,
  WARBOND_ITEM_BY_ID,
  WARBOND_STRATAGEM_ITEM_BY_STRATAGEM_ID,
  WARBONDS,
} from '@/data/warbonds';
import {
  loadSniperUnlocked,
  resolveActiveTab,
  saveSniperUnlocked,
} from '@/engine/secretGate';
import {
  createCleanProfile,
  createSandboxPreset,
  loadAppState,
  saveAppState,
} from '@/store/profileStorage';
import type {
  AppStoreState,
  ArmorySubTab,
  DifficultyLevel,
  FactionId,
  LanguageMode,
  MissionTypeId,
  ResourceBalances,
  ResourceCost,
  ResourceKey,
  ShipModuleDepartmentId,
  SpendableResourceKey,
  TabId,
  UserProfile,
  WarbondReturnOrigin,
} from '@/types';

const VALID_DIFFICULTIES = new Set<DifficultyLevel>([6, 7, 8, 9, 10]);

interface LobbySessionState {
  rawOcrText: string;
  difficulty: DifficultyLevel;
}

function loadLobbySession(): LobbySessionState {
  if (typeof window === 'undefined') {
    return { rawOcrText: '', difficulty: 8 };
  }
  try {
    const raw = window.sessionStorage.getItem(LOBBY_SESSION_STORAGE_KEY);
    if (!raw) return { rawOcrText: '', difficulty: 8 };
    const parsed = JSON.parse(raw) as Partial<LobbySessionState>;
    const difficulty =
      typeof parsed.difficulty === 'number' &&
      VALID_DIFFICULTIES.has(parsed.difficulty as DifficultyLevel)
        ? (parsed.difficulty as DifficultyLevel)
        : 8;
    const rawOcrText =
      typeof parsed.rawOcrText === 'string' ? parsed.rawOcrText : '';
    return { rawOcrText, difficulty };
  } catch {
    return { rawOcrText: '', difficulty: 8 };
  }
}

function saveLobbySession(session: LobbySessionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      LOBBY_SESSION_STORAGE_KEY,
      JSON.stringify(session)
    );
  } catch {
    // Ignore sessionStorage errors in restricted environments
  }
}

export interface LoadoutSelection {
  faction: FactionId;
  missionType: MissionTypeId;
}

interface ProfileContextValue {
  state: AppStoreState;
  activeProfile: UserProfile;
  isSandboxActive: boolean;
  selectProfile: (profileId: string) => void;
  createProfile: (name: string) => UserProfile;
  renameProfile: (profileId: string, name: string) => void;
  duplicateProfile: (profileId: string) => UserProfile | null;
  deleteProfile: (profileId: string) => boolean;
  resetActiveProfile: () => void;
  updateResource: (key: ResourceKey, value: number) => void;
  applyResourcePatch: (patch: Partial<ResourceBalances>) => void;
  setLanguageMode: (mode: LanguageMode) => void;
  isSniperUnlocked: boolean;
  toggleSniperUnlocked: () => boolean;
  setActiveTab: (tab: TabId) => void;
  setArmorySubTab: (subTab: ArmorySubTab) => void;
  selectedWarbondId: string | null;
  setSelectedWarbondId: (warbondId: string | null) => void;
  warbondReturnOrigin: WarbondReturnOrigin;
  navigateToWarbond: (
    warbondId: string,
    returnTo?: Exclude<WarbondReturnOrigin, null>
  ) => void;
  returnFromWarbond: () => void;
  loadoutSelection: LoadoutSelection;
  setLoadoutSelection: (selection: LoadoutSelection) => void;
  navigateToLoadout: (faction: FactionId, missionType: MissionTypeId) => void;
  lobbyOcrText: string;
  setLobbyOcrText: (text: string) => void;
  lobbyDifficulty: DifficultyLevel;
  setLobbyDifficulty: (difficulty: DifficultyLevel) => void;
  clearLobbyOcr: () => void;
  toggleDeductCurrency: () => void;
  toggleCrtScanlines: () => void;
  toggleHideCosmetics: () => void;
  importState: (nextState: AppStoreState) => void;
  isItemUnlocked: (itemId: string) => boolean;
  isStratagemUnlocked: (stratagemId: string) => boolean;
  isWarbondOwned: (warbondId: string) => boolean;
  getShipModuleTier: (dept: ShipModuleDepartmentId) => number;
  toggleStratagemUnlock: (stratagemId: string, costR?: number) => void;
  toggleWarbondItemUnlock: (itemId: string, medalCost?: number) => void;
  setWarbondItemsBatch: (
    warbondId: string,
    itemIds: string[],
    unlock: boolean
  ) => void;
  toggleWarbondOwned: (warbondId: string, costSc?: number) => void;
  setShipModuleTier: (
    dept: ShipModuleDepartmentId,
    tier: number,
    costDelta?: ResourceCost
  ) => void;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

function applyCostDelta(
  resources: ResourceBalances,
  cost: ResourceCost,
  direction: 'deduct' | 'refund'
): ResourceBalances {
  const next = { ...resources };
  const sign = direction === 'deduct' ? -1 : 1;
  (Object.entries(cost) as Array<[SpendableResourceKey, number | undefined]>).forEach(
    ([key, amount]) => {
      if (typeof amount === 'number' && amount > 0) {
        next[key] = clampResourceValue(key, next[key] + sign * amount);
      }
    }
  );
  return next;
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [isSniperUnlocked, setIsSniperUnlocked] = useState<boolean>(() =>
    loadSniperUnlocked()
  );
  const isSniperUnlockedRef = useRef<boolean>(isSniperUnlocked);
  const [state, setState] = useState<AppStoreState>(() => {
    const initialUnlocked = loadSniperUnlocked();
    const loaded = loadAppState();
    return {
      ...loaded,
      settings: {
        ...loaded.settings,
        activeTab: resolveActiveTab(loaded.settings.activeTab, initialUnlocked),
      },
    };
  });
  const [selectedWarbondId, setSelectedWarbondIdState] = useState<string | null>(
    null
  );
  const [warbondReturnOrigin, setWarbondReturnOrigin] =
    useState<WarbondReturnOrigin>(null);
  const [loadoutSelection, setLoadoutSelection] = useState<LoadoutSelection>({
    faction: 'terminids',
    missionType: 'standard',
  });
  const [lobbySession, setLobbySession] = useState<LobbySessionState>(() =>
    loadLobbySession()
  );

  useEffect(() => {
    isSniperUnlockedRef.current = isSniperUnlocked;
  }, [isSniperUnlocked]);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    if (!isSniperUnlocked && state.settings.activeTab === 'lobby') {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, activeTab: 'loadout' },
      }));
    }
  }, [isSniperUnlocked, state.settings.activeTab]);

  useEffect(() => {
    if (!isSniperUnlocked) return;
    saveLobbySession(lobbySession);
  }, [isSniperUnlocked, lobbySession]);

  useEffect(() => {
    document.documentElement.classList.toggle('crt-enabled', state.settings.crtScanlines);
  }, [state.settings.crtScanlines]);

  const activeProfile = useMemo(() => {
    return (
      state.profiles.find((p) => p.id === state.activeProfileId) ??
      state.profiles[0]
    );
  }, [state.profiles, state.activeProfileId]);

  const isSandboxActive = Boolean(activeProfile.isBuiltIn || activeProfile.unlockAll);

  const mutateActiveProfile = useCallback(
    (updater: (profile: UserProfile, deduct: boolean) => UserProfile) => {
      setState((prev) => {
        const deduct = prev.settings.deductCurrencyOnPurchase;
        const profiles = prev.profiles.map((p) => {
          if (p.id !== prev.activeProfileId) return p;
          const updated = updater(p, deduct);
          return { ...updated, updatedAt: new Date().toISOString() };
        });
        return { ...prev, profiles };
      });
    },
    []
  );

  const selectProfile = useCallback((profileId: string) => {
    setState((prev) => {
      if (!prev.profiles.some((p) => p.id === profileId)) return prev;
      return { ...prev, activeProfileId: profileId };
    });
  }, []);

  const createProfile = useCallback((name: string) => {
    const profile = createCleanProfile(name);
    setState((prev) => ({
      ...prev,
      activeProfileId: profile.id,
      profiles: [...prev.profiles, profile],
    }));
    return profile;
  }, []);

  const renameProfile = useCallback((profileId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === profileId && !p.isBuiltIn
          ? { ...p, name: trimmed, updatedAt: new Date().toISOString() }
          : p
      ),
    }));
  }, []);

  const duplicateProfile = useCallback(
    (profileId: string) => {
      const source = state.profiles.find((p) => p.id === profileId);
      if (!source) return null;
      const now = new Date().toISOString();
      const fromSandbox = Boolean(source.unlockAll);
      const copy: UserProfile = {
        ...source,
        id: `profile-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name:
          source.id === PRESET_SANDBOX_ID
            ? 'Копия Песочницы'
            : `${source.name} (копия)`,
        isBuiltIn: false,
        unlockAll: false,
        createdAt: now,
        updatedAt: now,
        resources: { ...source.resources },
        ownedWarbonds: fromSandbox
          ? WARBONDS.map((wb) => wb.id)
          : [...source.ownedWarbonds],
        unlockedWarbondItems: fromSandbox
          ? Array.from(
              new Set([
                ...STARTER_UNLOCKED_ITEMS,
                ...ALL_WARBOND_ITEMS.map((item) => item.id),
              ])
            )
          : [...source.unlockedWarbondItems],
        unlockedStratagems: fromSandbox
          ? STRATAGEMS.map((s) => s.id)
          : [...source.unlockedStratagems],
        shipModuleTiers: fromSandbox
          ? SHIP_DEPARTMENTS.reduce(
              (acc, dept) => {
                acc[dept] = 5;
                return acc;
              },
              {} as Record<ShipModuleDepartmentId, number>
            )
          : { ...source.shipModuleTiers },
      };
      setState((prev) => ({
        ...prev,
        activeProfileId: copy.id,
        profiles: [...prev.profiles, copy],
      }));
      return copy;
    },
    [state.profiles]
  );

  const deleteProfile = useCallback(
    (profileId: string) => {
      const target = state.profiles.find((p) => p.id === profileId);
      if (!target || target.isBuiltIn) return false;
      const remainingUserProfiles = state.profiles.filter(
        (p) => !p.isBuiltIn && p.id !== profileId
      );
      if (remainingUserProfiles.length === 0) return false;

      setState((prev) => {
        const profiles = prev.profiles.filter((p) => p.id !== profileId);
        const activeProfileId =
          prev.activeProfileId === profileId ? profiles[0].id : prev.activeProfileId;
        return { ...prev, profiles, activeProfileId };
      });
      return true;
    },
    [state.profiles]
  );

  const resetActiveProfile = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => {
        if (p.id !== prev.activeProfileId) return p;
        if (p.id === PRESET_SANDBOX_ID) return createSandboxPreset();
        return createCleanProfile(p.name, p.id);
      }),
    }));
  }, []);

  const updateResource = useCallback(
    (key: ResourceKey, value: number) => {
      mutateActiveProfile((p) => ({
        ...p,
        resources: {
          ...p.resources,
          [key]: clampResourceValue(key, value),
        },
      }));
    },
    [mutateActiveProfile]
  );

  const applyResourcePatch = useCallback(
    (patch: Partial<ResourceBalances>) => {
      mutateActiveProfile((p) => {
        const nextResources = { ...p.resources };
        (Object.entries(patch) as Array<[ResourceKey, number | undefined]>).forEach(
          ([key, value]) => {
            if (typeof value === 'number') {
              nextResources[key] = clampResourceValue(key, value);
            }
          }
        );
        return { ...p, resources: nextResources };
      });
    },
    [mutateActiveProfile]
  );

  const setLanguageMode = useCallback((languageMode: LanguageMode) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, languageMode },
    }));
  }, []);

  const setSelectedWarbondId = useCallback((warbondId: string | null) => {
    setSelectedWarbondIdState(warbondId);
    setWarbondReturnOrigin(null);
  }, []);

  const toggleSniperUnlocked = useCallback(() => {
    const next = !isSniperUnlockedRef.current;
    isSniperUnlockedRef.current = next;
    saveSniperUnlocked(next);
    setIsSniperUnlocked(next);
    setWarbondReturnOrigin(null);
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        activeTab: next ? 'lobby' : 'loadout',
      },
    }));
    return next;
  }, []);

  const setActiveTab = useCallback((activeTab: TabId) => {
    setWarbondReturnOrigin(null);
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        activeTab: resolveActiveTab(activeTab, isSniperUnlockedRef.current),
      },
    }));
  }, []);

  const setArmorySubTab = useCallback((armorySubTab: ArmorySubTab) => {
    setWarbondReturnOrigin(null);
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, armorySubTab },
    }));
  }, []);

  const navigateToWarbond = useCallback(
    (warbondId: string, returnTo?: Exclude<WarbondReturnOrigin, null>) => {
      setSelectedWarbondIdState(warbondId);
      setWarbondReturnOrigin(returnTo ?? null);
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          activeTab: 'armory',
          armorySubTab: 'warbonds',
        },
      }));
    },
    []
  );

  const returnFromWarbond = useCallback(() => {
    const origin = warbondReturnOrigin;
    setSelectedWarbondIdState(null);
    setWarbondReturnOrigin(null);
    if (origin === 'roadmap') {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, activeTab: 'roadmap' },
      }));
    } else if (origin === 'loadout') {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, activeTab: 'loadout' },
      }));
    } else if (origin === 'armory-stratagems') {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          activeTab: 'armory',
          armorySubTab: 'stratagems',
        },
      }));
    }
  }, [warbondReturnOrigin]);

  const navigateToLoadout = useCallback(
    (faction: FactionId, missionType: MissionTypeId) => {
      setWarbondReturnOrigin(null);
      setLoadoutSelection({ faction, missionType });
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, activeTab: 'loadout' },
      }));
    },
    []
  );

  const setLobbyOcrText = useCallback((rawOcrText: string) => {
    setLobbySession((prev) => ({ ...prev, rawOcrText }));
  }, []);

  const setLobbyDifficulty = useCallback((difficulty: DifficultyLevel) => {
    setLobbySession((prev) => ({ ...prev, difficulty }));
  }, []);

  const clearLobbyOcr = useCallback(() => {
    setLobbySession((prev) => ({ ...prev, rawOcrText: '' }));
  }, []);

  const toggleDeductCurrency = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        deductCurrencyOnPurchase: !prev.settings.deductCurrencyOnPurchase,
      },
    }));
  }, []);

  const toggleCrtScanlines = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        crtScanlines: !prev.settings.crtScanlines,
      },
    }));
  }, []);

  const toggleHideCosmetics = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        hideCosmetics: !prev.settings.hideCosmetics,
      },
    }));
  }, []);

  const importState = useCallback((nextState: AppStoreState) => {
    setWarbondReturnOrigin(null);
    setState({
      ...nextState,
      settings: {
        ...nextState.settings,
        activeTab: resolveActiveTab(
          nextState.settings.activeTab,
          isSniperUnlockedRef.current
        ),
      },
    });
  }, []);

  const isItemUnlocked = useCallback(
    (itemId: string) => {
      if (activeProfile.unlockAll) return true;
      if (activeProfile.unlockedWarbondItems.includes(itemId)) return true;
      const item = WARBOND_ITEM_BY_ID[itemId];
      if (item?.stratagemId && activeProfile.unlockedStratagems.includes(item.stratagemId)) {
        return true;
      }
      return false;
    },
    [activeProfile]
  );

  const isStratagemUnlocked = useCallback(
    (stratagemId: string) => {
      if (activeProfile.unlockAll) return true;
      if (activeProfile.unlockedStratagems.includes(stratagemId)) return true;
      const linkedItem = WARBOND_STRATAGEM_ITEM_BY_STRATAGEM_ID[stratagemId];
      if (linkedItem && activeProfile.unlockedWarbondItems.includes(linkedItem.id)) {
        return true;
      }
      return false;
    },
    [activeProfile]
  );

  const isWarbondOwned = useCallback(
    (warbondId: string) =>
      Boolean(activeProfile.unlockAll) || activeProfile.ownedWarbonds.includes(warbondId),
    [activeProfile]
  );

  const getShipModuleTier = useCallback(
    (dept: ShipModuleDepartmentId) =>
      activeProfile.unlockAll ? 5 : (activeProfile.shipModuleTiers[dept] ?? 0),
    [activeProfile]
  );

  const toggleWarbondItemUnlock = useCallback(
    (itemId: string, medalCostOverride?: number) => {
      mutateActiveProfile((p, deduct) => {
        if (p.unlockAll) return p;
        const item = WARBOND_ITEM_BY_ID[itemId];
        const linkedStratagemId = item?.stratagemId;
        const already =
          p.unlockedWarbondItems.includes(itemId) ||
          Boolean(
            linkedStratagemId && p.unlockedStratagems.includes(linkedStratagemId)
          );

        const nextUnlockedItems = new Set(p.unlockedWarbondItems);
        const nextUnlockedStratagems = new Set(p.unlockedStratagems);
        const nextOwnedWarbonds = new Set(p.ownedWarbonds);
        let resources = p.resources;

        if (already) {
          nextUnlockedItems.delete(itemId);
          if (linkedStratagemId) {
            nextUnlockedStratagems.delete(linkedStratagemId);
          }
          if (deduct) {
            const medalRefund = medalCostOverride ?? item?.medalCost ?? 0;
            if (medalRefund > 0) {
              resources = applyCostDelta(resources, { medals: medalRefund }, 'refund');
            }
            if (item?.type === 'super_credits' && item.superCreditsAmount) {
              resources = applyCostDelta(
                resources,
                { superCredits: item.superCreditsAmount },
                'deduct'
              );
            }
          }
        } else {
          nextUnlockedItems.add(itemId);
          if (linkedStratagemId) {
            nextUnlockedStratagems.add(linkedStratagemId);
          }
          const parentWarbond = item ? WARBOND_BY_ID[item.warbondId] : undefined;
          if (parentWarbond && !nextOwnedWarbonds.has(parentWarbond.id)) {
            nextOwnedWarbonds.add(parentWarbond.id);
            if (deduct && parentWarbond.costSc > 0) {
              resources = applyCostDelta(
                resources,
                { superCredits: parentWarbond.costSc },
                'deduct'
              );
            }
          }
          if (deduct) {
            const medalCost = medalCostOverride ?? item?.medalCost ?? 0;
            if (medalCost > 0) {
              resources = applyCostDelta(resources, { medals: medalCost }, 'deduct');
            }
            if (item?.type === 'super_credits' && item.superCreditsAmount) {
              resources = applyCostDelta(
                resources,
                { superCredits: item.superCreditsAmount },
                'refund'
              );
            }
          }
        }

        return {
          ...p,
          ownedWarbonds: Array.from(nextOwnedWarbonds),
          unlockedWarbondItems: Array.from(nextUnlockedItems),
          unlockedStratagems: Array.from(nextUnlockedStratagems),
          resources,
        };
      });
    },
    [mutateActiveProfile]
  );

  const setWarbondItemsBatch = useCallback(
    (warbondId: string, itemIds: string[], unlock: boolean) => {
      mutateActiveProfile((p, deduct) => {
        if (p.unlockAll) return p;
        const nextUnlockedItems = new Set(p.unlockedWarbondItems);
        const nextUnlockedStratagems = new Set(p.unlockedStratagems);
        const nextOwnedWarbonds = new Set(p.ownedWarbonds);
        let resources = p.resources;

        if (unlock && !nextOwnedWarbonds.has(warbondId)) {
          nextOwnedWarbonds.add(warbondId);
          const wb = WARBOND_BY_ID[warbondId];
          if (deduct && wb && wb.costSc > 0) {
            resources = applyCostDelta(resources, { superCredits: wb.costSc }, 'deduct');
          }
        }

        let totalMedalDelta = 0;
        let totalScGainDelta = 0;

        for (const itemId of itemIds) {
          const item = WARBOND_ITEM_BY_ID[itemId];
          if (!item) continue;
          const linkedStratagemId = item.stratagemId;
          const currentlyOwned =
            nextUnlockedItems.has(itemId) ||
            Boolean(linkedStratagemId && nextUnlockedStratagems.has(linkedStratagemId));

          if (unlock && !currentlyOwned) {
            nextUnlockedItems.add(itemId);
            if (linkedStratagemId) nextUnlockedStratagems.add(linkedStratagemId);
            totalMedalDelta += item.medalCost;
            if (item.type === 'super_credits' && item.superCreditsAmount) {
              totalScGainDelta += item.superCreditsAmount;
            }
          } else if (!unlock && currentlyOwned) {
            nextUnlockedItems.delete(itemId);
            if (linkedStratagemId) nextUnlockedStratagems.delete(linkedStratagemId);
            totalMedalDelta -= item.medalCost;
            if (item.type === 'super_credits' && item.superCreditsAmount) {
              totalScGainDelta -= item.superCreditsAmount;
            }
          }
        }

        if (deduct) {
          if (totalMedalDelta > 0) {
            resources = applyCostDelta(resources, { medals: totalMedalDelta }, 'deduct');
          } else if (totalMedalDelta < 0) {
            resources = applyCostDelta(resources, { medals: -totalMedalDelta }, 'refund');
          }
          if (totalScGainDelta > 0) {
            resources = applyCostDelta(
              resources,
              { superCredits: totalScGainDelta },
              'refund'
            );
          } else if (totalScGainDelta < 0) {
            resources = applyCostDelta(
              resources,
              { superCredits: -totalScGainDelta },
              'deduct'
            );
          }
        }

        return {
          ...p,
          ownedWarbonds: Array.from(nextOwnedWarbonds),
          unlockedWarbondItems: Array.from(nextUnlockedItems),
          unlockedStratagems: Array.from(nextUnlockedStratagems),
          resources,
        };
      });
    },
    [mutateActiveProfile]
  );

  const toggleStratagemUnlock = useCallback(
    (stratagemId: string, costR = 0) => {
      const meta = STRATAGEM_BY_ID[stratagemId];
      const linkedItem =
        (meta?.warbondItemId ? WARBOND_ITEM_BY_ID[meta.warbondItemId] : undefined) ??
        WARBOND_STRATAGEM_ITEM_BY_STRATAGEM_ID[stratagemId];
      if (linkedItem) {
        toggleWarbondItemUnlock(linkedItem.id);
        return;
      }

      mutateActiveProfile((p, deduct) => {
        if (p.unlockAll) return p;
        const already = p.unlockedStratagems.includes(stratagemId);
        const unlockedStratagems = already
          ? p.unlockedStratagems.filter((id) => id !== stratagemId)
          : [...p.unlockedStratagems, stratagemId];
        const effectiveCostR = costR || meta?.costR || 0;
        const resources =
          deduct && effectiveCostR > 0
            ? applyCostDelta(
                p.resources,
                { requisition: effectiveCostR },
                already ? 'refund' : 'deduct'
              )
            : p.resources;
        return { ...p, unlockedStratagems, resources };
      });
    },
    [mutateActiveProfile, toggleWarbondItemUnlock]
  );

  const toggleWarbondOwned = useCallback(
    (warbondId: string, costSc = 0) => {
      mutateActiveProfile((p, deduct) => {
        if (p.unlockAll) return p;
        const already = p.ownedWarbonds.includes(warbondId);
        const ownedWarbonds = already
          ? p.ownedWarbonds.filter((id) => id !== warbondId)
          : [...p.ownedWarbonds, warbondId];
        const resources =
          deduct && costSc > 0
            ? applyCostDelta(p.resources, { superCredits: costSc }, already ? 'refund' : 'deduct')
            : p.resources;
        return { ...p, ownedWarbonds, resources };
      });
    },
    [mutateActiveProfile]
  );

  const setShipModuleTier = useCallback(
    (dept: ShipModuleDepartmentId, tier: number, costDelta?: ResourceCost) => {
      const clamped = Math.min(5, Math.max(0, Math.round(tier)));
      mutateActiveProfile((p, deduct) => {
        if (p.unlockAll) return p;
        const current = p.shipModuleTiers[dept] ?? 0;
        const resources =
          deduct && costDelta
            ? applyCostDelta(p.resources, costDelta, clamped > current ? 'deduct' : 'refund')
            : p.resources;
        return {
          ...p,
          shipModuleTiers: { ...p.shipModuleTiers, [dept]: clamped },
          resources,
        };
      });
    },
    [mutateActiveProfile]
  );

  const value = useMemo<ProfileContextValue>(
    () => ({
      state,
      activeProfile,
      isSandboxActive,
      selectProfile,
      createProfile,
      renameProfile,
      duplicateProfile,
      deleteProfile,
      resetActiveProfile,
      updateResource,
      applyResourcePatch,
      setLanguageMode,
      isSniperUnlocked,
      toggleSniperUnlocked,
      setActiveTab,
      setArmorySubTab,
      selectedWarbondId,
      setSelectedWarbondId,
      warbondReturnOrigin,
      navigateToWarbond,
      returnFromWarbond,
      loadoutSelection,
      setLoadoutSelection,
      navigateToLoadout,
      lobbyOcrText: lobbySession.rawOcrText,
      setLobbyOcrText,
      lobbyDifficulty: lobbySession.difficulty,
      setLobbyDifficulty,
      clearLobbyOcr,
      toggleDeductCurrency,
      toggleCrtScanlines,
      toggleHideCosmetics,
      importState,
      isItemUnlocked,
      isStratagemUnlocked,
      isWarbondOwned,
      getShipModuleTier,
      toggleStratagemUnlock,
      toggleWarbondItemUnlock,
      setWarbondItemsBatch,
      toggleWarbondOwned,
      setShipModuleTier,
    }),
    [
      state,
      activeProfile,
      isSandboxActive,
      selectProfile,
      createProfile,
      renameProfile,
      duplicateProfile,
      deleteProfile,
      resetActiveProfile,
      updateResource,
      applyResourcePatch,
      setLanguageMode,
      isSniperUnlocked,
      toggleSniperUnlocked,
      setActiveTab,
      setArmorySubTab,
      selectedWarbondId,
      setSelectedWarbondId,
      warbondReturnOrigin,
      navigateToWarbond,
      returnFromWarbond,
      loadoutSelection,
      navigateToLoadout,
      lobbySession,
      setLobbyOcrText,
      setLobbyDifficulty,
      clearLobbyOcr,
      toggleDeductCurrency,
      toggleCrtScanlines,
      toggleHideCosmetics,
      importState,
      isItemUnlocked,
      isStratagemUnlocked,
      isWarbondOwned,
      getShipModuleTier,
      toggleStratagemUnlock,
      toggleWarbondItemUnlock,
      setWarbondItemsBatch,
      toggleWarbondOwned,
      setShipModuleTier,
    ]
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfiles(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) {
    throw new Error('useProfiles must be used within ProfileProvider');
  }
  return ctx;
}
