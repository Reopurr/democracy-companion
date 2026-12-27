import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  classifyPlayerRole,
  fixOcrDigits,
  parseLobbiesFromOcr,
} from '@/engine/lobbyParser';

describe('lobbyParser', () => {
  it('fixes common OCR digit typos', () => {
    assert.equal(fixOcrDigits('l5O'), 150);
    assert.equal(fixOcrDigits('6O'), 60);
    assert.equal(fixOcrDigits('lS'), 15);
    assert.equal(fixOcrDigits('O8'), 8);
    assert.equal(fixOcrDigits('4O'), 40);
    assert.equal(fixOcrDigits('B2'), 82);
    assert.equal(fixOcrDigits('abc'), null);
  });

  it('classifies player roles by level', () => {
    assert.equal(classifyPlayerRole(150), 'veteran');
    assert.equal(classifyPlayerRole(80), 'veteran');
    assert.equal(classifyPlayerRole(60), 'experienced');
    assert.equal(classifyPlayerRole(30), 'experienced');
    assert.equal(classifyPlayerRole(25), 'mid');
    assert.equal(classifyPlayerRole(19), 'rookie');
    assert.equal(classifyPlayerRole(8), 'rookie');
  });

  it('parses exact broken OCR example from SPEC.md', () => {
    const raw = `AUTOMATON
MEGAFACTORY MISSIO
SABOTAGE SUPPLY BASES
abotage the Megafactory's fuel and mmunition depots.
40 MINUTES
lapsed time on surface
Level 8
Duke#5333
Level 60
StaringScarab25
1m 16s`;

    const lobbies = parseLobbiesFromOcr(raw);
    assert.equal(lobbies.length, 1);

    const lobby = lobbies[0];
    assert.equal(lobby.faction, 'automatons');
    assert.equal(lobby.missionMatch?.id, 'sabotage-supply-bases');
    assert.ok(lobby.modifiers.includes('megafactory'));
    assert.equal(lobby.timeLimitMin, 40);
    assert.equal(lobby.elapsedSeconds, 76);
    assert.equal(lobby.partySize, 2);
    assert.deepEqual(
      lobby.players.map((p) => ({ name: p.name, level: p.level, role: p.role })),
      [
        { name: 'Duke#5333', level: 8, role: 'rookie' },
        { name: 'StaringScarab25', level: 60, role: 'experienced' },
      ]
    );
    assert.ok(lobby.confidence >= 0.9);
  });

  it('parses OCR digit typos in levels, time limits, and elapsed timers', () => {
    const raw = `TERMINI
COLONY MISSIO
PURGE HATCHER
4O MINUTES
lapsed time
Level l5O
DemocracyHero
Level 6O
Helldiver_2
lSm O8s`;

    const lobbies = parseLobbiesFromOcr(raw);
    assert.equal(lobbies.length, 1);

    const lobby = lobbies[0];
    assert.equal(lobby.faction, 'terminids');
    assert.equal(lobby.missionMatch?.id, 'purge-hatcheries');
    assert.ok(lobby.modifiers.includes('colony'));
    assert.equal(lobby.timeLimitMin, 40);
    assert.equal(lobby.elapsedSeconds, 15 * 60 + 8);
    assert.equal(lobby.players[0].level, 150);
    assert.equal(lobby.players[0].role, 'veteran');
    assert.equal(lobby.players[1].level, 60);
  });

  it('recognizes Illuminate, truncated words, blitz, eradicate, and defense missions', () => {
    const overship = parseLobbiesFromOcr(`ILLUMIN
CITY MISSIO
Take Down Oversight
40 MINUTES
2m 10s`);
    assert.equal(overship[0].faction, 'illuminate');
    assert.equal(overship[0].missionMatch?.id, 'take-down-overship');
    assert.ok(overship[0].modifiers.includes('city'));

    const blitz = parseLobbiesFromOcr(`TERMINID
Blitz: Search and Destroy
l2 MINUTES
4m 05s`);
    assert.equal(blitz[0].faction, 'terminids');
    assert.equal(blitz[0].missionMatch?.id, 'blitz-search-and-destroy');
    assert.equal(blitz[0].timeLimitMin, 12);
    assert.equal(blitz[0].elapsedSeconds, 245);

    const defense = parseLobbiesFromOcr(`AUTOMAT
Evacuate High-Value Assets
20 MINUTES
8m 30s`);
    assert.equal(defense[0].missionMatch?.id, 'evacuate-high-value-assets');
    assert.equal(defense[0].timeLimitMin, 20);
  });

  it('splits 3 lobbies pasted back-to-back with and without blank lines', () => {
    const withBlanks = `AUTOMATON
MEGAFACTORY MISSIO
SABOTAGE SUPPLY BASES
40 MINUTES
Level 85
HostBot
1m 16s

TERMINID
COLONY MISSION
PURGE HATCHERIES
40 MINUTES
Level 120
BugSlayer
14m 00s

ILLUMINATE
ERADICATE ILLUMINATE FORCES
15 MINUTES
Level 90
SquidHunter
4m 30s`;

    const parsedBlanks = parseLobbiesFromOcr(withBlanks);
    assert.equal(parsedBlanks.length, 3);
    assert.equal(parsedBlanks[0].faction, 'automatons');
    assert.equal(parsedBlanks[1].faction, 'terminids');
    assert.equal(parsedBlanks[2].faction, 'illuminate');

    const compact = `AUTOMATON
SABOTAGE SUPPLY BASES
40 MINUTES
Level 85
HostOne
1m 16s
TERMINID
PURGE HATCHERIES
40 MINUTES
Level 120
HostTwo
12m 00s
ILLUMINATE
ERADICATE ILLUMINATE FORCES
15 MINUTES
Level 90
HostThree
5m 00s`;

    const parsedCompact = parseLobbiesFromOcr(compact);
    assert.equal(parsedCompact.length, 3);
    assert.equal(parsedCompact[0].players[0].name, 'HostOne');
    assert.equal(parsedCompact[1].players[0].name, 'HostTwo');
    assert.equal(parsedCompact[2].players[0].name, 'HostThree');
  });

  it('does not split on faction-like nickname following a Level line', () => {
    const raw = `TERMINID
LAUNCH ICBM
40 MINUTES
Level 85
AutomatonKiller
Level 40
TerminidFan
10m 00s`;

    const lobbies = parseLobbiesFromOcr(raw);
    assert.equal(lobbies.length, 1);
    assert.equal(lobbies[0].faction, 'terminids');
    assert.equal(lobbies[0].partySize, 2);
    assert.equal(lobbies[0].players[0].name, 'AutomatonKiller');
    assert.equal(lobbies[0].players[1].name, 'TerminidFan');
  });

  it('parses single PowerToys OCR card with blank lines, shuffled order, and level > 150', () => {
    const raw = `TERMINID

COLONY MISSION

BLITZ: SEARCH AND DESTROY

Locate and destroy Terminid structures.

12 MINUTES

Elapsed time on surface

Level 20

5m 29s

Level 175

Nero

Level 34

Roye Lee`;

    for (const input of [raw, raw.replace(/\n\n/g, '\n\n\n')]) {
      const lobbies = parseLobbiesFromOcr(input);
      assert.equal(lobbies.length, 1);

      const lobby = lobbies[0];
      assert.equal(lobby.faction, 'terminids');
      assert.equal(lobby.missionMatch?.id, 'blitz-search-and-destroy');
      assert.ok(lobby.modifiers.includes('colony'));
      assert.equal(lobby.timeLimitMin, 12);
      assert.equal(lobby.elapsedSeconds, 5 * 60 + 29);
      assert.equal(lobby.partySize, 3);
      assert.deepEqual(
        lobby.players.map((p) => ({ name: p.name, level: p.level, role: p.role })),
        [
          { name: 'Diver #1', level: 20, role: 'mid' },
          { name: 'Nero', level: 175, role: 'veteran' },
          { name: 'Roye Lee', level: 34, role: 'experienced' },
        ]
      );
    }
  });

  it('validates levels up to 999 and prevents metadata lines from being captured as nicknames', () => {
    const bounds = parseLobbiesFromOcr(`TERMINID
LAUNCH ICBM
40 MINUTES
Level 0
ZeroGuy
Level 175
Nero
Level 999
MaxDiver
Level 1000
TooHigh
10m 00s`);

    assert.equal(bounds.length, 1);
    assert.deepEqual(
      bounds[0].players.map((p) => ({ name: p.name, level: p.level, role: p.role })),
      [
        { name: 'Nero', level: 175, role: 'veteran' },
        { name: 'MaxDiver', level: 999, role: 'veteran' },
      ]
    );

    const metadataLines = [
      '5м 29с',
      '05:29',
      '12 MINUTES',
      'Elapsed time on surface',
      'Locate and destroy Terminid structures.',
      'Level 45',
    ];

    for (const meta of metadataLines) {
      const parsed = parseLobbiesFromOcr(`TERMINID
BLITZ: SEARCH AND DESTROY
Level 20
${meta}`);
      assert.equal(parsed.length, 1);
      assert.equal(parsed[0].players[0].level, 20);
      assert.equal(parsed[0].players[0].name, 'Diver #1');
      if (meta === '5м 29с' || meta === '05:29') {
        assert.equal(parsed[0].elapsedSeconds, 5 * 60 + 29);
      }
      if (meta === '12 MINUTES') {
        assert.equal(parsed[0].timeLimitMin, 12);
      }
      if (meta === 'Level 45') {
        assert.equal(parsed[0].partySize, 2);
        assert.equal(parsed[0].players[1].level, 45);
      }
    }
  });

  it('splits 2 blocks separated by explicit delimiters even with internal blank lines', () => {
    for (const sep of ['---', '===', '***']) {
      const raw = `TERMINID

COLONY MISSION

BLITZ: SEARCH AND DESTROY

12 MINUTES

Level 20

5m 29s

Level 175

Nero
${sep}
AUTOMATON

MEGAFACTORY MISSIO

SABOTAGE SUPPLY BASES

40 MINUTES

Elapsed time on surface

Level 85

HostBot

1m 16s`;

      const lobbies = parseLobbiesFromOcr(raw);
      assert.equal(lobbies.length, 2);
      assert.equal(lobbies[0].faction, 'terminids');
      assert.equal(lobbies[0].missionMatch?.id, 'blitz-search-and-destroy');
      assert.equal(lobbies[0].elapsedSeconds, 329);
      assert.equal(lobbies[0].players.length, 2);
      assert.equal(lobbies[0].players[1].name, 'Nero');
      assert.equal(lobbies[1].faction, 'automatons');
      assert.equal(lobbies[1].missionMatch?.id, 'sabotage-supply-bases');
      assert.equal(lobbies[1].elapsedSeconds, 76);
      assert.equal(lobbies[1].players[0].name, 'HostBot');
    }
  });

  it('semantically splits 2 blocks without delimiters when each block has blank lines', () => {
    const byFaction = `TERMINID

COLONY MISSION

BLITZ: SEARCH AND DESTROY

Locate and destroy Terminid structures.

12 MINUTES

Elapsed time on surface

Level 20

5m 29s

Level 175

Nero

Level 34

Roye Lee



AUTOMATON

MEGAFACTORY MISSIO

SABOTAGE SUPPLY BASES

abotage the Megafactory's fuel and mmunition depots.

40 MINUTES

Elapsed time on surface

Level 8

Duke#5333

Level 60

StaringScarab25

1m 16s`;

    const factionResult = parseLobbiesFromOcr(byFaction);
    assert.equal(factionResult.length, 2);
    assert.equal(factionResult[0].faction, 'terminids');
    assert.equal(factionResult[0].missionMatch?.id, 'blitz-search-and-destroy');
    assert.equal(factionResult[0].elapsedSeconds, 329);
    assert.equal(factionResult[0].partySize, 3);
    assert.equal(factionResult[0].players[0].name, 'Diver #1');
    assert.equal(factionResult[0].players[1].name, 'Nero');
    assert.equal(factionResult[0].players[2].name, 'Roye Lee');
    assert.equal(factionResult[1].faction, 'automatons');
    assert.equal(factionResult[1].missionMatch?.id, 'sabotage-supply-bases');
    assert.equal(factionResult[1].elapsedSeconds, 76);
    assert.equal(factionResult[1].partySize, 2);

    const byMissionHeader = `COLONY MISSION

BLITZ: SEARCH AND DESTROY

12 MINUTES

Level 20

5m 29s

Level 175

Nero

CITY MISSION

PURGE HATCHERIES

40 MINUTES

Level 95

LibertyPrime

13m 20s`;

    const headerResult = parseLobbiesFromOcr(byMissionHeader);
    assert.equal(headerResult.length, 2);
    assert.equal(headerResult[0].missionMatch?.id, 'blitz-search-and-destroy');
    assert.equal(headerResult[0].elapsedSeconds, 329);
    assert.equal(headerResult[1].missionMatch?.id, 'purge-hatcheries');
    assert.equal(headerResult[1].elapsedSeconds, 13 * 60 + 20);
  });

  it('returns empty array for empty or pure garbage input', () => {
    assert.deepEqual(parseLobbiesFromOcr(''), []);
    assert.deepEqual(parseLobbiesFromOcr('   \n\n  '), []);
    assert.deepEqual(parseLobbiesFromOcr('lorem ipsum dolor sit amet'), []);
  });
});
