import type {
  ArmorySubTab,
  BilingualText,
  FactionId,
  ResourceKey,
  ResourceLimitMeta,
  ShipModuleDepartmentId,
  StratagemCategory,
  StratagemDepartmentId,
  TabId,
} from '@/types';

export const STORAGE_KEY = 'hd2_super_destroyer_state_v1';
export const LOBBY_SESSION_STORAGE_KEY = 'hd2_lobby_sniper_session_v1';
export const HELP_MODAL_SEEN_KEY = 'hd2_help_modal_seen_v1';
export const SCHEMA_VERSION = 1;
export const CAP_WARNING_RATIO = 0.85;

export const PRESET_SANDBOX_ID = 'preset-sandbox-100';
export const DEFAULT_MAIN_PROFILE_ID = 'profile-main';

export const RESOURCE_ORDER: ResourceKey[] = [
  'level',
  'requisition',
  'medals',
  'superCredits',
  'commonSamples',
  'rareSamples',
  'superSamples',
];

export const RESOURCE_LIMITS: Record<ResourceKey, ResourceLimitMeta> = {
  level: {
    min: 1,
    max: 150,
    cap: null,
    labelRu: 'Уровень',
    labelEn: 'Level',
    shortLabel: 'УР.',
  },
  requisition: {
    min: 0,
    max: 50000,
    cap: 50000,
    labelRu: 'Реквизиция',
    labelEn: 'Requisition Slips',
    shortLabel: 'R',
  },
  medals: {
    min: 0,
    max: 350,
    cap: 350,
    labelRu: 'Медали',
    labelEn: 'Medals',
    shortLabel: 'МЕД',
  },
  superCredits: {
    min: 0,
    max: 999999,
    cap: null,
    labelRu: 'Суперкредиты',
    labelEn: 'Super Credits',
    shortLabel: 'SC',
  },
  commonSamples: {
    min: 0,
    max: 500,
    cap: 500,
    labelRu: 'Обычные образцы',
    labelEn: 'Common Samples',
    shortLabel: 'ЗЕЛ',
  },
  rareSamples: {
    min: 0,
    max: 250,
    cap: 250,
    labelRu: 'Редкие образцы',
    labelEn: 'Rare Samples',
    shortLabel: 'ОРН',
  },
  superSamples: {
    min: 0,
    max: 100,
    cap: 100,
    labelRu: 'Супер-образцы',
    labelEn: 'Super Samples',
    shortLabel: 'РОЗ',
  },
};

export const SHIP_DEPARTMENTS: ShipModuleDepartmentId[] = [
  'patriotic',
  'orbital',
  'hangar',
  'bridge',
  'engineering',
  'robotics',
];

export const DEPARTMENT_META: Record<
  StratagemDepartmentId,
  BilingualText & { shortEn: string; shortRu: string }
> = {
  patriotic: {
    nameEn: 'Patriotic Administration Centre',
    nameRu: 'Административный центр патриотизма',
    shortEn: 'PATRIOTIC ADMIN',
    shortRu: 'ПАТРИОТ. ЦЕНТР',
  },
  orbital: {
    nameEn: 'Orbital Cannons',
    nameRu: 'Орбитальные пушки',
    shortEn: 'ORBITAL',
    shortRu: 'ОРБИТАЛЬНЫЕ',
  },
  hangar: {
    nameEn: 'Hangar',
    nameRu: 'Ангар',
    shortEn: 'HANGAR',
    shortRu: 'АНГАР',
  },
  bridge: {
    nameEn: 'Bridge',
    nameRu: 'Мостик',
    shortEn: 'BRIDGE',
    shortRu: 'МОСТИК',
  },
  engineering: {
    nameEn: 'Engineering Bay',
    nameRu: 'Инженерный отсек',
    shortEn: 'ENGINEERING',
    shortRu: 'ИНЖЕНЕРНЫЙ',
  },
  robotics: {
    nameEn: 'Robotics Workshop',
    nameRu: 'Роботехнический цех',
    shortEn: 'ROBOTICS',
    shortRu: 'РОБОТЕХНИКА',
  },
};

export const STARTER_UNLOCKED_WARBONDS = ['helldivers-mobilize'];

export const STARTER_UNLOCKED_ITEMS = [
  'ar-23-liberator',
  'p-2-peacemaker',
  'g-12-high-explosive',
  'b-01-tactical',
];

export const STARTER_UNLOCKED_STRATAGEMS = [
  'mg-43-machine-gun',
  'orbital-precision-strike',
];

export interface StarterGearPreviewItem extends BilingualText {
  id: string;
  kind: 'stratagem' | 'primary' | 'secondary' | 'grenade' | 'armor' | 'warbond-sample';
  category?: StratagemCategory;
  department?: StratagemDepartmentId;
  levelRequired?: number;
  costR?: number;
  medalCost?: number;
  starterOwned: boolean;
  noteRu: string;
}

export const STARTER_STRATAGEM_PREVIEW: StarterGearPreviewItem[] = [
  {
    id: 'mg-43-machine-gun',
    kind: 'stratagem',
    nameEn: 'MG-43 Machine Gun',
    nameRu: 'Пулемет',
    category: 'support',
    department: 'patriotic',
    levelRequired: 1,
    costR: 0,
    starterOwned: true,
    noteRu: 'Стартовая стратагема поддержки',
  },
  {
    id: 'orbital-precision-strike',
    kind: 'stratagem',
    nameEn: 'Orbital Precision Strike',
    nameRu: 'Орбитальный высокоточный удар',
    category: 'offensive',
    department: 'bridge',
    levelRequired: 1,
    costR: 0,
    starterOwned: true,
    noteRu: 'Стартовая орбитальная стратагема',
  },
  {
    id: 'apw-1-anti-materiel-rifle',
    kind: 'stratagem',
    nameEn: 'APW-1 Anti-Materiel Rifle',
    nameRu: 'Крупнокалиберная винтовка',
    category: 'support',
    department: 'patriotic',
    levelRequired: 2,
    costR: 5000,
    starterOwned: false,
    noteRu: 'Снайперская винтовка поддержки против средней и тяжёлой брони',
  },
  {
    id: 'a-mg-43-machine-gun-sentry',
    kind: 'stratagem',
    nameEn: 'A/MG-43 Machine Gun Sentry',
    nameRu: 'Пулеметная турель',
    category: 'defensive',
    department: 'robotics',
    levelRequired: 2,
    costR: 1500,
    starterOwned: false,
    noteRu: 'Базовая автоматическая турель прикрытия',
  },
];

export const STARTER_LOADOUT_PREVIEW: Record<
  'primary' | 'secondary' | 'grenade' | 'armor',
  StarterGearPreviewItem
> = {
  primary: {
    id: 'ar-23-liberator',
    kind: 'primary',
    nameEn: 'AR-23 Liberator',
    nameRu: 'AR-23 «Освободитель»',
    medalCost: 0,
    starterOwned: true,
    noteRu: 'Helldivers Mobilize! · Стр. 1',
  },
  secondary: {
    id: 'p-2-peacemaker',
    kind: 'secondary',
    nameEn: 'P-2 Peacemaker',
    nameRu: 'P-2 «Миротворец»',
    medalCost: 0,
    starterOwned: true,
    noteRu: 'Helldivers Mobilize! · Стр. 1',
  },
  grenade: {
    id: 'g-12-high-explosive',
    kind: 'grenade',
    nameEn: 'G-12 High Explosive',
    nameRu: 'Осколочно-фугасная граната G-12',
    medalCost: 0,
    starterOwned: true,
    noteRu: 'Helldivers Mobilize! · Стр. 1',
  },
  armor: {
    id: 'b-01-tactical',
    kind: 'armor',
    nameEn: 'B-01 Tactical',
    nameRu: 'B-01 «Тактическая»',
    medalCost: 0,
    starterOwned: true,
    noteRu: 'Extra Padding · +50 к рейтингу брони',
  },
};

export const TAB_ITEMS: Array<{
  id: TabId;
  hotkey: string;
  labelEn: string;
  labelRu: string;
}> = [
  { id: 'lobby', hotkey: '1', labelEn: 'LOBBY SNIPER', labelRu: 'Сканер лобби' },
  { id: 'loadout', hotkey: '2', labelEn: 'LOADOUT', labelRu: 'Сборка билда' },
  { id: 'armory', hotkey: '3', labelEn: 'ARMORY', labelRu: 'Инвентарь' },
  { id: 'roadmap', hotkey: '4', labelEn: 'ROADMAP', labelRu: 'Прокачка' },
];

export const ARMORY_SUB_TABS: Array<{
  id: ArmorySubTab;
  labelEn: string;
  labelRu: string;
}> = [
  { id: 'warbonds', labelEn: 'WARBONDS', labelRu: 'Заслуги' },
  { id: 'stratagems', labelEn: 'STRATAGEMS', labelRu: 'Стратагемы' },
  { id: 'ship-modules', labelEn: 'SHIP MODULES', labelRu: 'Модули корабля' },
];

export const FACTION_META: Record<
  FactionId,
  BilingualText & { color: string; shortRu: string }
> = {
  terminids: {
    nameEn: 'Terminids',
    nameRu: 'Терминиды',
    shortRu: 'Жуки',
    color: '#F59E0B',
  },
  automatons: {
    nameEn: 'Automatons',
    nameRu: 'Автоматоны',
    shortRu: 'Боты',
    color: '#EF4444',
  },
  illuminate: {
    nameEn: 'Illuminate',
    nameRu: 'Просветлённые',
    shortRu: 'Просветлённые',
    color: '#38BDF8',
  },
};

export const SAMPLE_HUD_OCR_TEXT = `30,980
940

R

83
/ 350

36

177

27

Level 23`;

export const SAMPLE_PAYOUT_OCR_TEXT = `SQUAD PAYOUT

SAMPLES
23
3

CURRENCY
R
5,315
10

XP
1,185`;

export function clampResourceValue(key: ResourceKey, raw: number): number {
  const { min, max } = RESOURCE_LIMITS[key];
  if (!Number.isFinite(raw)) return min;
  return Math.min(max, Math.max(min, Math.round(raw)));
}

export function parseResourceInput(
  key: ResourceKey,
  currentValue: number,
  rawInput: string
): number | null {
  const cleaned = rawInput
    .trim()
    .replace(/\u2212/g, '-')
    .replace(/[\s,]/g, '');
  if (!cleaned) return null;

  const relMatch = /^([+-])(\d+)$/.exec(cleaned);
  if (relMatch) {
    const sign = relMatch[1] === '+' ? 1 : -1;
    const delta = Number.parseInt(relMatch[2], 10);
    if (!Number.isFinite(delta)) return null;
    return clampResourceValue(key, currentValue + sign * delta);
  }

  if (/^\d+$/.test(cleaned)) {
    const parsed = Number.parseInt(cleaned, 10);
    if (!Number.isFinite(parsed)) return null;
    return clampResourceValue(key, parsed);
  }

  return null;
}

export function formatResourceValue(key: ResourceKey, value: number): string {
  if (key === 'requisition' || key === 'superCredits') {
    return value.toLocaleString('ru-RU');
  }
  return String(value);
}

export function isResourceNearCap(key: ResourceKey, value: number): boolean {
  const cap = RESOURCE_LIMITS[key].cap;
  if (cap === null || cap <= 0) return false;
  return value / cap > CAP_WARNING_RATIO;
}
