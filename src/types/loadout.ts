import type {
  ArmorClass,
  MissionTypeId,
  ShipModule,
  Stratagem,
  Warbond,
} from './armory';
import type { BilingualText, FactionId, ResourceCost } from './common';

export type DifficultyTier = 'd1_d4' | 'd5_d7' | 'd8_d10';

export type BiomeId = 'standard' | 'urban_jungle' | 'cold' | 'hot';

export type MissionModifier =
  | 'urban_jungle'
  | 'extreme_heat'
  | 'extreme_cold'
  | 'acid_storms'
  | 'complex_plotting'
  | 'orbital_fluctuations'
  | 'poor_intel'
  | 'dss_exosuit_reserves'
  | 'free_offensive_stratagem';

export type PlaystyleId =
  | 'solo_carry'
  | 'max_dps'
  | 'speedrun_stealth'
  | 'tank_survival'
  | 'support';

export type PartyGapModifier =
  | 'balanced'
  | 'anti_tank'
  | 'horde_clear'
  | 'solo_oma';

export interface LoadoutRequest {
  faction: FactionId;
  missionType: MissionTypeId;
  difficulty?: DifficultyTier;
  playstyle: PlaystyleId;
  partyGap: PartyGapModifier;
  takenBoosters: string[];
  overrides?: Partial<Record<LoadoutSlotKey, string>>;
  anchorStratagemId?: string | null;
  excludedStratagemIds?: string[];
  softPenalizeIds?: string[];
  softPenaltyWeight?: number;
  modifiers?: MissionModifier[];
  /** @deprecated Mapped automatically to `modifiers` when `modifiers` is omitted. */
  biome?: BiomeId;
}

export type LoadoutSlotKey =
  | 'primary'
  | 'secondary'
  | 'grenade'
  | 'armor'
  | 'booster'
  | 'stratagem1'
  | 'stratagem2'
  | 'stratagem3'
  | 'stratagem4';

export interface LoadoutUpgradeHint {
  name: BilingualText;
  itemNameRu: string;
  sourceRu: string;
  scoreDelta: number;
  warbondId?: string;
  warbondNameEn?: string;
  warbondNameRu?: string;
  page?: number;
}

export interface LoadoutAlternative {
  id: string;
  name: BilingualText;
  nameRu: string;
  score: number;
  armorClass?: ArmorClass;
}

export interface LoadoutSlotItem {
  slotKey: LoadoutSlotKey;
  id: string;
  name: BilingualText;
  score: number;
  armorClass?: ArmorClass;
  subtitleRu?: string;
  alternatives: LoadoutAlternative[];
  upgradeHint: LoadoutUpgradeHint | null;
  isAnchor?: boolean;
}

export interface RoleCoverage {
  chaff: number;
  medPen: number;
  antiTank: number;
  spawner: number;
}

export interface LoadoutResult {
  request: LoadoutRequest;
  slots: Record<LoadoutSlotKey, LoadoutSlotItem | null>;
  coverage: RoleCoverage;
  synergyNotesRu: string[];
  warningsRu: string[];
  activeAnchorId?: string | null;
}

export interface FreshLoadoutOptions {
  currentStratagemIds?: string[];
  recentAnchorIds?: string[];
  rng?: () => number;
}

export interface FreshLoadoutResult {
  result: LoadoutResult;
  pickedAnchorId: string | null;
  usedFallback: boolean;
}

export interface RoadmapRecommendation {
  nextWarbonds: Array<{
    warbond: Warbond;
    netCostSc: number;
    deficitSc: number;
    progressRatio: number;
  }>;
  buyNowStratagems: Stratagem[];
  saveForLevelStratagems: Array<{
    level: number;
    items: Stratagem[];
    totalCostR: number;
  }>;
  buyNowModules: ShipModule[];
  nextTargetModules: Array<{
    module: ShipModule;
    deficits: ResourceCost;
  }>;
}
