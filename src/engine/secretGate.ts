import type { TabId } from '@/types';

export const EXT_MODULE_STORAGE_KEY = 'sd_ext_module';

export const KONAMI_CODE_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'KeyB',
  'KeyA',
] as const;

export interface KonamiStepResult {
  nextIndex: number;
  triggered: boolean;
}

export function advanceKonamiSequence(
  currentIndex: number,
  code: string
): KonamiStepResult {
  const safeIndex =
    currentIndex >= 0 && currentIndex < KONAMI_CODE_SEQUENCE.length
      ? currentIndex
      : 0;

  if (code === KONAMI_CODE_SEQUENCE[safeIndex]) {
    if (safeIndex + 1 === KONAMI_CODE_SEQUENCE.length) {
      return { nextIndex: 0, triggered: true };
    }
    return { nextIndex: safeIndex + 1, triggered: false };
  }

  // Fallback to the longest prefix of KONAMI_CODE_SEQUENCE matching the suffix
  const history = [...KONAMI_CODE_SEQUENCE.slice(0, safeIndex), code];
  for (let len = Math.min(history.length, KONAMI_CODE_SEQUENCE.length - 1); len >= 1; len--) {
    let matched = true;
    for (let i = 0; i < len; i++) {
      if (history[history.length - len + i] !== KONAMI_CODE_SEQUENCE[i]) {
        matched = false;
        break;
      }
    }
    if (matched) {
      return { nextIndex: len, triggered: false };
    }
  }

  return { nextIndex: 0, triggered: false };
}

export interface VisibleTabItem {
  id: TabId;
  hotkey: string;
  labelEn: string;
  labelRu: string;
}

const BASE_VISIBLE_TABS: ReadonlyArray<Omit<VisibleTabItem, 'hotkey'>> = [
  { id: 'loadout', labelEn: 'LOADOUT', labelRu: 'Сборка билда' },
  { id: 'armory', labelEn: 'ARMORY', labelRu: 'Инвентарь' },
  { id: 'roadmap', labelEn: 'ROADMAP', labelRu: 'Прокачка' },
];

const EXT_TAB: Omit<VisibleTabItem, 'hotkey'> = {
  id: 'lobby',
  labelEn: 'LOBBY SNIPER',
  labelRu: 'Сканер лобби',
};

export function getVisibleTabs(isSniperUnlocked: boolean): VisibleTabItem[] {
  const ordered = isSniperUnlocked
    ? [EXT_TAB, ...BASE_VISIBLE_TABS]
    : BASE_VISIBLE_TABS;
  return ordered.map((tab, idx) => ({
    ...tab,
    hotkey: String(idx + 1),
  }));
}

export function findTabByHotkey(
  key: string,
  isSniperUnlocked: boolean
): VisibleTabItem | undefined {
  return getVisibleTabs(isSniperUnlocked).find((tab) => tab.hotkey === key);
}

export function resolveActiveTab(tab: TabId, isSniperUnlocked: boolean): TabId {
  if (!isSniperUnlocked && tab === 'lobby') {
    return 'loadout';
  }
  return tab;
}

export function loadSniperUnlocked(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(EXT_MODULE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSniperUnlocked(unlocked: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EXT_MODULE_STORAGE_KEY, unlocked ? '1' : '0');
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}
