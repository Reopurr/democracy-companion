import type {
  BilingualText,
  FactionId,
  ResourceCost,
  RoleTag,
  StratagemCategory,
} from './common';

export type WarbondTier = 'free' | 'premium' | 'essential' | 'legendary';

export type WarbondPriorityTier = 'S' | 'A' | 'B' | 'C' | 'D';

export type WarbondItemType =
  | 'primary'
  | 'secondary'
  | 'grenade'
  | 'armor'
  | 'helmet'
  | 'cape'
  | 'booster'
  | 'stratagem'
  | 'emote'
  | 'victory_pose'
  | 'player_card'
  | 'title'
  | 'pattern'
  | 'super_credits';

export type FactionRatings = Record<FactionId, number>;

export type MissionTypeId = 'standard' | 'blitz' | 'eradicate' | 'defense';

export type ArmorClass = 'light' | 'medium' | 'heavy';

export interface ArmorPassive extends BilingualText {
  id: string;
  summaryRu: string;
}

export interface WarbondItem extends BilingualText {
  id: string;
  warbondId: string;
  page: number;
  type: WarbondItemType;
  medalCost: number;
  isCosmetic: boolean;
  superCreditsAmount?: number;
  stratagemId?: string;
  armorClass?: ArmorClass;
  armorPassive?: ArmorPassive;
  tags?: RoleTag[];
  factionRatings?: FactionRatings;
  missionModifiers?: Partial<Record<MissionTypeId, number>>;
  notesRu?: string;
  gridSpan?: {
    colSpan?: 1 | 2;
    rowSpan?: 1 | 2;
  };
}

export interface WarbondPage {
  pageNumber: number;
  medalsToUnlock: number;
  items: WarbondItem[];
}

export interface Warbond extends BilingualText {
  id: string;
  tier: WarbondTier;
  costSc: number;
  cashbackSc: number;
  accentColor: string;
  priorityTier: WarbondPriorityTier;
  releaseDate: string;
  buyOrder: number;
  mustHaves: string[];
  summaryRu: string;
  pages: WarbondPage[];
}

export type StratagemDepartmentId =
  | 'patriotic'
  | 'orbital'
  | 'hangar'
  | 'bridge'
  | 'engineering'
  | 'robotics';

export type StratagemArrow = 'up' | 'down' | 'left' | 'right';

export interface Stratagem extends BilingualText {
  id: string;
  department: StratagemDepartmentId;
  category: StratagemCategory;
  code: StratagemArrow[];
  levelRequired: number;
  costR: number;
  warbondId?: string;
  warbondItemId?: string;
  priorityTier: 'S' | 'A' | 'B' | 'C';
  tags: RoleTag[];
  factionRatings: FactionRatings;
  missionModifiers?: Partial<Record<MissionTypeId, number>>;
  notesRu?: string;
}

export type ShipModuleDepartmentId =
  | 'patriotic'
  | 'orbital'
  | 'hangar'
  | 'bridge'
  | 'engineering'
  | 'robotics';

export type ShipModuleTier = 1 | 2 | 3 | 4 | 5;

export interface ShipModule extends BilingualText {
  id: string;
  department: ShipModuleDepartmentId;
  tier: ShipModuleTier;
  cost: ResourceCost;
  priorityTier: 'S' | 'A' | 'B' | 'C';
  effectRu: string;
  affectsTag?: RoleTag;
}
