import type {
  ResourceBalances,
  ResourceCost,
  ShipModule,
  ShipModuleDepartmentId,
  SpendableResourceKey,
  Stratagem,
  Warbond,
  WarbondPage,
} from '@/types';

const SPENDABLE_KEYS: SpendableResourceKey[] = [
  'commonSamples',
  'rareSamples',
  'superSamples',
  'requisition',
  'medals',
  'superCredits',
];

export interface WarbondProgress {
  unlockedCount: number;
  totalCount: number;
  medalsSpent: number;
  totalMedals: number;
}

export interface ShipTierClickTransition {
  nextTier: number;
  direction: 'deduct' | 'refund';
  affectedTiers: number[];
  costDelta: ResourceCost;
}

/**
 * Always sums medals across ALL items in the warbond (including cosmetics),
 * so toggling "Скрыть косметику" never breaks page unlock math.
 */
export function getWarbondMedalsSpent(
  warbond: Warbond,
  isUnlocked: (itemId: string) => boolean
): number {
  let spent = 0;
  for (const page of warbond.pages) {
    for (const item of page.items) {
      if (isUnlocked(item.id)) {
        spent += item.medalCost;
      }
    }
  }
  return spent;
}

export function getWarbondProgress(
  warbond: Warbond,
  isUnlocked: (itemId: string) => boolean
): WarbondProgress {
  let unlockedCount = 0;
  let totalCount = 0;
  let medalsSpent = 0;
  let totalMedals = 0;

  for (const page of warbond.pages) {
    for (const item of page.items) {
      totalCount += 1;
      totalMedals += item.medalCost;
      if (isUnlocked(item.id)) {
        unlockedCount += 1;
        medalsSpent += item.medalCost;
      }
    }
  }

  return { unlockedCount, totalCount, medalsSpent, totalMedals };
}

export function isWarbondPageUnlocked(
  page: WarbondPage,
  medalsSpentInWarbond: number
): boolean {
  return medalsSpentInWarbond >= page.medalsToUnlock;
}

export function getPageUnlockDeficit(
  page: WarbondPage,
  medalsSpentInWarbond: number
): number {
  return Math.max(0, page.medalsToUnlock - medalsSpentInWarbond);
}

export function sumResourceCosts(costs: ResourceCost[]): ResourceCost {
  const total: ResourceCost = {};
  for (const cost of costs) {
    for (const key of SPENDABLE_KEYS) {
      const value = cost[key];
      if (typeof value === 'number' && value > 0) {
        total[key] = (total[key] ?? 0) + value;
      }
    }
  }
  return total;
}

/**
 * Computes sequential Ship Module tier click transition:
 * - Clicking a tier above current enables (current+1)..clicked and deducts their sum.
 * - Clicking an already-unlocked tier disables clicked..current and refunds their sum.
 */
export function computeShipTierClickTransition(
  dept: ShipModuleDepartmentId,
  currentTier: number,
  clickedTier: number,
  modulesByDept: Record<ShipModuleDepartmentId, ShipModule[]>
): ShipTierClickTransition {
  const clampedCurrent = Math.min(5, Math.max(0, Math.round(currentTier)));
  const clampedClicked = Math.min(5, Math.max(1, Math.round(clickedTier)));
  const deptModules = modulesByDept[dept] ?? [];

  if (clampedClicked > clampedCurrent) {
    const affectedTiers: number[] = [];
    for (let t = clampedCurrent + 1; t <= clampedClicked; t += 1) {
      affectedTiers.push(t);
    }
    const costs = deptModules
      .filter((m) => affectedTiers.includes(m.tier))
      .map((m) => m.cost);
    return {
      nextTier: clampedClicked,
      direction: 'deduct',
      affectedTiers,
      costDelta: sumResourceCosts(costs),
    };
  }

  const nextTier = clampedClicked - 1;
  const affectedTiers: number[] = [];
  for (let t = clampedClicked; t <= clampedCurrent; t += 1) {
    affectedTiers.push(t);
  }
  const costs = deptModules
    .filter((m) => affectedTiers.includes(m.tier))
    .map((m) => m.cost);
  return {
    nextTier,
    direction: 'refund',
    affectedTiers,
    costDelta: sumResourceCosts(costs),
  };
}

export function canAffordCost(
  resources: ResourceBalances,
  cost: ResourceCost
): boolean {
  for (const key of SPENDABLE_KEYS) {
    const needed = cost[key];
    if (typeof needed === 'number' && needed > 0 && resources[key] < needed) {
      return false;
    }
  }
  return true;
}

export function getRemainingShipModulesCost(
  shipModuleTiers: Record<ShipModuleDepartmentId, number>,
  modules: ShipModule[]
): ResourceCost {
  const costs = modules
    .filter((m) => m.tier > (shipModuleTiers[m.department] ?? 0))
    .map((m) => m.cost);
  return sumResourceCosts(costs);
}

export function normalizeSearchText(value: string): string {
  return value.trim().toLowerCase().replace(/ё/g, 'е');
}

function compactSearchText(value: string): string {
  return normalizeSearchText(value).replace(/[\s\-_\/"«»'.,:\[\]()]+/g, '');
}

export function matchesStratagemQuery(
  strat: Pick<Stratagem, 'id' | 'nameEn' | 'nameRu'>,
  rawQuery: string
): boolean {
  const q = normalizeSearchText(rawQuery);
  if (!q) return true;

  if (
    normalizeSearchText(strat.nameEn).includes(q) ||
    normalizeSearchText(strat.nameRu).includes(q) ||
    normalizeSearchText(strat.id).includes(q)
  ) {
    return true;
  }

  const compactQ = compactSearchText(rawQuery);
  if (compactQ.length >= 2) {
    return (
      compactSearchText(strat.nameEn).includes(compactQ) ||
      compactSearchText(strat.nameRu).includes(compactQ) ||
      compactSearchText(strat.id).includes(compactQ)
    );
  }

  return false;
}
