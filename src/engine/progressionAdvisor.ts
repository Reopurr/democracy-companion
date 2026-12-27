import { SHIP_DEPARTMENTS, STARTER_UNLOCKED_STRATAGEMS } from '@/data/constants';
import { SHIP_MODULES_BY_DEPT } from '@/data/shipModules';
import { STRATAGEMS } from '@/data/stratagems';
import { WARBONDS, WARBOND_ITEM_BY_ID } from '@/data/warbonds';
import { canAffordCost } from '@/engine/armoryHelpers';
import type {
  ResourceCost,
  RoadmapRecommendation,
  ShipModule,
  Stratagem,
  UserProfile,
  WarbondPriorityTier,
} from '@/types';

const WARBOND_PRIORITY_RANK: Record<WarbondPriorityTier, number> = {
  S: 0,
  A: 1,
  B: 2,
  C: 3,
  D: 4,
};

const TIER_RANK: Record<'S' | 'A' | 'B' | 'C', number> = {
  S: 0,
  A: 1,
  B: 2,
  C: 3,
};

function avgFactionRating(s: Stratagem): number {
  return (
    (s.factionRatings.terminids +
      s.factionRatings.automatons +
      s.factionRatings.illuminate) /
    3
  );
}

function weightedSampleCost(cost: ResourceCost): number {
  return (
    (cost.commonSamples ?? 0) +
    (cost.rareSamples ?? 0) * 2 +
    (cost.superSamples ?? 0) * 6 +
    (cost.requisition ?? 0) / 500
  );
}

function computeDeficits(
  resources: UserProfile['resources'],
  cost: ResourceCost
): ResourceCost {
  const deficits: ResourceCost = {};
  if ((cost.commonSamples ?? 0) > resources.commonSamples) {
    deficits.commonSamples = (cost.commonSamples ?? 0) - resources.commonSamples;
  }
  if ((cost.rareSamples ?? 0) > resources.rareSamples) {
    deficits.rareSamples = (cost.rareSamples ?? 0) - resources.rareSamples;
  }
  if ((cost.superSamples ?? 0) > resources.superSamples) {
    deficits.superSamples = (cost.superSamples ?? 0) - resources.superSamples;
  }
  if ((cost.requisition ?? 0) > resources.requisition) {
    deficits.requisition = (cost.requisition ?? 0) - resources.requisition;
  }
  return deficits;
}

function getUnlockedStratagemSet(profile: UserProfile): Set<string> {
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

export function buildRoadmapRecommendations(
  profile: UserProfile
): RoadmapRecommendation {
  if (profile.unlockAll) {
    return {
      nextWarbonds: [],
      buyNowStratagems: [],
      saveForLevelStratagems: [],
      buyNowModules: [],
      nextTargetModules: [],
    };
  }

  const r = profile.resources;
  const ownedWarbonds = new Set(profile.ownedWarbonds);
  const unlockedStratagems = getUnlockedStratagemSet(profile);

  // 1. Next Warbonds (SC) — unowned paid warbonds sorted by tier ROI & net cost
  const nextWarbonds = WARBONDS.filter(
    (wb) => wb.costSc > 0 && !ownedWarbonds.has(wb.id)
  )
    .map((warbond) => {
      const netCostSc = Math.max(0, warbond.costSc - warbond.cashbackSc);
      const deficitSc = Math.max(0, warbond.costSc - r.superCredits);
      const progressRatio = Math.min(1, r.superCredits / warbond.costSc);
      return { warbond, netCostSc, deficitSc, progressRatio };
    })
    .sort(
      (a, b) =>
        WARBOND_PRIORITY_RANK[a.warbond.priorityTier] -
          WARBOND_PRIORITY_RANK[b.warbond.priorityTier] ||
        a.netCostSc - b.netCostSc ||
        a.warbond.buyOrder - b.warbond.buyOrder
    );

  // 2. Stratagems (R) — only purchasable with Requisition (not warbond-locked)
  const lockedRStratagems = STRATAGEMS.filter(
    (s) => !s.warbondId && s.costR > 0 && !unlockedStratagems.has(s.id)
  );

  const stratSorter = (a: Stratagem, b: Stratagem) =>
    TIER_RANK[a.priorityTier] - TIER_RANK[b.priorityTier] ||
    avgFactionRating(b) - avgFactionRating(a) ||
    a.costR - b.costR;

  const buyNowStratagems = lockedRStratagems
    .filter((s) => s.levelRequired <= r.level && s.costR <= r.requisition)
    .sort(stratSorter);

  const futureByLevel = new Map<number, Stratagem[]>();
  for (const s of lockedRStratagems) {
    if (s.levelRequired > r.level) {
      const list = futureByLevel.get(s.levelRequired) ?? [];
      list.push(s);
      futureByLevel.set(s.levelRequired, list);
    }
  }

  const saveForLevelStratagems = Array.from(futureByLevel.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([level, items]) => {
      const sortedItems = [...items].sort(stratSorter);
      const totalCostR = sortedItems.reduce((sum, s) => sum + s.costR, 0);
      return { level, items: sortedItems, totalCostR };
    });

  // 3. Ship Modules (Samples) — only next available tier in each of 6 departments
  const nextModules: ShipModule[] = [];
  for (const dept of SHIP_DEPARTMENTS) {
    const currentTier = profile.shipModuleTiers[dept] ?? 0;
    if (currentTier >= 5) continue;
    const nextMod = SHIP_MODULES_BY_DEPT[dept].find(
      (m) => m.tier === currentTier + 1
    );
    if (nextMod) nextModules.push(nextMod);
  }

  const moduleSorter = (a: ShipModule, b: ShipModule) =>
    TIER_RANK[a.priorityTier] - TIER_RANK[b.priorityTier] ||
    a.tier - b.tier ||
    weightedSampleCost(a.cost) - weightedSampleCost(b.cost);

  nextModules.sort(moduleSorter);

  const buyNowModules: ShipModule[] = [];
  const nextTargetModules: Array<{ module: ShipModule; deficits: ResourceCost }> =
    [];

  for (const mod of nextModules) {
    if (canAffordCost(r, mod.cost)) {
      buyNowModules.push(mod);
    } else {
      nextTargetModules.push({
        module: mod,
        deficits: computeDeficits(r, mod.cost),
      });
    }
  }

  return {
    nextWarbonds,
    buyNowStratagems,
    saveForLevelStratagems,
    buyNowModules,
    nextTargetModules,
  };
}
