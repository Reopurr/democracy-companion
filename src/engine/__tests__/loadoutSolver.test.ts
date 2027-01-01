import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { STRATAGEM_BY_ID, STRATAGEMS } from '../../data/stratagems';
import { WARBOND_BY_ID, WARBONDS } from '../../data/warbonds';
import { createCleanProfile, createSandboxPreset } from '../../store/profileStorage';
import {
  formatLoadoutForClipboard,
  isEqualAlternativeScore,
  isExpendableAtStratagem,
  isPrimarySupportWeapon,
  isPureAtPrimarySupport,
  isSupportWeaponStratagem,
  pickOffMetaAnchor,
  solveFreshLoadout,
  solveLoadout,
} from '../loadoutSolver';
import { localizeWarbondMustHave } from '../localization';
import type {
  LoadoutAlternative,
  LoadoutRequest,
  LoadoutSlotKey,
  MissionModifier,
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

function assertValidSupportInvariant(
  strats: Array<{ id: string; tags: string[] }>,
  label: string
) {
  const full = strats.map((s) => STRATAGEM_BY_ID[s.id]);
  const primarySupports = full.filter(isPrimarySupportWeapon);
  const expendableATs = full.filter(isExpendableAtStratagem);
  const hasPureAtPrimary = full.some(isPureAtPrimarySupport);
  const hasNonAtExpendable = full.some(
    (s) => s.id === 'eat-700-expendable-napalm' || s.id === 'mgx-42-bullet-storm'
  );
  assert.ok(
    primarySupports.length <= 1,
    `Too many primary support weapons on ${label}: ${primarySupports.map((s) => s.id).join(', ')}`
  );
  assert.ok(
    expendableATs.length <= 1,
    `Too many expendable AT stratagems on ${label}: ${expendableATs.map((s) => s.id).join(', ')}`
  );
  assert.ok(
    !(
      primarySupports.length === 1 &&
      expendableATs.length === 1 &&
      (hasPureAtPrimary || hasNonAtExpendable)
    ),
    `Forbidden support+expendable pairing on ${label}: ${full.map((s) => s.id).join(', ')}`
  );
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

        assert.ok(eagles <= 2, `Too many eagles: ${eagles}`);
        assert.ok(backpacks <= 1, `Too many backpacks: ${backpacks}`);
        assert.ok(exosuits <= 1, `Too many exosuits: ${exosuits}`);
        assert.ok(emplacements <= 1, `Too many emplacements: ${emplacements}`);
        assertValidSupportInvariant(strats, `${faction}/${missionType}`);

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
          overrides: {
            stratagem1: id,
            stratagem2: 'eagle-500kg-bomb',
            stratagem3: 'orbital-gatling-barrage',
            stratagem4: 'a-mg-43-machine-gun-sentry',
          },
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

          const gapLas = Math.round((las - eat) * 10) / 10;
          if (faction === 'terminids' && missionType === 'blitz') {
            assert.ok(
              las > eat && eat > gr8,
              `Expected LAS-99 > EAT-17 > GR-8 on terminids/blitz/${difficulty}, got ${las} / ${eat} / ${gr8}`
            );
            assert.ok(
              gapLas >= 0.4 && gapLas <= 0.6,
              `Expected LAS-99 - EAT-17 in [0.4, 0.6] on terminids/blitz/${difficulty}, got ${gapLas} (${las} vs ${eat})`
            );
          } else {
            // With Patriotic Admin T4 (Superior Packing), GR-8 receives +1.0 over autonomous AT
            assert.ok(
              gr8 > las && las > eat,
              `Expected GR-8 > LAS-99 > EAT-17 on ${faction}/${missionType}/${difficulty}, got ${gr8} / ${las} / ${eat}`
            );
            assert.ok(
              gapLas >= 0.4 && gapLas <= 0.6,
              `Expected LAS-99 - EAT-17 in [0.4, 0.6] on ${faction}/${missionType}/${difficulty}, got ${gapLas} (${las} vs ${eat})`
            );
          }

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
      'exo-55-breakthrough',
      'las-44-nova',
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
          slot.alternatives.some((a) => isSupportWeapon(a.id)),
          'Expected support weapon 1-for-1 alternatives in GR-8 slot'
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

  it('uniformly tags all 3rd-slot weapons as support_weapon and enforces relaxed AT invariant across all 720 combinations', () => {
    const expectedExpendables = [
      'eat-17-expendable-anti-tank',
      'mls-4x-commando',
      'eat-700-expendable-napalm',
      'eat-411-leveller',
      'mgx-42-bullet-storm',
    ];
    for (const id of expectedExpendables) {
      const strat = STRATAGEM_BY_ID[id];
      assert.ok(strat, `Missing stratagem ${id}`);
      assert.ok(
        strat.tags.includes('support_weapon'),
        `Expected ${id} to carry support_weapon tag`
      );
      assert.ok(
        strat.tags.includes('expendable'),
        `Expected ${id} to keep expendable tag`
      );
    }

    const everySupportStrat = STRATAGEMS.filter(
      (s) => s.tags.includes('support_weapon') || s.tags.includes('expendable')
    );
    assert.ok(everySupportStrat.length >= 30);
    for (const s of everySupportStrat) {
      assert.ok(
        s.tags.includes('support_weapon'),
        `Stratagem ${s.id} is expendable/support without uniform support_weapon tag`
      );
    }

    const sandbox = createSandboxPreset();
    const stratSlotKeys: LoadoutSlotKey[] = [
      'stratagem1',
      'stratagem2',
      'stratagem3',
      'stratagem4',
    ];
    const isSup = (id: string) =>
      Boolean(STRATAGEM_BY_ID[id]?.tags.includes('support_weapon'));

    let comboCount = 0;
    for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
      for (const missionType of ['standard', 'blitz', 'eradicate', 'defense'] as const) {
        for (const difficulty of ['d1_d4', 'd5_d7', 'd8_d10'] as const) {
          for (const playstyle of [
            'solo_carry',
            'max_dps',
            'speedrun_stealth',
            'tank_survival',
            'support',
          ] as const) {
            for (const partyGap of [
              'balanced',
              'anti_tank',
              'horde_clear',
              'solo_oma',
            ] as const) {
              comboCount += 1;
              const res = solveLoadout(
                {
                  faction,
                  missionType,
                  difficulty,
                  playstyle,
                  partyGap,
                  takenBoosters: [],
                },
                sandbox
              );
              const strats = getSelectedStratagems(res);
              const label = `${faction}/${missionType}/${difficulty}/${playstyle}/${partyGap}`;
              assert.equal(strats.length, 4, `Expected 4 stratagems on ${label}`);

              assertValidSupportInvariant(strats, label);

              const ids = new Set(strats.map((s) => s.id));
              assert.ok(
                !(ids.has('gr-8-recoilless-rifle') && ids.has('las-99-quasar-cannon')),
                `GR-8 + Quasar illegal combo on ${label}`
              );
              assert.ok(
                !(ids.has('gr-8-recoilless-rifle') && ids.has('eat-17-expendable-anti-tank')),
                `GR-8 + EAT-17 illegal combo on ${label}`
              );
              assert.ok(
                !(ids.has('eat-17-expendable-anti-tank') && ids.has('mls-4x-commando')),
                `EAT-17 + Commando illegal combo on ${label}`
              );

              if (partyGap === 'solo_oma') {
                assert.ok(res.coverage.chaff > 0, `solo_oma missing chaff on ${label}`);
                assert.ok(res.coverage.medPen > 0, `solo_oma missing medPen on ${label}`);
                assert.ok(res.coverage.antiTank > 0, `solo_oma missing antiTank on ${label}`);
                assert.ok(res.coverage.spawner > 0, `solo_oma missing spawner on ${label}`);
              }

              for (const key of stratSlotKeys) {
                const slot = res.slots[key]!;
                const others = strats.filter((s) => s.id !== slot.id);
                for (const alt of slot.alternatives) {
                  assert.ok(
                    alt.score <= slot.score + 1e-9,
                    `Alternative ${alt.id} (${alt.score}) exceeded chosen ${slot.id} (${slot.score}) in ${key} on ${label}`
                  );
                  assertValidSupportInvariant(
                    [...others, STRATAGEM_BY_ID[alt.id]],
                    `${label} alt ${alt.id} in ${key}`
                  );
                }
              }
            }
          }
        }
      }
    }
    assert.equal(comboCount, 720);

    // Explicit forced GR-8 and Quasar overrides must never pick a second support weapon
    for (const forced of ['gr-8-recoilless-rifle', 'las-99-quasar-cannon'] as const) {
      for (const partyGap of ['balanced', 'anti_tank'] as const) {
        const res = solveLoadout(
          {
            faction: 'automatons',
            missionType: 'standard',
            difficulty: 'd8_d10',
            playstyle: 'solo_carry',
            partyGap,
            takenBoosters: [],
            overrides: { stratagem1: forced },
          },
          sandbox
        );
        const strats = getSelectedStratagems(res);
        assert.equal(strats.filter((s) => isSup(s.id)).length, 1);
        assert.ok(
          res.slots.stratagem1!.alternatives.every((a) => isSup(a.id)),
          `Expected 1-for-1 support alternatives for forced ${forced}`
        );
        for (const key of ['stratagem2', 'stratagem3', 'stratagem4'] as const) {
          assert.ok(
            !res.slots[key]!.alternatives.some((a) => isSup(a.id)),
            `Did not expect support weapon alternative in ${key} when ${forced} is forced`
          );
        }
      }
    }
  });

  it('reactively recalculates stratagem scores, picks, and live synergy notes when overriding equipment', () => {
    const sandbox = createSandboxPreset();
    const baseAuto: LoadoutRequest = {
      faction: 'automatons',
      missionType: 'standard',
      difficulty: 'd8_d10',
      playstyle: 'solo_carry',
      partyGap: 'balanced',
      takenBoosters: [],
    };
    const scoreOf = (req: LoadoutRequest, stratId: string) =>
      solveLoadout(
        {
          ...req,
          overrides: {
            ...req.overrides,
            stratagem1: stratId,
            stratagem2: 'eagle-500kg-bomb',
            stratagem3: 'orbital-gatling-barrage',
            stratagem4: 'a-mg-43-machine-gun-sentry',
          },
        },
        sandbox
      ).slots.stratagem1?.score ?? 0;

    // 1. Armor swap CM-09 -> FS-23 (Heavy + Fortified)
    const cmReq: LoadoutRequest = {
      ...baseAuto,
      overrides: { armor: 'cm-09-bonesnapper' },
    };
    const fsReq: LoadoutRequest = {
      ...baseAuto,
      overrides: { armor: 'fs-23-battle-master' },
    };
    assert.ok(
      scoreOf(fsReq, 'sh-32-shield-generator-pack') <
        scoreOf(cmReq, 'sh-32-shield-generator-pack') - 2.5,
      'Expected Heavy+Fortified FS-23 to sharply lower SH-32 Shield Generator Pack vs CM-09'
    );
    for (const id of [
      'ac-8-autocannon',
      'mg-206-heavy-machine-gun',
      'mg-43-machine-gun',
      'apw-1-anti-materiel-rifle',
    ]) {
      assert.ok(
        scoreOf(fsReq, id) > scoreOf(cmReq, id) + 1.0,
        `Expected Fortified recoil bonus on ${id} for FS-23 vs CM-09`
      );
    }
    for (const packId of ['lift-850-jump-pack', 'lift-182-warp-pack', 'b-1-supply-pack']) {
      assert.ok(
        scoreOf(fsReq, packId) > scoreOf(cmReq, packId) + 0.5,
        `Expected heavy armor pack bonus on ${packId} for FS-23 vs CM-09`
      );
    }

    const cmRes = solveLoadout(cmReq, sandbox, 'en-ru');
    const fsResEnRu = solveLoadout(fsReq, sandbox, 'en-ru');
    const fsResEn = solveLoadout(fsReq, sandbox, 'en');
    const fsResRu = solveLoadout(fsReq, sandbox, 'ru');

    assert.ok(!cmRes.synergyNotesRu.some((n) => n.includes('Fortified')));
    assert.ok(
      fsResEnRu.synergyNotesRu.some(
        (n) => n.includes('Fortified') && n.includes('AC-8 Autocannon')
      ),
      `Expected live Fortified + AC-8 synergy note on FS-23 (en-ru), got: ${fsResEnRu.synergyNotesRu.join(' | ')}`
    );
    assert.ok(
      fsResEn.synergyNotesRu.some(
        (n) => n.includes('Fortified') && n.includes('recoil')
      ),
      'Expected EN live synergy note in en mode'
    );
    assert.ok(
      fsResRu.synergyNotesRu.some(
        (n) => n.includes('Укреплённый') && n.includes('Автопушка') && !n.includes('Fortified')
      ),
      'Expected RU live synergy note without English passive leak in ru mode'
    );

    // Dual-component guard: removing AC-8 removes the Fortified + AC-8 synergy note
    const fsNoRecoil = solveLoadout(
      {
        ...baseAuto,
        overrides: {
          armor: 'fs-23-battle-master',
          stratagem1: 'gr-8-recoilless-rifle',
        },
      },
      sandbox,
      'en-ru'
    );
    assert.ok(
      !fsNoRecoil.synergyNotesRu.some((n) => n.includes('Fortified')),
      'Did not expect Fortified recoil synergy note when no high-recoil weapon is in build'
    );

    // 2. Light armor vs Automatons boosts SH-32
    const lightReq: LoadoutRequest = {
      ...baseAuto,
      overrides: { armor: 'sc-30-trailblazer-scout' },
    };
    assert.ok(
      scoreOf(lightReq, 'sh-32-shield-generator-pack') >
        scoreOf(cmReq, 'sh-32-shield-generator-pack') + 1.5
    );
    assert.ok(
      scoreOf(lightReq, 'sh-32-shield-generator-pack') >
        scoreOf(fsReq, 'sh-32-shield-generator-pack') + 4.0
    );

    // 3. Peak Physique & elemental resistance armors
    const peakReq: LoadoutRequest = {
      ...baseAuto,
      overrides: { armor: 'ph-9-predator' },
    };
    for (const id of [
      'mg-206-heavy-machine-gun',
      'ac-8-autocannon',
      'gr-8-recoilless-rifle',
      'flam-40-flamethrower',
    ]) {
      assert.ok(
        scoreOf(peakReq, id) > scoreOf(cmReq, id) + 1.2,
        `Expected Peak Physique bonus on ${id}`
      );
    }

    const termReq: LoadoutRequest = {
      ...baseAuto,
      faction: 'terminids',
      overrides: { armor: 'cm-09-bonesnapper' },
    };
    const fireArmorReq: LoadoutRequest = {
      ...termReq,
      overrides: { armor: 'i-09-heatseeker' },
    };
    const gasArmorReq: LoadoutRequest = {
      ...termReq,
      overrides: { armor: 'af-50-noxious-ranger' },
    };
    const arcArmorReq: LoadoutRequest = {
      ...termReq,
      overrides: { armor: 'ex-03-prototype-3' },
    };
    const fireDelta =
      Math.round(
        (scoreOf(fireArmorReq, 'flam-40-flamethrower') -
          scoreOf(termReq, 'flam-40-flamethrower')) *
          10
      ) / 10;
    assert.ok(
      fireDelta > 0.5 && fireDelta <= 0.9,
      `Expected capped Inflammable bonus in (0.5, 0.9] on Terminids, got ${fireDelta}`
    );
    // Double-Edge Sickle on non-Terminid faction must NOT grant Inflammable synergy bonus to fire stratagems
    for (const nonTermFaction of ['illuminate', 'automatons'] as const) {
      const baseNonTerm: LoadoutRequest = {
        ...baseAuto,
        faction: nonTermFaction,
        overrides: {
          primary: 'las-17-double-edge-sickle',
          armor: 'cm-09-bonesnapper',
        },
      };
      const inflamNonTerm: LoadoutRequest = {
        ...baseAuto,
        faction: nonTermFaction,
        overrides: {
          primary: 'las-17-double-edge-sickle',
          armor: 'i-09-heatseeker',
        },
      };
      assert.equal(
        scoreOf(inflamNonTerm, 'flam-40-flamethrower'),
        scoreOf(baseNonTerm, 'flam-40-flamethrower'),
        `Expected no Inflammable fire bonus when chosen for Double-Edge Sickle on ${nonTermFaction}`
      );
    }
    assert.ok(
      scoreOf(gasArmorReq, 'tx-41-sterilizer') >
        scoreOf(termReq, 'tx-41-sterilizer') + 1.5
    );
    assert.ok(
      scoreOf(arcArmorReq, 'arc-3-arc-thrower') >
        scoreOf(termReq, 'arc-3-arc-thrower') + 1.5
    );
    assert.ok(
      scoreOf(arcArmorReq, 'a-arc-3-tesla-tower') >
        scoreOf(termReq, 'a-arc-3-tesla-tower') + 1.5
    );

    // 4. Primary swap R-63CS -> SMG-37 Defender (one-handed + light-pen) on Automatons
    const r63Req: LoadoutRequest = {
      ...baseAuto,
      overrides: {
        primary: 'r-63cs-diligence-counter-sniper',
        secondary: 'gp-31-grenade-pistol',
        armor: 'b-01-tactical',
      },
    };
    const defenderReq: LoadoutRequest = {
      ...baseAuto,
      overrides: {
        primary: 'smg-37-defender',
        secondary: 'gp-31-grenade-pistol',
        armor: 'b-01-tactical',
      },
    };
    assert.ok(
      scoreOf(defenderReq, 'sh-20-ballistic-shield-backpack') >
        scoreOf(r63Req, 'sh-20-ballistic-shield-backpack') + 2.5,
      'Expected one-handed SMG-37 Defender to boost SH-20 Ballistic Shield vs Automatons'
    );
    for (const id of [
      'ac-8-autocannon',
      'apw-1-anti-materiel-rifle',
      'las-98-laser-cannon',
      'rs-422-railgun',
    ]) {
      assert.ok(
        scoreOf(defenderReq, id) > scoreOf(r63Req, id) + 1.0,
        `Expected light-pen Defender to boost versatile pen support ${id}`
      );
    }
    const defRes = solveLoadout(defenderReq, sandbox, 'en-ru');
    assert.ok(
      defRes.synergyNotesRu.some((n) => n.includes('SMG-37 Defender')),
      'Expected live synergy note referencing SMG-37 Defender'
    );

    // 5. Primary swap R-63CS -> R-36 Eruptor (spawner + explosive) changes stratagem picks
    const eruptorReq: LoadoutRequest = {
      ...baseAuto,
      overrides: {
        primary: 'r-36-eruptor',
        armor: 'b-01-tactical',
      },
    };
    assert.ok(
      scoreOf(eruptorReq, 'gl-21-grenade-launcher') <
        scoreOf(r63Req, 'gl-21-grenade-launcher') - 0.8
    );
    assert.ok(
      scoreOf(eruptorReq, 'ac-8-autocannon') < scoreOf(r63Req, 'ac-8-autocannon') - 0.8
    );
    assert.ok(
      scoreOf(eruptorReq, 'las-99-quasar-cannon') >
        scoreOf(r63Req, 'las-99-quasar-cannon') + 0.5
    );
    assert.ok(
      scoreOf(eruptorReq, 'gr-8-recoilless-rifle') >
        scoreOf(r63Req, 'gr-8-recoilless-rifle') + 0.5
    );
    assert.ok(
      scoreOf(eruptorReq, 'm-105-stalwart') > scoreOf(r63Req, 'm-105-stalwart') + 1.2
    );
    const r63Ids = getSelectedStratagems(solveLoadout(r63Req, sandbox)).map((s) => s.id);
    const eruptorIds = getSelectedStratagems(solveLoadout(eruptorReq, sandbox)).map(
      (s) => s.id
    );
    assert.notDeepEqual(
      eruptorIds,
      r63Ids,
      'Expected switching R-63CS -> R-36 Eruptor to change selected stratagems'
    );
    assert.ok(
      eruptorIds.includes('las-99-quasar-cannon') ||
        eruptorIds.includes('gr-8-recoilless-rifle'),
      `Expected pure AT launcher with Eruptor, got ${eruptorIds.join(', ')}`
    );

    // 6. Ammo-hungry primaries boost B-1 Supply Pack (same secondary & grenade for apples-to-apples)
    const supplyBaseReq: LoadoutRequest = {
      ...baseAuto,
      overrides: {
        primary: 'r-63cs-diligence-counter-sniper',
        secondary: 'p-4-senator',
        grenade: 'g-12-high-explosive',
        armor: 'b-01-tactical',
      },
    };
    for (const primary of ['plas-1-scorcher', 'sg-225ie-breaker-incendiary']) {
      const hungryReq: LoadoutRequest = {
        ...supplyBaseReq,
        overrides: { ...supplyBaseReq.overrides, primary },
      };
      assert.ok(
        scoreOf(hungryReq, 'b-1-supply-pack') >
          scoreOf(supplyBaseReq, 'b-1-supply-pack') + 1.2,
        `Expected ${primary} to boost B-1 Supply Pack`
      );
    }

    // 7. Secondary & Grenade overrides
    const noPocketAtReq: LoadoutRequest = {
      ...baseAuto,
      overrides: { secondary: 'p-4-senator', grenade: 'g-12-high-explosive' },
    };
    const thermiteReq: LoadoutRequest = {
      ...baseAuto,
      overrides: { secondary: 'p-4-senator', grenade: 'g-123-thermite' },
    };
    const ultimatumReq: LoadoutRequest = {
      ...baseAuto,
      overrides: { secondary: 'gp-20-ultimatum', grenade: 'g-12-high-explosive' },
    };
    for (const flexId of [
      'mg-43-machine-gun',
      'ac-8-autocannon',
      'gl-21-grenade-launcher',
      'flam-40-flamethrower',
    ]) {
      const baseGap = scoreOf(noPocketAtReq, flexId) - scoreOf(noPocketAtReq, 'gr-8-recoilless-rifle');
      const thermiteGap = scoreOf(thermiteReq, flexId) - scoreOf(thermiteReq, 'gr-8-recoilless-rifle');
      const ultimatumGap = scoreOf(ultimatumReq, flexId) - scoreOf(ultimatumReq, 'gr-8-recoilless-rifle');
      assert.ok(
        thermiteGap > baseGap + 1.2,
        `Expected G-123 Thermite to lift ${flexId} vs GR-8 (${baseGap} -> ${thermiteGap})`
      );
      assert.ok(
        ultimatumGap > baseGap + 1.2,
        `Expected GP-20 Ultimatum to lift ${flexId} vs GR-8 (${baseGap} -> ${ultimatumGap})`
      );
    }

    const gp31Req: LoadoutRequest = {
      ...baseAuto,
      overrides: { secondary: 'gp-31-grenade-pistol', grenade: 'g-12-high-explosive' },
    };
    assert.ok(
      scoreOf(gp31Req, 'eagle-airstrike') <
        scoreOf(noPocketAtReq, 'eagle-airstrike') - 0.9,
      'Expected GP-31 Grenade Pistol to lower Eagle Airstrike score'
    );

    const stunReq: LoadoutRequest = {
      ...baseAuto,
      overrides: { secondary: 'p-4-senator', grenade: 'g-23-stun' },
    };
    for (const precisionId of [
      'apw-1-anti-materiel-rifle',
      'rs-422-railgun',
      'orbital-precision-strike',
      'eagle-500kg-bomb',
    ]) {
      assert.ok(
        scoreOf(stunReq, precisionId) > scoreOf(noPocketAtReq, precisionId) + 1.2,
        `Expected G-23 Stun to boost precision stratagem ${precisionId}`
      );
    }
  });

  it('enforces all invariants across the 27-build matrix (LVL10 / LVL25 / LVL50 x 9 scenarios)', () => {
    const getWbItems = (wbId: string, maxPage = Infinity) => {
      const wb = WARBOND_BY_ID[wbId];
      assert.ok(wb, `Missing warbond ${wbId}`);
      return wb.pages
        .filter((p) => p.pageNumber <= maxPage)
        .flatMap((p) => p.items.map((i) => i.id));
    };

    const lvl10: UserProfile = {
      ...createCleanProfile('LVL10'),
      resources: {
        level: 10,
        requisition: 10000,
        medals: 100,
        superCredits: 200,
        commonSamples: 50,
        rareSamples: 10,
        superSamples: 0,
      },
      ownedWarbonds: ['helldivers-mobilize'],
      unlockedWarbondItems: getWbItems('helldivers-mobilize', 5),
      unlockedStratagems: STRATAGEMS.filter(
        (s) => !s.warbondId && s.levelRequired <= 10
      ).map((s) => s.id),
      shipModuleTiers: {
        patriotic: 1,
        orbital: 1,
        hangar: 1,
        bridge: 0,
        engineering: 1,
        robotics: 1,
      },
    };

    const lvl25: UserProfile = {
      ...createCleanProfile('LVL25'),
      resources: {
        level: 25,
        requisition: 30000,
        medals: 200,
        superCredits: 500,
        commonSamples: 150,
        rareSamples: 80,
        superSamples: 10,
      },
      ownedWarbonds: [
        'helldivers-mobilize',
        'democratic-detonation',
        'cutting-edge',
        'servants-of-freedom',
      ],
      unlockedWarbondItems: [
        ...getWbItems('helldivers-mobilize'),
        ...getWbItems('democratic-detonation'),
        ...getWbItems('cutting-edge'),
        ...getWbItems('servants-of-freedom'),
      ],
      unlockedStratagems: [
        ...STRATAGEMS.filter((s) => !s.warbondId && s.levelRequired <= 25).map(
          (s) => s.id
        ),
        'b-100-portable-hellbomb',
      ],
      shipModuleTiers: {
        patriotic: 3,
        orbital: 2,
        hangar: 3,
        bridge: 2,
        engineering: 2,
        robotics: 1,
      },
    };

    const lvl50Base = createSandboxPreset();
    const lvl50: UserProfile = {
      ...lvl50Base,
      name: 'LVL50',
      resources: { ...lvl50Base.resources, level: 50 },
    };

    const scenarios: Array<Omit<LoadoutRequest, 'takenBoosters'> & { name: string }> = [
      {
        name: 'Term Std D8 Solo',
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
      },
      {
        name: 'Term Blitz D5 Solo',
        faction: 'terminids',
        missionType: 'blitz',
        difficulty: 'd5_d7',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
      },
      {
        name: 'Term Blitz D1 Speed',
        faction: 'terminids',
        missionType: 'blitz',
        difficulty: 'd1_d4',
        playstyle: 'speedrun_stealth',
        partyGap: 'balanced',
      },
      {
        name: 'Term Erad D8 DPS',
        faction: 'terminids',
        missionType: 'eradicate',
        difficulty: 'd8_d10',
        playstyle: 'max_dps',
        partyGap: 'horde_clear',
      },
      {
        name: 'Term Def D8 Solo',
        faction: 'terminids',
        missionType: 'defense',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
      },
      {
        name: 'Auto Std D8 Solo',
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'anti_tank',
      },
      {
        name: 'Auto Blitz D5 Solo',
        faction: 'automatons',
        missionType: 'blitz',
        difficulty: 'd5_d7',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
      },
      {
        name: 'Auto Def D8 Tank',
        faction: 'automatons',
        missionType: 'defense',
        difficulty: 'd8_d10',
        playstyle: 'tank_survival',
        partyGap: 'balanced',
      },
      {
        name: 'Illum Std D5 DPS',
        faction: 'illuminate',
        missionType: 'standard',
        difficulty: 'd5_d7',
        playstyle: 'max_dps',
        partyGap: 'balanced',
      },
    ];

    const forbiddenDefenseBarrages = new Set([
      'orbital-380mm-he-barrage',
      'orbital-120mm-he-barrage',
      'orbital-walking-barrage',
      'orbital-napalm-barrage',
    ]);
    const inflammableArmors = new Set(['i-09-heatseeker', 'i-102-draconaught']);
    const stratKeys: LoadoutSlotKey[] = [
      'stratagem1',
      'stratagem2',
      'stratagem3',
      'stratagem4',
    ];

    let runs = 0;
    for (const [profileName, profile] of [
      ['LVL10', lvl10],
      ['LVL25', lvl25],
      ['LVL50', lvl50],
    ] as const) {
      for (const sc of scenarios) {
        runs += 1;
        const label = `${profileName} / ${sc.name}`;
        const res = solveLoadout({ ...sc, takenBoosters: [] }, profile);
        const stratSlots = stratKeys
          .map((k) => res.slots[k])
          .filter((s): s is NonNullable<typeof s> => s !== null);
        const strats = stratSlots.map((s) => STRATAGEM_BY_ID[s.id]);

        const supportWeapons = strats.filter(
          (s) => s.tags.includes('support_weapon') || s.tags.includes('expendable')
        ).length;
        const backpacks = strats.filter((s) => s.tags.includes('backpack')).length;
        const emplacements = strats.filter((s) => s.tags.includes('emplacement')).length;

        assertValidSupportInvariant(strats, label);
        assert.ok(backpacks <= 1, `${label}: backpacks=${backpacks}`);
        assert.ok(emplacements <= 1, `${label}: emplacements=${emplacements}`);

        // Deduplicated and invariant-safe Топ-апгрейд hints across all 4 stratagem slots
        const seenHints = new Set<string>();
        for (const slot of stratSlots) {
          if (!slot.upgradeHint) continue;
          const hintKey = slot.upgradeHint.name.nameEn;
          assert.ok(
            !seenHints.has(hintKey),
            `${label}: duplicate upgradeHint "${hintKey}" across stratagem slots`
          );
          seenHints.add(hintKey);
          const hintStrat = STRATAGEMS.find((s) => s.nameEn === hintKey);
          assert.ok(hintStrat, `${label}: unknown upgradeHint stratagem ${hintKey}`);
          const others = strats.filter((s) => s.id !== slot.id);
          assert.ok(
            [...others, hintStrat].filter((s) => s.tags.includes('backpack')).length <= 1,
            `${label}: upgradeHint ${hintStrat.id} violates backpacks<=1 for slot ${slot.id}`
          );
          assert.ok(
            [...others, hintStrat].filter((s) => s.tags.includes('emplacement')).length <= 1,
            `${label}: upgradeHint ${hintStrat.id} violates emplacements<=1 for slot ${slot.id}`
          );
          assertValidSupportInvariant(
            [...others, hintStrat],
            `${label} upgradeHint ${hintStrat.id} in ${slot.slotKey}`
          );
        }

        if (sc.missionType === 'defense') {
          for (const s of strats) {
            assert.ok(
              !forbiddenDefenseBarrages.has(s.id),
              `${label}: forbidden wide barrage ${s.id} on defense`
            );
          }
        }

        if (sc.faction === 'terminids' && sc.missionType === 'blitz') {
          assert.ok(
            !strats.some((s) => s.id === 'orbital-laser'),
            `${label}: forbidden Orbital Laser on Terminids Blitz`
          );
        }

        if (sc.missionType === 'standard') {
          assert.ok(
            supportWeapons >= 1,
            `${label}: expected at least 1 support weapon on standard 40m, got ${supportWeapons} (${strats.map((s) => s.id).join(', ')})`
          );
        }

        if (res.slots.primary?.id === 'las-17-double-edge-sickle') {
          assert.ok(
            res.slots.armor && inflammableArmors.has(res.slots.armor.id),
            `${label}: LAS-17 Double-Edge Sickle selected without Inflammable armor (got ${res.slots.armor?.id})`
          );
        }

        for (const slot of stratSlots) {
          for (const alt of slot.alternatives) {
            assert.ok(
              alt.score <= slot.score + 1e-9,
              `${label}: alt ${alt.id} (${alt.score}) outscored chosen ${slot.id} (${slot.score})`
            );
          }
        }
      }
    }
    assert.equal(runs, 27);
  });

  it('calibrates Defense (20m), Terminids Blitz (12m), Weapon-Armor synergies, Standard 40m rules, and honest alternative scores', () => {
    const sandbox = createSandboxPreset();
    const lowRoboticsSandbox: UserProfile = {
      ...sandbox,
      unlockAll: false,
      unlockedStratagems: STRATAGEMS.map((s) => s.id),
      shipModuleTiers: {
        patriotic: 5,
        orbital: 5,
        hangar: 5,
        bridge: 5,
        engineering: 5,
        robotics: 1,
      },
    };

    const scoreStrat = (
      id: string,
      req: Omit<LoadoutRequest, 'takenBoosters' | 'overrides'> & {
        overrides?: LoadoutRequest['overrides'];
      },
      profile: UserProfile = sandbox
    ) =>
      solveLoadout(
        {
          ...req,
          takenBoosters: [],
          overrides: { ...req.overrides, stratagem1: id },
        },
        profile
      ).slots.stratagem1?.score ?? 0;

    // 1. Defense (20m): wide barrages heavily penalized & excluded; B-1 Supply Pack lowered;
    //    E/MG-101, E/AT-12, and A/M-23 exempt from Robotics < T2 penalty.
    for (const barrageId of [
      'orbital-380mm-he-barrage',
      'orbital-120mm-he-barrage',
      'orbital-walking-barrage',
      'orbital-napalm-barrage',
    ]) {
      const defScore = scoreStrat(barrageId, {
        faction: 'terminids',
        missionType: 'defense',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
      });
      const stdScore = scoreStrat(barrageId, {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
      });
      assert.ok(
        defScore < stdScore - 8.0,
        `Expected wide barrage ${barrageId} heavily penalized on defense (${defScore} vs ${stdScore})`
      );
    }

    assert.ok(
      scoreStrat('b-1-supply-pack', {
        faction: 'terminids',
        missionType: 'defense',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
      }) <
        scoreStrat('b-1-supply-pack', {
          faction: 'terminids',
          missionType: 'standard',
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
        }) - 2.0,
      'Expected B-1 Supply Pack scored lower on defense than standard'
    );

    const roboticsT2Sandbox: UserProfile = {
      ...lowRoboticsSandbox,
      shipModuleTiers: { ...lowRoboticsSandbox.shipModuleTiers, robotics: 2 },
    };
    const defReq = {
      faction: 'automatons' as const,
      missionType: 'defense' as const,
      difficulty: 'd8_d10' as const,
      playstyle: 'solo_carry' as const,
      partyGap: 'balanced' as const,
    };
    for (const exemptId of [
      'e-mg-101-hmg-emplacement',
      'e-at-12-anti-tank-emplacement',
      'a-m-23-ems-mortar-sentry',
    ]) {
      const t1 = scoreStrat(exemptId, defReq, lowRoboticsSandbox);
      const t2 = scoreStrat(exemptId, defReq, roboticsT2Sandbox);
      assert.ok(
        t2 - t1 <= 0.5,
        `Expected ${exemptId} exempt from Robotics < T2 penalty (T1=${t1}, T2=${t2})`
      );
    }
    const regularT1 = scoreStrat('a-ac-8-autocannon-sentry', defReq, lowRoboticsSandbox);
    const regularT2 = scoreStrat('a-ac-8-autocannon-sentry', defReq, roboticsT2Sandbox);
    assert.ok(
      regularT2 - regularT1 >= 2.5,
      `Expected regular sentry A/AC-8 penalized at Robotics < T2 (T1=${regularT1}, T2=${regularT2})`
    );

    // 2. Terminids + Blitz (12m) & Orbital Laser (non-spawner primary avoids redundant-spawner penalty on GL-21/AC-8)
    const termBlitzD1 = {
      faction: 'terminids' as const,
      missionType: 'blitz' as const,
      difficulty: 'd1_d4' as const,
      playstyle: 'solo_carry' as const,
      partyGap: 'balanced' as const,
      overrides: {
        primary: 'sg-225ie-breaker-incendiary',
        secondary: 'p-4-senator',
        grenade: 'g-12-high-explosive',
      },
    };
    const termBlitzD5NoPocket = {
      faction: 'terminids' as const,
      missionType: 'blitz' as const,
      difficulty: 'd5_d7' as const,
      playstyle: 'solo_carry' as const,
      partyGap: 'balanced' as const,
      overrides: {
        primary: 'sg-225ie-breaker-incendiary',
        secondary: 'p-4-senator',
        grenade: 'g-12-high-explosive',
      },
    };
    const termBlitzD5Thermite = {
      ...termBlitzD5NoPocket,
      overrides: {
        primary: 'sg-225ie-breaker-incendiary',
        secondary: 'p-4-senator',
        grenade: 'g-123-thermite',
      },
    };
    const termBlitzD5Ultimatum = {
      ...termBlitzD5NoPocket,
      overrides: {
        primary: 'sg-225ie-breaker-incendiary',
        secondary: 'gp-20-ultimatum',
        grenade: 'g-12-high-explosive',
      },
    };

    assert.ok(
      scoreStrat('gl-21-grenade-launcher', termBlitzD1) >
        scoreStrat('gr-8-recoilless-rifle', termBlitzD1)
    );
    assert.ok(
      scoreStrat('ac-8-autocannon', termBlitzD1) >
        scoreStrat('gr-8-recoilless-rifle', termBlitzD1)
    );
    assert.ok(
      scoreStrat('gl-21-grenade-launcher', termBlitzD5Thermite) >
        scoreStrat('gr-8-recoilless-rifle', termBlitzD5Thermite)
    );
    assert.ok(
      scoreStrat('ac-8-autocannon', termBlitzD5Ultimatum) >
        scoreStrat('gr-8-recoilless-rifle', termBlitzD5Ultimatum)
    );
    assert.ok(
      scoreStrat('eat-17-expendable-anti-tank', termBlitzD5NoPocket) >
        scoreStrat('gl-21-grenade-launcher', termBlitzD5NoPocket)
    );
    assert.ok(
      scoreStrat('gr-8-recoilless-rifle', termBlitzD5NoPocket) >
        scoreStrat('gl-21-grenade-launcher', termBlitzD5NoPocket)
    );

    assert.ok(
      scoreStrat('eagle-airstrike', termBlitzD5NoPocket) >
        scoreStrat('eagle-strafing-run', termBlitzD5NoPocket)
    );
    assert.ok(
      scoreStrat('eagle-500kg-bomb', termBlitzD5NoPocket) >
        scoreStrat('orbital-120mm-he-barrage', termBlitzD5NoPocket)
    );

    // Orbital Laser penalized on Terminids Blitz (and loses spawner coverage), high on Automatons Blitz
    const autoBlitzD5 = { ...termBlitzD5NoPocket, faction: 'automatons' as const };
    assert.ok(
      scoreStrat('orbital-laser', autoBlitzD5) -
        scoreStrat('orbital-laser', termBlitzD5NoPocket) >=
        6.0
    );
    const termLaserAlone = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'blitz',
        difficulty: 'd5_d7',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          primary: 'ar-23-liberator',
          secondary: 'p-2-peacemaker',
          grenade: 'g-23-stun',
          armor: 'b-01-tactical',
          stratagem1: 'orbital-laser',
          stratagem2: 'm-105-stalwart',
          stratagem3: 'sh-32-shield-generator-pack',
          stratagem4: 'a-mg-43-machine-gun-sentry',
        },
      },
      sandbox
    );
    assert.equal(termLaserAlone.coverage.spawner, 0);

    // Mobile backpacks beat B-100 on Terminids Blitz D5-D7, while B-100 stays strong on Automatons Blitz
    assert.ok(
      scoreStrat('lift-850-jump-pack', termBlitzD5NoPocket) >
        scoreStrat('b-100-portable-hellbomb', termBlitzD5NoPocket)
    );
    assert.ok(
      scoreStrat('lift-182-warp-pack', termBlitzD5NoPocket) >
        scoreStrat('b-100-portable-hellbomb', termBlitzD5NoPocket)
    );
    assert.ok(
      scoreStrat('b-100-portable-hellbomb', autoBlitzD5) >
        scoreStrat('b-100-portable-hellbomb', termBlitzD5NoPocket) + 4.0
    );

    // 3. Weapon <-> Armor synergy
    const deForced = solveLoadout(
      {
        faction: 'illuminate',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { primary: 'las-17-double-edge-sickle' },
      },
      sandbox
    );
    assert.ok(
      deForced.slots.armor?.id === 'i-09-heatseeker' ||
        deForced.slots.armor?.id === 'i-102-draconaught',
      `Expected Inflammable armor with Double-Edge Sickle, got ${deForced.slots.armor?.id}`
    );
    assert.equal(deForced.slots.booster?.id, 'booster-vitality-enhancement');

    // Without Inflammable armor unlocked, Double-Edge Sickle is penalized and not auto-picked
    const noInflammableProfile: UserProfile = {
      ...createCleanProfile('NoFire'),
      ownedWarbonds: ['helldivers-mobilize', 'servants-of-freedom'],
      unlockedWarbondItems: [
        ...WARBOND_BY_ID['helldivers-mobilize'].pages.flatMap((p) =>
          p.items.map((i) => i.id)
        ),
        ...WARBOND_BY_ID['servants-of-freedom'].pages.flatMap((p) =>
          p.items.map((i) => i.id)
        ),
      ],
      unlockedStratagems: STRATAGEMS.filter((s) => !s.warbondId).map((s) => s.id),
    };
    const noInflamRes = solveLoadout(
      {
        faction: 'illuminate',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      noInflammableProfile
    );
    assert.notEqual(noInflamRes.slots.primary?.id, 'las-17-double-edge-sickle');

    // Siege-Ready (SR-24) loses bonus on heat primaries without regular magazines
    const armorScore = (armorId: string, primaryId: string) =>
      solveLoadout(
        {
          faction: 'terminids',
          missionType: 'standard',
          difficulty: 'd8_d10',
          playstyle: 'max_dps',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: { primary: primaryId, armor: armorId },
        },
        sandbox
      ).slots.armor?.score ?? 0;

    const magPrimarySr24 = armorScore('sr-24-street-scout', 'ar-23-liberator');
    for (const heatId of ['las-16-sickle', 'las-17-double-edge-sickle', 'las-5-scythe']) {
      assert.ok(
        armorScore('sr-24-street-scout', heatId) < magPrimarySr24 - 2.0,
        `Expected SR-24 Siege-Ready penalized with heat primary ${heatId}`
      );
    }

    // Blitz prefers light armor even in Solo Carry; Automatons D8-D10 & Defense prefer Fortified over CM-09
    const blitzSoloArmor = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'blitz',
        difficulty: 'd5_d7',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { primary: 'r-63cs-diligence-counter-sniper' },
      },
      sandbox
    ).slots.armor;
    assert.equal(blitzSoloArmor?.armorClass, 'light');
    assert.notEqual(blitzSoloArmor?.id, 'cm-09-bonesnapper');
    assert.notEqual(blitzSoloArmor?.id, 'ce-35-trench-engineer');

    const autoFortifiedScore = (armorId: string, missionType: 'standard' | 'defense') =>
      solveLoadout(
        {
          faction: 'automatons',
          missionType,
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: { primary: 'r-63cs-diligence-counter-sniper', armor: armorId },
        },
        sandbox
      ).slots.armor?.score ?? 0;
    for (const missionType of ['standard', 'defense'] as const) {
      assert.ok(
        autoFortifiedScore('fs-23-battle-master', missionType) >
          autoFortifiedScore('cm-09-bonesnapper', missionType),
        `Expected FS-23 > CM-09 on automatons/${missionType}/d8_d10`
      );
      assert.ok(
        autoFortifiedScore('fs-05-marksman', missionType) >
          autoFortifiedScore('cm-09-bonesnapper', missionType),
        `Expected FS-05 > CM-09 on automatons/${missionType}/d8_d10`
      );
    }

    // 4. Standard 40m: at least 1 support weapon across all playstyles (incl. max_dps & support);
    //    Tesla Tower & mines penalized on mobile missions; Solo Silo penalized with permanent support weapon.
    for (const playstyle of [
      'solo_carry',
      'max_dps',
      'speedrun_stealth',
      'tank_survival',
      'support',
    ] as const) {
      for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
        const res = solveLoadout(
          {
            faction,
            missionType: 'standard',
            difficulty: 'd8_d10',
            playstyle,
            partyGap: 'balanced',
            takenBoosters: [],
          },
          sandbox
        );
        const strats = getSelectedStratagems(res);
        assertValidSupportInvariant(strats, `standard/${faction}/${playstyle}`);
        const supCount = strats.filter(
          (s) => s.tags.includes('support_weapon') || s.tags.includes('expendable')
        ).length;
        assert.ok(
          supCount >= 1,
          `Expected >= 1 support weapon on standard/${faction}/${playstyle}, got ${supCount}`
        );
      }
    }

    for (const staticId of [
      'a-arc-3-tesla-tower',
      'md-8-gas-mines',
      'md-i4-incendiary-mines',
      'md-6-anti-personnel-minefield',
      'md-17-anti-tank-mines',
    ]) {
      const stdSc = scoreStrat(staticId, {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
      });
      const defSc = scoreStrat(staticId, {
        faction: 'terminids',
        missionType: 'defense',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
      });
      assert.ok(
        defSc - stdSc >= 3.0,
        `Expected ${staticId} much stronger on defense (${defSc}) than standard (${stdSc})`
      );
    }

    const soloSiloWithPerm = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          stratagem1: 'ac-8-autocannon',
          stratagem2: 'ms-11-solo-silo',
          stratagem3: 'eagle-airstrike',
          stratagem4: 'a-mls-4x-rocket-sentry',
        },
      },
      sandbox
    );
    assert.ok(
      soloSiloWithPerm.warningsRu.some((w) => w.includes('MS-11 Solo Silo')),
      'Expected warning when MS-11 Solo Silo is paired with a permanent support weapon'
    );
    assert.ok(
      (soloSiloWithPerm.slots.stratagem2?.alternatives[0]?.score ?? 0) >
        (soloSiloWithPerm.slots.stratagem2?.score ?? 0),
      'Expected non-silo alternative (e.g. Orbital Laser / Eagle 500kg / sentry) to outscore forced Solo Silo paired with AC-8'
    );

    // 5. Honest alternative scores: 2nd Eagle alternative includes active 2nd-Eagle penalty
    const twoEagleCheck = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          stratagem1: 'eagle-500kg-bomb',
          stratagem2: 'gr-8-recoilless-rifle',
          stratagem3: 'orbital-napalm-barrage',
          stratagem4: 'orbital-gas-strike',
        },
      },
      sandbox
    );
    const eagle500SoloScore = scoreStrat('eagle-airstrike', {
      faction: 'terminids',
      missionType: 'standard',
      difficulty: 'd8_d10',
      playstyle: 'solo_carry',
      partyGap: 'balanced',
    });
    const gasSlot = twoEagleCheck.slots.stratagem4!;
    const airstrikeAlt = gasSlot.alternatives.find((a) => a.id === 'eagle-airstrike');
    if (airstrikeAlt) {
      assert.ok(
        airstrikeAlt.score < eagle500SoloScore - 0.9,
        `Expected 2nd Eagle alternative score (${airstrikeAlt.score}) to reflect penalty below standalone (${eagle500SoloScore})`
      );
    }
  });

  it('scores all 6 ship module branches accurately and caps ship module notes at 4', () => {
    const baseProfile: UserProfile = {
      ...createCleanProfile('ShipTest'),
      unlockAll: false,
      unlockedStratagems: STRATAGEMS.map((s) => s.id),
      shipModuleTiers: {
        patriotic: 0,
        orbital: 0,
        hangar: 0,
        bridge: 0,
        engineering: 0,
        robotics: 0,
      },
    };
    const withTiers = (
      patch: Partial<UserProfile['shipModuleTiers']>
    ): UserProfile => ({
      ...baseProfile,
      shipModuleTiers: { ...baseProfile.shipModuleTiers, ...patch },
    });
    const scoreWith = (
      id: string,
      profile: UserProfile,
      req: Partial<LoadoutRequest> = {}
    ) =>
      solveLoadout(
        {
          faction: 'terminids',
          missionType: 'standard',
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          ...req,
          overrides: {
            primary: 'ar-23-liberator',
            secondary: 'p-2-peacemaker',
            grenade: 'g-12-high-explosive',
            armor: 'b-01-tactical',
            ...req.overrides,
            stratagem1: id,
            stratagem2: 'eagle-500kg-bomb',
            stratagem3: 'orbital-gatling-barrage',
            stratagem4: 'a-mg-43-machine-gun-sentry',
          },
        },
        profile
      ).slots.stratagem1?.score ?? 0;

    // 1. Orbital T0 vs T3/T4
    const orbT0 = withTiers({ orbital: 0 });
    const orbT2 = withTiers({ orbital: 2 });
    const orbT4 = withTiers({ orbital: 4 });
    for (const barrage of [
      'orbital-380mm-he-barrage',
      'orbital-120mm-he-barrage',
      'orbital-walking-barrage',
    ]) {
      assert.ok(
        scoreWith(barrage, orbT4) - scoreWith(barrage, orbT0) >= 3.0,
        `Expected Orbital T4 to strongly boost ${barrage} over T0`
      );
      assert.ok(
        scoreWith(barrage, orbT2) - scoreWith(barrage, orbT0) >= 2.8,
        `Expected Orbital T2 to lift penalty and boost ${barrage} over T0`
      );
    }
    // Fast/precise orbitals are NOT penalized at Orbital T0 (gap to T2 is 0 for OPS/Gas)
    assert.equal(
      scoreWith('orbital-precision-strike', orbT0),
      scoreWith('orbital-precision-strike', orbT2)
    );
    assert.equal(
      scoreWith('orbital-gas-strike', orbT0),
      scoreWith('orbital-gas-strike', orbT2)
    );
    // 120mm > 380mm on standard missions across all 3 factions when Orbital >= T3
    for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
      const s120 = scoreWith('orbital-120mm-he-barrage', orbT4, {
        faction,
        missionType: 'standard',
      });
      const s380 = scoreWith('orbital-380mm-he-barrage', orbT4, {
        faction,
        missionType: 'standard',
      });
      assert.ok(
        s120 > s380,
        `Expected 120mm (${s120}) > 380mm (${s380}) on ${faction}/standard with Orbital T4`
      );
    }

    // 2. Bridge T4 (Enhanced Combustion) capped at +1.0 (+0.7 for Flame Sentry)
    const bridgeT0 = withTiers({ bridge: 0 });
    const bridgeT4 = withTiers({ bridge: 4 });
    for (const fireId of [
      'eagle-napalm-airstrike',
      'orbital-napalm-barrage',
      'flam-40-flamethrower',
      'a-flam-40-flame-sentry',
      'ax-flam-75-guard-dog-hot-dog',
      'md-i4-incendiary-mines',
    ]) {
      const diff =
        Math.round((scoreWith(fireId, bridgeT4) - scoreWith(fireId, bridgeT0)) * 10) /
        10;
      const expected = fireId === 'a-flam-40-flame-sentry' ? 0.7 : 1.0;
      assert.equal(
        diff,
        expected,
        `Expected Bridge T4 fire bonus of ${expected} for ${fireId}, got ${diff}`
      );
    }

    // 3. Patriotic Admin < T4 vs >= T4 (Superior Packing Methodology)
    const adminT3 = withTiers({ patriotic: 3 });
    const adminT4 = withTiers({ patriotic: 4 });
    for (const hungryId of [
      'faf-14-spear',
      'gr-8-recoilless-rifle',
      'mg-206-heavy-machine-gun',
      'gl-21-grenade-launcher',
    ]) {
      const diff =
        Math.round((scoreWith(hungryId, adminT4) - scoreWith(hungryId, adminT3)) * 10) /
        10;
      assert.equal(diff, 2.0, `Expected Admin T4 delta of +2.0 for ${hungryId}, got ${diff}`);
    }
    for (const autoId of [
      'las-99-quasar-cannon',
      'las-98-laser-cannon',
      'eat-17-expendable-anti-tank',
    ]) {
      const diff =
        Math.round((scoreWith(autoId, adminT3) - scoreWith(autoId, adminT4)) * 10) /
        10;
      assert.equal(diff, 0.6, `Expected Admin < T4 autonomous bonus +0.6 for ${autoId}, got ${diff}`);
    }

    // 4. Engineering T3 (Rapid Launch) & T4 (Circuit Expansion)
    const engT2 = withTiers({ engineering: 2 });
    const engT3 = withTiers({ engineering: 3 });
    const engT4 = withTiers({ engineering: 4 });
    assert.ok(
      scoreWith('e-mg-101-hmg-emplacement', engT3) -
        scoreWith('e-mg-101-hmg-emplacement', engT2) >=
        0.5
    );
    for (const arcId of [
      'arc-3-arc-thrower',
      'a-arc-3-tesla-tower',
      'ax-arc-3-guard-dog-k-9',
    ]) {
      const diff =
        Math.round((scoreWith(arcId, engT4) - scoreWith(arcId, engT3)) * 10) / 10;
      assert.equal(diff, 1.2, `Expected Engineering T4 arc bonus +1.2 for ${arcId}, got ${diff}`);
    }

    // 5. Robotics T3/T4 combat sentries & T5 mortar targeting
    const robT2 = withTiers({ robotics: 2 });
    const robT4 = withTiers({ robotics: 4 });
    const robT5 = withTiers({ robotics: 5 });
    const acAutoDiff =
      Math.round(
        (scoreWith('a-ac-8-autocannon-sentry', robT4, { faction: 'automatons' }) -
          scoreWith('a-ac-8-autocannon-sentry', robT2, { faction: 'automatons' })) *
          10
      ) / 10;
    assert.ok(acAutoDiff >= 1.3, `Expected Robotics T4 boost on Automatons >= 1.3, got ${acAutoDiff}`);
    assert.equal(
      Math.round(
        (scoreWith('a-m-23-ems-mortar-sentry', robT5) -
          scoreWith('a-m-23-ems-mortar-sentry', robT4)) *
          10
      ) / 10,
      1.0
    );

    // 6. Cap ship module notes at <= 4 even when all 6 branches qualify
    const maxedRes = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          stratagem1: 'eagle-500kg-bomb',
          stratagem2: 'orbital-napalm-barrage',
          stratagem3: 'arc-3-arc-thrower',
          stratagem4: 'a-mls-4x-rocket-sentry',
        },
      },
      withTiers({
        patriotic: 5,
        orbital: 5,
        hangar: 5,
        bridge: 5,
        engineering: 5,
        robotics: 5,
      })
    );
    const shipPrefixes = [
      'Ангар T',
      'Роботехника T',
      'Роботехнический цех',
      'Orbital ',
      'Орбитальные орудия ',
      'Bridge T',
      'Мостик T',
      'Admin ',
      'Админ-центр ',
      'Engineering T',
      'Инженерный отсек T',
    ];
    const shipNotesCount = maxedRes.synergyNotesRu.filter((n) =>
      shipPrefixes.some((p) => n.startsWith(p))
    ).length;
    assert.ok(
      shipNotesCount <= 4,
      `Expected <= 4 ship module notes, got ${shipNotesCount}: ${maxedRes.synergyNotesRu.join(' | ')}`
    );
  });

  it('allows non-AT primary support + expendable AT pairs and rejects redundant AT or double-primary pairs', () => {
    const sandbox = createSandboxPreset();
    const checkPair = (a: string, b: string) =>
      solveLoadout(
        {
          faction: 'terminids',
          missionType: 'standard',
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            stratagem1: a,
            stratagem2: b,
            stratagem3: 'eagle-airstrike',
            stratagem4: 'orbital-gas-strike',
          },
        },
        sandbox
      ).warningsRu.some((w) => w.includes('жёстких ограничений'));

    // Allowed pairs
    for (const [a, b] of [
      ['mg-43-machine-gun', 'eat-17-expendable-anti-tank'],
      ['gl-21-grenade-launcher', 'eat-17-expendable-anti-tank'],
      ['m-105-stalwart', 'mls-4x-commando'],
      ['rs-422-railgun', 'eat-411-leveller'],
    ]) {
      assert.equal(checkPair(a, b), false, `Expected allowed pair: ${a} + ${b}`);
    }

    // Forbidden pairs
    for (const [a, b] of [
      ['las-99-quasar-cannon', 'eat-17-expendable-anti-tank'],
      ['gr-8-recoilless-rifle', 'mls-4x-commando'],
      ['faf-14-spear', 'eat-17-expendable-anti-tank'],
      ['mg-43-machine-gun', 'gl-21-grenade-launcher'],
      ['eat-17-expendable-anti-tank', 'mls-4x-commando'],
    ]) {
      assert.equal(checkPair(a, b), true, `Expected forbidden pair: ${a} + ${b}`);
    }
  });

  it('supports the Support playstyle and Solo / One Man Army party gap mode', () => {
    const sandbox = createSandboxPreset();

    // Support playstyle
    for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
      const res = solveLoadout(
        {
          faction,
          missionType: 'standard',
          difficulty: 'd8_d10',
          playstyle: 'support',
          partyGap: 'balanced',
          takenBoosters: [],
        },
        sandbox
      );
      assert.equal(res.slots.secondary?.id, 'p-11-stim-pistol');
      assert.ok(
        res.slots.grenade?.id === 'g-4-gas' ||
          res.slots.grenade?.id === 'g-23-stun',
        `Expected G-4 Gas or G-23 Stun for support/${faction}, got ${res.slots.grenade?.id}`
      );
      assert.ok(
        res.slots.armor?.id === 'cm-09-bonesnapper' ||
          res.slots.armor?.id === 'cm-14-physician',
        `Expected Med-Kit armor for support/${faction}, got ${res.slots.armor?.id}`
      );
      assert.ok(res.coverage.antiTank > 0, `Expected AT coverage for support/${faction}`);
      const strats = getSelectedStratagems(res).map((s) => s.id);
      assert.ok(
        strats.some((id) =>
          [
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
          ].includes(id)
        ),
        `Expected at least 1 accessible AT stratagem for support/${faction}, got ${strats.join(', ')}`
      );
    }

    // Solo / One Man Army mode
    const lowAdminSandbox: UserProfile = {
      ...sandbox,
      unlockAll: false,
      unlockedStratagems: STRATAGEMS.map((s) => s.id),
      shipModuleTiers: { ...sandbox.shipModuleTiers, patriotic: 2 },
    };
    const scoreGap = (
      id: string,
      partyGap: 'balanced' | 'solo_oma',
      profile: UserProfile = sandbox
    ) =>
      solveLoadout(
        {
          faction: 'terminids',
          missionType: 'standard',
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap,
          takenBoosters: [],
          overrides: {
            primary: 'ar-23-liberator',
            secondary: 'p-2-peacemaker',
            grenade: 'g-12-high-explosive',
            armor: 'b-01-tactical',
            stratagem1: id,
          },
        },
        profile
      ).slots.stratagem1?.score ?? 0;

    for (const autoId of [
      'las-99-quasar-cannon',
      'las-98-laser-cannon',
      'lift-850-jump-pack',
      'lift-182-warp-pack',
      'a-mg-43-machine-gun-sentry',
    ]) {
      assert.ok(
        scoreGap(autoId, 'solo_oma') > scoreGap(autoId, 'balanced') + 1.0,
        `Expected solo_oma to boost ${autoId}`
      );
    }
    for (const teamId of [
      'td-220-bastion-mk-xvi',
      'm-102-fast-recon-vehicle',
      'm-103-supply-frv',
    ]) {
      assert.ok(
        scoreGap(teamId, 'solo_oma') < scoreGap(teamId, 'balanced') - 2.5,
        `Expected solo_oma to penalize team-dependent ${teamId}`
      );
    }
    assert.ok(
      scoreGap('faf-14-spear', 'solo_oma', lowAdminSandbox) <
        scoreGap('faf-14-spear', 'balanced', lowAdminSandbox) - 2.0,
      'Expected solo_oma to heavily penalize Spear without Admin T4'
    );
  });

  it('activates new synergies: Supply Pack, Gas+Vitality, True Grit, and Shield+One-Handed Secondary', () => {
    const sandbox = createSandboxPreset();
    const base: LoadoutRequest = {
      faction: 'terminids',
      missionType: 'standard',
      difficulty: 'd8_d10',
      playstyle: 'solo_carry',
      partyGap: 'balanced',
      takenBoosters: [],
    };
    const scoreStrat = (id: string, overrides: LoadoutRequest['overrides']) =>
      solveLoadout(
        { ...base, overrides: { ...overrides, stratagem1: id } },
        sandbox
      ).slots.stratagem1?.score ?? 0;

    // Supply Pack + Ultimatum / Thermite
    const plainPack = scoreStrat('b-1-supply-pack', {
      primary: 'ar-23-liberator',
      secondary: 'p-2-peacemaker',
      grenade: 'g-12-high-explosive',
    });
    const comboPack = scoreStrat('b-1-supply-pack', {
      primary: 'ar-23-liberator',
      secondary: 'gp-20-ultimatum',
      grenade: 'g-123-thermite',
    });
    assert.ok(comboPack > plainPack + 1.8, `Expected Supply Pack boost for Ultimatum+Thermite (${plainPack} -> ${comboPack})`);

    const packRes = solveLoadout(
      {
        ...base,
        overrides: {
          primary: 'ar-23-liberator',
          secondary: 'gp-20-ultimatum',
          grenade: 'g-123-thermite',
          stratagem1: 'b-1-supply-pack',
          stratagem2: 'mg-206-heavy-machine-gun',
        },
      },
      sandbox,
      'en-ru'
    );
    assert.ok(
      packRes.synergyNotesRu.some(
        (n) =>
          n.includes('B-1 Supply Pack') &&
          n.includes('MG-206 Heavy Machine Gun') &&
          n.includes('GP-20 Ultimatum') &&
          n.includes('G-123 Thermite')
      ),
      `Expected merged Supply Pack synergy note, got: ${packRes.synergyNotesRu.join(' | ')}`
    );

    // Advanced Filtration + Vitality Enhancement + Orbital Gas Strike
    const gasNoVit = solveLoadout(
      {
        ...base,
        overrides: {
          armor: 'af-02-haz-master',
          booster: 'booster-stamina-enhancement',
          stratagem1: 'orbital-gas-strike',
        },
      },
      sandbox
    ).slots.stratagem1?.score ?? 0;
    const gasWithVitRes = solveLoadout(
      {
        ...base,
        overrides: {
          armor: 'af-02-haz-master',
          booster: 'booster-vitality-enhancement',
          stratagem1: 'orbital-gas-strike',
        },
      },
      sandbox,
      'en-ru'
    );
    assert.ok((gasWithVitRes.slots.stratagem1?.score ?? 0) > gasNoVit + 1.0);
    assert.ok(
      gasWithVitRes.synergyNotesRu.some(
        (n) => n.includes('Advanced Filtration') && n.includes('Vitality Enhancement')
      )
    );

    // True Grit + heavy support weapon
    const normalHmg = scoreStrat('mg-206-heavy-machine-gun', { armor: 'b-01-tactical' });
    const trueGritHmg = scoreStrat('mg-206-heavy-machine-gun', { armor: 'tg-8-sharpshooter' });
    assert.ok(trueGritHmg > normalHmg + 1.5);
    const tgRes = solveLoadout(
      {
        ...base,
        overrides: { armor: 'tg-8-sharpshooter', stratagem1: 'mg-206-heavy-machine-gun' },
      },
      sandbox,
      'en-ru'
    );
    assert.ok(tgRes.synergyNotesRu.some((n) => n.includes('True Grit')));

    // Shield + strong one-handed secondary (Talon / Senator)
    const autoBase: LoadoutRequest = {
      ...base,
      faction: 'automatons',
      overrides: {
        primary: 'r-63cs-diligence-counter-sniper',
        secondary: 'gp-31-grenade-pistol',
        armor: 'b-01-tactical',
        stratagem1: 'sh-20-ballistic-shield-backpack',
      },
    };
    const shieldGp31 = solveLoadout(autoBase, sandbox).slots.stratagem1?.score ?? 0;
    const shieldTalonRes = solveLoadout(
      {
        ...autoBase,
        overrides: { ...autoBase.overrides, secondary: 'las-58-talon' },
      },
      sandbox,
      'en-ru'
    );
    assert.ok((shieldTalonRes.slots.stratagem1?.score ?? 0) > shieldGp31 + 1.0);
    assert.ok(
      shieldTalonRes.synergyNotesRu.some(
        (n) => n.includes('LAS-58 Talon') && n.includes('SH-20 Ballistic Shield')
      )
    );
  });

  it('prevents duplicate backpack upgrade hints across stratagem slots', () => {
    const sandbox = createSandboxPreset();
    const profile: UserProfile = {
      ...sandbox,
      unlockAll: false,
      unlockedStratagems: STRATAGEMS.filter(
        (s) => s.id !== 'lift-182-warp-pack'
      ).map((s) => s.id),
      shipModuleTiers: { ...sandbox.shipModuleTiers },
    };
    const res = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'blitz',
        difficulty: 'd8_d10',
        playstyle: 'speedrun_stealth',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          stratagem3: 'eagle-airstrike',
          stratagem4: 'lift-850-jump-pack',
        },
      },
      profile
    );

    // Jump Pack is already in slot 4, so Warp Pack MUST NOT appear as upgradeHint in slots 1–3
    for (const key of ['stratagem1', 'stratagem2', 'stratagem3'] as const) {
      assert.notEqual(
        res.slots[key]?.upgradeHint?.name.nameEn,
        'LIFT-182 Warp Pack',
        `Warp Pack must not be suggested on ${key} when Jump Pack is in slot 4`
      );
    }

    // No duplicate upgrade hint across all 4 stratagem slots
    const hints = (['stratagem1', 'stratagem2', 'stratagem3', 'stratagem4'] as const)
      .map((k) => res.slots[k]?.upgradeHint?.name.nameEn)
      .filter((x): x is string => Boolean(x));
    assert.equal(hints.length, new Set(hints).size);
  });

  it('calibrates 2026 meta priorities (Commando, Strafing Run, Gas Airstrike, Gatling Barrage, Napalm)', () => {
    const sandbox = createSandboxPreset();
    const score = (
      id: string,
      faction: 'terminids' | 'automatons' | 'illuminate',
      missionType: 'standard' | 'blitz',
      difficulty: 'd8_d10' = 'd8_d10'
    ) =>
      solveLoadout(
        {
          faction,
          missionType,
          difficulty,
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            primary: 'ar-23-liberator',
            secondary: 'p-2-peacemaker',
            grenade: 'g-12-high-explosive',
            armor: 'b-01-tactical',
            stratagem1: id,
          },
        },
        sandbox
      ).slots.stratagem1?.score ?? 0;

    // MLS-4X Commando shines on Blitz; on Standard 40m Quasar/RR stay ahead on Automatons while Commando remains competitive
    for (const faction of ['terminids', 'automatons'] as const) {
      for (const missionType of ['standard', 'blitz'] as const) {
        const commando = score('mls-4x-commando', faction, missionType);
        const eat = score('eat-17-expendable-anti-tank', faction, missionType);
        const quasar = score('las-99-quasar-cannon', faction, missionType);
        if (missionType === 'blitz') {
          assert.ok(
            eat - commando <= 1.2 && quasar - commando <= 1.2,
            `Expected Commando (${commando}) close to EAT-17 (${eat}) and Quasar (${quasar}) on ${faction}/${missionType}`
          );
        } else {
          assert.ok(
            quasar - commando <= 2.3,
            `Expected Commando (${commando}) competitive with Quasar (${quasar}) on ${faction}/${missionType}`
          );
          if (faction === 'automatons') {
            assert.ok(
              quasar > commando,
              `Expected Quasar (${quasar}) to outscore Commando (${commando}) on automatons/standard`
            );
          }
        }
      }
    }

    // Top-tier universal Eagle Strafing Run, Gas Airstrike, Gatling Barrage, Napalm Airstrike
    assert.ok(score('eagle-strafing-run', 'illuminate', 'standard') >= 12.0);
    assert.ok(score('eagle-gas-airstrike', 'terminids', 'standard') >= 11.0);
    assert.ok(score('orbital-gatling-barrage', 'illuminate', 'standard') >= 11.0);
    assert.ok(score('eagle-napalm-airstrike', 'terminids', 'standard') >= 12.0);
  });

  it('fixes the 5 matrix audit skews (fire stacking, Support identity, Tank+AT, Blitz Speedrun pack, Solo OMA diff)', () => {
    const getWbItems = (wbId: string) =>
      WARBOND_BY_ID[wbId].pages.flatMap((p) => p.items.map((i) => i.id));
    const lvl25: UserProfile = {
      ...createCleanProfile('LVL25'),
      resources: {
        level: 25,
        requisition: 30000,
        medals: 200,
        superCredits: 500,
        commonSamples: 150,
        rareSamples: 80,
        superSamples: 10,
      },
      ownedWarbonds: [
        'helldivers-mobilize',
        'democratic-detonation',
        'cutting-edge',
        'servants-of-freedom',
      ],
      unlockedWarbondItems: [
        ...getWbItems('helldivers-mobilize'),
        ...getWbItems('democratic-detonation'),
        ...getWbItems('cutting-edge'),
        ...getWbItems('servants-of-freedom'),
      ],
      unlockedStratagems: [
        ...STRATAGEMS.filter((s) => !s.warbondId && s.levelRequired <= 25).map(
          (s) => s.id
        ),
        'b-100-portable-hellbomb',
      ],
      shipModuleTiers: {
        patriotic: 3,
        orbital: 2,
        hangar: 3,
        bridge: 2,
        engineering: 2,
        robotics: 1,
      },
    };
    const lvl50 = createSandboxPreset();

    const scoreOf = (
      profile: UserProfile,
      req: Omit<LoadoutRequest, 'takenBoosters'>,
      id: string
    ) =>
      solveLoadout(
        { ...req, takenBoosters: [], overrides: { ...req.overrides, stratagem1: id } },
        profile
      ).slots.stratagem1?.score ?? 0;

    // 1. Illuminate Standard 40m: no Flamethrower + Flame Sentry stack, no B-100 Portable Hellbomb
    const illumStdReq: Omit<LoadoutRequest, 'takenBoosters'> = {
      faction: 'illuminate',
      missionType: 'standard',
      difficulty: 'd8_d10',
      playstyle: 'solo_carry',
      partyGap: 'balanced',
    };
    const illumStdRes = solveLoadout({ ...illumStdReq, takenBoosters: [] }, lvl50);
    const illumStdIds = getSelectedStratagems(illumStdRes).map((s) => s.id);
    assert.ok(
      !illumStdIds.includes('flam-40-flamethrower'),
      `Did not expect FLAM-40 on LVL50 Illuminate Standard, got ${illumStdIds.join(', ')}`
    );
    assert.ok(
      !illumStdIds.includes('a-flam-40-flame-sentry'),
      `Did not expect Flame Sentry on LVL50 Illuminate Standard, got ${illumStdIds.join(', ')}`
    );
    assert.ok(
      !illumStdIds.includes('b-100-portable-hellbomb'),
      `Did not expect B-100 Portable Hellbomb on LVL50 Illuminate Standard, got ${illumStdIds.join(', ')}`
    );

    const flamSentryIllum = scoreOf(lvl50, illumStdReq, 'a-flam-40-flame-sentry');
    const flamThrowerIllum = scoreOf(lvl50, illumStdReq, 'flam-40-flamethrower');
    for (const betterId of [
      'ac-8-autocannon',
      'sta-x3-wasp-launcher',
      'mg-43-machine-gun',
      'm-105-stalwart',
      'las-98-laser-cannon',
      'a-g-16-gatling-sentry',
      'a-mg-43-machine-gun-sentry',
      'a-mls-4x-rocket-sentry',
    ]) {
      const betterScore = scoreOf(lvl50, illumStdReq, betterId);
      assert.ok(
        betterScore > flamSentryIllum && betterScore > flamThrowerIllum,
        `Expected ${betterId} (${betterScore}) > Flame Sentry (${flamSentryIllum}) & Flamethrower (${flamThrowerIllum}) on Illuminate`
      );
    }

    const hellbombIllum = scoreOf(lvl50, illumStdReq, 'b-100-portable-hellbomb');
    for (const strikeId of [
      'orbital-gas-strike',
      'eagle-strafing-run',
      'eagle-500kg-bomb',
      'orbital-gatling-barrage',
      'orbital-laser',
    ]) {
      const strikeScore = scoreOf(lvl50, illumStdReq, strikeId);
      assert.ok(
        strikeScore > hellbombIllum,
        `Expected ${strikeId} (${strikeScore}) > B-100 (${hellbombIllum}) on Illuminate Standard`
      );
    }

    // 1b. Terminids Eradicate 15m: Flame Sentry does not outscore Gatling/Rocket/AC sentries
    const termEradSoloReq: Omit<LoadoutRequest, 'takenBoosters'> = {
      faction: 'terminids',
      missionType: 'eradicate',
      difficulty: 'd8_d10',
      playstyle: 'solo_carry',
      partyGap: 'balanced',
    };
    const flameEradSolo = scoreOf(lvl50, termEradSoloReq, 'a-flam-40-flame-sentry');
    for (const sentryId of [
      'a-g-16-gatling-sentry',
      'a-mls-4x-rocket-sentry',
      'a-ac-8-autocannon-sentry',
    ]) {
      assert.ok(
        scoreOf(lvl50, termEradSoloReq, sentryId) > flameEradSolo,
        `Expected ${sentryId} > Flame Sentry on Terminids Eradicate Solo Carry`
      );
    }
    const termEradHordeReq: Omit<LoadoutRequest, 'takenBoosters'> = {
      faction: 'terminids',
      missionType: 'eradicate',
      difficulty: 'd8_d10',
      playstyle: 'max_dps',
      partyGap: 'horde_clear',
    };
    assert.ok(
      scoreOf(lvl50, termEradHordeReq, 'a-g-16-gatling-sentry') >
        scoreOf(lvl50, termEradHordeReq, 'a-flam-40-flame-sentry')
    );

    // 2. Support playstyle: no teamkill barrages, >= 1 team utility stratagem, no double gas
    const teamkillIds = [
      'orbital-napalm-barrage',
      'orbital-380mm-he-barrage',
      'eagle-cluster-bomb',
      'rl-77-airburst-rocket-launcher',
    ];
    for (const [profileName, profile] of [
      ['LVL25', lvl25],
      ['LVL50', lvl50],
    ] as const) {
      for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
        for (const missionType of ['standard', 'defense'] as const) {
          const res = solveLoadout(
            {
              faction,
              missionType,
              difficulty: 'd8_d10',
              playstyle: 'support',
              partyGap: 'balanced',
              takenBoosters: [],
            },
            profile
          );
          const ids = getSelectedStratagems(res).map((s) => s.id);
          for (const tk of teamkillIds) {
            assert.ok(
              !ids.includes(tk),
              `Did not expect teamkill stratagem ${tk} in Support (${profileName}/${faction}/${missionType}): ${ids.join(', ')}`
            );
          }
          const allowedUtility = [
            'b-1-supply-pack',
            'fx-12-shield-generator-relay',
            'a-m-23-ems-mortar-sentry',
            ...(missionType === 'standard' ? ['m-103-supply-frv'] : []),
          ];
          assert.ok(
            ids.some((id) => allowedUtility.includes(id)),
            `Expected >= 1 team utility stratagem in Support (${profileName}/${faction}/${missionType}), got ${ids.join(', ')}`
          );
          assert.ok(
            !(
              ids.includes('orbital-gas-strike') &&
              ids.includes('eagle-gas-airstrike')
            ),
            `Did not expect double gas cloud in Support (${profileName}/${faction}/${missionType}): ${ids.join(', ')}`
          );
        }
      }
    }

    // Verify double-gas penalty (-2.0) when forced together
    const doubleGasRes = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'support',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          stratagem1: 'orbital-gas-strike',
          stratagem2: 'eagle-gas-airstrike',
          stratagem3: 'b-1-supply-pack',
          stratagem4: 'eat-17-expendable-anti-tank',
        },
      },
      lvl50
    );
    const singleGasRes = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'support',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          stratagem1: 'orbital-gas-strike',
          stratagem2: 'eagle-strafing-run',
          stratagem3: 'b-1-supply-pack',
          stratagem4: 'eat-17-expendable-anti-tank',
        },
      },
      lvl50
    );
    assert.equal(
      Math.round(
        ((singleGasRes.slots.stratagem1?.score ?? 0) -
          (doubleGasRes.slots.stratagem1?.score ?? 0)) *
          10
      ) / 10,
      2.0
    );

    // 3. Tank + Anti-Tank on Automatons Standard 40m: defensive tool + pure heavy AT outscoring AMR/AC-8
    const tankDefTools = [
      'sh-32-shield-generator-pack',
      'fx-12-shield-generator-relay',
      'exo-49-emancipator-exosuit',
      'td-220-bastion-mk-xvi',
    ];
    const pureHeavyAt = [
      'gr-8-recoilless-rifle',
      'las-99-quasar-cannon',
      'faf-14-spear',
      'eat-17-expendable-anti-tank',
      'mls-4x-commando',
      'eat-411-leveller',
      'ms-11-solo-silo',
    ];
    for (const [profileName, profile] of [
      ['LVL25', lvl25],
      ['LVL50', lvl50],
    ] as const) {
      const req: Omit<LoadoutRequest, 'takenBoosters'> = {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'tank_survival',
        partyGap: 'anti_tank',
      };
      const res = solveLoadout({ ...req, takenBoosters: [] }, profile);
      const ids = getSelectedStratagems(res).map((s) => s.id);
      assert.ok(
        ids.some((id) => tankDefTools.includes(id)),
        `Expected defensive/tank tool on ${profileName} Auto Tank+AT, got ${ids.join(', ')}`
      );
      assert.ok(
        ids.some((id) => pureHeavyAt.includes(id)),
        `Expected pure heavy AT on ${profileName} Auto Tank+AT, got ${ids.join(', ')}`
      );
      if (profileName === 'LVL50') {
        const gr8 = scoreOf(profile, req, 'gr-8-recoilless-rifle');
        const quasar = scoreOf(profile, req, 'las-99-quasar-cannon');
        const amr = scoreOf(profile, req, 'apw-1-anti-materiel-rifle');
        const ac8 = scoreOf(profile, req, 'ac-8-autocannon');
        assert.ok(
          gr8 > ac8 && gr8 > amr && quasar > ac8 && quasar > amr,
          `Expected GR-8 (${gr8}) & Quasar (${quasar}) > AC-8 (${ac8}) & AMR (${amr}) in Auto Tank+AT`
        );
      }
    }

    // 4. Blitz 12m + Speedrun includes mobility backpack across all factions (LVL25 & LVL50)
    for (const [profileName, profile] of [
      ['LVL25', lvl25],
      ['LVL50', lvl50],
    ] as const) {
      for (const faction of ['automatons', 'terminids', 'illuminate'] as const) {
        const res = solveLoadout(
          {
            faction,
            missionType: 'blitz',
            difficulty: 'd8_d10',
            playstyle: 'speedrun_stealth',
            partyGap: 'balanced',
            takenBoosters: [],
          },
          profile
        );
        const ids = getSelectedStratagems(res).map((s) => s.id);
        assert.ok(
          ids.includes('lift-182-warp-pack') || ids.includes('lift-850-jump-pack'),
          `Expected Jump/Warp Pack on ${profileName} ${faction} Blitz Speedrun, got ${ids.join(', ')}`
        );
      }
    }

    // Jump Pack is picked over AC-8 Autocannon on Automatons Blitz Speedrun when Warp Pack is locked
    const noWarpProfile: UserProfile = {
      ...lvl50,
      unlockAll: false,
      unlockedWarbondItems: lvl50.unlockedWarbondItems.filter(
        (id) => id !== 'wb-cg-warp-pack'
      ),
      unlockedStratagems: STRATAGEMS.filter(
        (s) => s.id !== 'lift-182-warp-pack'
      ).map((s) => s.id),
    };
    const autoNoWarpRes = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'blitz',
        difficulty: 'd8_d10',
        playstyle: 'speedrun_stealth',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      noWarpProfile
    );
    const autoNoWarpIds = getSelectedStratagems(autoNoWarpRes).map((s) => s.id);
    assert.ok(
      autoNoWarpIds.includes('lift-850-jump-pack') &&
        !autoNoWarpIds.includes('ac-8-autocannon'),
      `Expected Jump Pack instead of AC-8 on Automatons Blitz Speedrun (no Warp Pack), got ${autoNoWarpIds.join(', ')}`
    );

    // Hover Pack fallback when Jump/Warp Pack are locked (Terminids Blitz Speedrun)
    const hoverOnlyProfile: UserProfile = {
      ...lvl50,
      unlockAll: false,
      unlockedWarbondItems: lvl50.unlockedWarbondItems.filter(
        (id) => id !== 'wb-cg-warp-pack'
      ),
      unlockedStratagems: STRATAGEMS.filter(
        (s) => s.id !== 'lift-850-jump-pack' && s.id !== 'lift-182-warp-pack'
      ).map((s) => s.id),
    };
    const hoverRes = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'blitz',
        difficulty: 'd8_d10',
        playstyle: 'speedrun_stealth',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      hoverOnlyProfile
    );
    assert.ok(
      getSelectedStratagems(hoverRes).some((s) => s.id === 'lift-860-hover-pack'),
      'Expected Hover Pack on Terminids Blitz Speedrun when Jump/Warp Pack are locked'
    );

    // 5. Balanced vs Solo / One Man Army produce distinct stratagem loadouts on LVL25 & LVL50
    for (const [profileName, profile] of [
      ['LVL25', lvl25],
      ['LVL50', lvl50],
    ] as const) {
      for (const faction of ['terminids', 'automatons', 'illuminate'] as const) {
        const balIds = getSelectedStratagems(
          solveLoadout(
            {
              faction,
              missionType: 'standard',
              difficulty: 'd8_d10',
              playstyle: 'solo_carry',
              partyGap: 'balanced',
              takenBoosters: [],
            },
            profile
          )
        )
          .map((s) => s.id)
          .sort();
        const omaIds = getSelectedStratagems(
          solveLoadout(
            {
              faction,
              missionType: 'standard',
              difficulty: 'd8_d10',
              playstyle: 'solo_carry',
              partyGap: 'solo_oma',
              takenBoosters: [],
            },
            profile
          )
        )
          .map((s) => s.id)
          .sort();
        assert.notDeepEqual(
          omaIds,
          balIds,
          `Expected Solo OMA to differ from Balanced on ${profileName}/${faction}: ${balIds.join(', ')}`
        );
      }
    }

    // Verify FLAM-40 Flamethrower penalty on Solo/OMA D8-D10
    const flamBal = scoreOf(
      lvl50,
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        overrides: { primary: 'ar-23-liberator', armor: 'b-01-tactical' },
      },
      'flam-40-flamethrower'
    );
    const flamOma = scoreOf(
      lvl50,
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'solo_oma',
        overrides: { primary: 'ar-23-liberator', armor: 'b-01-tactical' },
      },
      'flam-40-flamethrower'
    );
    assert.ok(
      flamOma < flamBal - 1.5,
      `Expected FLAM-40 penalized on Solo/OMA D8-D10 (${flamBal} -> ${flamOma})`
    );
  });

  it('anchors TD-220 Bastion MK XVI with valid invariants, no emplacements, and tank-crew gear', () => {
    const sandbox = createSandboxPreset();
    const autonomousPrimaries = new Set([
      'las-17-double-edge-sickle',
      'las-16-sickle',
      'las-5-scythe',
      'las-16-trident',
      'arc-12-blitzer',
      'las-22-shear',
      'ce-96-lasgun',
    ]);
    const tankSecondaries = new Set([
      'las-58-talon',
      'las-7-dagger',
      'gp-20-ultimatum',
      'p-34-breacher',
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
          anchorStratagemId: 'td-220-bastion-mk-xvi',
        },
        sandbox
      );

      assert.equal(res.activeAnchorId, 'td-220-bastion-mk-xvi');
      assert.equal(res.slots.stratagem1?.id, 'td-220-bastion-mk-xvi');
      assert.equal(res.slots.stratagem1?.isAnchor, true);
      assert.equal(res.slots.stratagem2?.isAnchor, false);

      const strats = getSelectedStratagems(res);
      assert.equal(strats.length, 4);
      assert.equal(new Set(strats.map((s) => s.id)).size, 4);
      assert.ok(strats.filter((s) => s.tags.includes('backpack')).length <= 1);
      assert.ok(strats.filter((s) => s.tags.includes('exosuit')).length <= 1);
      assert.ok(strats.filter((s) => s.tags.includes('emplacement')).length === 0);
      assert.ok(strats.filter((s) => s.tags.includes('eagle')).length <= 2);
      assertValidSupportInvariant(strats, `bastion-anchor/${faction}`);

      // Tank-crew equipment preference: autonomous primary or tank-crew secondary
      assert.ok(
        (res.slots.primary && autonomousPrimaries.has(res.slots.primary.id)) ||
          (res.slots.secondary && tankSecondaries.has(res.slots.secondary.id)),
        `Expected tank-crew gear on ${faction}, got primary=${res.slots.primary?.id}, secondary=${res.slots.secondary?.id}`
      );
      assert.ok(
        !res.warningsRu.some((w) => w.includes('жёстких ограничений')),
        `Unexpected constraint warning on ${faction}: ${res.warningsRu.join('; ')}`
      );
      assert.ok(
        res.synergyNotesRu.some((n) => n.includes('TD-220 Bastion MK XVI')),
        `Expected anchor note for Bastion on ${faction}`
      );
    }
  });

  it('anchors SH-20 Ballistic Shield Backpack with one-handed weapon and backpack-free support', () => {
    const sandbox = createSandboxPreset();
    const oneHandedPrimaries = new Set([
      'smg-37-defender',
      'cb-9-exploding-crossbow',
      'smg-72-pummeler',
      'mp-98-knight',
      'm7s-smg',
      'sta-11-smg',
      'smg-flam-34-stoker',
      'smg-203-gallant',
    ]);
    const strongOneHandedSecondaries = new Set([
      'las-58-talon',
      'p-4-senator',
      'p-113-verdict',
      'p-19-redeemer',
      'p-69-veto',
      'p-40k-bolt-pistol',
    ]);

    const res = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        anchorStratagemId: 'sh-20-ballistic-shield-backpack',
      },
      sandbox
    );

    assert.equal(res.activeAnchorId, 'sh-20-ballistic-shield-backpack');
    assert.equal(res.slots.stratagem1?.id, 'sh-20-ballistic-shield-backpack');
    assert.equal(res.slots.stratagem1?.isAnchor, true);

    const strats = getSelectedStratagems(res);
    assert.equal(strats.filter((s) => s.tags.includes('backpack')).length, 1);
    assertValidSupportInvariant(strats, 'shield-anchor');

    const hasOneHanded =
      (res.slots.primary && oneHandedPrimaries.has(res.slots.primary.id)) ||
      (res.slots.secondary &&
        strongOneHandedSecondaries.has(res.slots.secondary.id));
    assert.ok(
      hasOneHanded,
      `Expected one-handed primary or strong secondary with Ballistic Shield, got primary=${res.slots.primary?.id}, secondary=${res.slots.secondary?.id}`
    );

    // Even when primary is forced to two-handed, secondary picks a strong one-handed weapon
    const resTwoHanded = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { primary: 'ar-23-liberator' },
        anchorStratagemId: 'sh-20-ballistic-shield-backpack',
      },
      sandbox
    );
    assert.equal(resTwoHanded.slots.primary?.id, 'ar-23-liberator');
    assert.ok(
      resTwoHanded.slots.secondary &&
        strongOneHandedSecondaries.has(resTwoHanded.slots.secondary.id),
      `Expected strong one-handed secondary when primary is two-handed, got ${resTwoHanded.slots.secondary?.id}`
    );
    assert.equal(
      getSelectedStratagems(resTwoHanded).filter((s) => s.tags.includes('backpack'))
        .length,
      1
    );
  });

  it('anchors GL-21 Grenade Launcher and pulls in B-1 Supply Pack when backpack slot is free', () => {
    const sandbox = createSandboxPreset();
    for (const missionType of ['standard', 'defense'] as const) {
      const res = solveLoadout(
        {
          faction: 'terminids',
          missionType,
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          anchorStratagemId: 'gl-21-grenade-launcher',
        },
        sandbox
      );

      assert.equal(res.activeAnchorId, 'gl-21-grenade-launcher');
      assert.equal(res.slots.stratagem1?.id, 'gl-21-grenade-launcher');
      assert.equal(res.slots.stratagem1?.isAnchor, true);

      const strats = getSelectedStratagems(res);
      assertValidSupportInvariant(strats, `gl21-anchor/${missionType}`);
      assert.ok(
        strats.filter((s) => s.tags.includes('backpack')).length <= 1,
        'Expected backpacks <= 1'
      );
      assert.ok(
        strats.some((s) => s.id === 'b-1-supply-pack'),
        `Expected B-1 Supply Pack paired with GL-21 on ${missionType}, got ${strats.map((s) => s.id).join(', ')}`
      );
    }
  });

  it('rotates off-meta builds via solveFreshLoadout / pickOffMetaAnchor without repeating immediately and handles low-level fallback', () => {
    const sandbox = createSandboxPreset();
    const baseReq: LoadoutRequest = {
      faction: 'illuminate',
      missionType: 'blitz',
      difficulty: 'd8_d10',
      playstyle: 'solo_carry',
      partyGap: 'balanced',
      takenBoosters: [],
    };
    const baseline = solveLoadout(baseReq, sandbox);
    const baselineIds = getSelectedStratagems(baseline)
      .map((s) => s.id)
      .sort();

    // Deterministic RNG sequence
    let seed = 0.27;
    const rng = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    const fresh1 = solveFreshLoadout(
      baseReq,
      sandbox,
      { currentStratagemIds: baselineIds, recentAnchorIds: [], rng },
      'en-ru'
    );
    assert.equal(fresh1.usedFallback, false);
    assert.ok(fresh1.pickedAnchorId);
    const fresh1Ids = getSelectedStratagems(fresh1.result).map((s) => s.id);
    assert.notDeepEqual([...fresh1Ids].sort(), baselineIds);
    assert.equal(fresh1.result.slots.stratagem1?.id, fresh1.pickedAnchorId);
    assert.equal(fresh1.result.slots.stratagem1?.isAnchor, true);
    assertValidSupportInvariant(
      getSelectedStratagems(fresh1.result),
      'fresh1/illuminate/blitz'
    );
    assert.ok(fresh1.result.coverage.chaff > 0);
    assert.ok(fresh1.result.coverage.medPen > 0);
    assert.ok(fresh1.result.coverage.antiTank > 0);
    assert.ok(fresh1.result.coverage.spawner > 0);

    // Must not pick unsuitable anchors on Illuminate Blitz
    for (let i = 0; i < 20; i += 1) {
      const candidate = pickOffMetaAnchor(baseReq, sandbox, {
        currentStratagemIds: baselineIds,
        recentAnchorIds: [],
        rng,
      });
      assert.ok(candidate);
      assert.notEqual(candidate, 'flam-40-flamethrower');
      assert.notEqual(candidate, 'td-220-bastion-mk-xvi');
      assert.notEqual(candidate, 'm-102-fast-recon-vehicle');
      assert.ok(!baselineIds.includes(candidate));
    }

    // Second consecutive call must not immediately repeat first anchor
    const fresh2 = solveFreshLoadout(
      baseReq,
      sandbox,
      {
        currentStratagemIds: fresh1Ids,
        recentAnchorIds: [fresh1.pickedAnchorId!],
        rng,
      },
      'en-ru'
    );
    assert.ok(fresh2.pickedAnchorId);
    assert.notEqual(fresh2.pickedAnchorId, fresh1.pickedAnchorId);

    // Low-level fallback: only 4 stratagems unlocked and all are in current build -> fallback with null anchor
    const tinyProfile: UserProfile = {
      ...createCleanProfile('Рядовой'),
      unlockAll: false,
      unlockedStratagems: [
        'mg-43-machine-gun',
        'orbital-precision-strike',
        'eagle-airstrike',
        'a-mg-43-machine-gun-sentry',
      ],
    };
    const fallbackFresh = solveFreshLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd1_d4',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      tinyProfile,
      {
        currentStratagemIds: tinyProfile.unlockedStratagems,
        rng,
      }
    );
    assert.equal(fallbackFresh.usedFallback, true);
    assert.equal(fallbackFresh.pickedAnchorId, null);
    assert.equal(getSelectedStratagems(fallbackFresh.result).length, 4);
  });

  it('removes excludedStratagemIds from slots, alternatives, anchors, and fresh pool', () => {
    const sandbox = createSandboxPreset();
    const excluded = [
      'eagle-500kg-bomb',
      'las-99-quasar-cannon',
      'gr-8-recoilless-rifle',
      'eagle-strafing-run',
    ];
    const excludedSet = new Set(excluded);

    const res = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        excludedStratagemIds: excluded,
        anchorStratagemId: 'eagle-500kg-bomb', // banned -> must be ignored
      },
      sandbox
    );

    assert.equal(res.activeAnchorId, null);

    const stratKeys: LoadoutSlotKey[] = [
      'stratagem1',
      'stratagem2',
      'stratagem3',
      'stratagem4',
    ];
    for (const key of stratKeys) {
      const slot = res.slots[key];
      assert.ok(slot);
      assert.ok(
        !excludedSet.has(slot.id),
        `Excluded stratagem ${slot.id} appeared in ${key}`
      );
      for (const alt of slot.alternatives) {
        assert.ok(
          !excludedSet.has(alt.id),
          `Excluded stratagem ${alt.id} appeared in ${key} alternatives`
        );
      }
    }

    // Fresh anchor picker also respects exclusions
    const picked = pickOffMetaAnchor(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        excludedStratagemIds: excluded,
      },
      sandbox
    );
    assert.ok(picked && !excludedSet.has(picked));
  });

  it('applies cold, hot, and urban_jungle modifiers (including legacy biome mapping) and emits notes', () => {
    const sandbox = createSandboxPreset();
    const scoreStratWithMods = (id: string, modifiers: MissionModifier[]) =>
      solveLoadout(
        {
          faction: 'terminids',
          missionType: 'standard',
          difficulty: 'd8_d10',
          modifiers,
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            primary: 'ar-23-liberator',
            secondary: 'p-2-peacemaker',
            grenade: 'g-12-high-explosive',
            armor: 'b-01-tactical',
            stratagem1: id,
          },
        },
        sandbox
      );
    const scoreStratLegacy = (
      id: string,
      biome: 'standard' | 'urban_jungle' | 'cold' | 'hot'
    ) =>
      solveLoadout(
        {
          faction: 'terminids',
          missionType: 'standard',
          difficulty: 'd8_d10',
          biome,
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            primary: 'ar-23-liberator',
            secondary: 'p-2-peacemaker',
            grenade: 'g-12-high-explosive',
            armor: 'b-01-tactical',
            stratagem1: id,
          },
        },
        sandbox
      );

    // Cold vs Hot on heat/laser stratagems (modifiers array)
    const quasarCold = scoreStratWithMods('las-99-quasar-cannon', ['extreme_cold']);
    const quasarHot = scoreStratWithMods('las-99-quasar-cannon', ['extreme_heat']);
    assert.ok(
      (quasarCold.slots.stratagem1?.score ?? 0) -
        (quasarHot.slots.stratagem1?.score ?? 0) >=
        3.0,
      `Expected Quasar significantly higher on cold vs hot (${quasarCold.slots.stratagem1?.score} vs ${quasarHot.slots.stratagem1?.score})`
    );
    assert.ok(quasarCold.synergyNotesRu.some((n) => n.includes('Холодная планета')));
    assert.ok(quasarHot.synergyNotesRu.some((n) => n.includes('Жаркая планета')));

    // Legacy biome mapping produces identical normalized modifiers & scores
    assert.deepEqual(
      scoreStratLegacy('las-99-quasar-cannon', 'cold').request.modifiers,
      ['extreme_cold']
    );
    assert.equal(
      scoreStratLegacy('las-99-quasar-cannon', 'cold').slots.stratagem1?.score,
      quasarCold.slots.stratagem1?.score
    );
    assert.deepEqual(
      scoreStratLegacy('las-99-quasar-cannon', 'hot').request.modifiers,
      ['extreme_heat']
    );
    assert.deepEqual(
      scoreStratLegacy('orbital-380mm-he-barrage', 'urban_jungle').request.modifiers,
      ['urban_jungle']
    );
    assert.deepEqual(
      scoreStratLegacy('las-99-quasar-cannon', 'standard').request.modifiers,
      []
    );

    const laserCold = scoreStratWithMods('las-98-laser-cannon', ['extreme_cold']);
    const laserHot = scoreStratWithMods('las-98-laser-cannon', ['extreme_heat']);
    assert.ok(
      (laserCold.slots.stratagem1?.score ?? 0) -
        (laserHot.slots.stratagem1?.score ?? 0) >=
        3.0,
      `Expected LAS-98 significantly higher on cold vs hot (${laserCold.slots.stratagem1?.score} vs ${laserHot.slots.stratagem1?.score})`
    );

    // Cold vs Hot on heat/laser primary & Stamina booster on hot
    const sickleCold = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        modifiers: ['extreme_cold'],
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { primary: 'las-16-sickle' },
      },
      sandbox
    );
    const sickleHot = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        modifiers: ['extreme_heat'],
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { primary: 'las-16-sickle' },
      },
      sandbox
    );
    assert.ok(
      (sickleCold.slots.primary?.score ?? 0) -
        (sickleHot.slots.primary?.score ?? 0) >=
        2.5,
      `Expected LAS-16 Sickle significantly higher on cold vs hot (${sickleCold.slots.primary?.score} vs ${sickleHot.slots.primary?.score})`
    );

    const staminaStd = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        modifiers: [],
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { booster: 'booster-stamina-enhancement' },
      },
      sandbox
    );
    const staminaHot = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        modifiers: ['extreme_heat'],
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { booster: 'booster-stamina-enhancement' },
      },
      sandbox
    );
    assert.ok(
      (staminaHot.slots.booster?.score ?? 0) -
        (staminaStd.slots.booster?.score ?? 0) >=
        1.7
    );

    // Urban / Jungle vs Standard
    const barrageStd = scoreStratWithMods('orbital-380mm-he-barrage', []);
    const barrageUrban = scoreStratWithMods('orbital-380mm-he-barrage', ['urban_jungle']);
    assert.ok(
      (barrageUrban.slots.stratagem1?.score ?? 0) <
        (barrageStd.slots.stratagem1?.score ?? 0) - 1.5
    );
    assert.ok(barrageUrban.synergyNotesRu.some((n) => n.includes('Город / Джунгли')));

    const eagle500Std = scoreStratWithMods('eagle-500kg-bomb', []);
    const eagle500Urban = scoreStratWithMods('eagle-500kg-bomb', ['urban_jungle']);
    assert.ok(
      (eagle500Urban.slots.stratagem1?.score ?? 0) <
        (eagle500Std.slots.stratagem1?.score ?? 0) - 1.5
    );

    const sentryStd = scoreStratWithMods('a-ac-8-autocannon-sentry', []);
    const sentryUrban = scoreStratWithMods('a-ac-8-autocannon-sentry', ['urban_jungle']);
    assert.ok(
      (sentryUrban.slots.stratagem1?.score ?? 0) >
        (sentryStd.slots.stratagem1?.score ?? 0) + 1.0
    );

    const exoStd = scoreStratWithMods('exo-49-emancipator-exosuit', []);
    const exoUrban = scoreStratWithMods('exo-49-emancipator-exosuit', ['urban_jungle']);
    assert.ok(
      (exoUrban.slots.stratagem1?.score ?? 0) >
        (exoStd.slots.stratagem1?.score ?? 0) + 1.0
    );
  });

  it('stacks multi-select modifiers including heat+cold temperature swings and compact notes', () => {
    const sandbox = createSandboxPreset();
    const combinedMods: MissionModifier[] = [
      'urban_jungle',
      'extreme_heat',
      'extreme_cold',
      'complex_plotting',
    ];
    const evalLoadout = (
      modifiers: MissionModifier[],
      overrides: Partial<Record<LoadoutSlotKey, string>>
    ) =>
      solveLoadout(
        {
          faction: 'automatons',
          missionType: 'standard',
          difficulty: 'd8_d10',
          modifiers,
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            primary: 'las-16-sickle',
            secondary: 'p-2-peacemaker',
            grenade: 'g-12-high-explosive',
            armor: 'b-01-tactical',
            booster: 'booster-stamina-enhancement',
            ...overrides,
          },
        },
        sandbox
      );

    // Extreme heat + extreme cold cancel on LAS-16 Sickle while keeping Stamina Enhancement bonus
    const tempSwingOnly = evalLoadout(['extreme_heat', 'extreme_cold'], {});
    const baseline = evalLoadout([], {});
    assert.ok(
      Math.abs(
        (tempSwingOnly.slots.primary?.score ?? 0) -
          (baseline.slots.primary?.score ?? 0)
      ) <= 0.11,
      `Expected heat+cold to cancel on Sickle (${tempSwingOnly.slots.primary?.score} vs ${baseline.slots.primary?.score})`
    );
    assert.ok(
      (tempSwingOnly.slots.booster?.score ?? 0) -
        (baseline.slots.booster?.score ?? 0) >=
        1.7,
      `Expected Stamina bonus preserved on heat+cold (${tempSwingOnly.slots.booster?.score} vs ${baseline.slots.booster?.score})`
    );
    assert.ok(
      tempSwingOnly.synergyNotesRu.some((n) => n.includes('Перепады температур'))
    );

    // Heat + cold almost cancel on Quasar (-1.8 + 1.6 = -0.2); combined with complex_plotting (+0.8 support) = +0.6
    const quasarBase = evalLoadout([], { stratagem1: 'las-99-quasar-cannon' });
    const quasarTempSwing = evalLoadout(['extreme_heat', 'extreme_cold'], {
      stratagem1: 'las-99-quasar-cannon',
    });
    const quasarCombined = evalLoadout(combinedMods, {
      stratagem1: 'las-99-quasar-cannon',
    });
    assert.ok(
      Math.abs(
        (quasarTempSwing.slots.stratagem1?.score ?? 0) -
          (quasarBase.slots.stratagem1?.score ?? 0)
      ) <= 0.3,
      `Expected heat+cold to nearly cancel on Quasar (${quasarTempSwing.slots.stratagem1?.score} vs ${quasarBase.slots.stratagem1?.score})`
    );
    assert.ok(
      (quasarCombined.slots.stratagem1?.score ?? 0) >
        (quasarBase.slots.stratagem1?.score ?? 0) + 0.4
    );

    // Compact merged note: exactly 1 modifier summary line for 4 modifiers
    const modifierNotes = quasarCombined.synergyNotesRu.filter(
      (n) => n.startsWith('Условия (4):')
    );
    assert.equal(modifierNotes.length, 1);
    assert.ok(modifierNotes[0].includes('Перепады температур'));
    assert.ok(modifierNotes[0].includes('Город/Джунгли'));
    assert.ok(modifierNotes[0].includes('+50% вызов'));

    // Clipboard includes all active modifiers
    const clipboard = formatLoadoutForClipboard(quasarCombined, 'en-ru');
    assert.ok(clipboard.includes('Условия:'));
    assert.ok(clipboard.includes('Город / Джунгли'));
    assert.ok(clipboard.includes('Жара'));
    assert.ok(clipboard.includes('Холод'));
    assert.ok(clipboard.includes('+50% вызов'));
  });

  it('applies acid_storms, complex_plotting, orbital_fluctuations, dss_exosuit_reserves, and free_offensive_stratagem', () => {
    const sandbox = createSandboxPreset();
    const evalWith = (
      modifiers: MissionModifier[],
      overrides: Partial<Record<LoadoutSlotKey, string>>,
      profile: UserProfile = sandbox,
      faction: 'terminids' | 'automatons' | 'illuminate' = 'automatons'
    ) =>
      solveLoadout(
        {
          faction,
          missionType: 'standard',
          difficulty: 'd8_d10',
          modifiers,
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            primary: 'ar-23-liberator',
            secondary: 'p-2-peacemaker',
            grenade: 'g-12-high-explosive',
            armor: 'b-01-tactical',
            ...overrides,
          },
        },
        profile
      );

    // 1. acid_storms
    const acidDiffStrat = (id: string) =>
      (evalWith(['acid_storms'], { stratagem1: id }).slots.stratagem1?.score ?? 0) -
      (evalWith([], { stratagem1: id }).slots.stratagem1?.score ?? 0);
    assert.ok(acidDiffStrat('mg-43-machine-gun') >= 1.4);
    assert.ok(acidDiffStrat('m-105-stalwart') >= 1.4);
    assert.ok(acidDiffStrat('ac-8-autocannon') >= 1.4);
    assert.ok(acidDiffStrat('las-98-laser-cannon') >= 1.4);
    assert.ok(acidDiffStrat('a-g-16-gatling-sentry') >= 1.4);
    assert.ok(acidDiffStrat('a-mg-43-machine-gun-sentry') >= 1.4);
    assert.ok(acidDiffStrat('ax-ar-23-guard-dog') >= 1.2);
    assert.ok(acidDiffStrat('sh-32-shield-generator-pack') >= 0.9);
    assert.ok(acidDiffStrat('faf-14-spear') <= -0.4);
    assert.ok(acidDiffStrat('orbital-railcannon-strike') <= -0.4);
    assert.ok(
      (evalWith(['acid_storms'], { primary: 'ar-23-liberator' }).slots.primary?.score ?? 0) -
        (evalWith([], { primary: 'ar-23-liberator' }).slots.primary?.score ?? 0) >=
        1.2
    );
    assert.ok(
      (evalWith(['acid_storms'], { armor: 'cm-09-bonesnapper' }).slots.armor?.score ?? 0) -
        (evalWith([], { armor: 'cm-09-bonesnapper' }).slots.armor?.score ?? 0) >=
        1.1
    );
    assert.ok(
      (evalWith(['acid_storms'], { armor: 'b-01-tactical' }).slots.armor?.score ?? 0) -
        (evalWith([], { armor: 'b-01-tactical' }).slots.armor?.score ?? 0) >=
        1.1
    );
    assert.ok(
      (evalWith(['acid_storms'], { booster: 'booster-vitality-enhancement' }).slots.booster?.score ?? 0) -
        (evalWith([], { booster: 'booster-vitality-enhancement' }).slots.booster?.score ?? 0) >=
        1.3
    );

    // 2. complex_plotting
    const cpDiff = (id: string) =>
      (evalWith(['complex_plotting'], { stratagem1: id }).slots.stratagem1?.score ?? 0) -
      (evalWith([], { stratagem1: id }).slots.stratagem1?.score ?? 0);
    assert.ok(cpDiff('orbital-precision-strike') <= -1.9);
    assert.ok(cpDiff('eagle-500kg-bomb') <= -1.5);
    assert.ok(cpDiff('eagle-airstrike') <= -1.1);
    assert.ok(cpDiff('orbital-380mm-he-barrage') <= -1.3);
    assert.ok(cpDiff('orbital-railcannon-strike') >= 1.2);
    assert.ok(cpDiff('orbital-laser') >= 1.0);
    assert.ok(cpDiff('eagle-strafing-run') >= 0.9);
    assert.ok(cpDiff('las-99-quasar-cannon') >= 0.7);
    assert.ok(cpDiff('sh-32-shield-generator-pack') >= 0.7);
    assert.ok(cpDiff('a-ac-8-autocannon-sentry') >= 0.7);

    // 3. orbital_fluctuations
    const ofDiff = (id: string, profile: UserProfile = sandbox) =>
      (evalWith(['orbital_fluctuations'], { stratagem1: id }, profile).slots.stratagem1?.score ?? 0) -
      (evalWith([], { stratagem1: id }, profile).slots.stratagem1?.score ?? 0);
    assert.ok(ofDiff('orbital-380mm-he-barrage') <= -1.4);
    assert.ok(ofDiff('orbital-laser') <= -1.4);
    assert.ok(ofDiff('orbital-railcannon-strike') <= -1.4);
    assert.ok(ofDiff('orbital-120mm-he-barrage') <= -1.4);
    assert.ok(ofDiff('eat-17-expendable-anti-tank') >= 1.1);
    assert.ok(ofDiff('las-99-quasar-cannon') >= 1.0);
    assert.ok(ofDiff('orbital-gas-strike') >= 1.0);
    assert.ok(ofDiff('orbital-gatling-barrage') >= 1.0);
    assert.ok(ofDiff('a-mg-43-machine-gun-sentry') >= 1.0);
    assert.ok(ofDiff('eagle-strafing-run') >= 1.0);
    const fixedEagle500Overrides: Partial<Record<LoadoutSlotKey, string>> = {
      stratagem1: 'eagle-500kg-bomb',
      stratagem2: 'ac-8-autocannon',
      stratagem3: 'a-ac-8-autocannon-sentry',
      stratagem4: 'orbital-gas-strike',
    };
    const ofEagle500Diff = (profile: UserProfile) =>
      (evalWith(['orbital_fluctuations'], fixedEagle500Overrides, profile).slots.stratagem1?.score ?? 0) -
      (evalWith([], fixedEagle500Overrides, profile).slots.stratagem1?.score ?? 0);
    assert.ok(ofEagle500Diff(sandbox) >= 0.8);
    const lowHangar: UserProfile = {
      ...createCleanProfile('NoHangar'),
      unlockedStratagems: [
        'eagle-500kg-bomb',
        'ac-8-autocannon',
        'a-ac-8-autocannon-sentry',
        'orbital-gas-strike',
      ],
      shipModuleTiers: {
        ...createCleanProfile('NoHangar').shipModuleTiers,
        hangar: 2,
      },
    };
    assert.equal(ofEagle500Diff(lowHangar), 0);

    // 4. dss_exosuit_reserves (+3.2 to exosuits only, not FRV/Bastion; lands in top-4)
    const dssDiff = (id: string) =>
      (evalWith(['dss_exosuit_reserves'], { stratagem1: id }).slots.stratagem1?.score ?? 0) -
      (evalWith([], { stratagem1: id }).slots.stratagem1?.score ?? 0);
    assert.ok(dssDiff('exo-49-emancipator-exosuit') >= 3.1);
    assert.ok(dssDiff('exo-45-patriot-exosuit') >= 3.1);
    assert.ok(Math.abs(dssDiff('m-102-fast-recon-vehicle')) < 0.01);
    assert.ok(Math.abs(dssDiff('td-220-bastion-mk-xvi')) < 0.01);
    const dssAuto = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        modifiers: ['dss_exosuit_reserves'],
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      sandbox
    );
    const dssStrats = getSelectedStratagems(dssAuto);
    assert.ok(
      dssStrats.some((s) => s.id.startsWith('exo-')),
      `Expected an Exosuit in top-4 with dss_exosuit_reserves, got ${dssStrats.map((s) => s.id).join(', ')}`
    );

    // 5. free_offensive_stratagem (-0.8 offensive, +0.7 support/backpack/sentry/vehicle, preserves coverage)
    const freeRedDiff = (
      id: string,
      companions: [string, string, string]
    ) => {
      const ov: Partial<Record<LoadoutSlotKey, string>> = {
        stratagem1: id,
        stratagem2: companions[0],
        stratagem3: companions[1],
        stratagem4: companions[2],
      };
      return (
        (evalWith(['free_offensive_stratagem'], ov).slots.stratagem1?.score ?? 0) -
        (evalWith([], ov).slots.stratagem1?.score ?? 0)
      );
    };
    assert.ok(
      freeRedDiff('eagle-airstrike', [
        'gr-8-recoilless-rifle',
        'orbital-120mm-he-barrage',
        'a-ac-8-autocannon-sentry',
      ]) <= -0.7
    );
    assert.ok(
      freeRedDiff('orbital-120mm-he-barrage', [
        'gr-8-recoilless-rifle',
        'eagle-airstrike',
        'a-ac-8-autocannon-sentry',
      ]) <= -0.7
    );
    assert.ok(
      freeRedDiff('ac-8-autocannon', [
        'eagle-airstrike',
        'orbital-120mm-he-barrage',
        'a-ac-8-autocannon-sentry',
      ]) >= 0.6
    );
    assert.ok(
      freeRedDiff('sh-32-shield-generator-pack', [
        'las-99-quasar-cannon',
        'eagle-airstrike',
        'orbital-120mm-he-barrage',
      ]) >= 0.6
    );
    assert.ok(
      freeRedDiff('a-ac-8-autocannon-sentry', [
        'gr-8-recoilless-rifle',
        'eagle-airstrike',
        'orbital-120mm-he-barrage',
      ]) >= 0.6
    );
    const freeRedAuto = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        modifiers: ['free_offensive_stratagem'],
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      sandbox
    );
    assert.ok(freeRedAuto.coverage.chaff > 0);
    assert.ok(freeRedAuto.coverage.medPen > 0);
    assert.ok(freeRedAuto.coverage.antiTank > 0);
    assert.ok(freeRedAuto.coverage.spawner > 0);
  });

  it('applies Automatons Standard 40m balance tweaks (Commando vs Quasar/RR, anti-double-sentry, heavy armor Stamina)', () => {
    const sandbox = createSandboxPreset();
    const scoreStd = (id: string, missionType: 'standard' | 'blitz' = 'standard') =>
      solveLoadout(
        {
          faction: 'automatons',
          missionType,
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            primary: 'ar-23-liberator',
            secondary: 'p-2-peacemaker',
            grenade: 'g-12-high-explosive',
            armor: 'b-01-tactical',
            stratagem1: id,
          },
        },
        sandbox
      ).slots.stratagem1?.score ?? 0;

    // 1. On Standard 40m Automatons D8-D10, Quasar and Recoilless outscore Commando
    const quasarStd = scoreStd('las-99-quasar-cannon', 'standard');
    const rrStd = scoreStd('gr-8-recoilless-rifle', 'standard');
    const commandoStd = scoreStd('mls-4x-commando', 'standard');
    assert.ok(
      quasarStd > commandoStd && rrStd > commandoStd,
      `Expected Quasar (${quasarStd}) & RR (${rrStd}) > Commando (${commandoStd}) on Automatons Standard 40m`
    );

    // Commando retains full strength on Blitz 12m
    const commandoBlitz = scoreStd('mls-4x-commando', 'blitz');
    assert.ok(
      commandoBlitz - commandoStd >= 2.5,
      `Expected Commando much stronger on Blitz (${commandoBlitz}) vs Standard (${commandoStd})`
    );

    // 2. Soft anti-duplicate sentry penalty on Standard 40m Solo Carry when backpack slot is free
    const quasarAutoStd = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { stratagem1: 'las-99-quasar-cannon' },
      },
      sandbox
    );
    const quasarAutoStrats = getSelectedStratagems(quasarAutoStd);
    const sentryCount = quasarAutoStrats.filter((s) => s.tags.includes('sentry')).length;
    assert.ok(
      sentryCount <= 1,
      `Expected <= 1 sentry when Quasar leaves backpack slot open on Automatons Standard 40m Solo Carry, got ${quasarAutoStrats.map((s) => s.id).join(', ')}`
    );

    // No anti-duplicate penalty on Defense 20m or Eradicate 15m
    const evalComboPenalty = (missionType: 'standard' | 'defense' | 'eradicate', modifiers: MissionModifier[] = []) => {
      const r = solveLoadout(
        {
          faction: 'automatons',
          missionType,
          difficulty: 'd8_d10',
          modifiers,
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            stratagem1: 'las-99-quasar-cannon',
            stratagem2: 'eagle-airstrike',
            stratagem3: 'a-ac-8-autocannon-sentry',
            stratagem4: 'a-mls-4x-rocket-sentry',
          },
        },
        sandbox
      );
      return r.slots.stratagem4?.score ?? 0;
    };
    const stdSentryPenalized = evalComboPenalty('standard');
    const stdUrbanNoPenalty = evalComboPenalty('standard', ['urban_jungle']);
    assert.ok(
      stdUrbanNoPenalty - stdSentryPenalized >= 2.5,
      `Expected urban_jungle (+1.5 sentry, removes -1.5 penalty) to swing 2nd sentry heavily (${stdUrbanNoPenalty} vs ${stdSentryPenalized})`
    );
    // Double sentries on Defense 20m vs single sentry baseline (no penalty delta)
    const defDouble = evalComboPenalty('defense');
    const defSingle = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'defense',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: {
          stratagem1: 'las-99-quasar-cannon',
          stratagem2: 'eagle-airstrike',
          stratagem3: 'orbital-railcannon-strike',
          stratagem4: 'a-mls-4x-rocket-sentry',
        },
      },
      sandbox
    ).slots.stratagem4?.score ?? 0;
    assert.equal(defDouble, defSingle);

    // 3. Heavy armor + Stamina Enhancement synergy (+0.6) on Standard 40m only
    const staminaScore = (
      armor: string,
      missionType: 'standard' | 'defense' = 'standard'
    ) =>
      solveLoadout(
        {
          faction: 'automatons',
          missionType,
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            armor,
            booster: 'booster-stamina-enhancement',
          },
        },
        sandbox
      ).slots.booster?.score ?? 0;

    assert.ok(
      Math.abs(
        staminaScore('fs-23-battle-master', 'standard') -
          staminaScore('b-01-tactical', 'standard') -
          0.6
      ) < 0.05
    );
    assert.equal(
      staminaScore('fs-23-battle-master', 'defense'),
      staminaScore('b-01-tactical', 'defense')
    );
  });

  it('fixes post-75-build audit backpack tags, EMS penalties, Defense Support Med coverage, SH-32, LAS-44 Nova, Solo Silo, monopolies, and fresh Robotics<T2', () => {
    const sandbox = createSandboxPreset();

    // 1. Backpack tag fix: gl-28-belt-fed-launcher, m-1000-maxigun, and amw-20-apex carry backpack tag
    for (const id of [
      'gl-28-belt-fed-launcher',
      'm-1000-maxigun',
      'amw-20-apex',
    ]) {
      assert.ok(
        STRATAGEM_BY_ID[id].tags.includes('backpack'),
        `Expected ${id} to have backpack tag`
      );
    }

    // Never pairs gl-28-belt-fed-launcher or m-1000-maxigun with b-1-supply-pack
    const termStd = solveLoadout(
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
    const termStdIds = getSelectedStratagems(termStd).map((s) => s.id);
    assert.ok(
      !(
        termStdIds.includes('gl-28-belt-fed-launcher') &&
        termStdIds.includes('b-1-supply-pack')
      ),
      `Did not expect GL-28 + B-1 Supply Pack together on Terminids Standard: ${termStdIds.join(', ')}`
    );
    assert.ok(
      !(
        termStdIds.includes('m-1000-maxigun') &&
        termStdIds.includes('b-1-supply-pack')
      ),
      `Did not expect M-1000 Maxigun + B-1 Supply Pack together on Terminids Standard: ${termStdIds.join(', ')}`
    );
    for (const anchorId of ['gl-28-belt-fed-launcher', 'm-1000-maxigun'] as const) {
      const anchored = solveLoadout(
        {
          faction: 'terminids',
          missionType: 'standard',
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          anchorStratagemId: anchorId,
        },
        sandbox
      );
      const anchoredIds = getSelectedStratagems(anchored).map((s) => s.id);
      assert.ok(
        !anchoredIds.includes('b-1-supply-pack'),
        `Did not expect B-1 Supply Pack with anchored ${anchorId}: ${anchoredIds.join(', ')}`
      );
      const forcedConflict = solveLoadout(
        {
          faction: 'terminids',
          missionType: 'standard',
          difficulty: 'd8_d10',
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            stratagem1: anchorId,
            stratagem2: 'b-1-supply-pack',
          },
        },
        sandbox
      );
      assert.ok(
        forcedConflict.warningsRu.some((w) => w.includes('жёстких ограничений')),
        `Expected hard constraint warning when forcing ${anchorId} + b-1-supply-pack`
      );
    }

    // Clean Illuminate fire base ratings (no hardcoded crutch needed)
    assert.equal(STRATAGEM_BY_ID['a-flam-40-flame-sentry'].factionRatings.illuminate, 5);
    assert.equal(STRATAGEM_BY_ID['flam-40-flamethrower'].factionRatings.illuminate, 5);
    assert.equal(STRATAGEM_BY_ID['b-flam-80-cremator'].factionRatings.illuminate, 6);

    // 2. EMS Mortar & Orbital EMS excluded in Automatons Standard 40m D1-D4 Max DPS
    const roboticsT1Sandbox: UserProfile = {
      ...sandbox,
      unlockAll: false,
      unlockedStratagems: STRATAGEMS.map((s) => s.id),
      shipModuleTiers: {
        ...sandbox.shipModuleTiers,
        robotics: 1,
      },
    };
    for (const [label, prof] of [
      ['LVL50', sandbox],
      ['RoboticsT1', roboticsT1Sandbox],
    ] as const) {
      const emsCheck = solveLoadout(
        {
          faction: 'automatons',
          missionType: 'standard',
          difficulty: 'd1_d4',
          playstyle: 'max_dps',
          partyGap: 'balanced',
          takenBoosters: [],
        },
        prof
      );
      const ids = getSelectedStratagems(emsCheck).map((s) => s.id);
      assert.ok(
        !ids.includes('a-m-23-ems-mortar-sentry') &&
          !ids.includes('orbital-ems-strike'),
        `Did not expect zero-damage EMS in ${label} Automatons Standard D1-D4 Max DPS: ${ids.join(', ')}`
      );
    }

    // 3. Terminids Defense 20m D8-D10 Support achieves Med >= 70% (LVL32_MID & LVL50)
    const getWbItems = (wbId: string) =>
      WARBOND_BY_ID[wbId].pages.flatMap((p) => p.items.map((i) => i.id));
    const makeLvl32 = (robotics: number): UserProfile => ({
      ...createCleanProfile('LVL32_MID'),
      resources: {
        level: 32,
        requisition: 40000,
        medals: 300,
        superCredits: 600,
        commonSamples: 200,
        rareSamples: 120,
        superSamples: 15,
      },
      ownedWarbonds: [
        'helldivers-mobilize',
        'democratic-detonation',
        'chemical-agents',
        'cutting-edge',
      ],
      unlockedWarbondItems: [
        ...getWbItems('helldivers-mobilize'),
        ...getWbItems('democratic-detonation'),
        ...getWbItems('chemical-agents'),
        ...getWbItems('cutting-edge'),
      ],
      unlockedStratagems: STRATAGEMS.filter(
        (s) => !s.warbondId && s.levelRequired <= 32
      ).map((s) => s.id),
      shipModuleTiers: {
        patriotic: 3,
        orbital: 3,
        hangar: 3,
        bridge: 2,
        engineering: 2,
        robotics,
      },
    });
    for (const [label, prof] of [
      ['LVL32_R1', makeLvl32(1)],
      ['LVL32_R3', makeLvl32(3)],
      ['LVL50', sandbox],
    ] as const) {
      const defSup = solveLoadout(
        {
          faction: 'terminids',
          missionType: 'defense',
          difficulty: 'd8_d10',
          playstyle: 'support',
          partyGap: 'balanced',
          takenBoosters: [],
        },
        prof
      );
      assert.ok(
        defSup.coverage.medPen >= 70,
        `Expected Med coverage >= 70% on ${label} Terminids Defense D8-D10 Support, got ${defSup.coverage.medPen}% (${getSelectedStratagems(defSup).map((s) => s.id).join(', ')})`
      );
    }

    // 4. SH-32 Shield Generator Pack rescued on Automatons Tank, Solo/OMA, Standard 40m, and Acid Storms
    const stratKeys: LoadoutSlotKey[] = [
      'stratagem1',
      'stratagem2',
      'stratagem3',
      'stratagem4',
    ];
    const sh32AutoTank = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'tank_survival',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      sandbox
    );
    const sh32AutoTankIds = getSelectedStratagems(sh32AutoTank).map((s) => s.id);
    assert.ok(
      sh32AutoTankIds.includes('sh-32-shield-generator-pack') ||
        stratKeys.some((k) =>
          sh32AutoTank.slots[k]?.alternatives.some(
            (a) => a.id === 'sh-32-shield-generator-pack'
          )
        ),
      `Expected SH-32 Shield Generator Pack in Automatons Tank build or top alternatives, got ${sh32AutoTankIds.join(', ')}`
    );
    const sh32AutoOma = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'solo_oma',
        takenBoosters: [],
      },
      sandbox
    );
    const sh32AutoOmaIds = getSelectedStratagems(sh32AutoOma).map((s) => s.id);
    assert.ok(
      sh32AutoOmaIds.includes('sh-32-shield-generator-pack') ||
        stratKeys.some((k) =>
          sh32AutoOma.slots[k]?.alternatives.some(
            (a) => a.id === 'sh-32-shield-generator-pack'
          )
        ),
      `Expected SH-32 Shield Generator Pack in Automatons Solo/OMA build or top alternatives, got ${sh32AutoOmaIds.join(', ')}`
    );
    const sh32AcidDelta =
      (solveLoadout(
        {
          faction: 'terminids',
          missionType: 'standard',
          difficulty: 'd8_d10',
          modifiers: ['acid_storms'],
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            armor: 'b-01-tactical',
            stratagem1: 'sh-32-shield-generator-pack',
          },
        },
        sandbox
      ).slots.stratagem1?.score ?? 0) -
      (solveLoadout(
        {
          faction: 'terminids',
          missionType: 'standard',
          difficulty: 'd8_d10',
          modifiers: [],
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: {
            armor: 'b-01-tactical',
            stratagem1: 'sh-32-shield-generator-pack',
          },
        },
        sandbox
      ).slots.stratagem1?.score ?? 0);
    assert.ok(
      Math.abs(sh32AcidDelta - 1.5) < 0.05,
      `Expected +1.5 acid_storms bonus on SH-32, got ${sh32AcidDelta}`
    );

    // 5. LAS-44 Nova S-tier, 9/10/9, spawner, heat/cold reactive, competitive in endgame
    const nova = STRATAGEM_BY_ID['las-44-nova'];
    assert.equal(nova.priorityTier, 'S');
    assert.deepEqual(nova.factionRatings, {
      terminids: 9,
      automatons: 10,
      illuminate: 9,
    });
    assert.ok(nova.tags.includes('spawner'));
    const novaScore = (modifiers: MissionModifier[]) =>
      solveLoadout(
        {
          faction: 'automatons',
          missionType: 'standard',
          difficulty: 'd8_d10',
          modifiers,
          playstyle: 'solo_carry',
          partyGap: 'balanced',
          takenBoosters: [],
          overrides: { stratagem1: 'las-44-nova' },
        },
        sandbox
      ).slots.stratagem1?.score ?? 0;
    const novaStd = novaScore([]);
    const novaCold = novaScore(['extreme_cold']);
    const novaHeat = novaScore(['extreme_heat']);
    assert.ok(
      novaCold - novaStd >= 1.5,
      `Expected extreme_cold boost on LAS-44 Nova (${novaStd} -> ${novaCold})`
    );
    assert.ok(
      novaStd - novaHeat >= 1.7,
      `Expected extreme_heat penalty on LAS-44 Nova (${novaStd} -> ${novaHeat})`
    );
    const autoCold = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        modifiers: ['extreme_cold'],
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      sandbox
    );
    assert.ok(
      getSelectedStratagems(autoCold).some((s) => s.id === 'las-44-nova') ||
        stratKeys.some((k) =>
          autoCold.slots[k]?.alternatives.some((a) => a.id === 'las-44-nova')
        ),
      'Expected LAS-44 Nova in Automatons extreme_cold build or top alternatives'
    );

    // 6. MS-11 Solo Silo treated as expendable AT with no self-penalty standalone
    const soloSilo = STRATAGEM_BY_ID['ms-11-solo-silo'];
    assert.equal(isSupportWeaponStratagem(soloSilo), true);
    assert.equal(isExpendableAtStratagem(soloSilo), true);
    assert.equal(isPrimarySupportWeapon(soloSilo), false);
    const siloStandalone = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'anti_tank',
        takenBoosters: [],
        overrides: {
          stratagem1: 'ms-11-solo-silo',
          stratagem2: 'eagle-airstrike',
          stratagem3: 'orbital-laser',
          stratagem4: 'a-mls-4x-rocket-sentry',
        },
      },
      sandbox
    );
    assert.ok(
      !siloStandalone.warningsRu.some((w) => w.includes('MS-11 Solo Silo')),
      'Did not expect Solo Silo warning without permanent support weapon'
    );
    const siloPaired = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'anti_tank',
        takenBoosters: [],
        overrides: {
          stratagem1: 'ms-11-solo-silo',
          stratagem2: 'eagle-airstrike',
          stratagem3: 'ac-8-autocannon',
          stratagem4: 'a-mls-4x-rocket-sentry',
        },
      },
      sandbox
    );
    assert.ok(
      (siloStandalone.slots.stratagem1?.score ?? 0) -
        (siloPaired.slots.stratagem1?.score ?? 0) >=
        3.0,
      'Expected Solo Silo to take no self-penalty standalone vs +3.5 penalty with permanent support'
    );

    // 7. W.A.S.P. S-tier & competitive vs AC-8 on Illuminate; 2026 buff ratings verified
    assert.equal(STRATAGEM_BY_ID['sta-x3-wasp-launcher'].priorityTier, 'S');
    assert.ok(STRATAGEM_BY_ID['sta-x3-wasp-launcher'].tags.includes('chaff'));
    assert.deepEqual(STRATAGEM_BY_ID['eat-411-leveller'].factionRatings, {
      terminids: 9,
      automatons: 10,
      illuminate: 7,
    });
    assert.ok(STRATAGEM_BY_ID['exo-55-breakthrough'].tags.includes('anti_tank'));
    assert.deepEqual(STRATAGEM_BY_ID['exo-55-breakthrough'].factionRatings, {
      terminids: 9,
      automatons: 10,
      illuminate: 9,
    });
    assert.deepEqual(STRATAGEM_BY_ID['exo-51-lumberer'].factionRatings, {
      terminids: 10,
      automatons: 8,
      illuminate: 8,
    });
    assert.equal(
      STRATAGEM_BY_ID['ax-flam-75-guard-dog-hot-dog'].factionRatings.terminids,
      10
    );
    assert.equal(
      STRATAGEM_BY_ID['ax-tx-13-guard-dog-dog-breath'].factionRatings.terminids,
      10
    );
    const illumWasp = solveLoadout(
      {
        faction: 'illuminate',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { stratagem1: 'sta-x3-wasp-launcher' },
      },
      sandbox
    ).slots.stratagem1?.score ?? 0;
    const illumAc8 = solveLoadout(
      {
        faction: 'illuminate',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { stratagem1: 'ac-8-autocannon' },
      },
      sandbox
    ).slots.stratagem1?.score ?? 0;
    assert.ok(
      illumWasp >= illumAc8 - 0.5,
      `Expected W.A.S.P. (${illumWasp}) competitive with AC-8 (${illumAc8}) on Illuminate`
    );

    // 8. Orbital Railcannon reduced on Automatons Standard 40m without complex_plotting
    const railStd = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        modifiers: [],
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { stratagem1: 'orbital-railcannon-strike' },
      },
      sandbox
    ).slots.stratagem1?.score ?? 0;
    const railCp = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        modifiers: ['complex_plotting'],
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        overrides: { stratagem1: 'orbital-railcannon-strike' },
      },
      sandbox
    ).slots.stratagem1?.score ?? 0;
    assert.ok(
      railCp - railStd >= 2.4,
      `Expected Railcannon lower on Auto Std without complex_plotting (${railStd} vs ${railCp})`
    );

    // 9. Monopolies broken: CE-96 Lasgun on Automatons & Double-Edge Sickle on Illuminate
    const autoStdPrim = solveLoadout(
      {
        faction: 'automatons',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      sandbox
    );
    assert.notEqual(
      autoStdPrim.slots.primary?.id,
      'ce-96-lasgun',
      'Expected CE-96 Lasgun to no longer monopolize Automatons Standard LVL50'
    );
    const illumStdPrim = solveLoadout(
      {
        faction: 'illuminate',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
      },
      sandbox
    );
    assert.notEqual(
      illumStdPrim.slots.primary?.id,
      'las-17-double-edge-sickle',
      'Expected Double-Edge Sickle to no longer monopolize Illuminate Standard LVL50'
    );

    // 10. RL-77 Airburst anchor prefers ranged grenades (Gas/Impact/Dynamite/Seeker) over Thermite
    const airburstRes = solveLoadout(
      {
        faction: 'terminids',
        missionType: 'standard',
        difficulty: 'd8_d10',
        playstyle: 'solo_carry',
        partyGap: 'balanced',
        takenBoosters: [],
        anchorStratagemId: 'rl-77-airburst-rocket-launcher',
      },
      sandbox
    );
    assert.notEqual(
      airburstRes.slots.grenade?.id,
      'g-123-thermite',
      'Expected ranged grenade instead of G-123 Thermite with RL-77 Airburst anchor'
    );

    // 11. pickOffMetaAnchor with Robotics < T2 skips regular combat sentries
    const lowRobReq: LoadoutRequest = {
      faction: 'terminids',
      missionType: 'defense',
      difficulty: 'd8_d10',
      playstyle: 'solo_carry',
      partyGap: 'balanced',
      takenBoosters: [],
    };
    const regularCombatSentries = new Set([
      'a-mls-4x-rocket-sentry',
      'a-ac-8-autocannon-sentry',
      'a-g-16-gatling-sentry',
      'a-mg-43-machine-gun-sentry',
      'a-flam-40-flame-sentry',
      'a-las-98-laser-sentry',
    ]);
    let seed = 0.42;
    const rng = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    for (let i = 0; i < 20; i += 1) {
      const picked = pickOffMetaAnchor(lowRobReq, roboticsT1Sandbox, { rng });
      assert.ok(picked);
      assert.ok(
        !regularCombatSentries.has(picked),
        `Did not expect regular combat sentry ${picked} as fresh anchor with Robotics < T2`
      );
    }
  });
});
