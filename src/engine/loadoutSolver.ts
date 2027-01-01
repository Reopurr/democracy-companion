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
  BiomeId,
  DifficultyTier,
  FactionId,
  FreshLoadoutOptions,
  FreshLoadoutResult,
  LanguageMode,
  LoadoutRequest,
  LoadoutResult,
  LoadoutSlotItem,
  LoadoutSlotKey,
  LoadoutUpgradeHint,
  MissionModifier,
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
  'e-gl-21-grenadier-battlement',
  'fx-12-shield-generator-relay',
  'a-m-23-ems-mortar-sentry',
]);

const WIDE_SPREAD_ORBITAL_BARRAGES = new Set([
  'orbital-380mm-he-barrage',
  'orbital-120mm-he-barrage',
  'orbital-walking-barrage',
]);

const ALL_ORBITAL_BARRAGES = new Set([
  'orbital-380mm-he-barrage',
  'orbital-120mm-he-barrage',
  'orbital-walking-barrage',
  'orbital-napalm-barrage',
]);

const FAST_CALLIN_ORBITALS = new Set([
  'orbital-precision-strike',
  'orbital-gatling-barrage',
  'orbital-gas-strike',
]);

const EAGLE_STRIKE_STRATS = new Set([
  'eagle-500kg-bomb',
  'eagle-airstrike',
  'eagle-strafing-run',
  'eagle-gas-airstrike',
  'eagle-napalm-airstrike',
]);

const EAGLE_MULTI_BOMB_STRATS = new Set([
  'eagle-airstrike',
  'eagle-napalm-airstrike',
  'eagle-cluster-bomb',
  'eagle-gas-airstrike',
]);

const ALL_FIRE_STRATS = new Set([
  'flam-40-flamethrower',
  'b-flam-80-cremator',
  'ax-flam-75-guard-dog-hot-dog',
  'a-flam-40-flame-sentry',
  'orbital-napalm-barrage',
  'eagle-napalm-airstrike',
  'eat-700-expendable-napalm',
  'md-i4-incendiary-mines',
]);

const ARC_CHAIN_STRATS = new Set([
  'arc-3-arc-thrower',
  'a-arc-3-tesla-tower',
  'ax-arc-3-guard-dog-k-9',
]);

const MORTAR_SENTRIES = new Set([
  'a-m-12-mortar-sentry',
  'a-m-23-ems-mortar-sentry',
  'a-gm-17-gas-mortar-sentry',
]);

const COMBAT_SENTRIES = new Set([
  'a-mls-4x-rocket-sentry',
  'a-ac-8-autocannon-sentry',
  'a-g-16-gatling-sentry',
  'a-mg-43-machine-gun-sentry',
  'a-flam-40-flame-sentry',
  'a-las-98-laser-sentry',
]);

const MINES_STRATS = new Set([
  'md-6-anti-personnel-minefield',
  'md-i4-incendiary-mines',
  'md-17-anti-tank-mines',
  'md-8-gas-mines',
]);

const AMMO_HUNGRY_SUPPORT_WEAPONS = new Set([
  'faf-14-spear',
  'gr-8-recoilless-rifle',
  'mg-206-heavy-machine-gun',
  'gl-21-grenade-launcher',
  'gl-28-belt-fed-launcher',
  'ac-8-autocannon',
  'm-1000-maxigun',
  'rl-77-airburst-rocket-launcher',
  'sta-x3-wasp-launcher',
]);

const AUTONOMOUS_SUPPORT_WEAPONS = new Set([
  'las-99-quasar-cannon',
  'las-98-laser-cannon',
  'eat-17-expendable-anti-tank',
  'mls-4x-commando',
  'arc-3-arc-thrower',
  'las-44-nova',
  'eat-411-leveller',
  'eat-700-expendable-napalm',
  'ms-11-solo-silo',
]);

const EXPENDABLE_AT_STRATS = new Set([
  'eat-17-expendable-anti-tank',
  'mls-4x-commando',
  'eat-411-leveller',
  'ms-11-solo-silo',
]);

const EMS_ZERO_DAMAGE_STRATS = new Set([
  'a-m-23-ems-mortar-sentry',
  'orbital-ems-strike',
]);

const AIRBURST_CLOSE_RANGE_GRENADES = new Set([
  'g-123-thermite',
  'g-17-giga-grenade',
  'g-40k-meltamine',
  'k-2-throwing-knife',
  'g-23-stun',
  'g-109-urchin',
  'g-11-caltrops',
  'g-142-pyrotech',
]);

const AIRBURST_RANGED_GRENADES = new Set([
  'g-60-anti-tank-seeker',
  'g-50-seeker',
  'g-4-gas',
  'g-16-impact',
  'g-13-incendiary-impact',
  'ted-63-dynamite',
]);

const PURE_AT_PRIMARY_SUPPORTS = new Set([
  'gr-8-recoilless-rifle',
  'las-99-quasar-cannon',
  'faf-14-spear',
  'di-2-shield-piercer',
  '40-k-meltagun',
]);

const NON_AT_EXPENDABLES = new Set([
  'eat-700-expendable-napalm',
  'mgx-42-bullet-storm',
]);

const SUPPLY_PACK_SYNERGY_SUPPORTS = new Set([
  'mg-206-heavy-machine-gun',
  'gl-21-grenade-launcher',
  'rs-422-railgun',
  'mg-43-machine-gun',
  'm-105-stalwart',
  'flam-40-flamethrower',
  'apw-1-anti-materiel-rifle',
]);

const SUPPLY_PACK_SECONDARIES = new Set([
  'gp-20-ultimatum',
  'gp-31-grenade-pistol',
  'p-34-breacher',
]);

const SUPPLY_PACK_SPAM_GRENADES = new Set([
  'g-123-thermite',
  'g-4-gas',
  'g-142-pyrotech',
  'g-50-seeker',
  'g-60-anti-tank-seeker',
]);

const STRONG_ONE_HANDED_SECONDARIES = new Set([
  'las-58-talon',
  'p-4-senator',
  'p-113-verdict',
  'p-69-veto',
  'p-40k-bolt-pistol',
]);

const SUPPORT_ECONOMICAL_PRIMARIES = new Set([
  'las-16-sickle',
  'las-5-scythe',
  'arc-12-blitzer',
  'sg-8-punisher',
  'las-16-trident',
  'sg-451-cookout',
]);

const SUPPORT_AT_STRATS = new Set([
  'eat-17-expendable-anti-tank',
  'las-99-quasar-cannon',
  'mls-4x-commando',
  'eagle-500kg-bomb',
  'eat-411-leveller',
  'orbital-precision-strike',
  'orbital-railcannon-strike',
  'a-mls-4x-rocket-sentry',
  'e-at-12-anti-tank-emplacement',
  'gr-8-recoilless-rifle',
]);

const SOLO_OMA_AUTONOMOUS_PRIMARIES = new Set([
  'las-16-sickle',
  'las-5-scythe',
  'arc-12-blitzer',
  'las-16-trident',
]);

const SOLO_OMA_AUTONOMOUS_SUPPORTS = new Set([
  'las-99-quasar-cannon',
  'las-98-laser-cannon',
  'arc-3-arc-thrower',
  'las-44-nova',
]);

const SOLO_OMA_ESCAPE_PACKS = new Set([
  'lift-850-jump-pack',
  'lift-182-warp-pack',
  'sh-32-shield-generator-pack',
]);

const SOLO_OMA_DECOY_SENTRIES = new Set([
  'a-mg-43-machine-gun-sentry',
  'a-mls-4x-rocket-sentry',
]);

const SUPPORT_TEAMKILL_STRATS = new Set([
  'orbital-napalm-barrage',
  'orbital-380mm-he-barrage',
  'eagle-cluster-bomb',
  'rl-77-airburst-rocket-launcher',
]);

const SUPPORT_TEAM_UTILITY_STRATS = new Set([
  'b-1-supply-pack',
  'fx-12-shield-generator-relay',
  'a-m-23-ems-mortar-sentry',
  'm-103-supply-frv',
]);

function isSupportTeamUtility(s: Stratagem, missionType: MissionTypeId): boolean {
  if (s.id === 'm-103-supply-frv') return missionType === 'standard';
  return SUPPORT_TEAM_UTILITY_STRATS.has(s.id);
}

const TANK_DEFENSIVE_STRATS = new Set([
  'sh-32-shield-generator-pack',
  'sh-20-ballistic-shield-backpack',
  'sh-51-directional-shield',
  'fx-12-shield-generator-relay',
  'exo-49-emancipator-exosuit',
  'td-220-bastion-mk-xvi',
  'exo-55-breakthrough',
  'exo-45-patriot-exosuit',
  'exo-51-lumberer',
]);

const SEMI_AT_SUPPORTS = new Set([
  'apw-1-anti-materiel-rifle',
  'ac-8-autocannon',
  'mg-206-heavy-machine-gun',
  'las-98-laser-cannon',
  'arc-3-arc-thrower',
  'rs-422-railgun',
  'plas-45-epoch',
  's-11-speargun',
  'las-44-nova',
]);

const SOLO_OMA_AUTONOMOUS_AT = new Set([
  'las-99-quasar-cannon',
  'eat-17-expendable-anti-tank',
  'mls-4x-commando',
]);

const SOLO_OMA_GUARD_DOGS = new Set([
  'ax-ar-23-guard-dog',
  'ax-las-5-guard-dog-rover',
]);

const SOLO_OMA_RISKY_CLOSE_STRATS = new Set([
  'flam-40-flamethrower',
  'b-flam-80-cremator',
  'tx-41-sterilizer',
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
  'mg-43-machine-gun',
  'ac-8-autocannon',
  'apw-1-anti-materiel-rifle',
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
  strongOneHandedSecondary: boolean;
  supplyPackSecondary: boolean;
  supplyPackSpamGrenade: boolean;
  hasVitalityBooster: boolean;
  hasPocketAt: boolean;
  hasGrenadePistol: boolean;
  hasStunGrenade: boolean;
  isDoubleEdgeSickle: boolean;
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
  'eagle-gas-airstrike',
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
  'exo-55-breakthrough',
  'las-44-nova',
  'bom-30-stone-burner',
]);

const ANCHOR_TANK_STRATS = new Set(['td-220-bastion-mk-xvi']);

const ANCHOR_EXOSUIT_STRATS = new Set([
  'exo-49-emancipator-exosuit',
  'exo-45-patriot-exosuit',
  'exo-51-lumberer',
  'exo-55-breakthrough',
]);

const ANCHOR_FRV_STRATS = new Set([
  'm-102-fast-recon-vehicle',
  'm-103-supply-frv',
]);

const ANCHOR_SHIELD_STRATS = new Set([
  'sh-20-ballistic-shield-backpack',
  'sh-51-directional-shield',
]);

const ANCHOR_HUNGRY_SUPPORT_STRATS = new Set([
  'gl-21-grenade-launcher',
  'gl-28-belt-fed-launcher',
  'mg-206-heavy-machine-gun',
  'rs-422-railgun',
  'mg-43-machine-gun',
  'm-105-stalwart',
  'm-1000-maxigun',
  'apw-1-anti-materiel-rifle',
  'gl-52-de-escalator',
  'plas-45-epoch',
]);

const ANCHOR_FLAMER_STRATS = new Set([
  'flam-40-flamethrower',
  'b-flam-80-cremator',
]);

const ANCHOR_AIRBURST_ID = 'rl-77-airburst-rocket-launcher';

const TANK_AUTONOMOUS_PRIMARIES = new Set([
  'las-17-double-edge-sickle',
  'las-16-sickle',
  'las-5-scythe',
  'las-16-trident',
  'arc-12-blitzer',
  'las-22-shear',
  'ce-96-lasgun',
]);

const SHIELD_ONE_HANDED_SECONDARIES = new Set([
  'las-58-talon',
  'p-4-senator',
  'p-113-verdict',
  'p-19-redeemer',
  'p-69-veto',
  'p-40k-bolt-pistol',
]);

const SHIELD_PRIORITY_NO_BACKPACK_SUPPORTS = new Set([
  'las-99-quasar-cannon',
  'eat-17-expendable-anti-tank',
  'mls-4x-commando',
  'apw-1-anti-materiel-rifle',
  'las-98-laser-cannon',
  'mg-206-heavy-machine-gun',
]);

const HEAT_LASER_STRATS = new Set([
  'las-99-quasar-cannon',
  'las-98-laser-cannon',
  'las-44-nova',
  'ax-las-5-guard-dog-rover',
  'a-las-98-laser-sentry',
]);

const HEAT_LASER_EQUIPMENT = new Set([
  'las-5-scythe',
  'las-16-sickle',
  'las-17-double-edge-sickle',
  'las-16-trident',
  'las-22-shear',
  'ce-96-lasgun',
  'las-58-talon',
  'las-7-dagger',
]);

const URBAN_HEAVY_PENALTY_MAP: Record<string, number> = {
  'orbital-380mm-he-barrage': -2.2,
  'orbital-120mm-he-barrage': -2.0,
  'orbital-walking-barrage': -2.0,
  'orbital-napalm-barrage': -2.0,
  'eagle-500kg-bomb': -2.0,
  'eagle-cluster-bomb': -2.0,
  'orbital-airburst-strike': -1.8,
  'eagle-airstrike': -1.8,
  'eagle-napalm-airstrike': -1.8,
  'eagle-gas-airstrike': -1.8,
  'eagle-110mm-rocket-pods': -1.8,
  'orbital-precision-strike': -1.2,
  'orbital-railcannon-strike': -1.0,
  'orbital-laser': -1.0,
};

const URBAN_LIGHT_PENALTY_STRATS = new Set([
  'eagle-strafing-run',
  'orbital-gas-strike',
  'orbital-gatling-barrage',
]);

const DRONE_BACKPACK_STRATS = new Set([
  'ax-ar-23-guard-dog',
  'ax-las-5-guard-dog-rover',
  'ax-tx-13-guard-dog-dog-breath',
  'ax-arc-3-guard-dog-k-9',
  'ax-flam-75-guard-dog-hot-dog',
]);

const URBAN_GAS_BONUS_STRATS = new Set([
  'tx-41-sterilizer',
  'md-8-gas-mines',
]);

const HOT_KINETIC_SENTRIES_AND_DRONES = new Set([
  'ax-ar-23-guard-dog',
  'a-mg-43-machine-gun-sentry',
  'a-g-16-gatling-sentry',
  'a-ac-8-autocannon-sentry',
  'a-mls-4x-rocket-sentry',
]);

const MISSION_MODIFIER_ORDER: MissionModifier[] = [
  'urban_jungle',
  'extreme_heat',
  'extreme_cold',
  'acid_storms',
  'complex_plotting',
  'orbital_fluctuations',
  'dss_exosuit_reserves',
  'free_offensive_stratagem',
];

const VALID_MISSION_MODIFIERS = new Set<string>(MISSION_MODIFIER_ORDER);

const ACID_VOLUME_STRATS_HIGH = new Set([
  'mg-43-machine-gun',
  'm-105-stalwart',
  'ac-8-autocannon',
  'las-98-laser-cannon',
  'a-g-16-gatling-sentry',
  'a-mg-43-machine-gun-sentry',
]);

const ACID_VOLUME_STRATS_MED = new Set([
  'ax-ar-23-guard-dog',
  'ax-las-5-guard-dog-rover',
  'mg-206-heavy-machine-gun',
  'm-1000-maxigun',
  'mgx-42-bullet-storm',
  'a-ac-8-autocannon-sentry',
  'a-las-98-laser-sentry',
]);

const ACID_SURVIVAL_BACKPACKS = new Set([
  'sh-32-shield-generator-pack',
  'lift-850-jump-pack',
  'lift-182-warp-pack',
]);

const ACID_AT_OVERKILL_STRATS = new Set([
  'faf-14-spear',
  'orbital-railcannon-strike',
]);

const ACID_HIGH_ROF_PRIMARIES = new Set([
  'ar-23-liberator',
  'ar-23a-liberator-carbine',
  'ar-23p-liberator-penetrator',
  'ar-61-tenderizer',
  'br-14-adjudicator',
  'ar-2-coyote',
  'ar-32-pacifier',
  'ar-59-suppressor',
  'ar-11-arbitrator',
  'ma5c-assault-rifle',
  'sta-52-assault-rifle',
  'smg-37-defender',
  'smg-72-pummeler',
  'smg-32-reprimand',
  'smg-203-gallant',
  'm7s-smg',
  'sta-11-smg',
  'las-16-sickle',
  'las-17-double-edge-sickle',
  'las-5-scythe',
  'las-16-trident',
  'sg-225-breaker',
  'sg-225ie-breaker-incendiary',
  'sg-225sp-breaker-spray-pray',
]);

const COMPLEX_PLOTTING_PENALTY_MAP: Record<string, number> = {
  'orbital-precision-strike': -2.0,
  'eagle-500kg-bomb': -1.6,
  'eagle-airstrike': -1.2,
  'eagle-cluster-bomb': -1.2,
  'eagle-napalm-airstrike': -1.2,
  'eagle-gas-airstrike': -1.2,
  'orbital-120mm-he-barrage': -1.4,
  'orbital-380mm-he-barrage': -1.4,
  'orbital-walking-barrage': -1.4,
  'orbital-airburst-strike': -1.4,
  'orbital-napalm-barrage': -1.4,
};

const ORBITAL_FLUCTUATIONS_LONG_CD = new Set([
  'orbital-380mm-he-barrage',
  'orbital-napalm-barrage',
  'orbital-laser',
  'orbital-railcannon-strike',
  'orbital-walking-barrage',
  'orbital-120mm-he-barrage',
  'bom-30-stone-burner',
]);

const ORBITAL_FLUCTUATIONS_SHORT_CD_BONUS: Record<string, number> = {
  'eat-17-expendable-anti-tank': 1.2,
  'las-99-quasar-cannon': 1.1,
  'orbital-gas-strike': 1.1,
  'orbital-gatling-barrage': 1.1,
  'a-mg-43-machine-gun-sentry': 1.1,
  'eagle-strafing-run': 1.1,
  'eagle-airstrike': 1.0,
};

function normalizeModifiers(
  request: Pick<LoadoutRequest, 'modifiers' | 'biome'>
): MissionModifier[] {
  if (request.modifiers !== undefined) {
    const present = new Set<MissionModifier>();
    for (const m of request.modifiers) {
      if (VALID_MISSION_MODIFIERS.has(m)) {
        present.add(m);
      }
    }
    return MISSION_MODIFIER_ORDER.filter((m) => present.has(m));
  }
  const legacyBiome: BiomeId = request.biome ?? 'standard';
  if (legacyBiome === 'urban_jungle') return ['urban_jungle'];
  if (legacyBiome === 'hot') return ['extreme_heat'];
  if (legacyBiome === 'cold') return ['extreme_cold'];
  return [];
}

function getModifierSet(
  request: Pick<LoadoutRequest, 'modifiers' | 'biome'>
): Set<MissionModifier> {
  return new Set(normalizeModifiers(request));
}

const FRESH_UNSUITABLE_ILLUMINATE = new Set([
  'flam-40-flamethrower',
  'b-flam-80-cremator',
  'a-flam-40-flame-sentry',
  'ax-flam-75-guard-dog-hot-dog',
]);

const FRESH_UNSUITABLE_AUTOMATONS = new Set([
  'flam-40-flamethrower',
  'b-flam-80-cremator',
  'tx-41-sterilizer',
  'a-flam-40-flame-sentry',
  'a-arc-3-tesla-tower',
  'ax-tx-13-guard-dog-dog-breath',
  'ax-flam-75-guard-dog-hot-dog',
  'cqc-1-one-true-flag',
  'cqc-9-defoliation-tool',
]);

const FRESH_HEAVY_OR_FRV_VEHICLES = new Set([
  'td-220-bastion-mk-xvi',
  'm-102-fast-recon-vehicle',
  'm-103-supply-frv',
]);

const MODIFIER_LABEL_RU: Record<MissionModifier, string> = {
  urban_jungle: 'Город / Джунгли',
  extreme_heat: 'Жара',
  extreme_cold: 'Холод',
  acid_storms: 'Кислотные бури',
  complex_plotting: '+50% вызов',
  orbital_fluctuations: '+25% КД',
  dss_exosuit_reserves: 'DSS: Мехи −35%',
  free_offensive_stratagem: 'Беспл. ударка',
};

const MODIFIER_LABEL_EN: Record<MissionModifier, string> = {
  urban_jungle: 'Urban / Jungle',
  extreme_heat: 'Extreme Heat',
  extreme_cold: 'Extreme Cold',
  acid_storms: 'Acid Storms',
  complex_plotting: 'Complex Plotting (+50% call-in)',
  orbital_fluctuations: 'Orbital Fluctuations (+25% CD)',
  dss_exosuit_reserves: 'DSS: Exosuit Reserves (−35% CD)',
  free_offensive_stratagem: 'Free Offensive Stratagem',
};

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
  support: 'Саппорт / Поддержка',
};

const PARTY_GAP_LABEL_RU: Record<PartyGapModifier, string> = {
  balanced: 'Сбалансировано',
  anti_tank: 'Упор в Анти-танк',
  horde_clear: 'Упор в зачистку орды',
  solo_oma: 'Соло / One Man Army',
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

export function isExpendableAtStratagem(s: Stratagem): boolean {
  return EXPENDABLE_AT_STRATS.has(s.id);
}

export function isPrimarySupportWeapon(s: Stratagem): boolean {
  return isSupportWeaponStratagem(s) && !isExpendableAtStratagem(s);
}

export function isPureAtPrimarySupport(s: Stratagem): boolean {
  return PURE_AT_PRIMARY_SUPPORTS.has(s.id);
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
  if (
    request.playstyle !== 'solo_carry' &&
    request.playstyle !== 'support' &&
    request.partyGap !== 'solo_oma'
  ) {
    return null;
  }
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
    hasGasArmor?: boolean;
    activeAnchorId?: string | null;
    oneHandedPrimary?: boolean;
    isHeavyArmor?: boolean;
  }
): number {
  const base = item.factionRatings?.[request.faction] ?? 5;
  const missionMod = item.missionModifiers?.[request.missionType] ?? 0;
  let score = base + missionMod + scoreTagsForContext(item.tags, request);
  const difficulty = request.difficulty ?? 'd8_d10';
  const mods = getModifierSet(request);
  const anchorId = extra?.activeAnchorId ?? null;

  // Mission modifiers for equipment (stack independently)
  if (mods.has('urban_jungle')) {
    if (item.id === 'g-4-gas') score += 1.0;
  }
  if (mods.has('extreme_heat')) {
    if (HEAT_LASER_EQUIPMENT.has(item.id)) {
      score -= 1.5;
    } else if (item.type === 'primary' || item.type === 'secondary') {
      score += 0.6;
    }
    if (item.id === 'booster-stamina-enhancement') score += 1.8;
    if (item.type === 'armor' && item.armorPassive?.id === 'oxygenator') {
      score += 0.6;
    }
  }
  if (mods.has('extreme_cold')) {
    if (HEAT_LASER_EQUIPMENT.has(item.id)) score += 1.5;
  }
  if (mods.has('acid_storms')) {
    if (item.type === 'primary' && ACID_HIGH_ROF_PRIMARIES.has(item.id)) {
      score += 1.3;
    }
    if (
      item.type === 'armor' &&
      (item.armorPassive?.id === 'med_kit' ||
        item.armorPassive?.id === 'extra_padding')
    ) {
      score += 1.2;
    }
    if (item.id === 'booster-vitality-enhancement') score += 1.4;
  }

  // Anchor adaptations for equipment
  if (anchorId) {
    const passiveId = item.armorPassive?.id ?? '';
    if (ANCHOR_TANK_STRATS.has(anchorId)) {
      if (item.type === 'primary' && TANK_AUTONOMOUS_PRIMARIES.has(item.id)) {
        score += 2.6;
      } else if (item.type === 'secondary') {
        if (item.id === 'las-58-talon' || item.id === 'gp-20-ultimatum') {
          score += 2.2;
        } else if (item.id === 'las-7-dagger' || item.id === 'p-34-breacher') {
          score += 1.6;
        }
      } else if (item.type === 'armor') {
        if (request.faction === 'automatons') {
          if (passiveId === 'fortified') score += 2.6;
          else if (passiveId === 'med_kit') score += 1.5;
          else if (passiveId === 'kdm') score += 1.2;
        } else if (request.faction === 'terminids') {
          if (passiveId === 'med_kit' || passiveId === 'scout') score += 2.2;
          else if (passiveId === 'kdm') score += 1.2;
        } else {
          if (passiveId === 'med_kit') score += 1.8;
          else if (passiveId === 'fortified' || passiveId === 'scout') score += 1.4;
        }
      }
    } else if (ANCHOR_EXOSUIT_STRATS.has(anchorId)) {
      if (item.type === 'primary' && HEAT_NO_MAG_PRIMARIES.has(item.id)) {
        score += 0.8;
      } else if (item.type === 'secondary' && item.id === 'las-58-talon') {
        score += 0.8;
      }
    } else if (ANCHOR_FRV_STRATS.has(anchorId)) {
      if (item.type === 'armor') {
        if (passiveId === 'kdm') score += 2.5;
        else if (passiveId === 'scout') score += 1.4;
        else if (passiveId === 'med_kit') score += 1.2;
        if (item.armorClass === 'light') score += 0.8;
      } else if (
        item.type === 'booster' &&
        (item.id === 'booster-frv-gunner' ||
          item.id === 'booster-frv-incinerator' ||
          item.id === 'booster-frv-supply')
      ) {
        score += 1.2;
      }
    } else if (ANCHOR_SHIELD_STRATS.has(anchorId)) {
      if (item.type === 'primary' && ONE_HANDED_PRIMARIES.has(item.id)) {
        score += 4.5;
      } else if (
        item.type === 'secondary' &&
        SHIELD_ONE_HANDED_SECONDARIES.has(item.id)
      ) {
        score += extra?.oneHandedPrimary ? 3.5 : 5.0;
      } else if (item.type === 'armor') {
        if (passiveId === 'gunslinger') score += 1.5;
        else if (
          passiveId === 'fortified' ||
          passiveId === 'heavy_fortress' ||
          passiveId === 'ballistic_padding'
        ) {
          score += 1.2;
        }
      }
    } else if (ANCHOR_HUNGRY_SUPPORT_STRATS.has(anchorId)) {
      if (item.type === 'armor') {
        if (passiveId === 'fortified' || passiveId === 'peak_physique') {
          score += 2.4;
        } else if (passiveId === 'engineering_kit' || passiveId === 'true_grit') {
          score += 2.2;
        }
      } else if (
        anchorId === 'gl-21-grenade-launcher' ||
        anchorId === 'gl-28-belt-fed-launcher'
      ) {
        if (item.type === 'grenade' && item.id === 'g-123-thermite') score += 1.5;
        if (item.type === 'secondary' && item.id === 'gp-20-ultimatum') score += 1.5;
      }
    } else if (ANCHOR_FLAMER_STRATS.has(anchorId)) {
      if (item.type === 'armor') {
        if (passiveId === 'inflammable') score += 5.0;
        else if (MULTI_ELEMENTAL_PASSIVES.has(passiveId)) score += 2.0;
      } else if (item.type === 'grenade') {
        if (item.id === 'g-123-thermite') score += 2.2;
        else if (item.id === 'g-17-giga-grenade' || item.id === 'g-60-anti-tank-seeker') {
          score += 1.5;
        }
      } else if (item.type === 'secondary' && item.id === 'gp-20-ultimatum') {
        score += 2.2;
      }
    } else if (anchorId === ANCHOR_AIRBURST_ID) {
      if (item.type === 'grenade') {
        if (item.id === 'g-60-anti-tank-seeker') score += 2.0;
        else if (AIRBURST_RANGED_GRENADES.has(item.id)) score += 1.5;
        if (AIRBURST_CLOSE_RANGE_GRENADES.has(item.id)) score -= 1.5;
      } else if (item.type === 'secondary' && AT_POCKET_SECONDARIES.has(item.id)) {
        score += 2.0;
      } else if (item.type === 'armor' && BLAST_RESIST_PASSIVES.has(passiveId)) {
        score += 1.8;
      }
    }
  }

  if (item.type === 'primary') {
    if (item.id === 'las-17-double-edge-sickle') {
      if (!extra?.hasInflammableArmor) {
        score -= 6.0;
      } else if (request.faction === 'illuminate') {
        score -= 1.2;
      }
    }
    if (request.playstyle === 'support' && SUPPORT_ECONOMICAL_PRIMARIES.has(item.id)) {
      score += 2.2;
    }
    if (request.partyGap === 'solo_oma' && SOLO_OMA_AUTONOMOUS_PRIMARIES.has(item.id)) {
      score += 1.8;
    }
  }

  if (item.type === 'grenade') {
    if (request.playstyle === 'support') {
      if (item.id === 'g-4-gas') score += 3.5;
      else if (item.id === 'g-23-stun') score += 3.2;
      else if (item.id === 'g-109-urchin' || item.id === 'g-sh-39-shield-nade') {
        score += 2.0;
      }
    }
    if (request.partyGap === 'solo_oma' && item.id === 'g-123-thermite') {
      score += 0.8;
    }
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
    } else if (request.playstyle === 'support') {
      if (passiveId === 'med_kit') score += 4.0;
      else if (passiveId === 'democracy_protects') score += 2.2;
      else if (passiveId === 'engineering_kit') score += 1.0;
    } else {
      if (item.armorClass === 'medium' && request.missionType !== 'blitz') {
        score += 0.4;
      }
      if (isSiegeReadyActive || passiveId === 'true_grit' || passiveId === 'med_kit' || passiveId === 'democracy_protects' || passiveId === 'engineering_kit' || passiveId === 'extra_padding') {
        score += 0.8;
      }
    }

    if (
      request.partyGap === 'solo_oma' &&
      (passiveId === 'med_kit' ||
        passiveId === 'democracy_protects' ||
        passiveId === 'scout' ||
        passiveId === 'fortified' ||
        isSiegeReadyActive)
    ) {
      score += 0.6;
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
      score += request.faction === 'illuminate' ? 7.5 : 9.0;
    }
  }

  if (item.type === 'secondary') {
    if (extra?.explosivePrimary) {
      if (hasTag(item.tags, 'close_range_safe')) {
        score += 3.0;
      }
      if (EXPLOSIVE_SECONDARIES.has(item.id)) {
        score -= 2.0;
      }
    }
    if (request.playstyle === 'support' && item.id === 'p-11-stim-pistol') {
      score += 6.5;
    }
    if (request.partyGap === 'solo_oma') {
      if (item.id === 'las-58-talon') score += 0.8;
      else if (item.id === 'gp-31-grenade-pistol') score += 0.6;
      else if (item.id === 'las-7-dagger') score += 0.5;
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
    if (request.playstyle === 'support') {
      if (item.id === 'booster-experimental-infusion') score += 2.0;
      else if (
        item.id === 'booster-vitality-enhancement' ||
        item.id === 'booster-hellpod-space-optimization'
      ) {
        score += 1.5;
      } else if (item.id === 'booster-armed-resupply-pods') {
        score += 1.2;
      }
    }
    if (request.playstyle === 'solo_carry' && (item.id === 'booster-hellpod-space-optimization' || item.id === 'booster-vitality-enhancement' || (!isStaticDefense && item.id === 'booster-stamina-enhancement') || item.id === 'booster-experimental-infusion')) {
      score += 1.0;
    }
    if (
      request.partyGap === 'solo_oma' &&
      (item.id === 'booster-vitality-enhancement' ||
        item.id === 'booster-experimental-infusion' ||
        item.id === 'booster-hellpod-space-optimization' ||
        (!isStaticDefense && item.id === 'booster-stamina-enhancement'))
    ) {
      score += 1.0;
    }
    if (extra?.isDoubleEdgeSickle && item.id === 'booster-vitality-enhancement') {
      score += 4.5;
    }
    if (extra?.hasGasArmor && item.id === 'booster-vitality-enhancement') {
      score += 1.8;
    }
    if (
      request.missionType === 'standard' &&
      extra?.isHeavyArmor &&
      item.id === 'booster-stamina-enhancement'
    ) {
      score += 0.6;
    }
  }

  return score;
}

function scoreStratagem(
  strat: Stratagem,
  request: LoadoutRequest,
  profile: UserProfile,
  context: EquipmentContext,
  activeAnchorId: string | null = null
): number {
  const base = strat.factionRatings[request.faction] ?? 5;
  const missionMod = strat.missionModifiers?.[request.missionType] ?? 0;
  const effectiveTags = getEffectiveStratagemTags(strat, request.faction);
  let score = base + missionMod + scoreTagsForContext(effectiveTags, request);
  const mods = getModifierSet(request);

  const hangarTier = getShipTier(profile, 'hangar');
  const roboticsTier = getShipTier(profile, 'robotics');
  const orbitalTier = getShipTier(profile, 'orbital');
  const bridgeTier = getShipTier(profile, 'bridge');
  const patrioticTier = getShipTier(profile, 'patriotic');
  const engineeringTier = getShipTier(profile, 'engineering');
  const difficulty = request.difficulty ?? 'd8_d10';
  const isPureBackpack =
    hasTag(effectiveTags, 'backpack') && !isSupportWeaponStratagem(strat);

  // 1. Orbital Cannons (exact shipModules.ts tiers: T2 More Guns, T3 -10% CD, T4 Atmospheric Monitoring)
  if (orbitalTier < 2) {
    if (strat.id === 'orbital-380mm-he-barrage') {
      score -= 2.4;
    } else if (
      strat.id === 'orbital-120mm-he-barrage' ||
      strat.id === 'orbital-walking-barrage'
    ) {
      score -= 2.0;
    }
  } else {
    if (strat.id === 'orbital-120mm-he-barrage') {
      if (request.missionType === 'standard') {
        score += orbitalTier >= 4 ? 1.8 : orbitalTier >= 3 ? 1.5 : 1.3;
        score += 0.5;
      } else {
        score += orbitalTier >= 4 ? 1.5 : orbitalTier >= 3 ? 1.2 : 1.0;
      }
    } else if (strat.id === 'orbital-380mm-he-barrage') {
      if (request.missionType === 'standard') {
        score += orbitalTier >= 4 ? 1.2 : orbitalTier >= 3 ? 1.0 : 0.8;
      } else {
        score += orbitalTier >= 4 ? 1.6 : orbitalTier >= 3 ? 1.3 : 1.0;
      }
    } else if (
      strat.id === 'orbital-walking-barrage' ||
      strat.id === 'orbital-napalm-barrage'
    ) {
      score += orbitalTier >= 4 ? 1.5 : orbitalTier >= 3 ? 1.2 : 1.0;
    } else if (strat.id === 'orbital-gatling-barrage') {
      score += orbitalTier >= 3 ? 0.7 : 0.4;
    } else if (hasTag(effectiveTags, 'orbital')) {
      if (orbitalTier >= 4) score += 0.5;
      else if (orbitalTier >= 3) score += 0.3;
    }
  }

  // 2. Hangar (exact tiers: T3 Expanded Weapons Bay, T4 XXL Weapons Bay, T5 Advanced Crew Training)
  if (strat.id === 'eagle-500kg-bomb') {
    if (hangarTier < 3) {
      score -= 2.8;
    } else {
      score += 1.0;
    }
  } else if (hangarTier >= 3) {
    if (EAGLE_STRIKE_STRATS.has(strat.id)) {
      score += 0.7;
    } else if (hasTag(effectiveTags, 'eagle')) {
      score += 0.4;
    }
  }
  if (hangarTier >= 4 && EAGLE_MULTI_BOMB_STRATS.has(strat.id)) {
    score += 0.5;
  }
  if (hangarTier >= 5 && hasTag(effectiveTags, 'eagle')) {
    score += 0.2;
  }

  // 3. Bridge (exact tiers: T1 -1s orbital call-in, T4 Enhanced Combustion +25% fire, T5 -5% global CD)
  if (bridgeTier >= 1 && FAST_CALLIN_ORBITALS.has(strat.id)) {
    score += 0.5;
  }
  if (bridgeTier >= 4 && ALL_FIRE_STRATS.has(strat.id)) {
    score += strat.id === 'a-flam-40-flame-sentry' ? 0.7 : 1.0;
  }
  if (
    bridgeTier >= 5 &&
    (hasTag(effectiveTags, 'orbital') ||
      hasTag(effectiveTags, 'sentry') ||
      hasTag(effectiveTags, 'exosuit') ||
      MINES_STRATS.has(strat.id))
  ) {
    score += 0.2;
  }

  // 4. Patriotic Admin (exact tiers: T2 -10% support CD, T3 -10% backpack CD, T4 Superior Packing Methodology)
  if (patrioticTier < 4) {
    if (AMMO_HUNGRY_SUPPORT_WEAPONS.has(strat.id)) {
      score -= 1.0;
    }
    if (AUTONOMOUS_SUPPORT_WEAPONS.has(strat.id)) {
      score += 0.6;
    }
  } else if (AMMO_HUNGRY_SUPPORT_WEAPONS.has(strat.id)) {
    score += 1.0;
  }
  if (patrioticTier >= 2 && isSupportWeaponStratagem(strat)) {
    score += 0.2;
  }
  if (patrioticTier >= 3 && isPureBackpack) {
    score += 0.2;
  }

  // 5. Engineering Bay (exact tiers: T1 -10% CD sentry/mines/empl, T2 +50% HP, T3 Rapid Launch 0s, T4 Circuit Expansion, T5 Streamlined Launch)
  if (
    engineeringTier >= 1 &&
    (hasTag(effectiveTags, 'emplacement') || MINES_STRATS.has(strat.id))
  ) {
    score += 0.3;
  }
  if (
    engineeringTier >= 2 &&
    (hasTag(effectiveTags, 'emplacement') ||
      strat.id === 'fx-12-shield-generator-relay')
  ) {
    score += 0.3;
  }
  if (
    engineeringTier >= 3 &&
    (hasTag(effectiveTags, 'emplacement') ||
      strat.id === 'fx-12-shield-generator-relay')
  ) {
    score += 0.6;
  }
  if (engineeringTier >= 4 && ARC_CHAIN_STRATS.has(strat.id)) {
    score += 1.2;
  }
  if (engineeringTier >= 5 && (isSupportWeaponStratagem(strat) || isPureBackpack)) {
    score += 0.3;
  }

  // 6. Robotics Workshop (exact tiers: T2 +50% ammo, T3 2x turn speed, T4 -50% blast dmg, T5 mortar ping)
  if (hasTag(effectiveTags, 'sentry')) {
    if (roboticsTier < 2) {
      if (!ROBOTICS_EXEMPT_SENTRIES.has(strat.id)) {
        score -= difficulty === 'd1_d4' ? 1.2 : 2.6;
      }
    } else if (!ROBOTICS_EXEMPT_SENTRIES.has(strat.id)) {
      if (roboticsTier === 2) {
        score += 0.4;
      } else if (COMBAT_SENTRIES.has(strat.id)) {
        score += 1.2;
        if (roboticsTier >= 4) {
          score +=
            request.faction === 'automatons' || request.missionType === 'defense'
              ? 0.6
              : 0.3;
        }
      } else {
        score += 0.6;
      }
    }
  }
  if (roboticsTier >= 5 && MORTAR_SENTRIES.has(strat.id)) {
    score += 1.0;
  }

  // Difficulty-tier specific weights
  if (difficulty === 'd1_d4') {
    if (HEAVY_AT_STRATS.has(strat.id) && !hasTag(effectiveTags, 'chaff')) {
      score -= 0.6;
    }
    if (EMS_ZERO_DAMAGE_STRATS.has(strat.id)) {
      score -= 2.0;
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
    if (strat.id === 'b-1-supply-pack' && request.playstyle !== 'support') {
      score -= 3.0;
    }
  }

  // Illuminate boost for W.A.S.P. Launcher so it competes directly with AC-8 Autocannon
  if (request.faction === 'illuminate' && strat.id === 'sta-x3-wasp-launcher') {
    score += 1.0;
  }

  // SH-32 Shield Generator Pack bonus on Automatons (Tank, Solo/OMA, Standard 40m)
  if (
    strat.id === 'sh-32-shield-generator-pack' &&
    request.faction === 'automatons'
  ) {
    if (request.playstyle === 'tank_survival') score += 2.8;
    if (request.partyGap === 'solo_oma') score += 2.0;
    if (request.missionType === 'standard') score += 1.2;
  }

  // EMS zero-damage penalty in Max DPS playstyle
  if (request.playstyle === 'max_dps' && EMS_ZERO_DAMAGE_STRATS.has(strat.id)) {
    score -= 2.8;
  }

  // Eradicate (15m): keep Flame Sentry from consistently beating Gatling/Rocket/AC sentries
  if (
    strat.id === 'a-flam-40-flame-sentry' &&
    request.missionType === 'eradicate'
  ) {
    score -= 1.2;
  }

  // Static area denial (Tesla Tower & Mines): penalize on mobile missions
  if (
    (request.missionType === 'standard' || request.missionType === 'blitz') &&
    STATIC_AREA_DENIAL_STRATS.has(strat.id)
  ) {
    score -= 3.5;
  }

  // 2026 Meta calibrations
  if (strat.id === 'mls-4x-commando') {
    if (request.missionType === 'standard') {
      if (difficulty === 'd5_d7') score += 0.4;
      else if (difficulty === 'd8_d10') score += 0.3;
    } else {
      if (difficulty === 'd5_d7') score += 0.8;
      else if (difficulty === 'd8_d10') score += 0.9;
    }
    if (request.missionType === 'blitz') {
      score += 0.6;
      if (request.faction === 'terminids') score += 0.5;
    }
    if (request.playstyle === 'speedrun_stealth') {
      score += 0.6;
    }
  }
  if (
    strat.id === 'eagle-strafing-run' &&
    !(request.faction === 'terminids' && request.missionType === 'blitz')
  ) {
    score += request.faction === 'illuminate' ? 0.5 : 0.4;
  }
  if (
    strat.id === 'eagle-gas-airstrike' &&
    (request.faction === 'terminids' || request.faction === 'illuminate')
  ) {
    score += 0.4;
  }
  if (strat.id === 'eagle-110mm-rocket-pods' && difficulty === 'd8_d10') {
    score += 0.8;
  }
  if (strat.id === 'orbital-railcannon-strike') {
    if (difficulty === 'd8_d10') score += 0.4;
    if (
      request.faction === 'automatons' &&
      request.missionType === 'standard' &&
      !mods.has('complex_plotting')
    ) {
      score -= 1.2;
    }
  }
  if (
    strat.id === 'orbital-laser' &&
    request.faction === 'automatons' &&
    (request.missionType === 'standard' || request.missionType === 'blitz')
  ) {
    score += 0.5;
  }
  if (strat.id === 'rs-422-railgun' && request.faction === 'automatons') {
    score += 0.5;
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
    } else if (
      request.missionType === 'standard' &&
      request.faction === 'illuminate'
    ) {
      score -= 2.5;
    }
  }

  // E/AT-12 calibration: high bonus only on static Defense (20m)
  if (strat.id === 'e-at-12-anti-tank-emplacement') {
    if (request.missionType === 'defense') {
      score += 0.5;
    } else if (
      request.faction === 'automatons' &&
      request.missionType === 'standard'
    ) {
      score -= 1.8;
    } else {
      score -= 2.5;
    }
  }

  // Pass 2: Armor -> Stratagems
  const armorClass = context.armor?.armorClass;
  const passiveId = context.armor?.armorPassive?.id ?? '';

  if (armorClass === 'heavy') {
    if (
      strat.id === 'sh-32-shield-generator-pack' &&
      request.playstyle !== 'tank_survival'
    ) {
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

  if (
    passiveId === 'fortified' &&
    strat.id === 'sh-32-shield-generator-pack' &&
    request.playstyle !== 'tank_survival'
  ) {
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

  if (
    passiveId === 'true_grit' &&
    (HEAVY_ERGONOMICS_SUPPORT_WEAPONS.has(strat.id) ||
      strat.id === 'faf-14-spear' ||
      strat.id === 'gl-21-grenade-launcher' ||
      strat.id === 'rs-422-railgun')
  ) {
    score += 1.8;
  }

  if (passiveId === 'inflammable') {
    const autoSickleUnsuitableFaction =
      context.isDoubleEdgeSickle && request.faction !== 'terminids';
    if (!autoSickleUnsuitableFaction) {
      if (FIRE_SUPPORT_STRATS.has(strat.id)) {
        score += 0.8;
      } else if (FIRE_AREA_STRATS.has(strat.id)) {
        score += 0.4;
      }
    }
  } else if (passiveId === 'advanced_filtration') {
    if (GAS_STRATS.has(strat.id)) {
      score += armorClass === 'heavy' ? 2.2 : 1.8;
      if (context.hasVitalityBooster) {
        score += 1.2;
      }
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
  } else if (context.strongOneHandedSecondary) {
    if (strat.id === 'sh-20-ballistic-shield-backpack') {
      score += request.faction === 'automatons' ? 1.4 : 0.5;
    } else if (strat.id === 'sh-51-directional-shield') {
      score += request.faction === 'automatons' ? 0.8 : 0.4;
    }
  }

  if (strat.id === 'b-1-supply-pack' && request.missionType !== 'defense') {
    if (context.ammoHungryPrimary) score += 1.6;
    if (context.supplyPackSecondary) score += 1.2;
    if (context.supplyPackSpamGrenade) score += 1.0;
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
  if (request.playstyle === 'speedrun_stealth' && MOBILITY_BACKPACKS.has(strat.id)) {
    if (request.missionType === 'blitz') {
      if (strat.id === 'lift-860-hover-pack') {
        score += 4.5;
      } else if (request.faction === 'terminids') {
        // Terminids Blitz already adds +2.8 via BLITZ_MOBILITY_BACKPACKS
        score += 3.0;
      } else {
        score += 5.5;
      }
    } else {
      score += 1.8;
    }
  }
  if (request.playstyle === 'tank_survival') {
    const isAutoStd =
      request.faction === 'automatons' && request.missionType === 'standard';
    if (strat.id === 'sh-32-shield-generator-pack') {
      score += isAutoStd ? 4.2 : request.missionType === 'standard' ? 3.2 : 2.0;
    } else if (strat.id === 'fx-12-shield-generator-relay') {
      score += isAutoStd ? 4.8 : request.missionType === 'standard' ? 3.5 : 2.2;
    } else if (strat.id === 'exo-49-emancipator-exosuit') {
      score += isAutoStd ? 3.8 : request.missionType === 'standard' ? 2.8 : 1.5;
    } else if (strat.id === 'td-220-bastion-mk-xvi') {
      score += isAutoStd ? 3.6 : request.missionType === 'standard' ? 2.6 : 1.5;
    } else if (
      strat.id === 'sh-20-ballistic-shield-backpack' ||
      strat.id === 'sh-51-directional-shield' ||
      strat.id === 'exo-55-breakthrough' ||
      strat.id === 'b-1-supply-pack'
    ) {
      score += 1.8;
    }
  }
  if (request.playstyle === 'support') {
    if (SUPPORT_TEAMKILL_STRATS.has(strat.id)) {
      score -= 3.5;
    }
    if (strat.id === 'b-1-supply-pack') score += 4.0;
    else if (strat.id === 'm-103-supply-frv' && request.missionType === 'standard') score += 2.8;
    else if (
      strat.id === 'fx-12-shield-generator-relay' &&
      (request.faction === 'automatons' || request.missionType === 'defense')
    ) {
      score += 3.5;
    } else if (strat.id === 'a-m-23-ems-mortar-sentry') score += 3.0;
    else if (strat.id === 'orbital-gas-strike') score += 2.2;
    else if (strat.id === 'a-gm-17-gas-mortar-sentry') score += 1.8;
    else if (strat.id === 'mg-43-machine-gun') score += 1.8;
    else if (strat.id === 'a-mls-4x-rocket-sentry') score += 1.8;
    else if (strat.id === 'eagle-gas-airstrike') score += 1.6;
    else if (strat.id === 'a-mg-43-machine-gun-sentry') score += 1.4;
    else if (strat.id === 'eat-17-expendable-anti-tank') score += 1.6;
    else if (strat.id === 'mls-4x-commando') score += 1.2;
    else if (strat.id === 'las-99-quasar-cannon') score += 0.8;
    else if (strat.id === 'eagle-500kg-bomb') score += 0.8;
  }

  // Party Gap: Anti-Tank favors pure heavy AT launchers over semi-AT weapons
  if (request.partyGap === 'anti_tank') {
    if (
      PURE_AT_SUPPORTS.has(strat.id) ||
      strat.id === 'eat-411-leveller' ||
      strat.id === 'ms-11-solo-silo' ||
      strat.id === 'e-at-12-anti-tank-emplacement'
    ) {
      score += 3.0;
    } else if (SEMI_AT_SUPPORTS.has(strat.id)) {
      score -= 2.2;
    }
  }

  // Party Gap: Solo / One Man Army autonomy & escape tweaks
  if (request.partyGap === 'solo_oma') {
    if (strat.id === 'las-99-quasar-cannon') {
      score += 2.6;
    } else if (SOLO_OMA_AUTONOMOUS_AT.has(strat.id)) {
      score += 2.2;
    } else if (SOLO_OMA_AUTONOMOUS_SUPPORTS.has(strat.id)) {
      score += 1.8;
    }
    if (SOLO_OMA_GUARD_DOGS.has(strat.id)) {
      score += 2.5;
    } else if (strat.id === 'ax-tx-13-guard-dog-dog-breath') {
      score += 1.8;
    }
    if (strat.id === 'b-1-supply-pack' && request.missionType !== 'defense') {
      score += 1.2;
    }
    if (SOLO_OMA_ESCAPE_PACKS.has(strat.id)) score += 2.8;
    if (SOLO_OMA_DECOY_SENTRIES.has(strat.id)) score += 2.2;

    if (SOLO_OMA_RISKY_CLOSE_STRATS.has(strat.id)) {
      score -= difficulty === 'd8_d10' ? 2.2 : 1.0;
    } else if (
      strat.id === 'mg-206-heavy-machine-gun' ||
      strat.id === 'm-1000-maxigun'
    ) {
      score -= difficulty === 'd8_d10' ? 1.2 : 0.6;
    } else if (strat.id === 'ac-8-autocannon') {
      score -= 1.0;
    }

    if (
      strat.id === 'td-220-bastion-mk-xvi' ||
      strat.id === 'm-102-fast-recon-vehicle' ||
      strat.id === 'm-103-supply-frv'
    ) {
      score -= 3.5;
    } else if (strat.id === 'faf-14-spear') {
      score -= patrioticTier < 4 ? 2.5 : 0.8;
    } else if (
      strat.id === 'gr-8-recoilless-rifle' ||
      strat.id === 'rl-77-airburst-rocket-launcher'
    ) {
      score -= 1.2;
    } else if (strat.id === 'fx-12-shield-generator-relay') {
      score -= 2.0;
    }
    if (hasTag(effectiveTags, 'emplacement') && request.missionType !== 'defense') {
      score -= 1.5;
    }
  }

  // Mission modifiers for stratagems (stack independently)
  if (mods.has('urban_jungle')) {
    const heavyPenalty = URBAN_HEAVY_PENALTY_MAP[strat.id];
    if (heavyPenalty !== undefined) {
      score += heavyPenalty;
    } else if (URBAN_LIGHT_PENALTY_STRATS.has(strat.id)) {
      score -= 0.5;
    }
    if (hasTag(effectiveTags, 'sentry') && !hasTag(effectiveTags, 'emplacement')) {
      if (MORTAR_SENTRIES.has(strat.id)) {
        if (strat.id === 'a-m-12-mortar-sentry') score -= 0.8;
        else if (strat.id === 'a-gm-17-gas-mortar-sentry') score -= 0.4;
        else score += 0.2;
      } else {
        score += 1.5;
      }
    }
    if (ANCHOR_EXOSUIT_STRATS.has(strat.id)) {
      score += 1.3;
    }
    if (strat.id === 'ax-tx-13-guard-dog-dog-breath') {
      score += 1.2;
    } else if (
      DRONE_BACKPACK_STRATS.has(strat.id) ||
      URBAN_GAS_BONUS_STRATS.has(strat.id)
    ) {
      score += 1.0;
    }
  }
  if (mods.has('extreme_heat')) {
    if (HEAT_LASER_STRATS.has(strat.id)) {
      score -= 1.8;
    } else if (
      isSupportWeaponStratagem(strat) ||
      HOT_KINETIC_SENTRIES_AND_DRONES.has(strat.id)
    ) {
      score += 0.6;
    }
  }
  if (mods.has('extreme_cold')) {
    if (HEAT_LASER_STRATS.has(strat.id)) {
      score += 1.6;
    }
  }
  if (mods.has('acid_storms')) {
    if (ACID_VOLUME_STRATS_HIGH.has(strat.id)) {
      score += 1.5;
    } else if (ACID_VOLUME_STRATS_MED.has(strat.id)) {
      score += 1.3;
    }
    if (ACID_SURVIVAL_BACKPACKS.has(strat.id)) {
      score += strat.id === 'sh-32-shield-generator-pack' ? 1.5 : 1.0;
    }
    if (ACID_AT_OVERKILL_STRATS.has(strat.id)) {
      score -= 0.5;
    }
  }
  if (mods.has('complex_plotting')) {
    const cpPenalty = COMPLEX_PLOTTING_PENALTY_MAP[strat.id];
    if (cpPenalty !== undefined) {
      score += cpPenalty;
    } else if (strat.id === 'orbital-railcannon-strike') {
      score += 1.3;
    } else if (strat.id === 'orbital-laser') {
      score += 1.1;
    } else if (strat.id === 'eagle-strafing-run') {
      score += 1.0;
    } else if (
      isSupportWeaponStratagem(strat) ||
      isPureBackpack ||
      hasTag(effectiveTags, 'sentry')
    ) {
      score += 0.8;
    }
  }
  if (mods.has('orbital_fluctuations')) {
    if (ORBITAL_FLUCTUATIONS_LONG_CD.has(strat.id)) {
      score -= 1.5;
    } else if (ORBITAL_FLUCTUATIONS_SHORT_CD_BONUS[strat.id] !== undefined) {
      score += ORBITAL_FLUCTUATIONS_SHORT_CD_BONUS[strat.id];
    } else if (strat.id === 'eagle-500kg-bomb' && hangarTier >= 3) {
      score += 0.9;
    }
  }
  if (mods.has('dss_exosuit_reserves')) {
    if (ANCHOR_EXOSUIT_STRATS.has(strat.id)) {
      score += 3.2;
    }
  }
  if (mods.has('free_offensive_stratagem')) {
    if (strat.category === 'offensive') {
      score -= 0.8;
    } else if (
      isSupportWeaponStratagem(strat) ||
      isPureBackpack ||
      hasTag(effectiveTags, 'sentry') ||
      hasTag(effectiveTags, 'exosuit')
    ) {
      score += 0.7;
    }
  }

  // Anchor adaptations for remaining 3 stratagems
  if (activeAnchorId && strat.id !== activeAnchorId) {
    if (ANCHOR_TANK_STRATS.has(activeAnchorId)) {
      if (strat.id === 'las-99-quasar-cannon') score += 2.2;
      else if (strat.id === 'eat-17-expendable-anti-tank') score += 2.0;
      else if (
        strat.id === 'gr-8-recoilless-rifle' ||
        strat.id === 'mls-4x-commando'
      ) {
        score += 1.6;
      } else if (
        strat.id === 'orbital-gas-strike' ||
        strat.id === 'eagle-strafing-run'
      ) {
        score += 2.0;
      } else if (strat.id === 'eagle-napalm-airstrike') {
        score += 1.6;
      } else if (strat.id === 'eagle-gas-airstrike') {
        score += 1.5;
      } else if (strat.id === 'orbital-laser') {
        score += 2.2;
      } else if (strat.id === 'sh-32-shield-generator-pack') {
        score += 2.4;
      }
      if (hasTag(effectiveTags, 'emplacement')) score -= 3.5;
    } else if (ANCHOR_EXOSUIT_STRATS.has(activeAnchorId)) {
      if (strat.id === 'eat-17-expendable-anti-tank') score += 2.2;
      else if (
        strat.id === 'orbital-gas-strike' ||
        strat.id === 'orbital-gatling-barrage' ||
        strat.id === 'eagle-strafing-run' ||
        strat.id === 'mls-4x-commando'
      ) {
        score += 2.0;
      } else if (strat.id === 'a-mg-43-machine-gun-sentry') {
        score += 1.4;
      } else if (strat.id === 'orbital-precision-strike') {
        score += 1.2;
      }
      if (hasTag(effectiveTags, 'emplacement')) score -= 1.5;
    } else if (ANCHOR_FRV_STRATS.has(activeAnchorId)) {
      if (strat.id === 'eagle-strafing-run') score += 1.8;
      else if (
        strat.id === 'eagle-airstrike' ||
        strat.id === 'orbital-gas-strike'
      ) {
        score += 1.5;
      } else if (
        strat.id === 'eagle-500kg-bomb' ||
        strat.id === 'orbital-precision-strike'
      ) {
        score += 1.4;
      } else if (
        strat.id === 'orbital-gatling-barrage' ||
        strat.id === 'orbital-laser'
      ) {
        score += 1.2;
      }
      if (isSupportWeaponStratagem(strat)) {
        score += 1.4;
        if (
          strat.id === 'eat-17-expendable-anti-tank' ||
          strat.id === 'mls-4x-commando' ||
          strat.id === 'las-99-quasar-cannon'
        ) {
          score += 0.6;
        }
      }
      if (hasTag(effectiveTags, 'emplacement')) score -= 3.5;
      if (MINES_STRATS.has(strat.id)) score -= 2.0;
    } else if (ANCHOR_SHIELD_STRATS.has(activeAnchorId)) {
      if (SHIELD_PRIORITY_NO_BACKPACK_SUPPORTS.has(strat.id)) {
        score += 2.4;
      } else if (
        isSupportWeaponStratagem(strat) &&
        !hasTag(effectiveTags, 'backpack')
      ) {
        score += 1.2;
      }
    } else if (ANCHOR_HUNGRY_SUPPORT_STRATS.has(activeAnchorId)) {
      if (strat.id === 'b-1-supply-pack') {
        score += request.missionType === 'defense' ? 8.2 : 5.2;
      }
    } else if (ANCHOR_FLAMER_STRATS.has(activeAnchorId)) {
      if (
        strat.id === 'lift-850-jump-pack' ||
        strat.id === 'lift-182-warp-pack' ||
        strat.id === 'sh-32-shield-generator-pack'
      ) {
        score += 3.2;
      } else if (strat.id === 'lift-860-hover-pack') {
        score += 2.4;
      } else if (strat.id === 'eat-17-expendable-anti-tank') {
        score += 2.2;
      } else if (strat.id === 'eagle-500kg-bomb') {
        score += 2.0;
      } else if (strat.id === 'mls-4x-commando') {
        score += 1.8;
      } else if (strat.id === 'orbital-railcannon-strike') {
        score += 1.5;
      } else if (strat.id === 'orbital-precision-strike') {
        score += 1.4;
      }
    } else if (activeAnchorId === ANCHOR_AIRBURST_ID) {
      if (strat.id === 'e-at-12-anti-tank-emplacement') score += 2.5;
      else if (strat.id === 'a-mls-4x-rocket-sentry') score += 2.4;
      else if (strat.id === 'a-ac-8-autocannon-sentry') score += 2.2;
      else if (
        strat.id === 'orbital-precision-strike' ||
        strat.id === 'eagle-500kg-bomb'
      ) {
        score += 2.0;
      } else if (strat.id === 'orbital-railcannon-strike') {
        score += 1.6;
      } else if (
        strat.id === 'eat-17-expendable-anti-tank' ||
        strat.id === 'mls-4x-commando'
      ) {
        score += 1.5;
      } else if (strat.id === 'eagle-110mm-rocket-pods') {
        score += 1.4;
      }
    }
  }

  // Soft freshness penalty for off-meta rotation
  if (
    request.softPenalizeIds &&
    request.softPenalizeIds.length > 0 &&
    strat.id !== activeAnchorId &&
    request.softPenalizeIds.includes(strat.id)
  ) {
    score -= request.softPenaltyWeight ?? 1.5;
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
  let primarySupports = 0;
  let expendableATs = 0;
  let hasPureAtPrimary = false;
  let hasNonAtExpendable = false;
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
    if (isExpendableAtStratagem(s)) expendableATs += 1;
    else if (isPrimarySupportWeapon(s)) primarySupports += 1;
    if (isPureAtPrimarySupport(s)) hasPureAtPrimary = true;
    if (NON_AT_EXPENDABLES.has(s.id)) hasNonAtExpendable = true;
    if (hasTag(s.tags, 'exosuit')) exosuits += 1;
    if (hasTag(s.tags, 'emplacement')) emplacements += 1;
    if (hasTag(s.tags, 'sentry')) sentries += 1;
  }

  if (eagles > 2) return false;
  if (backpacks > 1) return false;
  if (exosuits > 1) return false;
  if (emplacements > 1) return false;
  if (maxSentries !== null && sentries > maxSentries) return false;
  if (primarySupports > 1) return false;
  if (expendableATs > 1) return false;
  if (
    primarySupports === 1 &&
    expendableATs === 1 &&
    (hasPureAtPrimary || hasNonAtExpendable)
  ) {
    return false;
  }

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
  let hasOtherSupport = false;
  let primarySupports = 0;
  let expendableATs = 0;

  for (const s of combo) {
    if (hasTag(s.tags, 'eagle')) eagles += 1;
    if (NARROW_AT_STRIKES.has(s.id)) narrowAtCount += 1;
    if (s.id === 'ms-11-solo-silo') hasSoloSilo = true;
    if (isPermanentSupportWeapon(s)) hasPermanentSupport = true;
    if (s.id !== 'ms-11-solo-silo' && isSupportWeaponStratagem(s)) hasOtherSupport = true;
    if (isExpendableAtStratagem(s)) expendableATs += 1;
    else if (isPrimarySupportWeapon(s)) primarySupports += 1;
  }

  // Soft penalty for 2nd Eagle (Eagle Rearm trap — relaxed on Blitz)
  if (eagles >= 2) {
    penalty += (request.missionType === 'blitz' ? 0.5 : 1.4) * (eagles - 1);
  }

  // Soft penalty for stacking narrow pinpoint AT strikes
  if (narrowAtCount >= 2) {
    penalty += 2.0 * (narrowAtCount - 1);
  }

  // Gentle soft penalty for juggling primary support + expendable AT
  if (primarySupports === 1 && expendableATs === 1 && !hasSoloSilo) {
    penalty += 0.6;
  }

  // MS-11 Solo Silo occupies the 3rd weapon slot with its targeting remote
  if (hasSoloSilo) {
    if (hasPermanentSupport) {
      penalty += 3.5;
    } else if (hasOtherSupport) {
      penalty += 1.5;
    }
  }

  // Soft anti-duplicate for double gas cloud (preserve slot for Med/AT/utility)
  const hasOrbitalGas = combo.some((s) => s.id === 'orbital-gas-strike');
  const hasEagleGas = combo.some((s) => s.id === 'eagle-gas-airstrike');
  if (hasOrbitalGas && hasEagleGas) {
    penalty += 2.0;
  }

  // Soft anti-duplicate for double sentries in Solo Carry on Standard 40m (outside urban_jungle)
  const mods = getModifierSet(request);
  const sentriesCount = combo.filter((s) => hasTag(s.tags, 'sentry')).length;
  const hasBackpack = combo.some((s) => hasTag(s.tags, 'backpack'));
  const offensiveCount = combo.filter((s) => s.category === 'offensive').length;
  if (
    request.missionType === 'standard' &&
    request.playstyle === 'solo_carry' &&
    !mods.has('urban_jungle') &&
    sentriesCount >= 2 &&
    (!hasBackpack || offensiveCount <= 1)
  ) {
    penalty += 1.5 * (sentriesCount - 1);
  }

  return penalty;
}

function evaluateComboScore(
  combo: Stratagem[],
  stratScores: Map<string, number>,
  equipmentTags: Set<RoleTag>,
  request: LoadoutRequest,
  profile: UserProfile,
  context: EquipmentContext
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

  // Role coverage bonus (especially strong in Solo Carry & Solo OMA)
  const roleBonus =
    request.partyGap === 'solo_oma'
      ? 7.5
      : request.playstyle === 'solo_carry'
        ? 6.0
        : 3.0;
  const requiredRoles: RoleTag[] = ['chaff', 'med_pen', 'anti_tank', 'spawner'];
  for (const role of requiredRoles) {
    if (comboTags.has(role)) {
      total += roleBonus;
    } else if (request.partyGap === 'solo_oma') {
      total -= 8.0;
    }
  }

  // Support playstyle must keep at least 1 accessible AT tool
  if (
    request.playstyle === 'support' &&
    combo.some((s) => SUPPORT_AT_STRATS.has(s.id))
  ) {
    total += 5.5;
  }

  // Support playstyle on Defense 20m: penalize combos leaving Med penetration below 70%
  if (request.playstyle === 'support' && request.missionType === 'defense') {
    const medPen = computeCoverage(
      [context.primary, context.secondary, context.grenade, context.armor],
      combo,
      request.faction
    ).medPen;
    if (medPen < 70) {
      total -= 7.5;
    }
  }

  // Support playstyle guarantees/strongly prioritizes at least 1 team utility stratagem on 40m & 20m
  if (
    request.playstyle === 'support' &&
    (request.missionType === 'standard' || request.missionType === 'defense') &&
    combo.some((s) => isSupportTeamUtility(s, request.missionType))
  ) {
    total += 4.5;
  }

  // Tank playstyle strongly prioritizes at least 1 defensive/tank tool on Standard 40m
  if (
    request.playstyle === 'tank_survival' &&
    request.missionType === 'standard' &&
    combo.some((s) => TANK_DEFENSIVE_STRATS.has(s.id))
  ) {
    total += request.faction === 'automatons' ? 4.5 : 3.5;
  }

  // Speedrun Blitz prioritizes bringing a mobility backpack when unlocked
  if (
    request.playstyle === 'speedrun_stealth' &&
    request.missionType === 'blitz' &&
    combo.some((s) => MOBILITY_BACKPACKS.has(s.id))
  ) {
    total += 2.5;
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

  // Combo synergy: B-1 Supply Pack + hungry non-backpack support weapon (and Admin < T4 refund)
  if (combo.some((s) => s.id === 'b-1-supply-pack')) {
    if (combo.some((s) => SUPPLY_PACK_SYNERGY_SUPPORTS.has(s.id))) {
      total += 1.4;
    }
    if (
      getShipTier(profile, 'patriotic') < 4 &&
      combo.some((s) => AMMO_HUNGRY_SUPPORT_WEAPONS.has(s.id))
    ) {
      total += 1.0;
    }
  }

  // Combo synergy: Ballistic / Directional Shield + one-handed weapon + backpack-free support weapon
  if (
    combo.some(
      (s) =>
        s.id === 'sh-20-ballistic-shield-backpack' ||
        s.id === 'sh-51-directional-shield'
    ) &&
    (context.oneHandedPrimary || context.strongOneHandedSecondary) &&
    combo.some(
      (s) => isSupportWeaponStratagem(s) && !hasTag(s.tags, 'backpack')
    )
  ) {
    total += 0.8;
  }

  return total;
}

function getAnchorSynergyCandidateIds(anchorId: string | null): string[] {
  if (!anchorId) return [];
  if (ANCHOR_HUNGRY_SUPPORT_STRATS.has(anchorId)) {
    return ['b-1-supply-pack'];
  }
  if (ANCHOR_TANK_STRATS.has(anchorId)) {
    return [
      'sh-32-shield-generator-pack',
      'orbital-laser',
      'orbital-gas-strike',
      'eagle-strafing-run',
      'las-99-quasar-cannon',
      'eat-17-expendable-anti-tank',
    ];
  }
  if (ANCHOR_FLAMER_STRATS.has(anchorId)) {
    return [
      'lift-850-jump-pack',
      'lift-182-warp-pack',
      'sh-32-shield-generator-pack',
      'eagle-500kg-bomb',
      'eat-17-expendable-anti-tank',
    ];
  }
  if (anchorId === ANCHOR_AIRBURST_ID) {
    return [
      'e-at-12-anti-tank-emplacement',
      'a-mls-4x-rocket-sentry',
      'a-ac-8-autocannon-sentry',
      'orbital-precision-strike',
      'eagle-500kg-bomb',
    ];
  }
  if (ANCHOR_SHIELD_STRATS.has(anchorId)) {
    return [...SHIELD_PRIORITY_NO_BACKPACK_SUPPORTS];
  }
  if (ANCHOR_EXOSUIT_STRATS.has(anchorId)) {
    return [
      'eat-17-expendable-anti-tank',
      'orbital-gas-strike',
      'orbital-gatling-barrage',
      'eagle-strafing-run',
      'mls-4x-commando',
    ];
  }
  return [];
}

function pickOptimalStratagemCombo(
  pool: Stratagem[],
  stratScores: Map<string, number>,
  equipmentTags: Set<RoleTag>,
  request: LoadoutRequest,
  profile: UserProfile,
  context: EquipmentContext,
  fixedBySlot: Partial<Record<LoadoutSlotKey, Stratagem>>,
  activeAnchorId: string | null = null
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

  // Build candidate set: top items + best item covering each core role + support/expendable AT + anti-breach/heavy AT/non-sentry + fillers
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
  for (const s of sortedPool.filter(isExpendableAtStratagem).slice(0, 4)) {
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
  if (
    request.playstyle === 'support' &&
    (request.missionType === 'standard' || request.missionType === 'defense')
  ) {
    for (const s of sortedPool
      .filter((x) => isSupportTeamUtility(x, request.missionType))
      .slice(0, 3)) {
      candidateMap.set(s.id, s);
    }
    if (request.missionType === 'defense') {
      for (const s of sortedPool
        .filter((x) => hasTag(getEffectiveStratagemTags(x, request.faction), 'med_pen'))
        .slice(0, 3)) {
        candidateMap.set(s.id, s);
      }
    }
  }
  if (
    request.faction === 'automatons' &&
    (request.playstyle === 'tank_survival' ||
      request.partyGap === 'solo_oma' ||
      request.missionType === 'standard')
  ) {
    const shieldPack = sortedPool.find(
      (x) => x.id === 'sh-32-shield-generator-pack'
    );
    if (shieldPack) candidateMap.set(shieldPack.id, shieldPack);
  }
  if (
    request.playstyle === 'tank_survival' &&
    request.missionType === 'standard'
  ) {
    for (const s of sortedPool
      .filter((x) => TANK_DEFENSIVE_STRATS.has(x.id))
      .slice(0, 3)) {
      candidateMap.set(s.id, s);
    }
  }
  if (
    request.playstyle === 'speedrun_stealth' &&
    request.missionType === 'blitz'
  ) {
    for (const s of sortedPool
      .filter((x) => MOBILITY_BACKPACKS.has(x.id))
      .slice(0, 3)) {
      candidateMap.set(s.id, s);
    }
  }
  if (getModifierSet(request).has('dss_exosuit_reserves')) {
    for (const s of sortedPool
      .filter((x) => ANCHOR_EXOSUIT_STRATS.has(x.id))
      .slice(0, 3)) {
      candidateMap.set(s.id, s);
    }
  }
  const anchorSynergyIds = getAnchorSynergyCandidateIds(activeAnchorId);
  if (anchorSynergyIds.length > 0) {
    for (const id of anchorSynergyIds) {
      const match = sortedPool.find((x) => x.id === id);
      if (match) candidateMap.set(match.id, match);
    }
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
  let primarySupports = current.filter((s) => isPrimarySupportWeapon(s)).length;
  let expendableATs = current.filter((s) => isExpendableAtStratagem(s)).length;
  let pureAtPrimaryCount = current.filter((s) => isPureAtPrimarySupport(s)).length;
  let nonAtExpendableCount = current.filter((s) => NON_AT_EXPENDABLES.has(s.id)).length;
  let totalSupports = current.filter(isSupportWeaponStratagem).length;
  let exosuits = current.filter((s) => hasTag(s.tags, 'exosuit')).length;
  let emplacements = current.filter((s) => hasTag(s.tags, 'emplacement')).length;
  let sentries = current.filter((s) => hasTag(s.tags, 'sentry')).length;

  const hasCompatibleSupportInPool = sortedPool.some(
    (s) =>
      isSupportWeaponStratagem(s) &&
      !(backpacks >= 1 && hasTag(s.tags, 'backpack')) &&
      isValidStratagemCombo([...fixedList, s], request, profile)
  );
  const requireSupportWeapon =
    request.missionType === 'standard' &&
    hasCompatibleSupportInPool &&
    totalSupports === 0 &&
    remainingNeeded > 0;

  // Precompute max possible item score for branch bounding (admissible upper bound)
  const maxItemScore = candidates.reduce(
    (m, s) => Math.max(m, stratScores.get(s.id) ?? 0),
    0
  );
  const roleBonus =
    request.partyGap === 'solo_oma'
      ? 7.5
      : request.playstyle === 'solo_carry'
        ? 6.0
        : 3.0;
  const maxDifficultyComboBonus = (request.difficulty ?? 'd8_d10') === 'd8_d10' ? 9.0 : 0;
  const maxSupportAtBonus = request.playstyle === 'support' ? 5.5 : 0;
  const maxSupportTeamBonus =
    request.playstyle === 'support' &&
    (request.missionType === 'standard' || request.missionType === 'defense')
      ? 4.5
      : 0;
  const maxTankDefenseBonus =
    request.playstyle === 'tank_survival' && request.missionType === 'standard'
      ? request.faction === 'automatons'
        ? 4.5
        : 3.5
      : 0;
  const maxSpeedrunBlitzPackBonus =
    request.playstyle === 'speedrun_stealth' && request.missionType === 'blitz'
      ? 2.5
      : 0;
  const maxSupplyComboBonus = 2.4;
  const maxShieldComboBonus = 0.8;
  const maxTotalPossibleRoleBonus =
    roleBonus * 4 +
    maxDifficultyComboBonus +
    maxSupportAtBonus +
    maxSupportTeamBonus +
    maxTankDefenseBonus +
    maxSpeedrunBlitzPackBonus +
    maxSupplyComboBonus +
    maxShieldComboBonus;

  const dfs = (startIdx: number, slotsLeft: number) => {
    if (slotsLeft === 0) {
      const score = evaluateComboScore(
        current,
        stratScores,
        equipmentTags,
        request,
        profile,
        context
      );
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
      const addExpendableAt = isExpendableAtStratagem(s) ? 1 : 0;
      const addPrimarySup = !addExpendableAt && isPrimarySupportWeapon(s) ? 1 : 0;
      const addPureAt = isPureAtPrimarySupport(s) ? 1 : 0;
      const addNonAtExp = NON_AT_EXPENDABLES.has(s.id) ? 1 : 0;
      const addSup = isSupportWeaponStratagem(s) ? 1 : 0;
      const addExo = hasTag(s.tags, 'exosuit') ? 1 : 0;
      const addEmplacement = hasTag(s.tags, 'emplacement') ? 1 : 0;
      const addSentry = hasTag(s.tags, 'sentry') ? 1 : 0;

      // Enforce hard constraints only on newly added items (so fixed manual overrides still complete)
      if (eagles + addEagle > 2 && addEagle > 0) continue;
      if (backpacks + addBackpack > 1 && addBackpack > 0) continue;
      if (primarySupports + addPrimarySup > 1 && addPrimarySup > 0) continue;
      if (expendableATs + addExpendableAt > 1 && addExpendableAt > 0) continue;
      if (
        (addPrimarySup > 0 || addExpendableAt > 0 || addPureAt > 0 || addNonAtExp > 0) &&
        primarySupports + addPrimarySup === 1 &&
        expendableATs + addExpendableAt === 1 &&
        (pureAtPrimaryCount + addPureAt > 0 || nonAtExpendableCount + addNonAtExp > 0)
      ) {
        continue;
      }
      if (exosuits + addExo > 1 && addExo > 0) continue;
      if (emplacements + addEmplacement > 1 && addEmplacement > 0) continue;
      if (maxSentries !== null && sentries + addSentry > maxSentries && addSentry > 0) continue;
      if (requireSupportWeapon && totalSupports === 0 && slotsLeft === 1 && addSup === 0) {
        continue;
      }

      current.push(s);
      eagles += addEagle;
      backpacks += addBackpack;
      primarySupports += addPrimarySup;
      expendableATs += addExpendableAt;
      pureAtPrimaryCount += addPureAt;
      nonAtExpendableCount += addNonAtExp;
      totalSupports += addSup;
      exosuits += addExo;
      emplacements += addEmplacement;
      sentries += addSentry;

      dfs(i + 1, slotsLeft - 1);

      current.pop();
      eagles -= addEagle;
      backpacks -= addBackpack;
      primarySupports -= addPrimarySup;
      expendableATs -= addExpendableAt;
      pureAtPrimaryCount -= addPureAt;
      nonAtExpendableCount -= addNonAtExp;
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
            hasCompatibleSupportInPool &&
            !trial.some(isSupportWeaponStratagem)
          ) {
            continue;
          }
          const trialScore = evaluateComboScore(
            trial,
            stratScores,
            equipmentTags,
            request,
            profile,
            context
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
    hasCompatibleSupportInPool &&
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

function toStratagemUpgradeHint(
  strat: Stratagem,
  scoreDelta: number
): LoadoutUpgradeHint {
  const hint: LoadoutUpgradeHint = {
    name: { nameEn: strat.nameEn, nameRu: strat.nameRu },
    itemNameRu: strat.nameRu,
    sourceRu: stratagemSourceRu(strat),
    scoreDelta: round1(scoreDelta),
  };
  if (strat.warbondId) {
    const wb = WARBOND_BY_ID[strat.warbondId];
    const linkedItem = strat.warbondItemId
      ? WARBOND_ITEM_BY_ID[strat.warbondItemId]
      : undefined;
    hint.warbondId = strat.warbondId;
    hint.warbondNameEn = wb ? wb.nameEn : strat.warbondId;
    hint.warbondNameRu = wb ? wb.nameRu : strat.warbondId;
    if (linkedItem?.page) {
      hint.page = linkedItem.page;
    }
  }
  return hint;
}

function assignStratagemUpgradeHints(
  assignedStrats: Array<Stratagem | null>,
  lockedPool: Stratagem[],
  stratScores: Map<string, number>,
  equipmentTags: Set<RoleTag>,
  request: LoadoutRequest,
  profile: UserProfile,
  context: EquipmentContext
): Array<LoadoutUpgradeHint | null> {
  const result: Array<LoadoutUpgradeHint | null> = [null, null, null, null];
  if (lockedPool.length === 0) return result;

  interface HintCandidate {
    slotIdx: number;
    strat: Stratagem;
    delta: number;
    rawScore: number;
  }

  const candidates: HintCandidate[] = [];

  for (let idx = 0; idx < assignedStrats.length; idx += 1) {
    const chosen = assignedStrats[idx];
    if (!chosen) continue;
    const others = assignedStrats.filter(
      (s, j): s is Stratagem => s !== null && j !== idx
    );
    const otherIds = new Set(others.map((s) => s.id));
    const mustKeepSupport =
      request.missionType === 'standard' &&
      !others.some(isSupportWeaponStratagem) &&
      isSupportWeaponStratagem(chosen);
    const chosenComboScore = evaluateComboScore(
      [...others, chosen],
      stratScores,
      equipmentTags,
      request,
      profile,
      context
    );

    for (const cand of lockedPool) {
      if (cand.id === chosen.id || otherIds.has(cand.id)) continue;
      if (!isValidStratagemCombo([...others, cand], request, profile)) continue;
      if (mustKeepSupport && !isSupportWeaponStratagem(cand)) continue;
      const candComboScore = evaluateComboScore(
        [...others, cand],
        stratScores,
        equipmentTags,
        request,
        profile,
        context
      );
      const delta = candComboScore - chosenComboScore;
      if (delta >= 0.8) {
        candidates.push({
          slotIdx: idx,
          strat: cand,
          delta,
          rawScore: stratScores.get(cand.id) ?? 0,
        });
      }
    }
  }

  candidates.sort(
    (a, b) => b.delta - a.delta || b.rawScore - a.rawScore
  );

  const usedSlots = new Set<number>();
  const usedStratIds = new Set<string>();
  for (const c of candidates) {
    if (usedSlots.has(c.slotIdx) || usedStratIds.has(c.strat.id)) continue;
    result[c.slotIdx] = toStratagemUpgradeHint(c.strat, c.delta);
    usedSlots.add(c.slotIdx);
    usedStratIds.add(c.strat.id);
    if (usedSlots.size === 4) break;
  }

  return result;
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

function buildModifierNotes(
  modifiers: MissionModifier[],
  languageMode: LanguageMode
): string[] {
  if (modifiers.length === 0) return [];
  const mods = new Set(modifiers);
  const isRuOnly = languageMode === 'ru';
  const isEnOnly = languageMode === 'en';
  const hasTempSwing = mods.has('extreme_heat') && mods.has('extreme_cold');

  if (modifiers.length === 1) {
    const mod = modifiers[0];
    switch (mod) {
      case 'urban_jungle':
        return [
          isEnOnly
            ? 'Urban / Jungle: obstacles penalize barrages and Eagle bombs while boosting sentries, exosuits, gas, and drones.'
            : 'Город / Джунгли: преграды штрафуют залпы и бомбы Орла, усиливая турели, экзокостюмы, газ и дронов.',
        ];
      case 'extreme_cold':
        return [
          isEnOnly
            ? 'Cold planet: faster cooling boosts laser/heat weapons and Quasar.'
            : isRuOnly
              ? 'Холодная планета: ускоренное охлаждение усиливает лазерное оружие и Квазар.'
              : 'Холодная планета: ускоренное охлаждение усиливает лазерное оружие и Quasar.',
        ];
      case 'extreme_heat':
        return [
          isEnOnly
            ? 'Hot planet: faster overheat penalizes laser weapons, favoring ballistic options and Stamina Enhancement.'
            : isRuOnly
              ? 'Жаркая планета: перегрев штрафует лазерное оружие, усиливая баллистику и Выносливость.'
              : 'Жаркая планета: перегрев штрафует лазерное оружие, усиливая баллистику и Stamina Enhancement.',
        ];
      case 'acid_storms':
        return [
          isEnOnly
            ? 'Acid Storms: lower armor class boosts high-ROF/med-pen weapons, sentries, and survivability (Med-Kit / Extra Padding / Vitality).'
            : isRuOnly
              ? 'Кислотные бури: снижена броня — усилены скорострельное/среднее оружие, турели и выживаемость (Медкомплект / Доп. броня / Живучесть).'
              : 'Кислотные бури: снижена броня — усилены скорострельное/среднее оружие, турели и выживаемость (Med-Kit / Extra Padding / Vitality).',
        ];
      case 'complex_plotting':
        return [
          isEnOnly
            ? 'Complex Plotting (+50% call-in): delayed strikes penalized; instant hits (Railcannon, Laser, Strafing), support gear, and sentries boosted.'
            : isRuOnly
              ? '+50% время вызова: штраф ударам с задержкой; усилены мгновенные удары (Рельса, Лазер, Бреющий), поддержка, рюкзаки и турели.'
              : '+50% время вызова: штраф ударам с задержкой; усилены мгновенные удары (Railcannon, Laser, Strafing), поддержка, рюкзаки и турели.',
        ];
      case 'orbital_fluctuations':
        return [
          isEnOnly
            ? 'Orbital Fluctuations (+25% CD): long-CD orbitals penalized; short-CD stratagems and multi-charge Eagles boosted.'
            : isRuOnly
              ? '+25% КД стратагем: штраф долгим орбиталкам (≥180с); усилены короткие КД и многозарядные Орлы.'
              : '+25% КД стратагем: штраф долгим орбиталкам (≥180с); усилены короткие КД и многозарядные Орлы.',
        ];
      case 'dss_exosuit_reserves':
        return [
          isEnOnly
            ? 'DSS Exosuit Reserves (−35% CD): strong boost to all Exosuits for top-4 placement.'
            : isRuOnly
              ? 'DSS: Резервы экзокостюмов (−35% КД): сильный буст всем мехам для попадания в билд.'
              : 'DSS: Мехи −35% КД (Exosuit Reserves): сильный буст всем экзокостюмам для попадания в билд.',
        ];
      case 'free_offensive_stratagem':
        return [
          isEnOnly
            ? 'Free Offensive Stratagem: slight penalty to red strikes, boosting support weapons, backpacks, sentries, and vehicles.'
            : isRuOnly
              ? 'Бесплатная ударка: лёгкий штраф красным стратагемам, усилены оружие поддержки, рюкзаки, турели и техника.'
              : 'Бесплатная ударка: лёгкий штраф красным стратагемам, усилены оружие поддержки, рюкзаки, турели и техника.',
        ];
    }
  }

  if (modifiers.length === 2 && hasTempSwing) {
    return [
      isEnOnly
        ? 'Temperature swings (Heat + Cold): laser cooling/overheat effects mostly cancel; Stamina Enhancement bonus stays active.'
        : isRuOnly
          ? 'Перепады температур (Жара + Холод): эффекты на лазеры почти гасятся, бонус Выносливости сохраняется.'
          : 'Перепады температур (Жара + Холод): эффекты на лазеры почти гасятся, бонус Stamina Enhancement сохраняется.',
    ];
  }

  const parts: string[] = [];
  if (mods.has('urban_jungle')) {
    parts.push(
      isEnOnly
        ? 'Urban/Jungle (−barrages/bombs, +sentries/mechs/gas/drones)'
        : 'Город/Джунгли (−залпы/бомбы, +турели/мехи/газ/дроны)'
    );
  }
  if (hasTempSwing) {
    parts.push(
      isEnOnly
        ? 'Temp swings (Heat+Cold cancel on lasers, +Stamina)'
        : isRuOnly
          ? 'Перепады температур (лазеры гасятся, +Выносливость)'
          : 'Перепады температур (лазеры гасятся, +Stamina)'
    );
  } else if (mods.has('extreme_heat')) {
    parts.push(
      isEnOnly
        ? 'Heat (−lasers, +ballistics/Stamina)'
        : isRuOnly
          ? 'Жара (−лазеры, +баллистика/Выносливость)'
          : 'Жара (−лазеры, +баллистика/Stamina)'
    );
  } else if (mods.has('extreme_cold')) {
    parts.push(isEnOnly ? 'Cold (+lasers)' : 'Холод (+лазеры)');
  }
  if (mods.has('acid_storms')) {
    parts.push(
      isEnOnly
        ? 'Acid (−armor, +high-ROF/sentries/survival)'
        : 'Кислота (−броня, +темп/турели/выживаемость)'
    );
  }
  if (mods.has('complex_plotting')) {
    parts.push(
      isEnOnly
        ? '+50% call-in (−delayed, +instant/support/sentries)'
        : '+50% вызов (−задержка, +мгновенные/поддержка/турели)'
    );
  }
  if (mods.has('orbital_fluctuations')) {
    parts.push(
      isEnOnly
        ? '+25% CD (−long orbitals, +short CD/Eagles)'
        : '+25% КД (−долгие орбиталки, +короткие КД/Орлы)'
    );
  }
  if (mods.has('dss_exosuit_reserves')) {
    parts.push(isEnOnly ? 'DSS Mechs −35% CD' : 'DSS: Мехи −35% КД');
  }
  if (mods.has('free_offensive_stratagem')) {
    parts.push(
      isEnOnly
        ? 'Free strike (−red, +support/utility)'
        : 'Беспл. ударка (−красные, +поддержка/техника)'
    );
  }

  return [
    isEnOnly
      ? `Modifiers (${modifiers.length}): ${parts.join(' · ')}.`
      : `Условия (${modifiers.length}): ${parts.join(' · ')}.`,
  ];
}

export function solveLoadout(
  request: LoadoutRequest,
  profile: UserProfile,
  languageMode: LanguageMode = 'en-ru'
): LoadoutResult {
  const effectiveModifiers = normalizeModifiers(request);
  const effectiveRequest: LoadoutRequest = {
    ...request,
    difficulty: request.difficulty ?? 'd8_d10',
    modifiers: effectiveModifiers,
  };
  const unlockedItems = getUnlockedItemSet(profile);
  const unlockedStrats = getUnlockedStratagemSet(profile);
  const excludedSet = new Set(effectiveRequest.excludedStratagemIds ?? []);
  const overrides = effectiveRequest.overrides ?? {};
  const takenBoosters = new Set(effectiveRequest.takenBoosters);

  const unlockedEquipment = FULL_ITEM_POOL.filter((i) => unlockedItems.has(i.id));
  const lockedEquipment = profile.unlockAll
    ? []
    : FULL_ITEM_POOL.filter((i) => !unlockedItems.has(i.id));

  const unlockedStratPool = STRATAGEMS.filter(
    (s) => unlockedStrats.has(s.id) && !excludedSet.has(s.id)
  );
  const lockedStratPool = profile.unlockAll
    ? []
    : STRATAGEMS.filter(
        (s) => !unlockedStrats.has(s.id) && !excludedSet.has(s.id)
      );

  const activeAnchor = effectiveRequest.anchorStratagemId
    ? unlockedStratPool.find((s) => s.id === effectiveRequest.anchorStratagemId) ?? null
    : null;
  const activeAnchorId = activeAnchor?.id ?? null;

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
    scoreItemBase(item, effectiveRequest, { hasInflammableArmor, activeAnchorId });
  const primary = pickItem(primaries, overrides.primary, primaryScoreFn);
  const explosivePrimary = hasTag(primary?.tags, 'explosive_primary');
  const oneHandedPrimary = Boolean(primary && ONE_HANDED_PRIMARIES.has(primary.id));
  const isDoubleEdgeSickle = primary?.id === 'las-17-double-edge-sickle';
  const heatNoMagPrimary = Boolean(primary && HEAT_NO_MAG_PRIMARIES.has(primary.id));

  // Step 2: Secondary (aware of explosivePrimary safety rule & oneHandedPrimary for shield anchors)
  const secondaryScoreFn = (item: WarbondItem) =>
    scoreItemBase(item, effectiveRequest, {
      explosivePrimary,
      oneHandedPrimary,
      activeAnchorId,
    });
  const secondary = pickItem(secondaries, overrides.secondary, secondaryScoreFn);

  // Step 3: Grenade
  const grenadeScoreFn = (item: WarbondItem) =>
    scoreItemBase(item, effectiveRequest, { activeAnchorId });
  const grenade = pickItem(grenades, overrides.grenade, grenadeScoreFn);

  // Step 4: Armor (aware of explosivePrimary, Double-Edge Sickle, and heat-primary Siege-Ready rule)
  const armorScoreFn = (item: WarbondItem) =>
    scoreItemBase(item, effectiveRequest, {
      explosivePrimary,
      isDoubleEdgeSickle,
      heatNoMagPrimary,
      activeAnchorId,
    });
  const armor = pickItem(armors, overrides.armor, armorScoreFn);

  // Step 5: Booster (excluding takenBoosters; Vitality boosts Double-Edge Sickle & gas armor; Stamina synergy for heavy armor on 40m)
  const hasGasArmor = armor?.armorPassive?.id === 'advanced_filtration';
  const isHeavyArmor = armor?.armorClass === 'heavy';
  const boosterScoreFn = (item: WarbondItem) =>
    scoreItemBase(item, effectiveRequest, {
      isDoubleEdgeSickle,
      hasGasArmor,
      isHeavyArmor,
      activeAnchorId,
    });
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
    oneHandedPrimary,
    ammoHungryPrimary: Boolean(primary && AMMO_HUNGRY_PRIMARIES.has(primary.id)),
    strongOneHandedSecondary: Boolean(
      secondary && STRONG_ONE_HANDED_SECONDARIES.has(secondary.id)
    ),
    supplyPackSecondary: Boolean(
      secondary && SUPPLY_PACK_SECONDARIES.has(secondary.id)
    ),
    supplyPackSpamGrenade: Boolean(
      grenade && SUPPLY_PACK_SPAM_GRENADES.has(grenade.id)
    ),
    hasVitalityBooster: booster?.id === 'booster-vitality-enhancement',
    hasPocketAt,
    hasGrenadePistol: secondary?.id === 'gp-31-grenade-pistol',
    hasStunGrenade: Boolean(grenade && STUN_GRENADES.has(grenade.id)),
    isDoubleEdgeSickle,
  };

  const stratScores = new Map<string, number>();
  for (const s of STRATAGEMS) {
    stratScores.set(
      s.id,
      scoreStratagem(s, effectiveRequest, profile, equipmentContext, activeAnchorId)
    );
  }

  const fixedBySlot: Partial<Record<LoadoutSlotKey, Stratagem>> = {};
  if (activeAnchor) {
    fixedBySlot.stratagem1 = activeAnchor;
  }
  for (const key of STRATAGEM_SLOT_KEYS) {
    if (activeAnchor && key === 'stratagem1') continue;
    const ovId = overrides[key];
    if (!ovId) continue;
    const found = unlockedStratPool.find((s) => s.id === ovId);
    if (found && found.id !== activeAnchorId) fixedBySlot[key] = found;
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
    equipmentContext,
    fixedBySlot,
    activeAnchorId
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
  const assignedUpgradeHints = assignStratagemUpgradeHints(
    assignedStrats,
    lockedStratPool,
    stratScores,
    equipmentTags,
    effectiveRequest,
    profile,
    equipmentContext
  );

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
      effectiveRequest,
      profile,
      equipmentContext
    );
    const mustKeepSupport =
      effectiveRequest.missionType === 'standard' &&
      !othersHasSupport &&
      isSupportWeaponStratagem(chosen);

    const scoredCandidates = unlockedStratPool
      .filter((s) => s.id !== chosen.id && !otherIds.has(s.id))
      .filter((s) => !mustKeepSupport || isSupportWeaponStratagem(s))
      .filter((s) => isValidStratagemCombo([...others, s], effectiveRequest, profile))
      .map((s) => {
        const altComboScore = evaluateComboScore(
          [...others, s],
          stratScores,
          equipmentTags,
          effectiveRequest,
          profile,
          equipmentContext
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
    if (isSupportWeaponStratagem(chosen) && !othersHasSupport) {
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
      upgradeHint: assignedUpgradeHints[idx],
      isAnchor: Boolean(activeAnchor && chosen.id === activeAnchor.id),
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

  if (activeAnchor) {
    synergyNotesRu.push(
      isEnOnly
        ? `Build adapted around anchor: ${itemLabel(activeAnchor)}.`
        : `Сборка адаптирована вокруг якоря: ${itemLabel(activeAnchor)}.`
    );
  }

  for (const note of buildModifierNotes(effectiveModifiers, languageMode)) {
    synergyNotesRu.push(note);
  }

  const shipNotes: Array<{ priority: number; text: string }> = [];

  const hangarTier = getShipTier(profile, 'hangar');
  if (hangarTier >= 3) {
    if (finalStratList.some((s) => s.id === 'eagle-500kg-bomb')) {
      shipNotes.push({
        priority: 85,
        text: isEnOnly
          ? 'Hangar T3 unlocked: Eagle 500kg penalty lifted with 2 charges before rearm.'
          : isRuOnly
            ? 'Ангар T3 открыт: Орел: бомба [500 кг] без штрафа и с 2 зарядами до перезарядки.'
            : 'Ангар T3 открыт: Eagle 500kg без штрафа и с 2 зарядами до перезарядки.',
      });
    } else if (finalStratList.some((s) => EAGLE_STRIKE_STRATS.has(s.id))) {
      shipNotes.push({
        priority: 55,
        text: isEnOnly
          ? `Hangar T${hangarTier}: strike Eagles get extra charges${hangarTier >= 4 ? ' and +1 bomb per drop' : ''}.`
          : isRuOnly
            ? `Ангар T${hangarTier}: ударные Орлы получают доп. заряд${hangarTier >= 4 ? ' и +1 бомбу' : ''}.`
            : `Ангар T${hangarTier}: ударные Орлы получают доп. заряд${hangarTier >= 4 ? ' и +1 бомбу' : ''}.`,
      });
    }
  } else if (unlockedStrats.has('eagle-500kg-bomb')) {
    shipNotes.push({
      priority: 100,
      text: isEnOnly
        ? 'Hangar T3 locked: Eagle 500kg penalized in favor of Eagle Airstrike / Strafing Run.'
        : isRuOnly
          ? 'Ангар T3 не открыт: на Орел: бомба [500 кг] действует штраф в пользу Орел: воздушный налет / Орел: бреющий полет.'
          : 'Ангар T3 не открыт: на Eagle 500kg действует штраф в пользу Airstrike / Strafing Run.',
    });
  }

  const roboticsTier = getShipTier(profile, 'robotics');
  if (roboticsTier < 2 && unlockedStratPool.some((s) => hasTag(s.tags, 'sentry'))) {
    shipNotes.push({
      priority: 100,
      text: isEnOnly
        ? 'Robotics Workshop < T2: sentries are penalized without the +50% ammo and fast turn-rate upgrades.'
        : isRuOnly
          ? 'Роботехнический цех < T2: турели получают штраф из-за непрокачанной ветки (нет +50% патронов и быстрого разворота).'
          : 'Роботехнический цех (Robotics) < T2: турели получают штраф из-за непрокачанной ветки (нет +50% патронов и быстрого разворота).',
    });
  } else if (
    roboticsTier >= 5 &&
    finalStratList.some((s) => MORTAR_SENTRIES.has(s.id))
  ) {
    shipNotes.push({
      priority: 80,
      text: isEnOnly
        ? 'Robotics T5: mortars prioritize pinged targets.'
        : isRuOnly
          ? 'Роботехника T5: миномёты фокусируют огонь по метке (Ping).'
          : 'Роботехника T5: миномёты фокусируют огонь по метке (Ping).',
    });
  } else if (
    roboticsTier >= 3 &&
    finalStratList.some((s) => COMBAT_SENTRIES.has(s.id))
  ) {
    shipNotes.push({
      priority: 60,
      text: isEnOnly
        ? `Robotics T${roboticsTier >= 4 ? '4' : '3'}: combat sentries gain 2× turn speed${roboticsTier >= 4 ? ' and −50% blast damage' : ''}.`
        : isRuOnly
          ? `Роботехника T${roboticsTier >= 4 ? '4' : '3'}: боевые турели быстрее разворачиваются${roboticsTier >= 4 ? ' и получают −50% урона от взрывов' : ''}.`
          : `Роботехника T${roboticsTier >= 4 ? '4' : '3'}: боевые турели быстрее разворачиваются${roboticsTier >= 4 ? ' и получают −50% урона от взрывов' : ''}.`,
    });
  }

  const orbitalTier = getShipTier(profile, 'orbital');
  if (
    orbitalTier < 2 &&
    unlockedStratPool.some((s) => WIDE_SPREAD_ORBITAL_BARRAGES.has(s.id))
  ) {
    shipNotes.push({
      priority: 95,
      text: isEnOnly
        ? 'Orbital < T2: wide barrages (120mm / 380mm / Walking) are penalized for spread and cooldown.'
        : isRuOnly
          ? 'Орбитальные орудия < T2: крупные залпы (120/380 мм, огневой вал) штрафуются за разброс и КД.'
          : 'Orbital < T2: крупные залпы (120mm / 380mm / Walking) штрафуются за разброс и КД.',
    });
  } else if (
    orbitalTier >= 2 &&
    finalStratList.some((s) => ALL_ORBITAL_BARRAGES.has(s.id))
  ) {
    shipNotes.push({
      priority: 65,
      text: isEnOnly
        ? `Orbital T${orbitalTier >= 4 ? '4+' : orbitalTier}: barrages boosted (+1 salvo${orbitalTier >= 4 ? ', −15% spread' : ''}).`
        : isRuOnly
          ? `Орбитальные орудия T${orbitalTier >= 4 ? '4+' : orbitalTier}: залпы усилены (+1 залп${orbitalTier >= 4 ? ', −15% разброс' : ''}).`
          : `Orbital T${orbitalTier >= 4 ? '4+' : orbitalTier}: залпы усилены (+1 залп${orbitalTier >= 4 ? ', −15% разброс' : ''}).`,
    });
  }

  const bridgeTier = getShipTier(profile, 'bridge');
  if (
    bridgeTier >= 4 &&
    finalStratList.some((s) => ALL_FIRE_STRATS.has(s.id))
  ) {
    shipNotes.push({
      priority: 82,
      text: isEnOnly
        ? 'Bridge T4 (Enhanced Combustion): +25% fire stratagem damage.'
        : isRuOnly
          ? 'Мостик T4 (Интенсивное горение): +25% урона огненным стратагемам.'
          : 'Bridge T4 (Enhanced Combustion): +25% урона огненным стратагемам.',
    });
  }

  const patrioticTier = getShipTier(profile, 'patriotic');
  const hasSupplyPackInBuild = finalStratList.some((s) => s.id === 'b-1-supply-pack');
  const hasHungrySupportInBuild = finalStratList.some((s) =>
    AMMO_HUNGRY_SUPPORT_WEAPONS.has(s.id)
  );
  const hasAutonomousSupportInBuild = finalStratList.some((s) =>
    AUTONOMOUS_SUPPORT_WEAPONS.has(s.id)
  );
  if (patrioticTier < 4) {
    if (hasHungrySupportInBuild && !hasSupplyPackInBuild) {
      shipNotes.push({
        priority: 92,
        text: isEnOnly
          ? 'Admin < T4: no full support weapon refill from supply boxes (consider Supply Pack).'
          : isRuOnly
            ? 'Админ-центр < T4: нет полного пополнения оружия поддержки из припасов.'
            : 'Admin < T4: нет полного пополнения оружия поддержки из припасов (Superior Packing).',
      });
    } else if (
      hasAutonomousSupportInBuild &&
      unlockedStratPool.some((s) => AMMO_HUNGRY_SUPPORT_WEAPONS.has(s.id))
    ) {
      shipNotes.push({
        priority: 70,
        text: isEnOnly
          ? 'Admin < T4: autonomous support weapons are favored until Superior Packing Methodology.'
          : isRuOnly
            ? 'Админ-центр < T4: приоритет автономного оружия до открытия передовых методов упаковки.'
            : 'Admin < T4: приоритет автономного оружия до открытия Superior Packing Methodology.',
      });
    }
  } else if (hasHungrySupportInBuild) {
    shipNotes.push({
      priority: 62,
      text: isEnOnly
        ? 'Admin T4 (Superior Packing): full ammo refill boosts hungry support weapons.'
        : isRuOnly
          ? 'Админ-центр T4: полное пополнение из ящика усиливает прожорливое оружие поддержки.'
          : 'Admin T4 (Superior Packing): полное пополнение усиливает прожорливое оружие поддержки.',
    });
  }

  const engineeringTier = getShipTier(profile, 'engineering');
  if (
    engineeringTier >= 4 &&
    finalStratList.some((s) => ARC_CHAIN_STRATS.has(s.id))
  ) {
    shipNotes.push({
      priority: 78,
      text: isEnOnly
        ? 'Engineering T4 (Circuit Expansion): +1 extra arc jump for arc stratagems.'
        : isRuOnly
          ? 'Инженерный отсек T4: +1 доп. дуга для электро-стратагем.'
          : 'Engineering T4 (Circuit Expansion): +1 доп. дуга для электро-стратагем.',
    });
  } else if (
    engineeringTier >= 3 &&
    finalStratList.some(
      (s) =>
        hasTag(s.tags, 'emplacement') || s.id === 'fx-12-shield-generator-relay'
    )
  ) {
    shipNotes.push({
      priority: 58,
      text: isEnOnly
        ? 'Engineering T3 (Rapid Launch System): instant call-in for emplacements & relays.'
        : isRuOnly
          ? 'Инженерный отсек T3: мгновенный вызов укреплений и реле щита.'
          : 'Engineering T3 (Rapid Launch): мгновенный вызов укреплений и реле щита.',
    });
  }

  shipNotes
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 4)
    .forEach((n) => synergyNotesRu.push(n.text));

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

  if (armor && armorPassive && armorPassiveId === 'true_grit') {
    const trueGritWeapon = finalStratList.find(
      (s) =>
        HEAVY_ERGONOMICS_SUPPORT_WEAPONS.has(s.id) ||
        s.id === 'faf-14-spear' ||
        s.id === 'gl-21-grenade-launcher' ||
        s.id === 'rs-422-railgun'
    );
    if (trueGritWeapon) {
      synergyNotesRu.push(
        isEnOnly
          ? `${itemLabel(armorPassive)} + ${itemLabel(trueGritWeapon)}: +20 ergonomics and +30% faster support reload.`
          : `${itemLabel(armorPassive)} + ${itemLabel(trueGritWeapon)}: +20 к эргономике и +30% к скорости перезарядки.`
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
      if (
        armorPassiveId === 'advanced_filtration' &&
        equipmentContext.hasVitalityBooster &&
        booster
      ) {
        synergyNotesRu.push(
          isEnOnly
            ? `${itemLabel(armorPassive)} + ${itemLabel(booster)} + ${itemLabel(matchedElem)}: near-total immunity lets you fight inside your own gas clouds.`
            : `${itemLabel(armorPassive)} + ${itemLabel(booster)} + ${itemLabel(matchedElem)}: почти полный иммунитет позволяет драться прямо в газовом облаке.`
        );
      } else {
        synergyNotesRu.push(
          isEnOnly
            ? `${itemLabel(armorPassive)} + ${itemLabel(matchedElem)}: elemental resistance covers friendly/self hazards.`
            : `${itemLabel(armorPassive)} + ${itemLabel(matchedElem)}: стихийный резист снижает урон от своих эффектов.`
        );
      }
    }
  }

  // Primary & strong one-handed secondary shield synergies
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
  } else if (equipmentContext.strongOneHandedSecondary && secondary) {
    const shieldStrat = finalStratList.find(
      (s) =>
        s.id === 'sh-20-ballistic-shield-backpack' ||
        s.id === 'sh-51-directional-shield'
    );
    if (shieldStrat) {
      synergyNotesRu.push(
        isEnOnly
          ? `${itemLabel(secondary)} + ${itemLabel(shieldStrat)}: strong one-handed sidearm under shield cover.`
          : `${itemLabel(secondary)} + ${itemLabel(shieldStrat)}: сильный одноручный пистолет под прикрытием щита.`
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

  const supplyPackStrat = finalStratList.find((s) => s.id === 'b-1-supply-pack');
  if (supplyPackStrat) {
    const supplyPartners: string[] = [];
    const hungrySupport = finalStratList.find((s) =>
      SUPPLY_PACK_SYNERGY_SUPPORTS.has(s.id)
    );
    if (hungrySupport) supplyPartners.push(itemLabel(hungrySupport));
    if (equipmentContext.ammoHungryPrimary && primary) {
      supplyPartners.push(itemLabel(primary));
    }
    if (equipmentContext.supplyPackSecondary && secondary) {
      supplyPartners.push(itemLabel(secondary));
    }
    if (equipmentContext.supplyPackSpamGrenade && grenade) {
      supplyPartners.push(itemLabel(grenade));
    }
    if (supplyPartners.length > 0) {
      synergyNotesRu.push(
        isEnOnly
          ? `${itemLabel(supplyPackStrat)} + ${supplyPartners.join(', ')}: sustained ammo & grenade economy.`
          : `${itemLabel(supplyPackStrat)} + ${supplyPartners.join(', ')}: стабильные патроны, стимы и гранаты.`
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
    activeAnchorId,
  };
}

export function isBuildDefiningStratagem(s: Stratagem): boolean {
  return (
    hasTag(s.tags, 'exosuit') ||
    isSupportWeaponStratagem(s) ||
    hasTag(s.tags, 'backpack') ||
    hasTag(s.tags, 'emplacement') ||
    s.id === 'fx-12-shield-generator-relay' ||
    COMBAT_SENTRIES.has(s.id) ||
    MORTAR_SENTRIES.has(s.id) ||
    s.id === 'a-arc-3-tesla-tower'
  );
}

function isSuitableFreshAnchor(s: Stratagem, request: LoadoutRequest): boolean {
  if (s.priorityTier === 'C') return false;
  const rating = s.factionRatings[request.faction] ?? 5;
  const missionMod = s.missionModifiers?.[request.missionType] ?? 0;
  if (rating < 7 || rating + missionMod < 6) return false;

  if (request.faction === 'illuminate' && FRESH_UNSUITABLE_ILLUMINATE.has(s.id)) {
    return false;
  }
  if (request.faction === 'automatons' && FRESH_UNSUITABLE_AUTOMATONS.has(s.id)) {
    return false;
  }
  if (
    (request.missionType === 'eradicate' || request.missionType === 'blitz') &&
    FRESH_HEAVY_OR_FRV_VEHICLES.has(s.id)
  ) {
    return false;
  }
  if (
    request.missionType === 'blitz' &&
    (hasTag(s.tags, 'emplacement') ||
      s.id === 'fx-12-shield-generator-relay' ||
      s.id === 'a-arc-3-tesla-tower')
  ) {
    return false;
  }
  if (
    (request.missionType === 'standard' || request.missionType === 'blitz') &&
    STATIC_AREA_DENIAL_STRATS.has(s.id)
  ) {
    return false;
  }
  if (request.missionType === 'defense' && ANCHOR_FRV_STRATS.has(s.id)) {
    return false;
  }
  return true;
}

export function pickOffMetaAnchor(
  request: LoadoutRequest,
  profile: UserProfile,
  options: FreshLoadoutOptions = {}
): string | null {
  const unlockedStrats = getUnlockedStratagemSet(profile);
  const excludedSet = new Set(request.excludedStratagemIds ?? []);
  const currentSet = new Set(options.currentStratagemIds ?? []);
  const recentIds = options.recentAnchorIds ?? [];
  const recentSet = new Set(recentIds);
  const rng = options.rng ?? Math.random;

  const baseCandidates = STRATAGEMS.filter(
    (s) =>
      unlockedStrats.has(s.id) &&
      !excludedSet.has(s.id) &&
      isBuildDefiningStratagem(s)
  );
  if (baseCandidates.length === 0) return null;

  let pool = baseCandidates.filter(
    (s) => !currentSet.has(s.id) && !recentSet.has(s.id)
  );
  if (pool.length === 0) {
    const mostRecent = recentIds[0];
    pool = baseCandidates.filter(
      (s) => !currentSet.has(s.id) && s.id !== mostRecent
    );
  }
  if (pool.length === 0) {
    pool = baseCandidates.filter((s) => !currentSet.has(s.id));
  }

  const roboticsTier = getShipTier(profile, 'robotics');
  const isUnupgradedCombatSentry = (s: Stratagem) =>
    roboticsTier < 2 &&
    hasTag(s.tags, 'sentry') &&
    !ROBOTICS_EXEMPT_SENTRIES.has(s.id);

  let suitable = pool.filter((s) => isSuitableFreshAnchor(s, request));
  if (suitable.length === 0) {
    suitable = pool.filter(
      (s) =>
        s.priorityTier !== 'C' && (s.factionRatings[request.faction] ?? 5) >= 5
    );
  }
  if (suitable.length === 0) return null;

  if (roboticsTier < 2) {
    const preferred = suitable.filter((s) => !isUnupgradedCombatSentry(s));
    if (preferred.length > 0) {
      suitable = preferred;
    }
  }

  const weighted = suitable.map((s) => {
    const rating = s.factionRatings[request.faction] ?? 5;
    const missionMod = s.missionModifiers?.[request.missionType] ?? 0;
    const tierBonus =
      s.priorityTier === 'A' ? 1.5 : s.priorityTier === 'B' ? 1.2 : 0.8;
    const sentryMult = isUnupgradedCombatSentry(s) ? 0.2 : 1;
    const weight =
      Math.max(0.5, rating + missionMod - 5 + tierBonus) * sentryMult;
    return { id: s.id, weight };
  });

  const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);
  let r = rng() * totalWeight;
  for (const w of weighted) {
    r -= w.weight;
    if (r <= 0) return w.id;
  }
  return weighted[weighted.length - 1].id;
}

export function solveFreshLoadout(
  request: LoadoutRequest,
  profile: UserProfile,
  options: FreshLoadoutOptions = {},
  languageMode: LanguageMode = 'en-ru'
): FreshLoadoutResult {
  const cleanOverrides: Partial<Record<LoadoutSlotKey, string>> = {
    ...(request.overrides ?? {}),
  };
  for (const key of STRATAGEM_SLOT_KEYS) {
    delete cleanOverrides[key];
  }

  const cleanRequest: LoadoutRequest = {
    ...request,
    overrides: cleanOverrides,
    anchorStratagemId: null,
    softPenalizeIds: undefined,
    softPenaltyWeight: undefined,
  };

  let currentStratagemIds = options.currentStratagemIds;
  if (!currentStratagemIds) {
    const baseline = solveLoadout(cleanRequest, profile, languageMode);
    currentStratagemIds = STRATAGEM_SLOT_KEYS.map((k) => baseline.slots[k]?.id).filter(
      (id): id is string => Boolean(id)
    );
  }

  const pickedAnchorId = pickOffMetaAnchor(cleanRequest, profile, {
    ...options,
    currentStratagemIds,
  });

  if (pickedAnchorId !== null) {
    const result = solveLoadout(
      {
        ...cleanRequest,
        anchorStratagemId: pickedAnchorId,
        softPenalizeIds: currentStratagemIds,
        softPenaltyWeight: 1.5,
      },
      profile,
      languageMode
    );
    return { result, pickedAnchorId, usedFallback: false };
  }

  const result = solveLoadout(
    {
      ...cleanRequest,
      anchorStratagemId: null,
      softPenalizeIds: currentStratagemIds,
      softPenaltyWeight: 3.5,
    },
    profile,
    languageMode
  );
  return { result, pickedAnchorId: null, usedFallback: true };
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
  const mods = normalizeModifiers(result.request);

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

  const metaParts = [styleRu, `Фокус пати: ${gapRu}`];
  if (mods.length > 0) {
    metaParts.push(
      `${languageMode === 'en' ? 'Modifiers' : 'Условия'}: ${mods
        .map((m) =>
          languageMode === 'en' ? MODIFIER_LABEL_EN[m] : MODIFIER_LABEL_RU[m]
        )
        .join(', ')}`
    );
  }
  if (result.activeAnchorId) {
    const anchorSlot = STRATAGEM_SLOT_KEYS.map((k) => result.slots[k]).find(
      (s) => s?.id === result.activeAnchorId
    );
    if (anchorSlot) {
      metaParts.push(`Якорь: ${slotLabel(anchorSlot)}`);
    }
  }

  return [
    `[HD2 Билд] ${factionRu} | ${missionRu} | ${difficultyRu}`,
    `Стиль: ${metaParts.join(' | ')}`,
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
