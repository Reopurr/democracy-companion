import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SHIP_DEPARTMENTS,
  STARTER_UNLOCKED_ITEMS,
  STARTER_UNLOCKED_STRATAGEMS,
  parseResourceInput,
} from '../constants';
import { SHIP_MODULES, SHIP_MODULES_BY_DEPT } from '../shipModules';
import {
  BASE_STRATAGEMS,
  BASE_STRATAGEMS_BY_DEPT,
  STRATAGEM_BY_ID,
  STRATAGEMS,
  STRATAGEMS_BY_DEPT,
  WARBOND_STRATAGEMS,
} from '../stratagems';
import {
  ALL_WARBOND_ITEMS,
  WARBOND_ITEM_BY_ID,
  WARBOND_STRATAGEM_ITEM_BY_STRATAGEM_ID,
  WARBONDS,
} from '../warbonds';
import {
  computeShipTierClickTransition,
  getPageUnlockDeficit,
  getWarbondMedalsSpent,
  getWarbondProgress,
  isWarbondPageUnlocked,
  matchesStratagemQuery,
} from '../../engine/armoryHelpers';

const COSMETIC_TYPES = new Set([
  'helmet',
  'cape',
  'emote',
  'victory_pose',
  'player_card',
  'title',
  'pattern',
]);

describe('SHIP_MODULES', () => {
  it('contains all 30 modules (6 departments x tiers 1..5) with valid metadata', () => {
    assert.equal(SHIP_MODULES.length, 30);

    const ids = new Set<string>();
    for (const dept of SHIP_DEPARTMENTS) {
      const mods = SHIP_MODULES_BY_DEPT[dept];
      assert.equal(mods.length, 5, `Expected 5 tiers for ${dept}`);
      assert.deepEqual(
        mods.map((m) => m.tier),
        [1, 2, 3, 4, 5]
      );
      for (const m of mods) {
        assert.ok(!ids.has(m.id), `Duplicate module id: ${m.id}`);
        ids.add(m.id);
        assert.ok(m.nameEn.trim().length > 0);
        assert.ok(m.nameRu.trim().length > 0);
        assert.ok(m.effectRu.trim().length > 0);
        assert.ok((m.cost.commonSamples ?? 0) > 0, `Missing commonSamples for ${m.id}`);
        assert.ok(['S', 'A', 'B', 'C'].includes(m.priorityTier));
      }
    }
  });
});

describe('STRATAGEMS', () => {
  it('has unique IDs, populates all 6 departments, preserves starter IDs, and valid ratings', () => {
    assert.equal(STRATAGEMS.length, 95);
    const ids = new Set<string>();

    for (const s of STRATAGEMS) {
      assert.ok(!ids.has(s.id), `Duplicate stratagem id: ${s.id}`);
      ids.add(s.id);
      assert.ok(s.nameEn.trim().length > 0);
      assert.ok(s.nameRu.trim().length > 0);
      assert.ok(s.code.length >= 3, `Short code on ${s.id}`);
      assert.ok(s.tags.length > 0, `Missing tags on ${s.id}`);
      for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
        const rating = s.factionRatings[faction];
        assert.ok(rating >= 0 && rating <= 10, `Invalid rating for ${s.id}.${faction}`);
      }
    }

    for (const dept of SHIP_DEPARTMENTS) {
      assert.ok(STRATAGEMS_BY_DEPT[dept].length > 0, `Empty department: ${dept}`);
    }

    for (const starterId of STARTER_UNLOCKED_STRATAGEMS) {
      assert.ok(STRATAGEM_BY_ID[starterId], `Missing starter stratagem: ${starterId}`);
    }
  });

  it('separates base R-cost stratagems by department from warbond stratagems', () => {
    assert.equal(BASE_STRATAGEMS.length, 62);
    assert.equal(WARBOND_STRATAGEMS.length, 33);
    assert.equal(BASE_STRATAGEMS.length + WARBOND_STRATAGEMS.length, STRATAGEMS.length);

    const expectedBaseCounts: Record<string, number> = {
      patriotic: 13,
      orbital: 8,
      hangar: 12,
      bridge: 8,
      engineering: 12,
      robotics: 9,
    };

    let deptSum = 0;
    for (const dept of SHIP_DEPARTMENTS) {
      const list = BASE_STRATAGEMS_BY_DEPT[dept];
      assert.equal(
        list.length,
        expectedBaseCounts[dept],
        `Unexpected base stratagem count for ${dept}`
      );
      assert.ok(
        list.every((s) => !s.warbondId),
        `Found warbond stratagem inside base department: ${dept}`
      );
      deptSum += list.length;
    }
    assert.equal(deptSum, BASE_STRATAGEMS.length);

    const wbCounts = new Map<string, number>();
    for (const s of WARBOND_STRATAGEMS) {
      assert.ok(s.warbondId, `Missing warbondId on ${s.id}`);
      assert.ok(s.warbondItemId, `Missing warbondItemId on ${s.id}`);
      assert.ok(WARBOND_ITEM_BY_ID[s.warbondItemId], `Unknown warbondItemId ${s.warbondItemId}`);
      wbCounts.set(s.warbondId, (wbCounts.get(s.warbondId) ?? 0) + 1);
    }

    assert.equal(wbCounts.get('urban-legends'), 3);
    assert.equal(wbCounts.get('servants-of-freedom'), 1);
    assert.equal(wbCounts.get('borderline-justice'), 1);
    assert.equal(wbCounts.get('force-of-law'), 2);
    assert.equal(wbCounts.get('siege-breakers'), 3);
    assert.equal(wbCounts.get('exo-experts'), 3);
    assert.equal(wbCounts.get('scope-of-authority'), 2);
    assert.equal(wbCounts.get('desert-legionnaires'), 2);
    assert.equal(wbCounts.get('castellans-creed'), 1);
  });

  it('matches stratagem search queries across hyphen/space variants and ё/е', () => {
    const m10Matches = STRATAGEMS.filter((s) => matchesStratagemQuery(s, 'm-10')).map(
      (s) => s.id
    );
    assert.ok(m10Matches.includes('m-102-fast-recon-vehicle'));
    assert.ok(m10Matches.includes('m-103-supply-frv'));
    assert.ok(m10Matches.includes('m-105-stalwart'));
    assert.ok(m10Matches.includes('m-1000-maxigun'));

    assert.equal(matchesStratagemQuery(STRATAGEM_BY_ID['eagle-500kg-bomb'], 'орёл'), true);
    assert.equal(matchesStratagemQuery(STRATAGEM_BY_ID['m-103-supply-frv'], 'm10'), true);
  });
});

describe('WARBONDS & bidirectional sync', () => {
  it('contains Helldivers Mobilize! (10 pages, 80 items) plus Essential, Premium, and Legendary warbonds', () => {
    const mobilize = WARBONDS.find((w) => w.id === 'helldivers-mobilize');
    assert.ok(mobilize, 'Missing helldivers-mobilize');
    assert.equal(mobilize.pages.length, 10);
    const mobilizeCount = mobilize.pages.reduce((sum, p) => sum + p.items.length, 0);
    assert.equal(mobilizeCount, 80);

    assert.equal(WARBONDS.length, 28, 'Expected 28 total warbonds including Scope of Authority & Castellan\'s Creed');

    const scopeOfAuth = WARBONDS.find((w) => w.id === 'scope-of-authority');
    assert.ok(scopeOfAuth, 'Missing scope-of-authority');
    assert.equal(scopeOfAuth.costSc, 1000);
    assert.equal(scopeOfAuth.cashbackSc, 300);
    assert.equal(
      scopeOfAuth.pages.reduce((s, p) => s + p.items.reduce((ps, i) => ps + i.medalCost, 0), 0),
      603
    );

    const castellans = WARBONDS.find((w) => w.id === 'castellans-creed');
    assert.ok(castellans, 'Missing castellans-creed');
    assert.equal(castellans.costSc, 1500);
    assert.equal(castellans.cashbackSc, 0);
    assert.equal(
      castellans.pages.reduce((s, p) => s + p.items.reduce((ps, i) => ps + i.medalCost, 0), 0),
      666
    );

    const wbIds = new Set<string>();
    const buyOrders = new Set<number>();
    const itemIds = new Set<string>();

    for (const wb of WARBONDS) {
      assert.ok(!wbIds.has(wb.id), `Duplicate warbond id: ${wb.id}`);
      wbIds.add(wb.id);
      assert.ok(['S', 'A', 'B', 'C', 'D'].includes(wb.priorityTier), `Invalid priorityTier on ${wb.id}`);
      assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(wb.releaseDate), `Invalid releaseDate on ${wb.id}`);
      assert.ok(!buyOrders.has(wb.buyOrder), `Duplicate buyOrder ${wb.buyOrder} on ${wb.id}`);
      buyOrders.add(wb.buyOrder);
      assert.ok(wb.nameEn.trim().length > 0);
      assert.ok(wb.nameRu.trim().length > 0);
      assert.ok(wb.pages.length >= 2);

      let prevThreshold = -1;
      let scSum = 0;

      for (let i = 0; i < wb.pages.length; i += 1) {
        const page = wb.pages[i];
        assert.equal(page.pageNumber, i + 1);
        assert.ok(page.medalsToUnlock >= prevThreshold, `Non-monotonic threshold in ${wb.id}`);
        prevThreshold = page.medalsToUnlock;

        for (const item of page.items) {
          assert.ok(!itemIds.has(item.id), `Duplicate item id: ${item.id}`);
          itemIds.add(item.id);
          assert.equal(item.warbondId, wb.id);
          assert.equal(item.page, page.pageNumber);
          assert.equal(item.isCosmetic, COSMETIC_TYPES.has(item.type), `Wrong isCosmetic on ${item.id}`);
          assert.ok(!/TODO|placeholder/i.test(item.nameEn + item.nameRu));

          if (item.type === 'super_credits') {
            assert.ok((item.superCreditsAmount ?? 0) > 0);
            scSum += item.superCreditsAmount ?? 0;
          }

          if (['primary', 'secondary', 'grenade', 'armor', 'booster'].includes(item.type)) {
            assert.ok(item.factionRatings, `Missing factionRatings on ${item.id}`);
            const ratings = item.factionRatings;
            for (const f of ['terminids', 'automatons', 'illuminate'] as const) {
              const rating: number = ratings[f];
              assert.ok(rating >= 0 && rating <= 10, `Invalid rating on ${item.id}.${f}`);
            }
          }
        }
      }

      assert.equal(scSum, wb.cashbackSc, `SC cashback mismatch for ${wb.id}: ${scSum} vs ${wb.cashbackSc}`);
    }

    for (const starterItemId of STARTER_UNLOCKED_ITEMS) {
      assert.ok(WARBOND_ITEM_BY_ID[starterItemId], `Missing starter item: ${starterItemId}`);
    }
  });

  it('maintains strict 1:1 bidirectional sync between WARBONDS and STRATAGEMS', () => {
    const wbStrats = ALL_WARBOND_ITEMS.filter((i) => i.type === 'stratagem');
    const stratWithWb = STRATAGEMS.filter((s) => Boolean(s.warbondId || s.warbondItemId));

    assert.equal(wbStrats.length, stratWithWb.length);

    for (const item of wbStrats) {
      assert.ok(item.stratagemId, `Missing stratagemId on ${item.id}`);
      const strat = STRATAGEM_BY_ID[item.stratagemId];
      assert.ok(strat, `Unknown stratagemId ${item.stratagemId} referenced by ${item.id}`);
      assert.equal(strat.warbondId, item.warbondId);
      assert.equal(strat.warbondItemId, item.id);
      assert.equal(strat.nameRu, item.nameRu, `nameRu mismatch between stratagem ${strat.id} and warbond item ${item.id}`);
      assert.equal(WARBOND_STRATAGEM_ITEM_BY_STRATAGEM_ID[strat.id]?.id, item.id);
    }
  });
});

describe('armoryHelpers', () => {
  it('sums warbond medals across cosmetics and calculates page unlock deficits', () => {
    const wb = WARBONDS.find((w) => w.id === 'democratic-detonation')!;
    const unlocked = new Set(['dd-p1-helmet-ce27', 'g-123-thermite', 'br-14-adjudicator']);
    const spent = getWarbondMedalsSpent(wb, (id) => unlocked.has(id));
    assert.equal(spent, 12 + 15 + 20);
    assert.equal(isWarbondPageUnlocked(wb.pages[0], spent), true);
    assert.equal(isWarbondPageUnlocked(wb.pages[1], spent), false);
    assert.equal(getPageUnlockDeficit(wb.pages[1], spent), 60 - 47);

    const progress = getWarbondProgress(wb, (id) => unlocked.has(id));
    assert.equal(progress.unlockedCount, 3);
    assert.equal(progress.medalsSpent, 47);
  });

  it('computes sequential Ship Module tier enable/disable cost deltas', () => {
    const enableT3 = computeShipTierClickTransition('hangar', 0, 3, SHIP_MODULES_BY_DEPT);
    assert.equal(enableT3.nextTier, 3);
    assert.equal(enableT3.direction, 'deduct');
    assert.deepEqual(enableT3.affectedTiers, [1, 2, 3]);
    assert.deepEqual(enableT3.costDelta, {
      commonSamples: 240,
      rareSamples: 120,
      superSamples: 10,
    });

    const disableFromT2 = computeShipTierClickTransition('hangar', 4, 2, SHIP_MODULES_BY_DEPT);
    assert.equal(disableFromT2.nextTier, 1);
    assert.equal(disableFromT2.direction, 'refund');
    assert.deepEqual(disableFromT2.affectedTiers, [2, 3, 4]);
    assert.deepEqual(disableFromT2.costDelta, {
      commonSamples: 310,
      rareSamples: 270,
      superSamples: 25,
      requisition: 25000,
    });
  });
});

describe('parseResourceInput', () => {
  it('handles relative +/- deltas, clamping, spaces, absolute overwrites, and invalid input', () => {
    assert.equal(parseResourceInput('medals', 100, '+18'), 118);
    assert.equal(parseResourceInput('requisition', 10000, '+4 500'), 14500);
    assert.equal(parseResourceInput('medals', 50, '-30'), 20);
    assert.equal(parseResourceInput('medals', 50, '−30'), 20);

    // Clamping to upper cap and lower min
    assert.equal(parseResourceInput('medals', 340, '+50'), 350);
    assert.equal(parseResourceInput('requisition', 48000, '+5000'), 50000);
    assert.equal(parseResourceInput('medals', 10, '-50'), 0);
    assert.equal(parseResourceInput('level', 5, '-10'), 1);

    // Absolute overwrite
    assert.equal(parseResourceInput('medals', 100, '42'), 42);
    assert.equal(parseResourceInput('requisition', 100, '25,000'), 25000);

    // Invalid input
    assert.equal(parseResourceInput('medals', 100, ''), null);
    assert.equal(parseResourceInput('medals', 100, 'abc'), null);
    assert.equal(parseResourceInput('medals', 100, '+'), null);
    assert.equal(parseResourceInput('medals', 100, '++10'), null);
  });
});
