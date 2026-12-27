import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MISSIONS } from '@/data/missions';
import { analyzeLobbiesFromOcr, analyzeLobby } from '@/engine/lobbyAnalyzer';
import type { ParsedLobby } from '@/types';

function makeLobby(overrides: Partial<ParsedLobby> = {}): ParsedLobby {
  const defaultMission =
    MISSIONS.find((m) => m.id === 'launch-icbm') ?? MISSIONS[0];
  return {
    id: 'test-lobby',
    rawText: '',
    faction: 'automatons',
    missionMatch: defaultMission,
    missionTitleRaw: defaultMission.nameEn,
    modifiers: [],
    timeLimitMin: defaultMission.timeLimitMin,
    elapsedSeconds: 17 * 60,
    players: [
      { name: 'Vet1', level: 110, role: 'veteran' },
      { name: 'Vet2', level: 95, role: 'veteran' },
      { name: 'Exp1', level: 55, role: 'experienced' },
    ],
    partySize: 3,
    confidence: 1,
    ...overrides,
  };
}

describe('lobbyAnalyzer', () => {
  it('flags low-level lobby (level 10 squad) as high wipe risk & TRAP_STALLED even on difficulty 6', () => {
    const duoLow = makeLobby({
      players: [
        { name: 'NewA', level: 10, role: 'rookie' },
        { name: 'NewB', level: 10, role: 'rookie' },
      ],
      partySize: 2,
      elapsedSeconds: 15 * 60,
    });
    const duoResult = analyzeLobby(duoLow, 6);
    assert.equal(duoResult.wipeRisk, 'high');
    assert.equal(duoResult.verdict, 'TRAP_STALLED');

    const trioLow = makeLobby({
      players: [
        { name: 'NewA', level: 10, role: 'rookie' },
        { name: 'NewB', level: 11, role: 'rookie' },
        { name: 'NewC', level: 9, role: 'rookie' },
      ],
      partySize: 3,
      elapsedSeconds: 15 * 60,
    });
    const trioResult = analyzeLobby(trioLow, 6);
    assert.equal(trioResult.wipeRisk, 'high');
    assert.equal(trioResult.verdict, 'TRAP_STALLED');
  });

  it('scales wipeRisk dynamically with anchor veteran and selected difficulty 6–10', () => {
    // [8, 60] on diff 6 has anchor >=50 -> low risk
    const anchoredDiff6 = analyzeLobby(
      makeLobby({
        players: [
          { name: 'Duke#5333', level: 8, role: 'rookie' },
          { name: 'StaringScarab25', level: 60, role: 'experienced' },
        ],
        partySize: 2,
      }),
      6
    );
    assert.equal(anchoredDiff6.wipeRisk, 'low');

    // [8, 105] on diff 8 has strong anchor >=75 -> not high risk
    const anchoredDiff8 = analyzeLobby(
      makeLobby({
        players: [
          { name: 'Newbie', level: 8, role: 'rookie' },
          { name: 'Carry', level: 105, role: 'veteran' },
        ],
        partySize: 2,
      }),
      8
    );
    assert.notEqual(anchoredDiff8.wipeRisk, 'high');

    // [30, 35, 28] is fine on diff 6, high risk on diff 10
    const midSquad = makeLobby({
      players: [
        { name: 'Mid1', level: 30, role: 'experienced' },
        { name: 'Mid2', level: 35, role: 'experienced' },
        { name: 'Mid3', level: 28, role: 'mid' },
      ],
      partySize: 3,
    });
    assert.equal(analyzeLobby(midSquad, 6).wipeRisk, 'low');
    assert.equal(analyzeLobby(midSquad, 10).wipeRisk, 'high');
  });

  it('computes all four verdicts accurately for standard and eradicate missions', () => {
    // INSTANT_GO (standard: 22m est, 17m elapsed -> 5m left)
    const goStandard = analyzeLobby(makeLobby({ elapsedSeconds: 17 * 60 }), 8);
    assert.equal(goStandard.verdict, 'INSTANT_GO');
    assert.equal(goStandard.deltaTMin, 5);

    // INSTANT_GO (eradicate: 7.5m est, 4.5m elapsed -> 3m left)
    const eradicate = MISSIONS.find((m) => m.id === 'eradicate-terminid-swarm')!;
    const goEradicate = analyzeLobby(
      makeLobby({
        faction: 'terminids',
        missionMatch: eradicate,
        timeLimitMin: 15,
        elapsedSeconds: 4.5 * 60,
      }),
      8
    );
    assert.equal(goEradicate.verdict, 'INSTANT_GO');
    assert.equal(goEradicate.deltaTMin, 3);

    // GHOST_RISK (standard: 22m est, 21m elapsed -> 1m left)
    const ghost = analyzeLobby(makeLobby({ elapsedSeconds: 21 * 60 }), 8);
    assert.equal(ghost.verdict, 'GHOST_RISK');

    // WAIT_LONG (standard: 22m est, 2m elapsed -> 20m left)
    const wait = analyzeLobby(makeLobby({ elapsedSeconds: 2 * 60 }), 8);
    assert.equal(wait.verdict, 'WAIT_LONG');

    // TRAP_STALLED (standard: 22m est, 26m elapsed -> -4m left)
    const stalled = analyzeLobby(makeLobby({ elapsedSeconds: 26 * 60 }), 8);
    assert.equal(stalled.verdict, 'TRAP_STALLED');
  });

  it('applies difficulty XP multipliers and colony sample bonus tag', () => {
    const baseLobby = makeLobby({
      modifiers: ['colony'],
      elapsedSeconds: 17 * 60,
    });
    const d6 = analyzeLobby(baseLobby, 6);
    const d10 = analyzeLobby(baseLobby, 10);

    assert.equal(d6.xpMultiplier, 2.0);
    assert.equal(d10.xpMultiplier, 4.0);
    assert.equal(d10.xpPerMin, d6.xpPerMin * 2);
    assert.ok(d6.sampleTagsRu.includes('+Много зелёных образцов'));
  });

  it('ranks multi-lobby OCR pastes with INSTANT_GO as best pick', () => {
    const raw = `AUTOMATON
MEGAFACTORY MISSIO
SABOTAGE SUPPLY BASES
40 MINUTES
Level 10
NewA
Level 11
NewB
12m 00s

TERMINID
COLONY MISSION
PURGE HATCHERIES
40 MINUTES
Level 100
VetA
Level 110
VetB
Level 50
ExpC
13m 00s

ILLUMINATE
LAUNCH ICBM
40 MINUTES
Level 90
VetX
Level 95
VetY
Level 80
VetZ
1m 00s`;

    const ranked = analyzeLobbiesFromOcr(raw, 8);
    assert.equal(ranked.length, 3);
    assert.equal(ranked[0].verdict, 'INSTANT_GO');
    assert.equal(ranked[0].lobby.faction, 'terminids');
    assert.ok(ranked[0].score > ranked[1].score);
    assert.equal(ranked[ranked.length - 1].verdict, 'TRAP_STALLED');
  });
});
