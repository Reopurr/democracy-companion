import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  RESOURCE_LIMITS,
  SAMPLE_HUD_OCR_TEXT,
  SAMPLE_PAYOUT_OCR_TEXT,
} from '../../data/constants';
import { createSandboxPreset } from '../../store/profileStorage';
import {
  detectOcrMode,
  parseHudOcr,
  parseSquadPayoutOcr,
} from '../hudOcrParser';

describe('hudOcrParser & medals cap 350', () => {
  it('uses updated medals cap of 350 while keeping rareSamples cap at 250', () => {
    assert.equal(RESOURCE_LIMITS.medals.cap, 350);
    assert.equal(RESOURCE_LIMITS.medals.max, 350);
    assert.equal(RESOURCE_LIMITS.rareSamples.cap, 250);

    const sandbox = createSandboxPreset();
    assert.equal(sandbox.resources.medals, 350);
    assert.equal(sandbox.resources.rareSamples, 250);
  });

  it('parses the exact real raw Helldivers 2 HUD OCR block (Ship Management / Esc)', () => {
    const raw = `30,980
940

R

83
/ 350

36

177

27

Level 23`;

    assert.equal(SAMPLE_HUD_OCR_TEXT, raw);

    const res = parseHudOcr(raw);
    assert.deepEqual(res.values, {
      level: 23,
      requisition: 30980,
      superCredits: 940,
      medals: 83,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
    });
    assert.equal(res.warnings.length, 0);
  });

  it('parses Warbonds screen raw OCR (SC + Medals only)', () => {
    const raw = `940

83
/ 350`;

    const res = parseHudOcr(raw);
    assert.deepEqual(res.values, {
      superCredits: 940,
      medals: 83,
    });
    assert.equal(res.warnings.length, 0);
  });

  it('handles wide captures matching references/hudOcrParser1-3 (FPS counter, SUPER CREDITS tab, /350 without space, Ends in timer)', () => {
    // Matches references/hudOcrParser2.png
    const warbondsWide = `222 FPS
Q WARBONDS SUPERSTORE SUPER CREDITS E
940
83
/350`;
    const wbRes = parseHudOcr(warbondsWide);
    assert.deepEqual(wbRes.values, {
      superCredits: 940,
      medals: 83,
    });
    assert.equal(wbRes.warnings.length, 0);

    // Matches references/hudOcrParser1.png and hudOcrParser3.png
    const shipWide = `240 FPS
30,980
940

R

83
/ 350

36

177

27

Level 23
Ends in: 3D 17H`;
    const shipRes = parseHudOcr(shipWide);
    assert.deepEqual(shipRes.values, {
      level: 23,
      requisition: 30980,
      superCredits: 940,
      medals: 83,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
    });
    assert.equal(shipRes.warnings.length, 0);
  });

  it('parses row-merged OCR variants (2-line and 1-line with /)', () => {
    const twoLine = `30,980 R 83 Level 23
940 / 350 36 177 27`;
    assert.deepEqual(parseHudOcr(twoLine).values, {
      level: 23,
      requisition: 30980,
      medals: 83,
      superCredits: 940,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
    });

    const twoLineLowSc = `30,980 R 83 Level 23
200 / 350 36 177 27`;
    assert.deepEqual(parseHudOcr(twoLineLowSc).values, {
      level: 23,
      requisition: 30980,
      medals: 83,
      superCredits: 200,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
    });

    const oneLine = '30,980 R 83 Level 23 / 940 / 350 36 177 27';
    assert.deepEqual(parseHudOcr(oneLine).values, {
      level: 23,
      requisition: 30980,
      medals: 83,
      superCredits: 940,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
    });
  });

  it('ignores XP fractions like 2,044 / 2,500 and still supports legacy / 250 anchor', () => {
    const rawWithXp = `30,980
940

R

83
/ 350

36

177

27

Level 23
2,044 / 2,500`;

    assert.deepEqual(parseHudOcr(rawWithXp).values, {
      level: 23,
      requisition: 30980,
      superCredits: 940,
      medals: 83,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
    });

    const legacyAnchor = `12,400
550
120 / 250
45
12
3`;
    assert.deepEqual(parseHudOcr(legacyAnchor).values, {
      requisition: 12400,
      superCredits: 550,
      medals: 120,
      commonSamples: 45,
      rareSamples: 12,
      superSamples: 3,
    });
  });

  it('parses labeled EN text with caps and OCR typos', () => {
    const raw = `Level 42
Requisition 44,2OO / 50,000
Medals 318 / 35O
Super Credits 89O
Common Samples 435 / 500
Rare Samples l8O / 250
Super Samples 88 / l00`;

    const res = parseHudOcr(raw);
    assert.deepEqual(res.values, {
      level: 42,
      requisition: 44200,
      medals: 318,
      superCredits: 890,
      commonSamples: 435,
      rareSamples: 180,
      superSamples: 88,
    });
    assert.equal(res.warnings.length, 0);
  });

  it('parses single-line paste containing multiple / cap values', () => {
    const raw = 'Common 320 / 500  Rare 140 / 250  Super 42 / 100';
    const res = parseHudOcr(raw);
    assert.deepEqual(res.values, {
      commonSamples: 320,
      rareSamples: 140,
      superSamples: 42,
    });
  });

  it('parses Russian labels and clamps values to resource caps', () => {
    const raw = `Уровень 200
Реквизиция 65000
Медали 400
Суперкредиты 1250
Зелёные 550
Оранжевые 280
Розовые 120`;

    const res = parseHudOcr(raw);
    assert.deepEqual(res.values, {
      level: 150,
      requisition: 50000,
      medals: 350,
      superCredits: 1250,
      commonSamples: 500,
      rareSamples: 250,
      superSamples: 100,
    });
  });

  it('falls back to cap ratios and positional numbers for unlabeled dumps', () => {
    const ratios = parseHudOcr('38500/50000 310/350 440/500 185/250 88/100');
    assert.deepEqual(ratios.values, {
      requisition: 38500,
      medals: 310,
      commonSamples: 440,
      rareSamples: 185,
      superSamples: 88,
    });

    const positional = parseHudOcr('120\n45\n12');
    assert.deepEqual(positional.values, {
      commonSamples: 120,
      rareSamples: 45,
      superSamples: 12,
    });
    assert.equal(positional.warnings.length, 1);
  });

  it('parses the exact real Russian HUD OCR dump with spaced thousands and Уровень', () => {
    const raw = `30 980 R
940

83
/350

36

177

27

Уровень 23`;

    const res = parseHudOcr(raw);
    assert.deepEqual(res.values, {
      requisition: 30980,
      superCredits: 940,
      medals: 83,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
      level: 23,
    });
    assert.equal(res.warnings.length, 0);
  });

  it('parses Russian OCR variants (Ур., УР., NBSP, Cyrillic Р, omitted R, /250, glued Р, row-merged)', () => {
    const urDot = `16\u00A0373 R
940

83
/350

36

177

27

Ур. 23`;
    assert.deepEqual(parseHudOcr(urDot).values, {
      requisition: 16373,
      superCredits: 940,
      medals: 83,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
      level: 23,
    });

    const cyrillicR = `16 373 Р
940

83
/250

36

177

27

УР. 23`;
    assert.deepEqual(parseHudOcr(cyrillicR).values, {
      requisition: 16373,
      superCredits: 940,
      medals: 83,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
      level: 23,
    });

    const omittedR = `16 373
940

83
/350

36

177

27

Уровень 23`;
    assert.deepEqual(parseHudOcr(omittedR).values, {
      requisition: 16373,
      superCredits: 940,
      medals: 83,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
      level: 23,
    });

    const gluedCyrillicR = `30 980Р
940

83
/350

36

177

27

Ур. 23`;
    assert.deepEqual(parseHudOcr(gluedCyrillicR).values, {
      requisition: 30980,
      superCredits: 940,
      medals: 83,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
      level: 23,
    });

    const twoLineRu = `30 980 Р 83 УР. 23
940 / 350 36 177 27`;
    assert.deepEqual(parseHudOcr(twoLineRu).values, {
      requisition: 30980,
      medals: 83,
      level: 23,
      superCredits: 940,
      commonSamples: 36,
      rareSamples: 177,
      superSamples: 27,
    });

    const standaloneRu = `16 373 Р
Ур. 23`;
    assert.deepEqual(parseHudOcr(standaloneRu).values, {
      requisition: 16373,
      level: 23,
    });
  });
});

describe('detectOcrMode & parseSquadPayoutOcr', () => {
  it('detects hud vs payout mode accurately', () => {
    assert.equal(detectOcrMode(SAMPLE_HUD_OCR_TEXT), 'hud');
    assert.equal(detectOcrMode('940\n83 / 250'), 'hud');
    assert.equal(detectOcrMode('16 373 Р\nУр. 23'), 'hud');
    assert.equal(detectOcrMode(''), 'hud');
    assert.equal(detectOcrMode(SAMPLE_PAYOUT_OCR_TEXT), 'payout');
    assert.equal(
      detectOcrMode('ВЫПЛАТА ОТРЯДУ\nОБРАЗЦЫ 12 4\nВАЛЮТА 4 200 10\nОПЫТ 950'),
      'payout'
    );
  });

  it('parses the real SQUAD PAYOUT dump (2 sample types, R artifact ignored, XP badge)', () => {
    const res = parseSquadPayoutOcr(SAMPLE_PAYOUT_OCR_TEXT);
    assert.deepEqual(res.deltas, {
      commonSamples: 23,
      rareSamples: 3,
      superSamples: 0,
      requisition: 5315,
      medals: 10,
    });
    assert.equal(res.xp, 1185);
    assert.equal(res.samplesAmbiguous, true);
    assert.equal(res.warnings.length, 0);

    const inline = 'SQUAD PAYOUT SAMPLES: 23, 3 CURRENCY: R, 5,315, 10 XP: 1,185';
    assert.equal(detectOcrMode(inline), 'payout');
    const inlineRes = parseSquadPayoutOcr(inline);
    assert.deepEqual(inlineRes.deltas, {
      commonSamples: 23,
      rareSamples: 3,
      superSamples: 0,
      requisition: 5315,
      medals: 10,
    });
    assert.equal(inlineRes.xp, 1185);
    assert.equal(inlineRes.samplesAmbiguous, true);
  });

  it('handles 3 sample types (unambiguous) and 1 sample type (ambiguous)', () => {
    const threeSamples = `SQUAD PAYOUT
SAMPLES
18
12
6
CURRENCY
R
7,450
15
XP
2,040`;
    const res3 = parseSquadPayoutOcr(threeSamples);
    assert.deepEqual(res3.deltas, {
      commonSamples: 18,
      rareSamples: 12,
      superSamples: 6,
      requisition: 7450,
      medals: 15,
    });
    assert.equal(res3.samplesAmbiguous, false);
    assert.equal(res3.xp, 2040);

    const oneSample = `SQUAD PAYOUT
SAMPLES
7
CURRENCY
3,100
8`;
    const res1 = parseSquadPayoutOcr(oneSample);
    assert.deepEqual(res1.deltas, {
      commonSamples: 7,
      rareSamples: 0,
      superSamples: 0,
      requisition: 3100,
      medals: 8,
    });
    assert.equal(res1.samplesAmbiguous, true);
    assert.equal(res1.xp, undefined);
  });

  it('parses Russian SQUAD PAYOUT dump with spaced thousands and Cyrillic Р', () => {
    const ruDump = `ВЫПЛАТА ОТРЯДУ

ОБРАЗЦЫ
19
11
3

ВАЛЮТА
Р
6 420
12

ОПЫТ
1 840`;
    assert.equal(detectOcrMode(ruDump), 'payout');
    const res = parseSquadPayoutOcr(ruDump);
    assert.deepEqual(res.deltas, {
      commonSamples: 19,
      rareSamples: 11,
      superSamples: 3,
      requisition: 6420,
      medals: 12,
    });
    assert.equal(res.samplesAmbiguous, false);
    assert.equal(res.xp, 1840);
    assert.equal(res.warnings.length, 0);
  });

  it('recovers from real broken Windows OCR SQUAD PAYOUT dump (escaped D 34, icon-twin 1 31, escaped : 5, glued Ö7, duplicate XP)', () => {
    const brokenDump = `D 34
SQUAD PAYOUT
SAMPLES
1 31
CURRENCY
R 2850
: 5
Ö7
XP
XP
780`;

    assert.equal(detectOcrMode(brokenDump), 'payout');
    const res = parseSquadPayoutOcr(brokenDump);
    assert.deepEqual(res.deltas, {
      requisition: 2850,
      medals: 7,
      commonSamples: 34,
      rareSamples: 31,
      superSamples: 5,
    });
    assert.equal(res.xp, 780);
    assert.equal(res.samplesAmbiguous, false);
    assert.equal(res.warnings.length, 0);
  });

  it('extracts glued icon prefixes (©7, O7, ®12) and pre-header 0/O candidates, and maps 2 samples to common+rare', () => {
    const gluedDump = `0 18
SQUAD PAYOUT
SAMPLES
©9
CURRENCY
R 4200
:: 3
®12
XP
910`;
    const res = parseSquadPayoutOcr(gluedDump);
    assert.deepEqual(res.deltas, {
      requisition: 4200,
      medals: 12,
      commonSamples: 18,
      rareSamples: 9,
      superSamples: 3,
    });
    assert.equal(res.xp, 910);
    assert.equal(res.samplesAmbiguous, false);

    const twoSamplesGluedMedal = `SQUAD PAYOUT
SAMPLES
14
6
CURRENCY
R 3100
O7`;
    const res2 = parseSquadPayoutOcr(twoSamplesGluedMedal);
    assert.deepEqual(res2.deltas, {
      requisition: 3100,
      medals: 7,
      commonSamples: 14,
      rareSamples: 6,
      superSamples: 0,
    });
    assert.equal(res2.samplesAmbiguous, true);
  });

  it('uses R / Р anchor in CURRENCY to recover samples spilled before R (real dump)', () => {
    const spilledDump = `SQUAD PAYOUT
SAMPLES
16
CURRENCY
12
R
4,240
6
XP
860`;

    assert.equal(detectOcrMode(spilledDump), 'payout');
    const res = parseSquadPayoutOcr(spilledDump);
    assert.deepEqual(res.deltas, {
      commonSamples: 16,
      rareSamples: 12,
      superSamples: 0,
      requisition: 4240,
      medals: 6,
    });
    assert.equal(res.samplesAmbiguous, true);
    assert.equal(res.xp, 860);
    assert.equal(res.warnings.length, 0);

    // Cyrillic Р anchor variant
    const ruSpilledDump = `ВЫПЛАТА ОТРЯДУ
ОБРАЗЦЫ
16
ВАЛЮТА
12
Р
4 240
6
ОПЫТ
860`;
    const ruRes = parseSquadPayoutOcr(ruSpilledDump);
    assert.deepEqual(ruRes.deltas, {
      commonSamples: 16,
      rareSamples: 12,
      superSamples: 0,
      requisition: 4240,
      medals: 6,
    });
    assert.equal(ruRes.samplesAmbiguous, true);
    assert.equal(ruRes.xp, 860);
  });

  it('guards against swapped requisition and medals when R is missing and never assigns >= 100 to medals', () => {
    const noRSpilled = `SQUAD PAYOUT
SAMPLES
16
CURRENCY
12
4,240
6
XP
860`;
    const res = parseSquadPayoutOcr(noRSpilled);
    assert.deepEqual(res.deltas, {
      commonSamples: 16,
      rareSamples: 12,
      superSamples: 0,
      requisition: 4240,
      medals: 6,
    });
    assert.equal(res.samplesAmbiguous, true);
    assert.equal(res.xp, 860);

    const noRNoMedals = `SQUAD PAYOUT
SAMPLES
16
CURRENCY
12
4,240`;
    const resNoMedals = parseSquadPayoutOcr(noRNoMedals);
    assert.equal(resNoMedals.deltas.medals, undefined);
    assert.deepEqual(resNoMedals.deltas, {
      commonSamples: 16,
      rareSamples: 12,
      superSamples: 0,
      requisition: 4240,
    });

    const bogusLargeMedals = `SQUAD PAYOUT
SAMPLES
16
12
CURRENCY
R
4,240
150`;
    const resLarge = parseSquadPayoutOcr(bogusLargeMedals);
    assert.equal(resLarge.deltas.requisition, 4240);
    assert.equal(resLarge.deltas.medals, undefined);
  });
});
