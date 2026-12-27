export interface BilingualText {
  nameEn: string;
  nameRu: string;
}

export type LanguageMode = 'en-ru' | 'en' | 'ru';

export type TabId = 'lobby' | 'loadout' | 'armory' | 'roadmap';

export type WarbondReturnOrigin =
  | 'roadmap'
  | 'loadout'
  | 'armory-stratagems'
  | null;

export type ArmorySubTab = 'warbonds' | 'stratagems' | 'ship-modules';

export type FactionId = 'terminids' | 'automatons' | 'illuminate';

export type StratagemCategory = 'support' | 'offensive' | 'defensive';

export type RoleTag =
  | 'chaff'
  | 'med_pen'
  | 'anti_tank'
  | 'spawner'
  | 'backpack'
  | 'support_weapon'
  | 'expendable'
  | 'eagle'
  | 'orbital'
  | 'sentry'
  | 'emplacement'
  | 'exosuit'
  | 'explosive_primary'
  | 'close_range_safe';

export type ResourceKey =
  | 'level'
  | 'requisition'
  | 'medals'
  | 'superCredits'
  | 'commonSamples'
  | 'rareSamples'
  | 'superSamples';

export type ResourceBalances = Record<ResourceKey, number>;

export type SpendableResourceKey = Exclude<ResourceKey, 'level'>;

export type ResourceCost = Partial<Record<SpendableResourceKey, number>>;

export interface ResourceLimitMeta {
  min: number;
  max: number;
  cap: number | null;
  labelRu: string;
  labelEn: string;
  shortLabel: string;
}
