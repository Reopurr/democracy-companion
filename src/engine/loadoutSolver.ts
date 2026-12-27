import { FACTION_META, STARTER_UNLOCKED_ITEMS, STARTER_UNLOCKED_STRATAGEMS } from '@/data/constants';
import { STRATAGEMS } from '@/data/stratagems';
import {
  ALL_WARBOND_ITEMS,
  STARTER_EQUIPMENT,
  WARBOND_BY_ID,
  WARBOND_ITEM_BY_ID,
  WARBOND_STRATAGEM_ITEM_BY_STRATAGEM_ID,
} from '@/data/warbonds';
import type {
  DifficultyTier,
  FactionId,
  LanguageMode,
  LoadoutRequest,
  LoadoutResult,
  LoadoutSlotItem,
  LoadoutSlotKey,
  LoadoutUpgradeHint,
  MissionTypeId,
  PartyGapModifier,
  PlaystyleId,
  RoleCoverage,
  RoleTag,
  Stratagem,
  UserProfile,
  WarbondItem,
} from '@/types';

const FULL_ITEM_POOL: WarbondItem[] = [...STARTER_EQUIPMENT, ...ALL_WARBOND_ITEMS];

const NARROW_AT_STRIKES = new Set([
  'eagle-500kg-bomb',
  'orbital-precision-strike',
  'orbital-railcannon-strike',
  'eagle-110mm-rocket-pods',
]);

const AT_POCKET_GRENADES = new Set([
  'g-123-thermite',
  'g-17-giga-grenade',
  'g-60-anti-tank-seeker',
  'g-40k-meltamine',
]);

const AT_POCKET_SECONDARIES = new Set(['gp-20-ultimatum', 'p-34-breacher', 'p-40k-bolt-pistol']);

const EXPLOSIVE_SECONDARIES = new Set(['gp-31-grenade-pistol', 'gp-20-ultimatum', 'plas-15-loyalist']);

const BLAST_RESIST_PASSIVES = new Set([
  'fortified',
  'ballistic_padding',
  'concussive_padding',
  'heavy_fortress',
  'supplemental_padding',
]);

const RECOIL_REDUCTION_PASSIVES = new Set(['fortified', 'engineering_kit']);

const HIGH_RECOIL_SUPPORT_WEAPONS = new Set([
  'ac-8-autocannon',
  'mg-206-heavy-machine-gun',
  'mg-43-machine-gun',
  'apw-1-anti-materiel-rifle',
  'm-1000-maxigun',
  'amw-20-apex',
]);

const MOBILITY_BACKPACKS = new Set([
  'lift-850-jump-pack',
  'lift-182-warp-pack',
  'lift-860-hover-pack',
]);

const BLITZ_MOBILITY_BACKPACKS = new Set([
  'lift-850-jump-pack',
  'lift-182-warp-pack',
]);

const WIDE_ORBITAL_BARRAGES = new Set([
  'orbital-380mm-he-barrage',
  'orbital-120mm-he-barrage',
  'orbital-walking-barrage',
  'orbital-napalm-barrage',
]);

const ROBOTICS_EXEMPT_SENTRIES = new Set([
  'e-mg-101-hmg-emplacement',
  'e-at-12-anti-tank-emplacement',
  'a-m-23-ems-mortar-sentry',
]);

const STATIC_AREA_DENIAL_STRATS = new Set([
  'a-arc-3-tesla-tower',
  'md-6-anti-personnel-minefield',
  'md-i4-incendiary-mines',
  'md-17-anti-tank-mines',
  'md-8-gas-mines',
]);

const HEAT_NO_MAG_PRIMARIES = new Set([
  'las-16-sickle',
  'las-17-double-edge-sickle',
  'las-5-scythe',
  'las-16-trident',
  'arc-12-blitzer',
]);

const HEAVY_ERGONOMICS_SUPPORT_WEAPONS = new Set([
  'mg-206-heavy-machine-gun',
  'ac-8-autocannon',
  'gr-8-recoilless-rifle',
  'flam-40-flamethrower',
  'm-1000-maxigun',
  'amw-20-apex',
]);

const FIRE_SUPPORT_STRATS = new Set([
  'flam-40-flamethrower',
  'b-flam-80-cremator',
  'ax-flam-75-guard-dog-hot-dog',
  'a-flam-40-flame-sentry',
]);

const FIRE_AREA_STRATS = new Set([
  'orbital-napalm-barrage',
  'eagle-napalm-airstrike',
  'eat-700-expendable-napalm',
  'md-i4-incendiary-mines',
]);

const GAS_STRATS = new Set([
  'tx-41-sterilizer',
  'ax-tx-13-guard-dog-dog-breath',
  'orbital-gas-strike',
  'eagle-gas-airstrike',
  'md-8-gas-mines',
  'a-gm-17-gas-mortar-sentry',
]);

const ARC_STRATS = new Set([
  'arc-3-arc-thrower',
  'a-arc-3-tesla-tower',
  'ax-arc-3-guard-dog-k-9',
  'gl-52-de-escalator',
]);

const MULTI_ELEMENTAL_PASSIVES = new Set(['acclimated', 'desert_stormer']);

const VERSATILE_MED_HEAVY_PEN_SUPPORTS = new Set([
  'ac-8-autocannon',
  'apw-1-anti-materiel-rifle',
  'las-98-laser-cannon',
  'rs-422-railgun',
  'mg-206-heavy-machine-gun',
  'plas-45-epoch',
  'las-44-nova',
  'amw-20-apex',
]);

const REDUNDANT_SPAWNER_SUPPORTS = new Set([
  'gl-21-grenade-launcher',
  'gl-28-belt-fed-launcher',
  'ac-8-autocannon',
]);

const PURE_AT_LAUNCHERS = new Set([
  'gr-8-recoilless-rifle',
  'las-99-quasar-cannon',
  'eat-17-expendable-anti-tank',
  'mls-4x-commando',
  'faf-14-spear',
  'eat-411-leveller',
  'di-2-shield-piercer',
  '40-k-meltagun',
]);

const PURE_AT_SUPPORTS = new Set([
  'gr-8-recoilless-rifle',
  'las-99-quasar-cannon',
  'eat-17-expendable-anti-tank',
  'mls-4x-commando',
  'faf-14-spear',
]);

const CLOSE_CLEAR_SUPPORTS_AND_DRONES = new Set([
  'm-105-stalwart',
  'mg-43-machine-gun',
  'ax-ar-23-guard-dog',
  'ax-las-5-guard-dog-rover',
  'ax-tx-13-guard-dog-dog-breath',
  'ax-arc-3-guard-dog-k-9',
  'ax-flam-75-guard-dog-hot-dog',
]);

const ONE_HANDED_PRIMARIES = new Set([
  'smg-37-defender',
  'cb-9-exploding-crossbow',
  'smg-72-pummeler',
  'mp-98-knight',
  'm7s-smg',
  'sta-11-smg',
  'smg-flam-34-stoker',
  'smg-203-gallant',
]);

const AMMO_HUNGRY_PRIMARIES = new Set([
  'plas-1-scorcher',
  'mp-98-knight',
  'sg-225ie-breaker-incendiary',
  'sg-225-breaker',
  'sg-225sp-breaker-spray-pray',
  'ar-23a-liberator-carbine',
  'plas-101-purifier',
  'jar-5-dominator',
  'smg-32-reprimand',
  'sta-11-smg',
  'sta-52-assault-rifle',
]);

const POCKET_AT_FLEX_SUPPORTS = new Set([
  'mg-43-machine-gun',
  'm-105-stalwart',
  'mg-206-heavy-machine-gun',
  'm-1000-maxigun',
  'mgx-42-bullet-storm',
  'ac-8-autocannon',
  'gl-21-grenade-launcher',
  'gl-28-belt-fed-launcher',
  'gl-52-de-escalator',
  'flam-40-flamethrower',
  'b-flam-80-cremator',
  'tx-41-sterilizer',
  'eat-700-expendable-napalm',
  'arc-3-arc-thrower',
  'las-98-laser-cannon',
]);

const STUN_GRENADES = new Set(['g-23-stun', 'g-109-urchin']);

const STUN_PRECISION_STRATS = new Set([
  'apw-1-anti-materiel-rifle',
  'rs-422-railgun',
  'orbital-precision-strike',
  'eagle-500kg-bomb',
  'las-98-laser-cannon',
  'eagle-110mm-rocket-pods',
]);

interface EquipmentContext {
  primary: WarbondItem | null;
  secondary: WarbondItem | null;
  grenade: WarbondItem | null;
  armor: WarbondItem | null;
  booster: WarbondItem | null;
  explosivePrimary: boolean;
  lightPenPrimary: boolean;
  spawnerPrimary: boolean;
  oneHandedPrimary: boolean;
  ammoHungryPrimary: boolean;
  hasPocketAt: boolean;
  hasGrenadePistol: boolean;
  hasStunGrenade: boolean;
}

const MOBILE_AT_AA_STRATS = new Set([
  'gr-8-recoilless-rifle',
  'las-99-quasar-cannon',
  'faf-14-spear',
  'orbital-railcannon-strike',
]);

const TOP_ANTI_BREACH_STRATS = new Set([
  'orbital-napalm-barrage',
  'orbital-gas-strike',
  'orbital-gatling-barrage',
  'eagle-airstrike',
]);

const ANTI_BREACH_STRATS = new Set([
  'orbital-napalm-barrage',
  'orbital-gas-strike',
  'orbital-gatling-barrage',
  'eagle-airstrike',
  'eagle-strafing-run',
  'eagle-napalm-airstrike',
  'eagle-gas-airstrike',
  'eagle-cluster-bomb',
  'orbital-airburst-strike',
  'orbital-380mm-he-barrage',
  'orbital-120mm-he-barrage',
  'orbital-laser',
  'md-8-gas-mines',
  'eat-700-expendable-napalm',
]);

const HEAVY_AT_STRATS = new Set([
  'gr-8-recoilless-rifle',
  'las-99-quasar-cannon',
  'faf-14-spear',
  'eat-17-expendable-anti-tank',
  'mls-4x-commando',
  'eat-411-leveller',
  'e-at-12-anti-tank-emplacement',
  'orbital-railcannon-strike',
  'orbital-precision-strike',
  'eagle-500kg-bomb',
  'ms-11-solo-silo',
  'b-100-portable-hellbomb',
  'amw-20-apex',
  'rs-422-railgun',
  '40-k-meltagun',
  'di-2-shield-piercer',
  'td-220-bastion-mk-xvi',
  'exo-45-patriot-exosuit',
  'exo-49-emancipator-exosuit',
  'exo-51-lumberer',
  'bom-30-stone-burner',
]);

const DIFFICULTY_LABEL_RU: Record<DifficultyTier, string> = {
  d1_d4: 'D1–D4 (Лёгкая / Средняя)',
  d5_d7: 'D5–D7 (Высокая)',
  d8_d10: 'D8–D10 (Максимальная)',
};

const MISSION_LABEL_RU: Record<MissionTypeId, string> = {
  standard: '40м Стандарт',
  blitz: 'Блиц (12м)',
  eradicate: 'Истребление (15м)',
  defense: 'Защита точки (20м)',
};

const PLAYSTYLE_LABEL_RU: Record<PlaystyleId, string> = {
  solo_carry: 'Универсальный солдат (Solo Carry)',
  max_dps: 'Макс. ДПС',
  speedrun_stealth: 'Спидран / Стелс',
  tank_survival: 'Танк / Выживание',
};

const PARTY_GAP_LABEL_RU: Record<PartyGapModifier, string> = {
  balanced: 'Сбалансировано',
  anti_tank: 'Упор в Анти-танк',
  horde_clear: 'Упор в зачистку орды',
};

const STRATAGEM_SLOT_KEYS: LoadoutSlotKey[] = [
  'stratagem1',
  'stratagem2',
  'stratagem3',
  'stratagem4',
];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function isEqualAlternativeScore(
  altScore: number,
  mainScore: number
): boolean {
  return Math.abs(altScore - mainScore) <= 0.1 + 1e-9;
}

function getUnlockedItemSet(profile: UserProfile): Set<string> {
  if (profile.unlockAll) {
    return new Set(FULL_ITEM_POOL.map((i) => i.id));
  }
  const set = new Set<string>([
    ...STARTER_UNLOCKED_ITEMS,
    ...profile.unlockedWarbondItems,
  ]);
  for (const stratId of profile.unlockedStratagems) {
    const linked = WARBOND_STRATAGEM_ITEM_BY_STRATAGEM_ID[stratId];
    if (linked) set.add(linked.id);
  }
  return set;
}

function getUnlockedStratagemSet(profile: UserProfile): Set<string> {
  if (profile.unlockAll) {
    return new Set(STRATAGEMS.map((s) => s.id));
  }
  const set = new Set<string>([
    ...STARTER_UNLOCKED_STRATAGEMS,
    ...profile.unlockedStratagems,
  ]);
  for (const itemId of profile.unlockedWarbondItems) {
    const item = WARBOND_ITEM_BY_ID[itemId];
    if (item?.stratagemId) set.add(item.stratagemId);
  }
  return set;
}

function hasTag(tags: RoleTag[] | undefined, tag: RoleTag): boolean {
  return Boolean(tags && tags.includes(tag));
}

export function isSupportWeaponStratagem(s: Stratagem): boolean {
  return hasTag(s.tags, 'support_weapon') || hasTag(s.tags, 'expendable');
}

function isPermanentSupportWeapon(s: Stratagem): boolean {
  return hasTag(s.tags, 'support_weapon') && !hasTag(s.tags, 'expendable');
}

function getEffectiveStratagemTags(strat: Stratagem, faction: FactionId): RoleTag[] {
  if (strat.id === 'orbital-laser' && faction === 'terminids') {
    return strat.tags.filter((t) => t !== 'spawner');
  }
  return strat.tags;
}

function getShipTier(profile: UserProfile, dept: keyof UserProfile['shipModuleTiers']): number {
  if (profile.unlockAll) return 5;
  return profile.shipModuleTiers[dept] ?? 0;
}

function getMaxSentries(
  request: LoadoutRequest,
  profile: UserProfile
): number | null {
  if (request.playstyle !== 'solo_carry') return null;
  const difficulty = request.difficulty ?? 'd8_d10';
  const roboticsTier = getShipTier(profile, 'robotics');
  const unupgradedHighDiff = roboticsTier < 2 && difficulty !== 'd1_d4';
  if (request.missionType === 'defense') {
    return unupgradedHighDiff ? 2 : 3;
  }
  return unupgradedHighDiff ? 1 : 2;
}

function itemSourceRu(item: WarbondItem): string {
  const wb = WARBOND_BY_ID[item.warbondId];
  const wbName = wb ? wb.nameRu : item.warbondId;
  return `${wbName} · Стр. ${item.page}`;
}

function stratagemSourceRu(strat: Stratagem): string {
  if (strat.warbondId) {
    const wb = WARBOND_BY_ID[strat.warbondId];
    const item = strat.warbondItemId ? WARBOND_ITEM_BY_ID[strat.warbondItemId] : undefined;
    const wbName = wb ? wb.nameRu : strat.warbondId;
    return item ? `${wbName} · Стр. ${item.page}` : wbName;
  }
  return `Уровень ${strat.levelRequired} · ${strat.costR.toLocaleString('ru-RU')} R`;
}

function scoreTagsForContext(
  tags: RoleTag[] | undefined,
  request: LoadoutRequest
): number {
  let delta = 0;
  if (!tags || tags.length === 0) return 0;

  const difficulty = request.difficulty ?? 'd8_d10';
  if (difficulty === 'd1_d4') {
    if (tags.includes('chaff')) delta += 1.1;
    if (tags.includes('sentry') && !tags.includes('emplacement')) delta += 0.8;
    if (tags.includes('anti_tank')) delta -= 0.9;
  } else if (difficulty === 'd5_d7') {
    if (tags.includes('anti_tank')) delta += 0.5;
  } else {
    if (tags.includes('anti_tank')) delta += 0.9;
  }

  if (request.partyGap === 'anti_tank') {
    if (tags.includes('anti_tank')) delta += 2.2;
    if (tags.includes('med_pen')) delta += 0.6;
  } else if (request.partyGap === 'horde_clear') {
    if (tags.includes('chaff')) delta += 2.2;
    if (tags.includes('close_range_safe')) delta += 0.6;
  }

  if (request.playstyle === 'max_dps') {
    if (tags.includes('chaff')) delta += 0.5;
    if (tags.includes('anti_tank')) delta += 0.5;
  } else if (request.playstyle === 'speedrun_stealth') {
    if (tags.includes('spawner')) delta += 0.8;
    if (tags.includes('eagle')) delta += 0.6;
  } else if (request.playstyle === 'tank_survival') {
    if (tags.includes('close_range_safe')) delta += 0.6;
  }

  if (request.missionType === 'blitz' && tags.includes('spawner')) {
    delta += 1.4;
  }
  if (request.missionType === 'defense') {
    if (tags.includes('sentry')) delta += 1.6;
    if (tags.includes('expendable')) delta += 0.1;
  } else if (request.missionType === 'eradicate') {
    if (tags.includes('sentry') && !tags.includes('emplacement')) delta += 1.4;
  }

  return delta;
}

function scoreItemBase(
  item: WarbondItem,
  request: LoadoutRequest,
  extra?: {
    explosivePrimary?: boolean;
    hasInflammableArmor?: boolean;
    isDoubleEdgeSickle?: boolean;
    heatNoMagPrimary?: boolean;
  }
): number {
  const base = item.factionRatings?.[request.faction] ?? 5;
  const missionMod = item.missionModifiers?.[request.missionType] ?? 0;
  let score = base + missionMod + scoreTagsForContext(item.tags, request);
  const difficulty = request.difficulty ?? 'd8_d10';

  if (
    item.type === 'primary' &&
    item.id === 'las-17-double-edge-sickle' &&
    !extra?.hasInflammableArmor
  ) {
    score -= 6.0;
  }

  if (item.type === 'armor') {
    const passiveId = item.armorPassive?.id ?? '';
    const isSiegeReadyActive =
      passiveId === 'siege_ready' && !extra?.heatNoMagPrimary;

    if (request.playstyle === 'speedrun_stealth') {
      if (item.armorClass === 'light') score += 2.0;
      else if (item.armorClass === 'heavy') score -= 1.5;
      if (passiveId === 'scout' || passiveId === 'reduced_signature' || passiveId === 'stationary_shroud' || passiveId === 'feet_first') {
        score += 2.0;
      }
    } else if (request.playstyle === 'tank_survival') {
      if (item.armorClass === 'heavy') score += 2.0;
      else if (item.armorClass === 'light') score -= 1.2;
      if (BLAST_RESIST_PASSIVES.has(passiveId) || passiveId === 'med_kit' || passiveId === 'democracy_protects' || passiveId === 'extra_padding' || passiveId === 'acclimated') {
        score += 1.6;
      }
    } else if (request.playstyle === 'max_dps') {
      if (isSiegeReadyActive || passiveId === 'true_grit' || passiveId === 'peak_physique' || passiveId === 'gunslinger') {
        score += 1.6;
      }
    } else {
      if (item.armorClass === 'medium' && request.missionType !== 'blitz') {
        score += 0.4;
      }
      if (isSiegeReadyActive || passiveId === 'true_grit' || passiveId === 'med_kit' || passiveId === 'democracy_protects' || passiveId === 'engineering_kit' || passiveId === 'extra_padding') {
        score += 0.8;
      }
    }

    if (passiveId === 'siege_ready' && extra?.heatNoMagPrimary) {
      score -= 1.5;
    }

    if (request.missionType === 'blitz' && request.playstyle !== 'tank_survival') {
      if (item.armorClass === 'light') score += 2.6;
      else if (item.armorClass === 'heavy') score -= 1.5;
    }

    if (
      request.faction === 'automatons' &&
      request.missionType !== 'blitz' &&
      (difficulty === 'd8_d10' || request.missionType === 'defense') &&
      passiveId === 'fortified'
    ) {
      score += 2.2;
    }

    if (extra?.explosivePrimary && BLAST_RESIST_PASSIVES.has(passiveId)) {
      score += 0.8;
    }

    if (extra?.isDoubleEdgeSickle && passiveId === 'inflammable') {
      score += 9.0;
    }
  }

  if (item.type === 'secondary' && extra?.explosivePrimary) {
    if (hasTag(item.tags, 'close_range_safe')) {
      score += 3.0;
    }
    if (EXPLOSIVE_SECONDARIES.has(item.id)) {
      score -= 2.0;
    }
  }

  if (item.type === 'booster') {
    const isStaticDefense =
      request.missionType === 'defense' || request.missionType === 'eradicate';
    if (isStaticDefense) {
      if (item.id === 'booster-stamina-enhancement') {
        score -= 4.5;
      } else if (item.id === 'booster-armed-resupply-pods') {
        score += request.missionType === 'defense' ? 2.0 : 1.5;
      } else if (item.id === 'booster-localization-confusion') {
        score += 1.5;
      }
    }
    if (request.playstyle === 'speedrun_stealth' && (item.id === 'booster-stamina-enhancement' || item.id === 'booster-muscle-enhancement' || item.id === 'booster-concealed-insertion' || item.id === 'booster-uav-recon')) {
      score += 1.5;
    }
    if (request.playstyle === 'tank_survival' && (item.id === 'booster-vitality-enhancement' || item.id === 'booster-experimental-infusion')) {
      score += 1.5;
    }
    if (request.playstyle === 'max_dps' && (item.id === 'booster-experimental-infusion' || item.id === 'booster-hellpod-space-optimization')) {
      score += 1.0;
    }
    if (request.playstyle === 'solo_carry' && (item.id === 'booster-hellpod-space-optimization' || item.id === 'booster-vitality-enhancement' || (!isStaticDefense && item.id === 'booster-stamina-enhancement') || item.id === 'booster-experimental-infusion')) {
      score += 1.0;
    }
    if (extra?.isDoubleEdgeSickle && item.id === 'booster-vitality-enhancement') {
      score += 4.5;
    }
  }

  return score;
}

function scoreStratagem(
  strat: Stratagem,
  request: LoadoutRequest,
  profile: UserProfile,
  context: EquipmentContext
): number {
  const base = strat.factionRatings[request.faction] ?? 5;
  const missionMod = strat.missionModifiers?.[request.missionType] ?? 0;
  const effectiveTags = getEffectiveStratagemTags(strat, request.faction);
  let score = base + missionMod + scoreTagsForContext(effectiveTags, request);

  const hangarTier = getShipTier(profile, 'hangar');
  const roboticsTier = getShipTier(profile, 'robotics');
  const orbitalTier = getShipTier(profile, 'orbital');
  const difficulty = request.difficulty ?? 'd8_d10';

  // Rule 7: Hangar T3 (Expanded Weapons Bay) dramatically impacts Eagle 500kg
  if (strat.id === 'eagle-500kg-bomb') {
    if (hangarTier < 3) {
      score -= 2.8;
    } else {
      score += 0.8;
    }
  } else if (hasTag(effectiveTags, 'eagle') && hangarTier >= 3) {
    score += 0.3;
  }

  if (hasTag(effectiveTags, 'sentry')) {
    if (roboticsTier < 2) {
      if (!ROBOTICS_EXEMPT_SENTRIES.has(strat.id)) {
        score -= difficulty === 'd1_d4' ? 1.2 : 2.6;
      }
    } else {
      score += roboticsTier >= 3 ? 0.8 : 0.4;
    }
  }
  if (hasTag(effectiveTags, 'orbital') && orbitalTier >= 2) {
    score += orbitalTier >= 3 ? 0.5 : 0.25;
  }

  // Difficulty-tier specific weights
  if (difficulty === 'd1_d4') {
    if (HEAVY_AT_STRATS.has(strat.id) && !hasTag(effectiveTags, 'chaff')) {
      score -= 0.6;
    }
  } else if (difficulty === 'd5_d7') {
    if (MOBILE_AT_AA_STRATS.has(strat.id)) {
      score += 1.2;
    }
  } else {
    if (MOBILE_AT_AA_STRATS.has(strat.id)) {
      score += 0.9;
    }
    if (
      TOP_ANTI_BREACH_STRATS.has(strat.id) &&
      !(request.missionType === 'defense' && WIDE_ORBITAL_BARRAGES.has(strat.id))
    ) {
      score += 0.7;
    }
  }

  // Defense (20m) calibration: keep gates & sentries safe from wide barrages, reduce Supply Pack
  if (request.missionType === 'defense') {
    if (WIDE_ORBITAL_BARRAGES.has(strat.id)) {
      score -= 10.0;
    }
    if (strat.id === 'b-1-supply-pack') {
      score -= 3.0;
    }
  }

  // Static area denial (Tesla Tower & Mines): penalize on mobile missions
  if (
    (request.missionType === 'standard' || request.missionType === 'blitz') &&
    STATIC_AREA_DENIAL_STRATS.has(strat.id)
  ) {
    score -= 3.5;
  }

  // EAT-17 calibration: slightly below GR-8 and LAS-99 (0.4-0.6 gap)
  if (strat.id === 'eat-17-expendable-anti-tank') {
    score += 0.5;
    if (difficulty === 'd5_d7') {
      score += 1.2;
    } else if (difficulty === 'd8_d10') {
      score += 0.9;
    }
  }

  // Terminids + Blitz (12m) calibration
  if (request.faction === 'terminids' && request.missionType === 'blitz') {
    if (strat.id === 'las-99-quasar-cannon') {
      score += 0.8;
    } else if (strat.id === 'eat-17-expendable-anti-tank') {
      score += 0.8;
    } else if (strat.id === 'gr-8-recoilless-rifle') {
      score -= 0.8;
    }

    if (difficulty === 'd1_d4') {
      if (strat.id === 'gl-21-grenade-launcher') score += 0.5;
      else if (strat.id === 'ac-8-autocannon') score += 3.5;
    } else if (context.hasPocketAt) {
      if (strat.id === 'gl-21-grenade-launcher') score += 1.8;
      else if (strat.id === 'ac-8-autocannon') score += 3.8;
    } else {
      if (
        strat.id === 'gl-21-grenade-launcher' ||
        strat.id === 'gl-28-belt-fed-launcher'
      ) {
        score -= 0.8;
      }
    }

    if (strat.id === 'eagle-airstrike') {
      score += 1.4;
    } else if (strat.id === 'eagle-500kg-bomb') {
      score += 1.0;
    } else if (strat.id === 'eagle-strafing-run') {
      score -= 0.8;
    } else if (strat.id === 'orbital-120mm-he-barrage') {
      score -= 1.0;
    } else if (strat.id === 'orbital-laser') {
      score -= 4.5;
    }

    if (BLITZ_MOBILITY_BACKPACKS.has(strat.id)) {
      score += 2.8;
    }
  }

  // B-100 Portable Hellbomb calibration: strong on Automaton Blitz / D8-D10 Blitz, lower on bug Blitz D1-D7 & Defense
  if (strat.id === 'b-100-portable-hellbomb') {
    if (request.missionType === 'blitz') {
      if (request.faction === 'automatons') {
        score += 1.2;
      } else if (request.faction === 'terminids' && difficulty !== 'd8_d10') {
        score -= 2.8;
      } else if (difficulty === 'd8_d10') {
        score += 0.4;
      }
    } else if (request.missionType === 'defense') {
      score -= 2.0;
    }
  }

  // E/AT-12 calibration: high bonus only on static Defense (20m)
  if (strat.id === 'e-at-12-anti-tank-emplacement') {
    if (request.missionType === 'defense') {
      score += 0.5;
    } else {
      score -= 2.5;
    }
  }

  // Pass 2: Armor -> Stratagems
  const armorClass = context.armor?.armorClass;
  const passiveId = context.armor?.armorPassive?.id ?? '';

  if (armorClass === 'heavy') {
    if (strat.id === 'sh-32-shield-generator-pack') {
      score -= 1.8;
    }
    if (
      MOBILITY_BACKPACKS.has(strat.id) ||
      (strat.id === 'b-1-supply-pack' && request.missionType !== 'defense')
    ) {
      score += 0.8;
    }
  } else if (armorClass === 'light') {
    if (strat.id === 'sh-32-shield-generator-pack') {
      score += request.faction === 'automatons' ? 2.0 : 1.0;
    }
  }

  if (passiveId === 'fortified' && strat.id === 'sh-32-shield-generator-pack') {
    score -= 1.0;
  }

  if (
    RECOIL_REDUCTION_PASSIVES.has(passiveId) &&
    HIGH_RECOIL_SUPPORT_WEAPONS.has(strat.id)
  ) {
    score += 1.4;
  }

  if (
    passiveId === 'peak_physique' &&
    HEAVY_ERGONOMICS_SUPPORT_WEAPONS.has(strat.id)
  ) {
    score += 1.6;
  }

  if (passiveId === 'inflammable') {
    if (FIRE_SUPPORT_STRATS.has(strat.id)) {
      score += 1.8;
    } else if (FIRE_AREA_STRATS.has(strat.id)) {
      score += 0.8;
    }
  } else if (passiveId === 'advanced_filtration') {
    if (GAS_STRATS.has(strat.id)) {
      score += 1.8;
    }
  } else if (passiveId === 'electrical_conduit') {
    if (ARC_STRATS.has(strat.id)) {
      score += 1.8;
    }
  } else if (MULTI_ELEMENTAL_PASSIVES.has(passiveId)) {
    if (
      FIRE_SUPPORT_STRATS.has(strat.id) ||
      GAS_STRATS.has(strat.id) ||
      ARC_STRATS.has(strat.id)
    ) {
      score += 0.9;
    }
  }

  // Pass 2: Primary -> 3rd slot & backpack
  if (context.lightPenPrimary && VERSATILE_MED_HEAVY_PEN_SUPPORTS.has(strat.id)) {
    score += 1.3;
  }

  if (context.spawnerPrimary) {
    if (REDUNDANT_SPAWNER_SUPPORTS.has(strat.id)) {
      score -= 1.1;
    }
    if (PURE_AT_SUPPORTS.has(strat.id)) {
      score += 0.8;
    }
  }

  if (context.explosivePrimary) {
    if (hasTag(effectiveTags, 'close_range_safe')) {
      score += 1.0;
    }
    if (CLOSE_CLEAR_SUPPORTS_AND_DRONES.has(strat.id)) {
      score += 0.6;
    }
  }

  if (context.oneHandedPrimary) {
    if (request.faction === 'automatons') {
      if (strat.id === 'sh-20-ballistic-shield-backpack') {
        score += 2.8;
      } else if (strat.id === 'sh-51-directional-shield') {
        score += 1.4;
      }
    } else if (
      strat.id === 'sh-20-ballistic-shield-backpack' ||
      strat.id === 'sh-51-directional-shield'
    ) {
      score += 0.6;
    }
  }

  if (
    context.ammoHungryPrimary &&
    strat.id === 'b-1-supply-pack' &&
    request.missionType !== 'defense'
  ) {
    score += 1.6;
  }

  // Pass 2: Secondary & Grenade -> Stratagems
  if (context.hasPocketAt) {
    const isBackpackDroneOrSupport =
      hasTag(effectiveTags, 'backpack') &&
      (hasTag(effectiveTags, 'chaff') || hasTag(effectiveTags, 'med_pen')) &&
      !isSupportWeaponStratagem(strat);
    if (POCKET_AT_FLEX_SUPPORTS.has(strat.id) || isBackpackDroneOrSupport) {
      score += 1.3;
    }
    if (PURE_AT_LAUNCHERS.has(strat.id)) {
      score -= 0.3;
    }
  }

  if (
    context.hasGrenadePistol &&
    strat.id === 'eagle-airstrike' &&
    !(request.faction === 'terminids' && request.missionType === 'blitz')
  ) {
    score -= 1.2;
  }

  if (context.hasStunGrenade && STUN_PRECISION_STRATS.has(strat.id)) {
    score += 1.6;
  }

  // Playstyle tweaks for stratagems
  if (request.playstyle === 'speedrun_stealth' && (strat.id === 'lift-850-jump-pack' || strat.id === 'lift-182-warp-pack' || strat.id === 'lift-860-hover-pack')) {
    score += 1.8;
  }
  if (request.playstyle === 'tank_survival' && (strat.id === 'sh-32-shield-generator-pack' || strat.id === 'sh-20-ballistic-shield-backpack' || strat.id === 'sh-51-directional-shield' || strat.id === 'b-1-supply-pack')) {
    score += 1.8;
  }

  return score;
}

function isValidStratagemCombo(
  combo: Stratagem[],
  request: LoadoutRequest,
  profile: UserProfile
): boolean {
  const ids = new Set<string>();
  let eagles = 0;
  let backpacks = 0;
  let totalSupports = 0;
  let exosuits = 0;
  let emplacements = 0;
  let sentries = 0;
  const maxSentries = getMaxSentries(request, profile);

  for (const s of combo) {
    if (ids.has(s.id)) return false;
    ids.add(s.id);
    if (request.missionType === 'defense' && WIDE_ORBITAL_BARRAGES.has(s.id)) {
      return false;
    }
    if (hasTag(s.tags, 'eagle')) eagles += 1;
    if (hasTag(s.tags, 'backpack')) backpacks += 1;
    if (isSupportWeaponStratagem(s)) totalSupports += 1;
    if (hasTag(s.tags, 'exosuit')) exosuits += 1;
    if (hasTag(s.tags, 'emplacement')) emplacements += 1;
    if (hasTag(s.tags, 'sentry')) sentries += 1;
  }

  if (eagles > 2) return false;
  if (backpacks > 1) return false;
  if (exosuits > 1) return false;
  if (emplacements > 1) return false;
  if (maxSentries !== null && sentries > maxSentries) return false;
  if (totalSupports > 1) return false;

  return true;
}

function computeCoverage(
  equipment: Array<WarbondItem | null>,
  stratagems: Stratagem[],
  faction: FactionId
): RoleCoverage {
  const roleScore = (role: RoleTag): number => {
    let best = 0;
    let count = 0;
    for (const item of equipment) {
      if (!item || !hasTag(item.tags, role)) continue;
      const r = item.factionRatings?.[faction] ?? 5;
      if (r > best) best = r;
      if (r >= 5) count += 1;
    }
    for (const s of stratagems) {
      if (!hasTag(getEffectiveStratagemTags(s, faction), role)) continue;
      const r = s.factionRatings[faction] ?? 5;
      if (r > best) best = r;
      if (r >= 5) count += 1;
    }
    if (best === 0) return 0;
    const raw = best * 8 + Math.min(20, Math.max(0, count - 1) * 10);
    return Math.min(100, Math.round(raw));
  };

  return {
    chaff: roleScore('chaff'),
    medPen: roleScore('med_pen'),
    antiTank: roleScore('anti_tank'),
    spawner: roleScore('spawner'),
  };
}

function computeComboPenalties(
  combo: Stratagem[],
  request: LoadoutRequest
): number {
  let penalty = 0;
  let eagles = 0;
  let narrowAtCount = 0;
  let hasSoloSilo = false;
  let hasPermanentSupport = false;
  let hasAnySupport = false;

  for (const s of combo) {
    if (hasTag(s.tags, 'eagle')) eagles += 1;
    if (NARROW_AT_STRIKES.has(s.id)) narrowAtCount += 1;
    if (s.id === 'ms-11-solo-silo') hasSoloSilo = true;
    if (isPermanentSupportWeapon(s)) hasPermanentSupport = true;
    if (isSupportWeaponStratagem(s)) hasAnySupport = true;
  }

  // Soft penalty for 2nd Eagle (Eagle Rearm trap — relaxed on Blitz)
  if (eagles >= 2) {
    penalty += (request.missionType === 'blitz' ? 0.5 : 1.4) * (eagles - 1);
  }

  // Soft penalty for stacking narrow pinpoint AT strikes
  if (narrowAtCount >= 2) {
    penalty += 2.0 * (narrowAtCount - 1);
  }

  // MS-11 Solo Silo occupies the 3rd weapon slot with its targeting remote
  if (hasSoloSilo) {
    if (hasPermanentSupport) {
      penalty += 3.5;
    } else if (hasAnySupport) {
      penalty += 1.5;
    }
  }

  return penalty;
}

function evaluateComboScore(
  combo: Stratagem[],
  stratScores: Map<string, number>,
  equipmentTags: Set<RoleTag>,
  request: LoadoutRequest
): number {
  let total = 0;
  const comboTags = new Set<RoleTag>(equipmentTags);

  for (const s of combo) {
    total += stratScores.get(s.id) ?? 0;
    for (const t of getEffectiveStratagemTags(s, request.faction)) {
      comboTags.add(t);
    }
  }

  total -= computeComboPenalties(combo, request);

  // Role coverage bonus (especially strong in Solo Carry)
  const roleBonus = request.playstyle === 'solo_carry' ? 6.0 : 3.0;
  const requiredRoles: RoleTag[] = ['chaff', 'med_pen', 'anti_tank', 'spawner'];
  for (const role of requiredRoles) {
    if (comboTags.has(role)) {
      total += roleBonus;
    }
  }

  // On D8-D10, strongly prioritize having at least 1 dedicated anti-breach and 1 heavy AT stratagem
  if ((request.difficulty ?? 'd8_d10') === 'd8_d10') {
    if (
      combo.some(
        (s) =>
          ANTI_BREACH_STRATS.has(s.id) &&
          !(request.missionType === 'defense' && WIDE_ORBITAL_BARRAGES.has(s.id))
      )
    ) {
      total += 4.5;
    }
    if (combo.some((s) => HEAVY_AT_STRATS.has(s.id))) {
      total += 4.5;
    }
  }

  return total;
}

function pickOptimalStratagemCombo(
  pool: Stratagem[],
  stratScores: Map<string, number>,
  equipmentTags: Set<RoleTag>,
  request: LoadoutRequest,
  profile: UserProfile,
  fixedBySlot: Partial<Record<LoadoutSlotKey, Stratagem>>
): Stratagem[] {
  const fixedList: Stratagem[] = [];
  const fixedIds = new Set<string>();
  for (const key of STRATAGEM_SLOT_KEYS) {
    const s = fixedBySlot[key];
    if (s && !fixedIds.has(s.id)) {
      fixedList.push(s);
      fixedIds.add(s.id);
    }
  }

  const targetCount = Math.min(4, pool.length);
  const remainingNeeded = Math.max(0, targetCount - fixedList.length);
  if (remainingNeeded === 0) return fixedList.slice(0, 4);

  const sortedPool = [...pool]
    .filter((s) => !fixedIds.has(s.id))
    .sort((a, b) => (stratScores.get(b.id) ?? 0) - (stratScores.get(a.id) ?? 0));

  // Build candidate set: top items + best item covering each core role + support weapons + anti-breach/heavy AT/non-sentry + fillers
  const candidateMap = new Map<string, Stratagem>();
  for (const s of sortedPool.slice(0, 14)) {
    candidateMap.set(s.id, s);
  }
  const coreRoles: RoleTag[] = ['chaff', 'med_pen', 'anti_tank', 'spawner', 'eagle', 'orbital', 'sentry'];
  for (const role of coreRoles) {
    const bestForRole = sortedPool.find((s) => hasTag(s.tags, role));
    if (bestForRole) candidateMap.set(bestForRole.id, bestForRole);
  }
  for (const s of sortedPool.filter(isSupportWeaponStratagem).slice(0, 4)) {
    candidateMap.set(s.id, s);
  }
  for (const s of sortedPool.filter((x) => ANTI_BREACH_STRATS.has(x.id)).slice(0, 2)) {
    candidateMap.set(s.id, s);
  }
  for (const s of sortedPool.filter((x) => HEAVY_AT_STRATS.has(x.id)).slice(0, 2)) {
    candidateMap.set(s.id, s);
  }
  for (const s of sortedPool.filter((x) => !hasTag(x.tags, 'sentry')).slice(0, 2)) {
    candidateMap.set(s.id, s);
  }
  for (const s of sortedPool) {
    if (candidateMap.size >= 28) break;
    candidateMap.set(s.id, s);
  }

  const candidates = Array.from(candidateMap.values()).sort(
    (a, b) => (stratScores.get(b.id) ?? 0) - (stratScores.get(a.id) ?? 0)
  );

  let bestCombo: Stratagem[] | null = null;
  let bestScore = -Infinity;

  const current: Stratagem[] = [...fixedList];
  const maxSentries = getMaxSentries(request, profile);

  // Backtracking with hard constraint pruning
  let eagles = current.filter((s) => hasTag(s.tags, 'eagle')).length;
  let backpacks = current.filter((s) => hasTag(s.tags, 'backpack')).length;
  let totalSupports = current.filter(isSupportWeaponStratagem).length;
  let exosuits = current.filter((s) => hasTag(s.tags, 'exosuit')).length;
  let emplacements = current.filter((s) => hasTag(s.tags, 'emplacement')).length;
  let sentries = current.filter((s) => hasTag(s.tags, 'sentry')).length;

  const hasAnySupportInPool = pool.some(isSupportWeaponStratagem);
  const requireSupportWeapon =
    request.missionType === 'standard' &&
    hasAnySupportInPool &&
    totalSupports === 0 &&
    remainingNeeded > 0;

  // Precompute max possible item score for branch bounding
  const maxItemScore = candidates.reduce(
    (m, s) => Math.max(m, stratScores.get(s.id) ?? 0),
    0
  );
  const roleBonus = request.playstyle === 'solo_carry' ? 6.0 : 3.0;
  const maxDifficultyComboBonus = (request.difficulty ?? 'd8_d10') === 'd8_d10' ? 9.0 : 0;
  const maxTotalPossibleRoleBonus = roleBonus * 4 + maxDifficultyComboBonus;

  const dfs = (startIdx: number, slotsLeft: number) => {
    if (slotsLeft === 0) {
      const score = evaluateComboScore(current, stratScores, equipmentTags, request);
      if (score > bestScore) {
        bestScore = score;
        bestCombo = [...current];
      }
      return;
    }

    if (candidates.length - startIdx < slotsLeft) return;

    // Conservative upper bound prune
    if (bestCombo !== null) {
      let currentSum = 0;
      for (const s of current) currentSum += stratScores.get(s.id) ?? 0;
      const upperBound =
        currentSum + slotsLeft * maxItemScore + maxTotalPossibleRoleBonus;
      if (upperBound < bestScore - 0.01) return;
    }

    for (let i = startIdx; i <= candidates.length - slotsLeft; i += 1) {
      const s = candidates[i];
      if (request.missionType === 'defense' && WIDE_ORBITAL_BARRAGES.has(s.id)) {
        continue;
      }
      const addEagle = hasTag(s.tags, 'eagle') ? 1 : 0;
      const addBackpack = hasTag(s.tags, 'backpack') ? 1 : 0;
      const addSup = isSupportWeaponStratagem(s) ? 1 : 0;
      const addExo = hasTag(s.tags, 'exosuit') ? 1 : 0;
      const addEmplacement = hasTag(s.tags, 'emplacement') ? 1 : 0;
      const addSentry = hasTag(s.tags, 'sentry') ? 1 : 0;

      // Enforce hard constraints only on newly added items (so fixed manual overrides still complete)
      if (eagles + addEagle > 2 && addEagle > 0) continue;
      if (backpacks + addBackpack > 1 && addBackpack > 0) continue;
      if (totalSupports + addSup > 1 && addSup > 0) continue;
      if (exosuits + addExo > 1 && addExo > 0) continue;
      if (emplacements + addEmplacement > 1 && addEmplacement > 0) continue;
      if (maxSentries !== null && sentries + addSentry > maxSentries && addSentry > 0) continue;
      if (requireSupportWeapon && totalSupports === 0 && slotsLeft === 1 && addSup === 0) {
        continue;
      }

      current.push(s);
      eagles += addEagle;
      backpacks += addBackpack;
      totalSupports += addSup;
      exosuits += addExo;
      emplacements += addEmplacement;
      sentries += addSentry;

      dfs(i + 1, slotsLeft - 1);

      current.pop();
      eagles -= addEagle;
      backpacks -= addBackpack;
      totalSupports -= addSup;
      exosuits -= addExo;
      emplacements -= addEmplacement;
      sentries -= addSentry;
    }
  };

  dfs(0, remainingNeeded);

  if (bestCombo) {
    // 1-opt local optimality polish over full unlocked pool so no valid alternative outscores its slot
    const polished: Stratagem[] = [...bestCombo];
    for (let pass = 0; pass < 4; pass += 1) {
      let improved = false;
      for (let i = 0; i < polished.length; i += 1) {
        if (fixedIds.has(polished[i].id)) continue;
        const usedIds = new Set(polished.map((s) => s.id));
        for (const candidate of sortedPool) {
          if (usedIds.has(candidate.id)) continue;
          const trial = [...polished];
          trial[i] = candidate;
          if (!isValidStratagemCombo(trial, request, profile)) continue;
          if (
            request.missionType === 'standard' &&
            hasAnySupportInPool &&
            !trial.some(isSupportWeaponStratagem)
          ) {
            continue;
          }
          const trialScore = evaluateComboScore(
            trial,
            stratScores,
            equipmentTags,
            request
          );
          if (trialScore > bestScore + 1e-9) {
            polished[i] = candidate;
            bestScore = trialScore;
            improved = true;
            break;
          }
        }
      }
      if (!improved) break;
    }
    return polished;
  }

  // Fallback for ultra-small beginner pools where hard constraints can't fill all 4 slots
  const greedy = [...fixedList];
  if (
    request.missionType === 'standard' &&
    hasAnySupportInPool &&
    !greedy.some(isSupportWeaponStratagem) &&
    greedy.length < targetCount
  ) {
    const firstSup = sortedPool.find(
      (s) =>
        isSupportWeaponStratagem(s) &&
        !greedy.some((x) => x.id === s.id) &&
        isValidStratagemCombo([...greedy, s], request, profile)
    );
    if (firstSup) greedy.push(firstSup);
  }
  for (const s of sortedPool) {
    if (greedy.length >= targetCount) break;
    if (greedy.some((x) => x.id === s.id)) continue;
    const trial = [...greedy, s];
    if (isValidStratagemCombo(trial, request, profile)) {
      greedy.push(s);
    }
  }
  return greedy;
}

function buildEquipmentUpgradeHint(
  currentScore: number,
  lockedPool: WarbondItem[],
  scoreFn: (item: WarbondItem) => number
): LoadoutUpgradeHint | null {
  let best: WarbondItem | null = null;
  let bestScore = -Infinity;
  for (const item of lockedPool) {
    const s = scoreFn(item);
    if (s > bestScore) {
      bestScore = s;
      best = item;
    }
  }
  if (!best || bestScore - currentScore < 0.8) return null;
  const wb = WARBOND_BY_ID[best.warbondId];
  return {
    name: { nameEn: best.nameEn, nameRu: best.nameRu },
    itemNameRu: best.nameRu,
    sourceRu: itemSourceRu(best),
    scoreDelta: round1(bestScore - currentScore),
    warbondId: best.warbondId,
    warbondNameEn: wb ? wb.nameEn : best.warbondId,
    warbondNameRu: wb ? wb.nameRu : best.warbondId,
    page: best.page,
  };
}

function buildStratagemUpgradeHint(
  currentScore: number,
  lockedPool: Stratagem[],
  stratScores: Map<string, number>
): LoadoutUpgradeHint | null {
  let best: Stratagem | null = null;
  let bestScore = -Infinity;
  for (const s of lockedPool) {
    const sc = stratScores.get(s.id) ?? 0;
    if (sc > bestScore) {
      bestScore = sc;
      best = s;
    }
  }
  if (!best || bestScore - currentScore < 0.8) return null;
  const hint: LoadoutUpgradeHint = {
    name: { nameEn: best.nameEn, nameRu: best.nameRu },
    itemNameRu: best.nameRu,
    sourceRu: stratagemSourceRu(best),
    scoreDelta: round1(bestScore - currentScore),
  };
  if (best.warbondId) {
    const wb = WARBOND_BY_ID[best.warbondId];
    const linkedItem = best.warbondItemId
      ? WARBOND_ITEM_BY_ID[best.warbondItemId]
      : undefined;
    hint.warbondId = best.warbondId;
    hint.warbondNameEn = wb ? wb.nameEn : best.warbondId;
    hint.warbondNameRu = wb ? wb.nameRu : best.warbondId;
    if (linkedItem?.page) {
      hint.page = linkedItem.page;
    }
  }
  return hint;
}

function makeEquipmentSlot(
  slotKey: LoadoutSlotKey,
  chosen: WarbondItem | null,
  unlockedPool: WarbondItem[],
  lockedPool: WarbondItem[],
  scoreFn: (item: WarbondItem) => number
): LoadoutSlotItem | null {
  if (!chosen) return null;
  const score = round1(scoreFn(chosen));
  const alternatives = unlockedPool
    .filter((i) => i.id !== chosen.id)
    .map((i) => ({
      id: i.id,
      name: { nameEn: i.nameEn, nameRu: i.nameRu },
      nameRu: i.nameRu,
      score: round1(scoreFn(i)),
      ...(i.armorClass ? { armorClass: i.armorClass } : {}),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return {
    slotKey,
    id: chosen.id,
    name: { nameEn: chosen.nameEn, nameRu: chosen.nameRu },
    score,
    ...(chosen.armorClass ? { armorClass: chosen.armorClass } : {}),
    subtitleRu:
      chosen.type === 'armor' && chosen.armorPassive
        ? `${chosen.armorPassive.nameRu} — ${chosen.armorPassive.summaryRu}`
        : chosen.notesRu,
    alternatives,
    upgradeHint: buildEquipmentUpgradeHint(score, lockedPool, scoreFn),
  };
}

export function solveLoadout(
  request: LoadoutRequest,
  profile: UserProfile,
  languageMode: LanguageMode = 'en-ru'
): LoadoutResult {
  const effectiveRequest: LoadoutRequest = {
    ...request,
    difficulty: request.difficulty ?? 'd8_d10',
  };
  const unlockedItems = getUnlockedItemSet(profile);
  const unlockedStrats = getUnlockedStratagemSet(profile);
  const overrides = effectiveRequest.overrides ?? {};
  const takenBoosters = new Set(effectiveRequest.takenBoosters);

  const unlockedEquipment = FULL_ITEM_POOL.filter((i) => unlockedItems.has(i.id));
  const lockedEquipment = profile.unlockAll
    ? []
    : FULL_ITEM_POOL.filter((i) => !unlockedItems.has(i.id));

  const unlockedStratPool = STRATAGEMS.filter((s) => unlockedStrats.has(s.id));
  const lockedStratPool = profile.unlockAll
    ? []
    : STRATAGEMS.filter((s) => !unlockedStrats.has(s.id));

  const primaries = unlockedEquipment.filter((i) => i.type === 'primary');
  const secondaries = unlockedEquipment.filter((i) => i.type === 'secondary');
  const grenades = unlockedEquipment.filter((i) => i.type === 'grenade');
  const armors = unlockedEquipment.filter((i) => i.type === 'armor');
  const availableBoosters = unlockedEquipment.filter(
    (i) => i.type === 'booster' && (!takenBoosters.has(i.id) || i.id === overrides.booster)
  );

  const pickItem = (
    pool: WarbondItem[],
    overrideId: string | undefined,
    scoreFn: (item: WarbondItem) => number
  ): WarbondItem | null => {
    if (overrideId) {
      const forced = pool.find((i) => i.id === overrideId);
      if (forced) return forced;
    }
    if (pool.length === 0) return null;
    return [...pool].sort((a, b) => scoreFn(b) - scoreFn(a))[0];
  };

  // Step 1: Primary (aware of whether any Inflammable armor is unlocked for Double-Edge Sickle)
  const hasInflammableArmor = armors.some(
    (a) => a.armorPassive?.id === 'inflammable'
  );
  const primaryScoreFn = (item: WarbondItem) =>
    scoreItemBase(item, effectiveRequest, { hasInflammableArmor });
  const primary = pickItem(primaries, overrides.primary, primaryScoreFn);
  const explosivePrimary = hasTag(primary?.tags, 'explosive_primary');
  const isDoubleEdgeSickle = primary?.id === 'las-17-double-edge-sickle';
  const heatNoMagPrimary = Boolean(primary && HEAT_NO_MAG_PRIMARIES.has(primary.id));

  // Step 2: Secondary (aware of explosivePrimary safety rule)
  const secondaryScoreFn = (item: WarbondItem) =>
    scoreItemBase(item, effectiveRequest, { explosivePrimary });
  const secondary = pickItem(secondaries, overrides.secondary, secondaryScoreFn);

  // Step 3: Grenade
  const grenadeScoreFn = (item: WarbondItem) => scoreItemBase(item, effectiveRequest);
  const grenade = pickItem(grenades, overrides.grenade, grenadeScoreFn);

  // Step 4: Armor (aware of explosivePrimary, Double-Edge Sickle, and heat-primary Siege-Ready rule)
  const armorScoreFn = (item: WarbondItem) =>
    scoreItemBase(item, effectiveRequest, {
      explosivePrimary,
      isDoubleEdgeSickle,
      heatNoMagPrimary,
    });
  const armor = pickItem(armors, overrides.armor, armorScoreFn);

  // Step 5: Booster (excluding takenBoosters; Vitality boosts Double-Edge Sickle)
  const boosterScoreFn = (item: WarbondItem) =>
    scoreItemBase(item, effectiveRequest, { isDoubleEdgeSickle });
  const booster = pickItem(availableBoosters, overrides.booster, boosterScoreFn);

  // Step 6: Pass 2 — Stratagems with hard constraints & reactive equipment context
  const hasPocketAt =
    Boolean(grenade && AT_POCKET_GRENADES.has(grenade.id)) ||
    Boolean(secondary && AT_POCKET_SECONDARIES.has(secondary.id));

  const equipmentContext: EquipmentContext = {
    primary,
    secondary,
    grenade,
    armor,
    booster,
    explosivePrimary,
    lightPenPrimary: Boolean(
      primary &&
        hasTag(primary.tags, 'chaff') &&
        !hasTag(primary.tags, 'med_pen') &&
        !hasTag(primary.tags, 'anti_tank')
    ),
    spawnerPrimary: Boolean(primary && hasTag(primary.tags, 'spawner')),
    oneHandedPrimary: Boolean(primary && ONE_HANDED_PRIMARIES.has(primary.id)),
    ammoHungryPrimary: Boolean(primary && AMMO_HUNGRY_PRIMARIES.has(primary.id)),
    hasPocketAt,
    hasGrenadePistol: secondary?.id === 'gp-31-grenade-pistol',
    hasStunGrenade: Boolean(grenade && STUN_GRENADES.has(grenade.id)),
  };

  const stratScores = new Map<string, number>();
  for (const s of STRATAGEMS) {
    stratScores.set(
      s.id,
      scoreStratagem(s, effectiveRequest, profile, equipmentContext)
    );
  }

  const fixedBySlot: Partial<Record<LoadoutSlotKey, Stratagem>> = {};
  for (const key of STRATAGEM_SLOT_KEYS) {
    const ovId = overrides[key];
    if (!ovId) continue;
    const found = unlockedStratPool.find((s) => s.id === ovId);
    if (found) fixedBySlot[key] = found;
  }

  const equipmentTags = new Set<RoleTag>();
  for (const item of [primary, secondary, grenade, armor]) {
    if (!item?.tags) continue;
    for (const t of item.tags) equipmentTags.add(t);
  }

  const chosenStrats = pickOptimalStratagemCombo(
    unlockedStratPool,
    stratScores,
    equipmentTags,
    effectiveRequest,
    profile,
    fixedBySlot
  );

  // Preserve exact slot assignment for manually overridden stratagem slots
  const assignedStrats: Array<Stratagem | null> = [null, null, null, null];
  const placedIds = new Set<string>();
  STRATAGEM_SLOT_KEYS.forEach((key, idx) => {
    const fixed = fixedBySlot[key];
    if (fixed && !placedIds.has(fixed.id)) {
      assignedStrats[idx] = fixed;
      placedIds.add(fixed.id);
    }
  });
  const remainingChosen = chosenStrats.filter((s) => !placedIds.has(s.id));
  let rIdx = 0;
  for (let i = 0; i < 4; i += 1) {
    if (!assignedStrats[i] && rIdx < remainingChosen.length) {
      assignedStrats[i] = remainingChosen[rIdx];
      rIdx += 1;
    }
  }

  const slots: Record<LoadoutSlotKey, LoadoutSlotItem | null> = {
    primary: makeEquipmentSlot(
      'primary',
      primary,
      primaries,
      lockedEquipment.filter((i) => i.type === 'primary'),
      primaryScoreFn
    ),
    secondary: makeEquipmentSlot(
      'secondary',
      secondary,
      secondaries,
      lockedEquipment.filter((i) => i.type === 'secondary'),
      secondaryScoreFn
    ),
    grenade: makeEquipmentSlot(
      'grenade',
      grenade,
      grenades,
      lockedEquipment.filter((i) => i.type === 'grenade'),
      grenadeScoreFn
    ),
    armor: makeEquipmentSlot(
      'armor',
      armor,
      armors,
      lockedEquipment.filter((i) => i.type === 'armor'),
      armorScoreFn
    ),
    booster: makeEquipmentSlot(
      'booster',
      booster,
      availableBoosters,
      lockedEquipment.filter((i) => i.type === 'booster' && !takenBoosters.has(i.id)),
      boosterScoreFn
    ),
    stratagem1: null,
    stratagem2: null,
    stratagem3: null,
    stratagem4: null,
  };

  const finalStratList = assignedStrats.filter((s): s is Stratagem => s !== null);

  STRATAGEM_SLOT_KEYS.forEach((slotKey, idx) => {
    const chosen = assignedStrats[idx];
    if (!chosen) {
      slots[slotKey] = null;
      return;
    }
    const others = assignedStrats.filter(
      (s, j): s is Stratagem => s !== null && j !== idx
    );
    const otherIds = new Set(others.map((s) => s.id));
    const othersHasSupport = others.some(isSupportWeaponStratagem);
    const chosenPenaltyDelta =
      computeComboPenalties([...others, chosen], effectiveRequest) -
      computeComboPenalties(others, effectiveRequest);
    const chosenEffectiveScore =
      (stratScores.get(chosen.id) ?? 0) - chosenPenaltyDelta;
    const currentScore = round1(chosenEffectiveScore);
    const chosenComboScore = evaluateComboScore(
      [...others, chosen],
      stratScores,
      equipmentTags,
      effectiveRequest
    );
    const mustKeepSupport =
      effectiveRequest.missionType === 'standard' &&
      !othersHasSupport &&
      isSupportWeaponStratagem(chosen);

    const scoredCandidates = unlockedStratPool
      .filter((s) => s.id !== chosen.id && !otherIds.has(s.id))
      .filter((s) => !(othersHasSupport && isSupportWeaponStratagem(s)))
      .filter((s) => !mustKeepSupport || isSupportWeaponStratagem(s))
      .filter((s) => isValidStratagemCombo([...others, s], effectiveRequest, profile))
      .map((s) => {
        const altComboScore = evaluateComboScore(
          [...others, s],
          stratScores,
          equipmentTags,
          effectiveRequest
        );
        const altEffectiveScore =
          chosenEffectiveScore + (altComboScore - chosenComboScore);
        return { strat: s, effectiveScore: altEffectiveScore };
      })
      .sort(
        (a, b) =>
          b.effectiveScore - a.effectiveScore ||
          (stratScores.get(b.strat.id) ?? 0) - (stratScores.get(a.strat.id) ?? 0)
      );

    let altEntries: typeof scoredCandidates;
    if (isSupportWeaponStratagem(chosen)) {
      const supportAlts = scoredCandidates.filter((c) =>
        isSupportWeaponStratagem(c.strat)
      );
      if (supportAlts.length >= 3) {
        altEntries = supportAlts.slice(0, 3);
      } else {
        const supportAltIds = new Set(supportAlts.map((c) => c.strat.id));
        const fillers = scoredCandidates.filter(
          (c) => !supportAltIds.has(c.strat.id)
        );
        altEntries = [...supportAlts, ...fillers].slice(0, 3);
      }
    } else {
      altEntries = scoredCandidates.slice(0, 3);
    }

    const alternatives = altEntries
      .map(({ strat: s, effectiveScore }) => ({
        id: s.id,
        name: { nameEn: s.nameEn, nameRu: s.nameRu },
        nameRu: s.nameRu,
        score: round1(effectiveScore),
      }))
      .sort((a, b) => b.score - a.score);

    slots[slotKey] = {
      slotKey,
      id: chosen.id,
      name: { nameEn: chosen.nameEn, nameRu: chosen.nameRu },
      score: currentScore,
      subtitleRu: chosen.notesRu,
      alternatives,
      upgradeHint: buildStratagemUpgradeHint(currentScore, lockedStratPool, stratScores),
    };
  });

  const coverage = computeCoverage(
    [primary, secondary, grenade, armor],
    finalStratList,
    effectiveRequest.faction
  );

  // Synergy notes & warnings
  const synergyNotesRu: string[] = [];
  const warningsRu: string[] = [];
  const isRuOnly = languageMode === 'ru';
  const isEnOnly = languageMode === 'en';
  const itemLabel = (item: { nameEn: string; nameRu: string }): string =>
    isRuOnly ? item.nameRu : item.nameEn;

  const hangarTier = getShipTier(profile, 'hangar');
  if (hangarTier >= 3) {
    if (finalStratList.some((s) => s.id === 'eagle-500kg-bomb')) {
      synergyNotesRu.push(
        isEnOnly
          ? 'Hangar T3 unlocked: Eagle 500kg penalty lifted with 2 charges before rearm.'
          : isRuOnly
            ? 'Ангар T3 открыт: Орел: бомба [500 кг] без штрафа и с 2 зарядами до перезарядки.'
            : 'Ангар T3 открыт: Eagle 500kg без штрафа и с 2 зарядами до перезарядки.'
      );
    }
  } else if (unlockedStrats.has('eagle-500kg-bomb')) {
    synergyNotesRu.push(
      isEnOnly
        ? 'Hangar T3 locked: Eagle 500kg penalized in favor of Eagle Airstrike / Strafing Run.'
        : isRuOnly
          ? 'Ангар T3 не открыт: на Орел: бомба [500 кг] действует штраф в пользу Орел: воздушный налет / Орел: бреющий полет.'
          : 'Ангар T3 не открыт: на Eagle 500kg действует штраф в пользу Airstrike / Strafing Run.'
    );
  }

  const roboticsTier = getShipTier(profile, 'robotics');
  if (roboticsTier < 2 && unlockedStratPool.some((s) => hasTag(s.tags, 'sentry'))) {
    synergyNotesRu.push(
      isEnOnly
        ? 'Robotics Workshop < T2: sentries are penalized without the +50% ammo and fast turn-rate upgrades.'
        : isRuOnly
          ? 'Роботехнический цех < T2: турели получают штраф из-за непрокачанной ветки (нет +50% патронов и быстрого разворота).'
          : 'Роботехнический цех (Robotics) < T2: турели получают штраф из-за непрокачанной ветки (нет +50% патронов и быстрого разворота).'
    );
  }

  // Armor-driven active synergies (only when BOTH components are in final build)
  const armorPassive = armor?.armorPassive;
  const armorPassiveId = armorPassive?.id ?? '';

  // Double-Edge Sickle ↔ Inflammable armor & Vitality Enhancement synergy
  if (isDoubleEdgeSickle && primary) {
    if (armor && armorPassive && armorPassiveId === 'inflammable') {
      const hasVitality = booster?.id === 'booster-vitality-enhancement';
      synergyNotesRu.push(
        isEnOnly
          ? `${itemLabel(primary)} + ${itemLabel(armor)} (${itemLabel(armorPassive)})${hasVitality && booster ? ` + ${itemLabel(booster)}` : ''}: −75% fire damage prevents self-burn during sustained AP4 fire.`
          : `${itemLabel(primary)} + ${itemLabel(armor)} (${itemLabel(armorPassive)})${hasVitality && booster ? ` + ${itemLabel(booster)}` : ''}: −75% урона от огня гасит самоподжог при перегреве.`
      );
    } else {
      warningsRu.push(
        isEnOnly
          ? `${itemLabel(primary)} without Inflammable armor will rapidly burn the player on overheat.`
          : `${itemLabel(primary)} без огнеупорной брони (Inflammable) быстро сжигает игрока при перегреве.`
      );
    }
  }

  if (armor && armorPassive && RECOIL_REDUCTION_PASSIVES.has(armorPassiveId)) {
    const recoilWeapon = finalStratList.find((s) => HIGH_RECOIL_SUPPORT_WEAPONS.has(s.id));
    if (recoilWeapon) {
      const passiveLabel = itemLabel(armorPassive);
      const weaponLabel = itemLabel(recoilWeapon);
      synergyNotesRu.push(
        isEnOnly
          ? `${passiveLabel} (${itemLabel(armor)}) + ${weaponLabel}: −30% recoil stabilizes sustained fire.`
          : `${passiveLabel} (${itemLabel(armor)}) + ${weaponLabel}: −30% отдачи стабилизирует огонь.`
      );
    }
  }

  if (armor?.armorClass === 'heavy') {
    const heavyPack = finalStratList.find(
      (s) => MOBILITY_BACKPACKS.has(s.id) || s.id === 'b-1-supply-pack'
    );
    if (heavyPack) {
      synergyNotesRu.push(
        isEnOnly
          ? `Heavy armor (${itemLabel(armor)}) + ${itemLabel(heavyPack)}: offsets mobility or sustains long fights.`
          : `Тяжёлая броня (${itemLabel(armor)}) + ${itemLabel(heavyPack)}: компенсирует мобильность или держит затяжной бой.`
      );
    }
  } else if (armor?.armorClass === 'light') {
    const shieldPack = finalStratList.find((s) => s.id === 'sh-32-shield-generator-pack');
    if (shieldPack) {
      synergyNotesRu.push(
        isEnOnly
          ? `Light armor (${itemLabel(armor)}) + ${itemLabel(shieldPack)}: compensates for low armor rating.`
          : `Лёгкая броня (${itemLabel(armor)}) + ${itemLabel(shieldPack)}: компенсирует низкую защиту.`
      );
    }
  }

  if (armor && armorPassive && armorPassiveId === 'peak_physique') {
    const heavyErgoWeapon = finalStratList.find((s) =>
      HEAVY_ERGONOMICS_SUPPORT_WEAPONS.has(s.id)
    );
    if (heavyErgoWeapon) {
      synergyNotesRu.push(
        isEnOnly
          ? `${itemLabel(armorPassive)} + ${itemLabel(heavyErgoWeapon)}: faster handling for heavy support weapon.`
          : `${itemLabel(armorPassive)} + ${itemLabel(heavyErgoWeapon)}: ускоренная эргономика тяжёлого оружия поддержки.`
      );
    }
  }

  if (armor && armorPassive) {
    let matchedElem: Stratagem | undefined;
    if (armorPassiveId === 'inflammable') {
      matchedElem = finalStratList.find(
        (s) => FIRE_SUPPORT_STRATS.has(s.id) || FIRE_AREA_STRATS.has(s.id)
      );
    } else if (armorPassiveId === 'advanced_filtration') {
      matchedElem = finalStratList.find((s) => GAS_STRATS.has(s.id));
    } else if (armorPassiveId === 'electrical_conduit') {
      matchedElem = finalStratList.find((s) => ARC_STRATS.has(s.id));
    } else if (MULTI_ELEMENTAL_PASSIVES.has(armorPassiveId)) {
      matchedElem = finalStratList.find(
        (s) =>
          FIRE_SUPPORT_STRATS.has(s.id) ||
          GAS_STRATS.has(s.id) ||
          ARC_STRATS.has(s.id)
      );
    }
    if (matchedElem) {
      synergyNotesRu.push(
        isEnOnly
          ? `${itemLabel(armorPassive)} + ${itemLabel(matchedElem)}: elemental resistance covers friendly/self hazards.`
          : `${itemLabel(armorPassive)} + ${itemLabel(matchedElem)}: стихийный резист снижает урон от своих эффектов.`
      );
    }
  }

  // Primary-driven active synergies
  if (equipmentContext.oneHandedPrimary && primary) {
    const shieldStrat = finalStratList.find(
      (s) =>
        s.id === 'sh-20-ballistic-shield-backpack' ||
        s.id === 'sh-51-directional-shield'
    );
    if (shieldStrat) {
      synergyNotesRu.push(
        isEnOnly
          ? `${itemLabel(primary)} + ${itemLabel(shieldStrat)}: one-handed firing with frontal shield cover.`
          : `${itemLabel(primary)} + ${itemLabel(shieldStrat)}: стрельба с одной руки под прикрытием щита.`
      );
    }
  }

  if (equipmentContext.lightPenPrimary && primary) {
    const penSupport = finalStratList.find((s) =>
      VERSATILE_MED_HEAVY_PEN_SUPPORTS.has(s.id)
    );
    if (penSupport) {
      synergyNotesRu.push(
        isEnOnly
          ? `${itemLabel(primary)} + ${itemLabel(penSupport)}: light-pen chaff clear backed by med/heavy armor pen.`
          : `${itemLabel(primary)} + ${itemLabel(penSupport)}: зачистка мелочи подкреплена средним/тяжёлым пробитием.`
      );
    }
  }

  if (explosivePrimary) {
    const safeSecondary =
      secondary && hasTag(secondary.tags, 'close_range_safe') ? secondary : null;
    const pairedStrat = finalStratList.find(
      (s) =>
        CLOSE_CLEAR_SUPPORTS_AND_DRONES.has(s.id) ||
        (equipmentContext.spawnerPrimary && PURE_AT_SUPPORTS.has(s.id))
    );
    if (safeSecondary || pairedStrat) {
      const partnerNames = [safeSecondary, pairedStrat]
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
        .map((x) => itemLabel(x))
        .join(' / ');
      synergyNotesRu.push(
        isEnOnly
          ? `Explosive primary (${primary ? itemLabel(primary) : ''}): paired with ${partnerNames} for safe close-range / AT balance.`
          : `Взрывное основное оружие: приоритет безопасного ближнего боя (${partnerNames}).`
      );
    }
  }

  if (equipmentContext.ammoHungryPrimary && primary) {
    const supplyPack = finalStratList.find((s) => s.id === 'b-1-supply-pack');
    if (supplyPack) {
      synergyNotesRu.push(
        isEnOnly
          ? `${itemLabel(primary)} + ${itemLabel(supplyPack)}: steady ammo economy for ammo-hungry primary.`
          : `${itemLabel(primary)} + ${itemLabel(supplyPack)}: стабильные боеприпасы для прожорливой основы.`
      );
    }
  }

  // Secondary & grenade active synergies
  const hasSupportOrDrone = finalStratList.some(
    (s) => POCKET_AT_FLEX_SUPPORTS.has(s.id) || (hasTag(s.tags, 'backpack') && !isSupportWeaponStratagem(s))
  );
  if (hasPocketAt && hasSupportOrDrone) {
    const pocketItem =
      grenade && AT_POCKET_GRENADES.has(grenade.id) ? grenade : secondary;
    const label = pocketItem
      ? itemLabel(pocketItem)
      : isEnOnly
        ? 'AT slot'
        : 'АТ-слот';
    synergyNotesRu.push(
      isEnOnly
        ? `Synergy with ${label}: pocket anti-tank frees support slot for machine guns, flamers, or drones.`
        : `Синергия с ${label}: карманный анти-танк позволяет брать пулемёт, огнемёт или дрона в поддержку.`
    );
  }

  if (equipmentContext.hasStunGrenade && grenade) {
    const precisionStrat = finalStratList.find((s) =>
      STUN_PRECISION_STRATS.has(s.id)
    );
    if (precisionStrat) {
      synergyNotesRu.push(
        isEnOnly
          ? `${itemLabel(grenade)} + ${itemLabel(precisionStrat)}: stun locks targets for pinpoint follow-ups.`
          : `${itemLabel(grenade)} + ${itemLabel(precisionStrat)}: оглушение фиксирует цель под точечный удар.`
      );
    }
  }

  if (
    equipmentContext.hasGrenadePistol &&
    secondary &&
    !finalStratList.some((s) => s.id === 'eagle-airstrike')
  ) {
    synergyNotesRu.push(
      isEnOnly
        ? `${itemLabel(secondary)} covers spawners — frees slot without Eagle Airstrike.`
        : `${itemLabel(secondary)} закрывает спавнеры — слот свободен без ${isRuOnly ? 'Орел: воздушный налет' : 'Eagle Airstrike'}.`
    );
  }

  if (
    finalStratList.some((s) => s.id === 'ms-11-solo-silo') &&
    finalStratList.some(isPermanentSupportWeapon)
  ) {
    warningsRu.push(
      isRuOnly
        ? 'Одиночная пусковая шахта использует пульт в 3-м слоте — она мешает постоянному оружию поддержки.'
        : 'MS-11 Solo Silo занимает 3-й слот пультом наведения — избегайте пары с постоянным оружием поддержки.'
    );
  }

  if (finalStratList.filter((s) => hasTag(s.tags, 'eagle')).length === 2) {
    warningsRu.push(
      isRuOnly
        ? 'В билде 2 стратагемы Орла — следите за общим таймером перезарядки Орла.'
        : 'В билде 2 стратагемы Орла — следите за общим таймером Eagle Rearm.'
    );
  }

  // Check hard constraint conflicts caused by manual overrides
  if (!isValidStratagemCombo(finalStratList, effectiveRequest, profile)) {
    warningsRu.push(
      'Ручная замена нарушает одно из жёстких ограничений (рюкзак, оружие поддержки, обитаемая установка, мех, лимит Орлов или турелей).'
    );
  }

  if (!booster) {
    warningsRu.push(
      isRuOnly
        ? 'Все открытые бустеры отмечены как занятые командой — откройте новый бустер в Инвентаре.'
        : 'Все открытые бустеры отмечены как занятые командой — откройте новый бустер в Armory.'
    );
  }

  const missingRoles: string[] = [];
  if (coverage.chaff === 0) missingRoles.push('Мелочь');
  if (coverage.medPen === 0) missingRoles.push('Средняя броня');
  if (coverage.antiTank === 0) missingRoles.push('Анти-танк');
  if (coverage.spawner === 0) missingRoles.push('Спавнеры');
  if (missingRoles.length > 0) {
    warningsRu.push(
      isRuOnly
        ? `В текущем пуле не закрыты роли: ${missingRoles.join(', ')}. Откройте недостающие стратагемы или оружие в Инвентаре.`
        : `В текущем пуле не закрыты роли: ${missingRoles.join(', ')}. Откройте недостающие стратагемы или оружие в ARMORY.`
    );
  }

  return {
    request: effectiveRequest,
    slots,
    coverage,
    synergyNotesRu,
    warningsRu,
  };
}

export function formatLoadoutForClipboard(
  result: LoadoutResult,
  languageMode: LanguageMode = 'en-ru'
): string {
  const factionRu = FACTION_META[result.request.faction].nameRu;
  const missionRu = MISSION_LABEL_RU[result.request.missionType];
  const difficultyRu = DIFFICULTY_LABEL_RU[result.request.difficulty ?? 'd8_d10'];
  const styleRu = PLAYSTYLE_LABEL_RU[result.request.playstyle];
  const gapRu = PARTY_GAP_LABEL_RU[result.request.partyGap];

  const slotLabel = (slot: LoadoutSlotItem | null): string => {
    if (!slot) return '—';
    if (languageMode === 'ru') return slot.name.nameRu;
    if (languageMode === 'en') return slot.name.nameEn;
    return `${slot.name.nameEn} (${slot.name.nameRu})`;
  };

  const stratLines = STRATAGEM_SLOT_KEYS.map((key, idx) => {
    const slot = result.slots[key];
    return `${idx + 1}. ${slotLabel(slot)}`;
  });

  return [
    `[HD2 Билд] ${factionRu} | ${missionRu} | ${difficultyRu}`,
    `Стиль: ${styleRu} | Фокус пати: ${gapRu}`,
    '',
    `Основное: ${slotLabel(result.slots.primary)}`,
    `Доп.: ${slotLabel(result.slots.secondary)}`,
    `Граната: ${slotLabel(result.slots.grenade)}`,
    `Броня: ${slotLabel(result.slots.armor)}`,
    `Бустер: ${slotLabel(result.slots.booster)}`,
    '',
    'Стратагемы:',
    ...stratLines,
    '',
    `Покрытие: Мелочь ${result.coverage.chaff}% · Сред. броня ${result.coverage.medPen}% · Анти-танк ${result.coverage.antiTank}% · Спавнеры ${result.coverage.spawner}%`,
  ].join('\n');
}
