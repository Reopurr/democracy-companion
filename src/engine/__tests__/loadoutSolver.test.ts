import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { STRATAGEM_BY_ID, STRATAGEMS } from '../../data/stratagems';
import { WARBONDS } from '../../data/warbonds';
import { createCleanProfile, createSandboxPreset } from '../../store/profileStorage';
import {
  formatLoadoutForClipboard,
  isEqualAlternativeScore,
  solveLoadout,
} from '../loadoutSolver';
import { localizeWarbondMustHave } from '../localization';
import type {
  LoadoutAlternative,
  LoadoutRequest,
  LoadoutSlotKey,
  UserProfile,
} from '../../types';

function getSelectedStratagems(result: ReturnType<typeof solveLoadout>) {
  const keys: LoadoutSlotKey[] = [
    'stratagem1',
    'stratagem2',
    'stratagem3',
    'stratagem4',
  ];
  return keys
    .map((k) => result.slots[k])
    .filter((s): s is NonNullable<typeof s> => s !== null)
    .map((s) => STRATAGEM_BY_ID[s.id]);
}

describe('loadoutSolver', () => {
  it('picks strictly from starter pool on a fresh profile and provides upgrade hints', () => {
    const rookie = createCleanProfile('Новичок');
    const req: LoadoutRequest = {
      faction: 'terminids',
      missionType: 'standard',
      playstyle: 'solo_carry',
      partyGap: 'balanced',
      takenBoosters: [],
    };
    const res = solveLoadout(req, rookie);

    assert.equal(res.slots.primary?.id, 'ar-23-liberator');
    assert.equal(res.slots.secondary?.id, 'p-2-peacemaker');
    assert.equal(res.slots.grenade?.id, 'g-12-high-explosive');
    assert.equal(res.slots.armor?.id, 'b-01-tactical');
    assert.ok(res.slots.primary?.upgradeHint, 'Expected upgrade hint for starter primary');

    const strats = getSelectedStratagems(res);
    assert.equal(strats.length, 2);
    assert.ok(strats.every((s) => rookie.unlockedStratagems.includes(s.id)));
  });

  it('enforces hard stratagem constraints and removes upgrade hints in Sandbox 100%', () => {
    const sandbox = createSandboxPreset();
    for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
      for (const missionType of ['standard', 'blitz', 'eradicate', 'defense'] as const) {
        const res = solveLoadout(
          {
            faction,
            missionType,
            playstyle: 'solo_carry',
            partyGap: 'balanced',
            takenBoosters: [],
          },
          sandbox
        );

        const strats = getSelectedStratagems(res);
        assert.equal(strats.length, 4);
        assert.equal(new Set(strats.map((s) => s.id)).size, 4, 'Duplicate stratagem');

        const eagles = strats.filter((s) => s.tags.includes('eagle')).length;
        const backpacks = strats.filter((s) => s.tags.includes('backpack')).length;
        const exosuits = strats.filter((s) => s.tags.includes('exosuit')).length;
        const emplacements = strats.filter((s) => s.tags.includes('emplacement')).length;
        const totalSupports = strats.filter(
          (s) => s.tags.includes('support_weapon') || s.tags.includes('expendable')
        ).length;

        assert.ok(eagles <= 2, `Too many eagles: ${eagles}`);
        assert.ok(backpacks <= 1, `Too many backpacks: ${backpacks}`);
        assert.ok(exosuits <= 1, `Too many exosuits: ${exosuits}`);
        assert.ok(emplacements <= 1, `Too many emplacements: ${emplacements}`);
        assert.ok(
          totalSupports <= 1,
          `Too many support weapons (including expendables) on ${faction}/${missionType}: ${totalSupports}`
        );

        // All 4 roles covered in Solo Carry on Sandbox
        assert.ok(res.coverage.chaff > 0);
        assert.ok(res.coverage.medPen > 0);
        assert.ok(res.coverage.antiTank > 0);
        assert.ok(res.coverage.spawner > 0);

        // No upgrade hints in Sandbox 100%
        assert.equal(res.slots.primary?.upgradeHint, null);
        assert.equal(res.slots.stratagem1?.upgradeHint, null);
      }
    }
  });

  it('penalizes Eagle 500kg without Hangar T3 and lifts penalty once T3 is unlocked', () => {
    const baseProfile: UserProfile = {
      ...createCleanProfile('Офицер'),
      unlockedStratagems: [
        'eagle-500kg-bomb',
        'eagle-airstrike',
        'eagle-strafing-run',
        'orbital-precision-strike',
        'mg-43-machine-gun',
        'a-mg-43-machine-gun-sentry',
      ],
      shipModuleTiers: {
        patriotic: 0,
        orbital: 0,
        hangar: 0,
        bridge: 0,
        engineering: 0,
        robotics: 0,
      },
    };
    const withHangarT3: UserProfile = {
      ...baseProfile,
      shipModuleTiers: {
        ...baseProfile.shipModuleTiers,
        hangar: 3,
      },
    };

    const req: LoadoutRequest = {
      faction: 'automatons',
      missionType: 'standard',
      playstyle: 'solo_carry',
      partyGap: 'anti_tank',
      takenBoosters: [],
      overrides: { stratagem1: 'eagle-500kg-bomb' },
    };

    const resNoT3 = solveLoadout(req, baseProfile);
    const resWithT3 = solveLoadout(req, withHangarT3);

    const scoreNoT3 = resNoT3.slots.stratagem1?.score ?? 0;
    const scoreWithT3 = resWithT3.slots.stratagem1?.score ?? 0;
    assert.ok(
      scoreWithT3 - scoreNoT3 >= 3.0,
      `Expected Hangar T3 to boost Eagle 500kg score (${scoreNoT3} -> ${scoreWithT3})`
    );
    assert.ok(
      resNoT3.synergyNotesRu.some((n) => n.includes('Ангар T3 не открыт')),
      'Expected warning note about locked Hangar T3'
    );
    assert.ok(
      resWithT3.synergyNotesRu.some((n) => n.includes('Ангар T3 открыт')),
      'Expected synergy note about unlocked Hangar T3'
    );
  });

  it('activates explosive primary safety synergy and Thermite pocket-AT synergy', () => {
    const sandbox = createSandboxPreset();
    const res = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: ['booster-hellpod-space-optimization'],
        overrides: {
          primary: 'r-36-eruptor',
          grenade: 'g-123-thermite',
        },
      },
      sandbox
    );

    assert.equal(res.slots.primary?.id, 'r-36-eruptor');
    assert.equal(res.slots.grenade?.id, 'g-123-thermite');
    assert.notEqual(res.slots.booster?.id, 'booster-hellpod-space-optimization');
    assert.ok(res.synergyNotesRu.some((n) => n.includes('Взрывное основное')));
    assert.ok(res.synergyNotesRu.some((n) => n.includes('G-123 Thermite')));
  });

  it('emits warning when manual overrides break hard constraints and formats clipboard text', () => {
    const sandbox = createSandboxPreset();
    const res = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          stratagem1: 'ac-8-autocannon',
          stratagem2: 'gr-8-recoilless-rifle',
        },
      },
      sandbox
    );

    assert.ok(res.warningsRu.some((w) => w.includes('жёстких ограничений')));
    const text = formatLoadoutForClipboard(res);
    assert.ok(text.includes('[HD2 Билд] Автоматоны'));
    assert.ok(text.includes('AC-8 Autocannon'));
    assert.ok(text.includes('GR-8 Recoilless Rifle'));
  });

  it('exposes alternative scores, armorClass metadata, equal-choice comparison, and clickable upgrade hints', () => {
    const sandbox = createSandboxPreset();
    const res = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      sandbox
    );

    const allSlots: LoadoutSlotKey[] = [
      'primary',
      'secondary',
      'grenade',
      'armor',
      'booster',
      'stratagem1',
      'stratagem2',
      'stratagem3',
      'stratagem4',
    ];

    for (const key of allSlots) {
      const slot = res.slots[key];
      assert.ok(slot, `Expected slot ${key} to be populated`);
      assert.ok(slot.alternatives.length > 0, `Expected alternatives for ${key}`);
      for (let i = 0; i < slot.alternatives.length; i += 1) {
        const alt: LoadoutAlternative = slot.alternatives[i];
        assert.ok(Number.isFinite(alt.score), `Invalid score on ${key} alt ${alt.id}`);
        if (i > 0) {
          assert.ok(
            slot.alternatives[i - 1].score >= alt.score,
            `Alternatives not sorted descending on ${key}`
          );
        }
      }
    }

    // Armor class metadata on main armor slot and alternatives
    const validArmorClasses = new Set(['light', 'medium', 'heavy']);
    assert.ok(
      res.slots.armor?.armorClass && validArmorClasses.has(res.slots.armor.armorClass),
      'Expected armorClass on main armor slot'
    );
    for (const alt of res.slots.armor!.alternatives) {
      assert.ok(
        alt.armorClass && validArmorClasses.has(alt.armorClass),
        `Expected armorClass on armor alternative ${alt.id}`
      );
    }

    // Equal-choice score threshold including IEEE 754 float edge case (7.3 vs 7.2)
    assert.equal(isEqualAlternativeScore(10.0, 10.0), true);
    assert.equal(isEqualAlternativeScore(9.9, 10.0), true);
    assert.equal(isEqualAlternativeScore(7.3, 7.2), true);
    assert.equal(isEqualAlternativeScore(7.2, 7.3), true);
    assert.equal(isEqualAlternativeScore(9.8, 10.0), false);

    // Rookie upgrade hints: warbond equipment carries warbondId/warbondNameEn/warbondNameRu/itemNameRu/page
    const rookie = createCleanProfile('Новичок');
    const rookieRes = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      rookie
    );
    assert.ok(rookieRes.slots.primary?.upgradeHint?.warbondId);
    assert.ok(rookieRes.slots.primary?.upgradeHint?.warbondNameEn);
    assert.ok(rookieRes.slots.primary?.upgradeHint?.warbondNameRu);
    assert.ok(rookieRes.slots.primary?.upgradeHint?.itemNameRu);
    assert.ok(typeof rookieRes.slots.primary?.upgradeHint?.page === 'number');
    for (const alt of res.slots.primary!.alternatives) {
      assert.ok(alt.nameRu && alt.nameRu === alt.name.nameRu);
    }

    // Stratagem upgrade hints either link a warbond or omit warbondId for R-cost stratagems
    const stratHint = rookieRes.slots.stratagem1?.upgradeHint;
    if (stratHint) {
      if (stratHint.warbondId) {
        assert.ok(stratHint.warbondNameEn);
      } else {
        assert.equal(stratHint.warbondId, undefined);
      }
    }

    // Explicitly verify R-cost stratagem upgrade hint omits warbondId
    const onlyRStratLockedProfile: UserProfile = {
      ...sandbox,
      unlockAll: false,
      ownedWarbonds: sandbox.ownedWarbonds,
      unlockedWarbondItems: sandbox.unlockedWarbondItems,
      unlockedStratagems: sandbox.unlockedStratagems.filter(
        (id) => id !== 'gr-8-recoilless-rifle'
      ),
      shipModuleTiers: { ...sandbox.shipModuleTiers },
    };
    const rLockedRes = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        playstyle: 'solo_carry',
        partyGap: 'anti_tank',
        takenBoosters: [],
        overrides: { stratagem1: 'mg-43-machine-gun' },
      },
      onlyRStratLockedProfile
    );
    assert.ok(rLockedRes.slots.stratagem1?.upgradeHint);
    assert.equal(rLockedRes.slots.stratagem1?.upgradeHint?.warbondId, undefined);
    assert.ok(rLockedRes.slots.stratagem1?.upgradeHint?.itemNameRu);
  });

  it('localizes synergy notes, warnings, clipboard, and warbond mustHaves in RU mode', () => {
    const sandbox = createSandboxPreset();
    const resRu = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'eradicate',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          grenade: 'g-123-thermite',
          stratagem1: 'eagle-500kg-bomb',
          stratagem2: 'eagle-airstrike',
          stratagem3: 'mg-43-machine-gun',
        },
      },
      sandbox,
      'ru'
    );

    assert.ok(resRu.synergyNotesRu.some((n) => n.includes('Орел: бомба [500 кг]')));
    assert.ok(!resRu.synergyNotesRu.some((n) => n.includes('Eagle 500kg')));
    assert.ok(resRu.synergyNotesRu.some((n) => n.includes('Термит')));
    assert.ok(!resRu.synergyNotesRu.some((n) => n.includes('G-123 Thermite')));
    assert.ok(resRu.warningsRu.some((w) => w.includes('перезарядки Орла')));
    assert.ok(!resRu.warningsRu.some((w) => w.includes('Eagle Rearm')));

    const clipRu = formatLoadoutForClipboard(resRu, 'ru');
    assert.ok(clipRu.includes('Истребление (15м)'));
    assert.ok(clipRu.includes('Орел: бомба [500 кг]'));
    assert.ok(!clipRu.includes('Eagle 500kg Bomb'));

    for (const wb of WARBONDS) {
      for (const mustHave of wb.mustHaves) {
        const localized = localizeWarbondMustHave(wb, mustHave, 'ru');
        assert.ok(
          /[А-Яа-яЁё]/.test(localized.label),
          `Expected Russian localization for ${wb.id} mustHave "${mustHave}", got "${localized.label}"`
        );
      }
    }
  });

  it('enforces emplacement <= 1, hides Thermite support synergy on all-sentry builds, and ranks defense boosters above Stamina', () => {
    const sandbox = createSandboxPreset();

    // 1. Emplacement <= 1: never combines E/AT-12 and E/MG-101 automatically, and warns on manual override
    for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
      for (const missionType of ['defense', 'eradicate'] as const) {
        const res = solveLoadout(
          {
            faction,
            missionType,
            playstyle: 'solo_carry',
            partyGap: 'balanced',
            takenBoosters: [],
          },
          sandbox
        );
        const strats = getSelectedStratagems(res);
        const emplacements = strats.filter((s) => s.tags.includes('emplacement'));
        assert.ok(
          emplacements.length <= 1,
          `Expected <= 1 emplacement on ${faction}/${missionType}, got ${emplacements.map((s) => s.id).join(', ')}`
        );
      }
    }

    const manualEmplacementConflict = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'defense',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          stratagem1: 'e-at-12-anti-tank-emplacement',
          stratagem2: 'e-mg-101-hmg-emplacement',
        },
      },
      sandbox
    );
    assert.ok(
      manualEmplacementConflict.warningsRu.some((w) =>
        w.includes('жёстких ограничений')
      ),
      'Expected hard constraint warning when both E/AT-12 and E/MG-101 are overridden'
    );

    // 2. Smart G-123 Thermite synergy: hidden when 4 stratagems have no support weapon or drone
    const allSentryRes = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'defense',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          grenade: 'g-123-thermite',
          stratagem1: 'e-at-12-anti-tank-emplacement',
          stratagem2: 'a-mls-4x-rocket-sentry',
          stratagem3: 'a-ac-8-autocannon-sentry',
          stratagem4: 'a-mg-43-machine-gun-sentry',
        },
      },
      sandbox
    );
    assert.ok(
      !allSentryRes.synergyNotesRu.some((n) => n.includes('карманный анти-танк')),
      'Did not expect Thermite support synergy note when no support weapon or drone is in the 4 stratagems'
    );

    // 3. Static defense / eradicate boosters: Armed Resupply Pods and Localization Confusion outrank Stamina Enhancement
    for (const missionType of ['defense', 'eradicate'] as const) {
      const defBoosterRes = solveLoadout(
        {
          faction: 'terminids',
          missionType,
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [
            'booster-hellpod-space-optimization',
            'booster-vitality-enhancement',
            'booster-experimental-infusion',
          ],
        },
        sandbox
      );
      assert.ok(
        defBoosterRes.slots.booster?.id === 'booster-armed-resupply-pods' ||
          defBoosterRes.slots.booster?.id === 'booster-localization-confusion',
        `Expected Armed Resupply Pods or Localization Confusion on ${missionType}, got ${defBoosterRes.slots.booster?.id}`
      );
      assert.notEqual(
        defBoosterRes.slots.booster?.id,
        'booster-stamina-enhancement'
      );
    }
  });

  it('caps sentries in Solo Carry on Eradicate and Defense, and penalizes unupgraded Robotics < T2', () => {
    const sandbox = createSandboxPreset();
    const lowRoboticsSandbox: UserProfile = {
      ...sandbox,
      unlockAll: false,
      unlockedStratagems: STRATAGEMS.map((s) => s.id),
      shipModuleTiers: {
        ...sandbox.shipModuleTiers,
        patriotic: 5,
        orbital: 5,
        hangar: 5,
        bridge: 5,
        engineering: 5,
        robotics: 1,
      },
    };

    // Sandbox (Robotics T5): Solo Carry on Eradicate caps sentries at <= 2
    for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
      for (const difficulty of ['d1_d4', 'd5_d7', 'd8_d10'] as const) {
        const res = solveLoadout(
          {
            faction,
            missionType: 'eradicate',
            difficulty,
            playstyle: 'solo_carry',
            partyGap: 'balanced',
            takenBoosters: [],
          },
          sandbox
        );
        const sentries = getSelectedStratagems(res).filter((s) =>
          s.tags.includes('sentry')
        );
        assert.ok(
          sentries.length <= 2,
          `Expected <= 2 sentries on eradicate/${faction}/${difficulty}, got ${sentries.map((s) => s.id).join(', ')}`
        );
      }

      // Low Robotics (< T2) on D5-D10: max 1 sentry on eradicate
      for (const difficulty of ['d5_d7', 'd8_d10'] as const) {
        const res = solveLoadout(
          {
            faction,
            missionType: 'eradicate',
            difficulty,
            playstyle: 'solo_carry',
            partyGap: 'balanced',
            takenBoosters: [],
          },
          lowRoboticsSandbox
        );
        const sentries = getSelectedStratagems(res).filter((s) =>
          s.tags.includes('sentry')
        );
        assert.ok(
          sentries.length <= 1,
          `Expected <= 1 sentry with Robotics < T2 on eradicate/${faction}/${difficulty}, got ${sentries.map((s) => s.id).join(', ')}`
        );
        assert.ok(
          res.synergyNotesRu.some((n) => n.includes('Роботехнический цех')),
          'Expected Robotics < T2 info banner'
        );
      }

      // Defense: up to 3 sentries with T5, up to 2 with Robotics < T2 on D8-D10
      const defHigh = solveLoadout(
        {
          faction,
          missionType: 'defense',
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
        },
        sandbox
      );
      assert.ok(
        getSelectedStratagems(defHigh).filter((s) => s.tags.includes('sentry')).length <= 3
      );

      const defLow = solveLoadout(
        {
          faction,
          missionType: 'defense',
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
        },
        lowRoboticsSandbox
      );
      assert.ok(
        getSelectedStratagems(defLow).filter((s) => s.tags.includes('sentry')).length <= 2
      );
    }

    // Score penalty check: Robotics < T2 lowers sentry score significantly vs Robotics T3+
    const sentryHigh = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'eradicate',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { stratagem1: 'a-ac-8-autocannon-sentry' },
      },
      sandbox
    );
    const sentryLow = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'eradicate',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { stratagem1: 'a-ac-8-autocannon-sentry' },
      },
      lowRoboticsSandbox
    );
    const highScore = sentryHigh.slots.stratagem1?.score ?? 0;
    const lowScore = sentryLow.slots.stratagem1?.score ?? 0;
    assert.ok(
      highScore - lowScore >= 3.0,
      `Expected Robotics < T2 penalty >= 3.0 (${highScore} vs ${lowScore})`
    );
    assert.ok(
      !sentryHigh.synergyNotesRu.some((n) => n.includes('Роботехнический цех')),
      'Did not expect Robotics < T2 banner when Robotics is T5'
    );
  });

  it('orders EAT-17 slightly below GR-8/LAS-99 and keeps E/AT-12 below them outside Defense', () => {
    const sandbox = createSandboxPreset();
    const scoreFor = (
      id: string,
      faction: 'terminids' | 'automatons' | 'illuminate',
      missionType: 'standard' | 'blitz' | 'eradicate' | 'defense',
      difficulty: 'd1_d4' | 'd5_d7' | 'd8_d10'
    ) =>
      solveLoadout(
        {
          faction,
          missionType,
          difficulty,
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: { stratagem1: id },
        },
        sandbox
      ).slots.stratagem1?.score ?? 0;

    // EAT-17 is 0.4–0.6 below GR-8 and LAS-99 across all mission types on D5-D7 & D8-D10
    for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
      for (const missionType of ['standard', 'blitz', 'eradicate', 'defense'] as const) {
        for (const difficulty of ['d1_d4', 'd5_d7', 'd8_d10'] as const) {
          const eat = scoreFor('eat-17-expendable-anti-tank', faction, missionType, difficulty);
          const gr8 = scoreFor('gr-8-recoilless-rifle', faction, missionType, difficulty);
          const las = scoreFor('las-99-quasar-cannon', faction, missionType, difficulty);

          const gapGr8 = Math.round((gr8 - eat) * 10) / 10;
          const gapLas = Math.round((las - eat) * 10) / 10;
          assert.ok(
            gapGr8 >= 0.4 && gapGr8 <= 0.6,
            `Expected GR-8 - EAT-17 in [0.4, 0.6] on ${faction}/${missionType}/${difficulty}, got ${gapGr8} (${gr8} vs ${eat})`
          );
          assert.ok(
            gapLas >= 0.4 && gapLas <= 0.6,
            `Expected LAS-99 - EAT-17 in [0.4, 0.6] on ${faction}/${missionType}/${difficulty}, got ${gapLas} (${las} vs ${eat})`
          );

          const eat12 = scoreFor('e-at-12-anti-tank-emplacement', faction, missionType, difficulty);
          if (missionType === 'defense') {
            assert.ok(
              eat12 > gr8 && eat12 > las,
              `Expected E/AT-12 > GR-8 & LAS-99 on defense/${faction}/${difficulty} (${eat12} vs ${gr8}/${las})`
            );
          } else {
            assert.ok(
              eat12 < gr8 && eat12 < las,
              `Expected E/AT-12 < GR-8 & LAS-99 on ${missionType}/${faction}/${difficulty} (${eat12} vs ${gr8}/${las})`
            );
          }
        }
      }
    }
  });

  it('adjusts weights across difficulty tiers D1-D4 vs D5-D7 vs D8-D10 and prints difficulty in clipboard', () => {
    const sandbox = createSandboxPreset();
    const scoreOf = (
      id: string,
      difficulty: 'd1_d4' | 'd5_d7' | 'd8_d10',
      faction: 'terminids' | 'automatons' | 'illuminate' = 'terminids'
    ) =>
      solveLoadout(
        {
          faction,
          missionType: 'standard',
          difficulty,
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            primary: 'ar-23-liberator',
            secondary: 'p-2-peacemaker',
            grenade: 'g-12-high-explosive',
            stratagem1: id,
          },
        },
        sandbox
      ).slots.stratagem1?.score ?? 0;

    // D1-D4 boosts chaff/sentries vs D8-D10
    assert.ok(scoreOf('a-mg-43-machine-gun-sentry', 'd1_d4') > scoreOf('a-mg-43-machine-gun-sentry', 'd8_d10'));
    assert.ok(scoreOf('m-105-stalwart', 'd1_d4') > scoreOf('m-105-stalwart', 'd8_d10'));

    // D5-D7 & D8-D10 boost mobile AT / AA vs D1-D4
    for (const id of [
      'gr-8-recoilless-rifle',
      'las-99-quasar-cannon',
      'faf-14-spear',
      'orbital-railcannon-strike',
    ]) {
      assert.ok(
        scoreOf(id, 'd5_d7') > scoreOf(id, 'd1_d4'),
        `Expected ${id} higher on D5-D7 than D1-D4`
      );
      assert.ok(
        scoreOf(id, 'd8_d10') > scoreOf(id, 'd1_d4'),
        `Expected ${id} higher on D8-D10 than D1-D4`
      );
    }

    // D8-D10 clipboard displays selected difficulty tier
    const d1Res = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd1_d4',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      sandbox
    );
    assert.ok(formatLoadoutForClipboard(d1Res).includes('D1–D4'));

    const d8Res = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      sandbox
    );
    assert.ok(formatLoadoutForClipboard(d8Res).includes('D8–D10'));

    // Anti-breach + heavy AT guaranteed on D8-D10 Sandbox Solo Carry
    const antiBreachIds = new Set([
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
    const heavyAtIds = new Set([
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
    for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
      const res = solveLoadout(
        {
          faction,
          missionType: 'standard',
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
        },
        sandbox
      );
      const strats = getSelectedStratagems(res);
      assert.ok(
        strats.some((s) => antiBreachIds.has(s.id)),
        `Expected at least 1 anti-breach on D8-D10/${faction}, got ${strats.map((s) => s.id).join(', ')}`
      );
      assert.ok(
        strats.some((s) => heavyAtIds.has(s.id)),
        `Expected at least 1 heavy AT on D8-D10/${faction}, got ${strats.map((s) => s.id).join(', ')}`
      );
    }
  });

  it('never picks two support weapons (including expendables like EAT-17) on Automatons Defense D8-D10 Solo Carry', () => {
    const sandbox = createSandboxPreset();
    const isSupportWeapon = (id: string) => {
      const strat = STRATAGEM_BY_ID[id];
      return Boolean(
        strat && (strat.tags.includes('support_weapon') || strat.tags.includes('expendable'))
      );
    };

    const stratSlotKeys: LoadoutSlotKey[] = [
      'stratagem1',
      'stratagem2',
      'stratagem3',
      'stratagem4',
    ];

    for (const partyGap of ['balanced', 'anti_tank'] as const) {
      const res = solveLoadout(
        {
          faction: 'automatons',
          missionType: 'defense',
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap,
          takenBoosters: [],
        },
        sandbox
      );

      const strats = getSelectedStratagems(res);
      assert.equal(strats.length, 4);

      const supportStrats = strats.filter((s) => isSupportWeapon(s.id));
      assert.ok(
        supportStrats.length <= 1,
        `Expected <= 1 support weapon on automatons/defense/d8_d10/${partyGap}, got ${supportStrats.map((s) => s.id).join(', ')}`
      );

      const selectedIds = new Set(strats.map((s) => s.id));
      assert.ok(
        !(selectedIds.has('gr-8-recoilless-rifle') && selectedIds.has('eat-17-expendable-anti-tank')),
        `Did not expect both GR-8 and EAT-17 in the same loadout (${Array.from(selectedIds).join(', ')})`
      );

      // Verify alternatives: when a support weapon is already in the build,
      // other slots must not offer a second support weapon, while the support slot itself
      // still offers 1-for-1 support weapon alternatives (e.g. Quasar, EAT-17).
      if (supportStrats.length === 1) {
        const supportSlotId = supportStrats[0].id;
        for (const key of stratSlotKeys) {
          const slot = res.slots[key];
          assert.ok(slot);
          if (slot.id === supportSlotId) {
            assert.ok(
              slot.alternatives.some((alt) => isSupportWeapon(alt.id)),
              `Expected 1-for-1 support weapon alternatives in support slot ${key} (${slot.id})`
            );
          } else {
            const illegalAlts = slot.alternatives.filter((alt) => isSupportWeapon(alt.id));
            assert.equal(
              illegalAlts.length,
              0,
              `Did not expect support weapons in alternatives of non-support slot ${key} (${slot.id}): ${illegalAlts.map((a) => a.id).join(', ')}`
            );
          }
        }
      }
    }

    // Natural Automatons Defense D8-D10 Solo Carry build where GR-8 is chosen without overrides
    // (e.g. Robotics T1, both GR-8 and EAT-17 unlocked):
    // solver must NOT put EAT-17 in a second slot alongside GR-8,
    // GR-8's own slot still offers Quasar and EAT-17 as 1-for-1 replacements,
    // and the other 3 slots must not offer any support weapon in alternatives.
    const lowRoboticsProfile: UserProfile = {
      ...sandbox,
      unlockAll: false,
      unlockedStratagems: STRATAGEMS.map((s) => s.id),
      shipModuleTiers: {
        ...sandbox.shipModuleTiers,
        patriotic: 5,
        orbital: 5,
        hangar: 5,
        bridge: 5,
        engineering: 5,
        robotics: 1,
      },
    };
    const naturalDefenseRes = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'defense',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      lowRoboticsProfile
    );
    const naturalStrats = getSelectedStratagems(naturalDefenseRes);
    assert.equal(naturalStrats.length, 4);
    assert.equal(
      naturalStrats.filter((s) => isSupportWeapon(s.id)).length,
      1,
      `Expected exactly 1 support weapon, got ${naturalStrats.map((s) => s.id).join(', ')}`
    );
    assert.ok(naturalStrats.some((s) => s.id === 'gr-8-recoilless-rifle'));
    assert.ok(!naturalStrats.some((s) => s.id === 'eat-17-expendable-anti-tank'));

    for (const key of stratSlotKeys) {
      const slot = naturalDefenseRes.slots[key]!;
      if (slot.id === 'gr-8-recoilless-rifle') {
        assert.ok(
          slot.alternatives.some((a) => a.id === 'las-99-quasar-cannon'),
          'Expected LAS-99 Quasar Cannon as 1-for-1 alternative in GR-8 slot'
        );
        assert.ok(
          slot.alternatives.some((a) => a.id === 'eat-17-expendable-anti-tank'),
          'Expected EAT-17 as 1-for-1 alternative in GR-8 slot'
        );
      } else {
        const illegalAlts = slot.alternatives.filter((a) => isSupportWeapon(a.id));
        assert.equal(
          illegalAlts.length,
          0,
          `Did not expect any support weapon alternative in ${key} (${slot.id}), got ${illegalAlts.map((a) => a.id).join(', ')}`
        );
      }
    }

    // Explicit GR-8 override on Sandbox Defense D8-D10 Solo Carry:
    // solver must not add EAT-17 (or any other support weapon) in remaining 3 slots or their alternatives.
    const gr8Forced = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'defense',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { stratagem1: 'gr-8-recoilless-rifle' },
      },
      sandbox
    );
    const gr8Strats = getSelectedStratagems(gr8Forced);
    assert.equal(gr8Strats.filter((s) => isSupportWeapon(s.id)).length, 1);
    assert.ok(!gr8Strats.some((s) => s.id === 'eat-17-expendable-anti-tank'));
    for (const key of ['stratagem2', 'stratagem3', 'stratagem4'] as const) {
      const slot = gr8Forced.slots[key]!;
      assert.ok(
        !slot.alternatives.some((a) => isSupportWeapon(a.id)),
        `Did not expect any support weapon alternative in ${key}`
      );
    }

    // Manual override of GR-8 + EAT-17 must trigger hard-constraint warning
    const manualConflict = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'defense',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          stratagem1: 'gr-8-recoilless-rifle',
          stratagem2: 'eat-17-expendable-anti-tank',
        },
      },
      sandbox
    );
    assert.ok(
      manualConflict.warningsRu.some((w) => w.includes('жёстких ограничений')),
      'Expected hard-constraint warning when GR-8 and EAT-17 are manually combined'
    );
  });
});
