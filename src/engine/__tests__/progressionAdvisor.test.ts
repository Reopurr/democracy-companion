import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createCleanProfile, createSandboxPreset } from '../../store/profileStorage';
import { buildRoadmapRecommendations } from '../progressionAdvisor';

describe('progressionAdvisor', () => {
  it('returns empty recommendations for Sandbox 100%', () => {
    const sandbox = createSandboxPreset();
    const roadmap = buildRoadmapRecommendations(sandbox);
    assert.equal(roadmap.nextWarbonds.length, 0);
    assert.equal(roadmap.buyNowStratagems.length, 0);
    assert.equal(roadmap.saveForLevelStratagems.length, 0);
    assert.equal(roadmap.buyNowModules.length, 0);
    assert.equal(roadmap.nextTargetModules.length, 0);
  });

  it('ranks unowned paid warbonds by priority tier and net SC cost', () => {
    const profile = {
      ...createCleanProfile('Капрал'),
      resources: {
        level: 5,
        requisition: 5000,
        medals: 40,
        superCredits: 890,
        commonSamples: 65,
        rareSamples: 10,
        superSamples: 0,
      },
    };

    const roadmap = buildRoadmapRecommendations(profile);
    assert.ok(roadmap.nextWarbonds.length >= 20);

    // Mobilize (free) must be excluded; first recommendation must be S-tier
    assert.ok(roadmap.nextWarbonds.every((w) => w.warbond.costSc > 0));
    assert.equal(roadmap.nextWarbonds[0].warbond.priorityTier, 'S');
    assert.equal(roadmap.nextWarbonds[0].warbond.id, 'democratic-detonation');
    assert.equal(roadmap.nextWarbonds[0].netCostSc, 700);
    assert.equal(roadmap.nextWarbonds[0].deficitSc, 110);
    assert.ok(Math.abs(roadmap.nextWarbonds[0].progressRatio - 0.89) < 0.001);

    // Verify legendary D-tier is at the end
    assert.equal(
      roadmap.nextWarbonds[roadmap.nextWarbonds.length - 1].warbond.priorityTier,
      'D'
    );
  });

  it('splits R-stratagems into buyNow and saveForLevel groups', () => {
    const profile = {
      ...createCleanProfile('Сержант'),
      resources: {
        level: 5,
        requisition: 5000,
        medals: 40,
        superCredits: 500,
        commonSamples: 0,
        rareSamples: 0,
        superSamples: 0,
      },
    };

    const roadmap = buildRoadmapRecommendations(profile);
    assert.ok(roadmap.buyNowStratagems.length > 0);
    assert.ok(
      roadmap.buyNowStratagems.every(
        (s) => !s.warbondId && s.levelRequired <= 5 && s.costR <= 5000
      )
    );
    assert.ok(roadmap.saveForLevelStratagems.length > 0);
    assert.ok(roadmap.saveForLevelStratagems.every((g) => g.level > 5));
    // Verify ascending level order
    for (let i = 1; i < roadmap.saveForLevelStratagems.length; i += 1) {
      assert.ok(
        roadmap.saveForLevelStratagems[i].level >
          roadmap.saveForLevelStratagems[i - 1].level
      );
    }
  });

  it('recommends only next tier per ship department and computes exact sample deficits', () => {
    const profile = {
      ...createCleanProfile('Инженер'),
      resources: {
        level: 15,
        requisition: 10000,
        medals: 80,
        superCredits: 300,
        commonSamples: 69,
        rareSamples: 45,
        superSamples: 0,
      },
      shipModuleTiers: {
        patriotic: 0,
        orbital: 0,
        hangar: 1,
        bridge: 0,
        engineering: 0,
        robotics: 0,
      },
    };

    const roadmap = buildRoadmapRecommendations(profile);
    // Patriotic T1 (60 common), Bridge T1 (60 common), Robotics T1 (60 common, 20 rare) are affordable
    assert.ok(roadmap.buyNowModules.some((m) => m.id === 'patriotic-t1'));
    assert.ok(roadmap.buyNowModules.some((m) => m.id === 'bridge-t1'));
    assert.ok(roadmap.buyNowModules.some((m) => m.id === 'robotics-t1'));

    // Hangar T2 needs 80 common + 40 rare -> deficit 11 common, no rare deficit
    const hangarT2 = roadmap.nextTargetModules.find((x) => x.module.id === 'hangar-t2');
    assert.ok(hangarT2, 'Expected hangar-t2 in nextTargetModules');
    assert.deepEqual(hangarT2.deficits, { commonSamples: 11 });
  });
});
