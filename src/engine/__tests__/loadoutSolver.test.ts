import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { STRATAGEM_BY_ID } from '../../data/stratagems';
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
        const permSupports = strats.filter(
          (s) => s.tags.includes('support_weapon') && !s.tags.includes('expendable')
        ).length;
        const expendables = strats.filter((s) => s.tags.includes('expendable')).length;

        assert.ok(eagles <= 2, `Too many eagles: ${eagles}`);
        assert.ok(backpacks <= 1, `Too many backpacks: ${backpacks}`);
        assert.ok(exosuits <= 1, `Too many exosuits: ${exosuits}`);
        assert.ok(emplacements <= 1, `Too many emplacements: ${emplacements}`);
        assert.ok(permSupports <= 1, `Too many permanent support weapons: ${permSupports}`);
        if (missionType !== 'defense') {
          assert.ok(permSupports + expendables <= 1, 'Unexpected 2nd support weapon outside defense');
        } else {
          assert.ok(permSupports + expendables <= 2);
        }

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
});
