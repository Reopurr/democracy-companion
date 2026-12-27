import { clampResourceValue } from '@/data/constants';
import type { ResourceBalances, ResourceKey } from '@/types';

export interface HudOcrParseResult {
  values: Partial<ResourceBalances>;
  matchedFields: ResourceKey[];
  warnings: string[];
}

export type OcrMode = 'hud' | 'payout';

export interface SquadPayoutParseResult {
  deltas: Partial<ResourceBalances>;
  xp?: number;
  samplesAmbiguous: boolean;
  matchedFields: ResourceKey[];
  warnings: string[];
}

function fixNumericToken(raw: string): number | null {
  // Reject tokens without any real ASCII digit so icon artifacts like "R", "S", "SC", "O", "l" never become numbers
  if (!/[0-9]/.test(raw)) return null;

  const normalized = raw
    .replace(/[OoОо]/g, '0')
    .replace(/[lI|]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[,.\s\u00A0\u202F\u2009]/g, '')
    .trim();

  if (!/^\d+$/.test(normalized)) return null;
  const parsed = Number.parseInt(normalized, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

// Match numbers with optional comma/dot/NBSP thousands separators or strict 1-3 + 3-digit horizontal-space thousands
const DIGIT_CHAR = '[0-9OoОоlI|Ss]';
const HSPACE = '[ \\t\\u00A0\\u202F]';
const NUMBER_TOKEN = `(${DIGIT_CHAR}{1,3}(?:[,\\.\\u00A0\\u202F]${DIGIT_CHAR}{3})+|${DIGIT_CHAR}{1,3}(?:${HSPACE}+${DIGIT_CHAR}{3})(?!${DIGIT_CHAR})|${DIGIT_CHAR}+(?:[,\\.]${DIGIT_CHAR}+)?)`;

// Pure token matcher used when scanning raw HUD text without labels (no ASCII spaces inside)
const PURE_NUM_TOKEN_GLOBAL = new RegExp(
  `(?<![A-Za-zА-Яа-яЁё0-9])(${DIGIT_CHAR}{1,3}(?:[,\\.\\u00A0\\u202F]${DIGIT_CHAR}{3})+|${DIGIT_CHAR}+(?:[,\\.]${DIGIT_CHAR}+)?)(?![A-Za-zА-Яа-яЁё0-9])`,
  'g'
);

// Pure token matcher allowing strict 1-3 + horizontal space + 3-digit thousands (for beforeAnchor / Requisition)
const PURE_NUM_TOKEN_SPACED_GLOBAL = new RegExp(
  `(?<![A-Za-zА-Яа-яЁё0-9])(${DIGIT_CHAR}{1,3}(?:[,\\.\\u00A0\\u202F]${DIGIT_CHAR}{3})+|${DIGIT_CHAR}{1,3}[ \\t]${DIGIT_CHAR}{3}(?!${DIGIT_CHAR})|${DIGIT_CHAR}+(?:[,\\.]${DIGIT_CHAR}+)?)(?![A-Za-zА-Яа-яЁё0-9])`,
  'g'
);

const LEVEL_REGEX = /(?<![A-Za-zА-Яа-яЁё])(?:level|lvl|уровень|ур\.?)\s*[:\-]?\s*([0-9OoОоlI|Ss]+)/i;

const LABEL_PATTERNS: Array<{ key: ResourceKey; regex: RegExp }> = [
  {
    key: 'level',
    regex: new RegExp(
      `(?<![A-Za-zА-Яа-яЁё])(?:level|lvl|уровень|ур\\.?)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`,
      'i'
    ),
  },
  {
    key: 'requisition',
    regex: new RegExp(
      `(?<![A-Za-zА-Яа-яЁё])(?:requisition(?:\\s+slips)?|реквизици[яи]|req\\.?|[RР](?![A-Za-zА-Яа-яЁё]))\\s*[:\\-]?\\s*${NUMBER_TOKEN}`,
      'i'
    ),
  },
  {
    key: 'requisition',
    regex: new RegExp(
      `(?<![A-Za-zА-Яа-яЁё0-9])${NUMBER_TOKEN}[ \\t\\u00A0\\u202F]*[RР](?![A-Za-zА-Яа-яЁё0-9])`,
      'i'
    ),
  },
  {
    key: 'medals',
    regex: new RegExp(`(?:medals?|медал[ьи]|медалей)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`, 'i'),
  },
  {
    key: 'superCredits',
    regex: new RegExp(
      `(?:super\\s*credits?|супер\\s*кредит[ыов]?|\\bSC\\b)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`,
      'i'
    ),
  },
  {
    key: 'commonSamples',
    regex: new RegExp(
      `(?:common(?:\\s+samples?)?|обычн[ыех]+|зел[её]н[ыех]+)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`,
      'i'
    ),
  },
  {
    key: 'rareSamples',
    regex: new RegExp(
      `(?:rare(?:\\s+samples?)?|редк[иех]+|оранж[евыех]*)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`,
      'i'
    ),
  },
  {
    key: 'superSamples',
    regex: new RegExp(
      `(?:super\\s*samples?|супер[\\s\\-]*образц[ыов]?|розов[ыех]+)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`,
      'i'
    ),
  },
];

// Explicit multi-letter resource labels paired with a numeric value on the same line
// (excludes Level, bare tab headers like "SUPER CREDITS", and icon artifacts "R" / "SC")
const EXPLICIT_VALUED_LABEL_PATTERNS: RegExp[] = [
  new RegExp(`(?:requisition(?:\\s+slips)?|реквизици[яи]|req\\.)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`, 'i'),
  new RegExp(`(?:medals?|медал[ьи]|медалей)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`, 'i'),
  new RegExp(`(?:super\\s*credits?|супер\\s*кредит[ыов]?)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`, 'i'),
  new RegExp(`(?:common(?:\\s+samples?)?|обычн[ыех]+|зел[её]н[ыех]+)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`, 'i'),
  new RegExp(`(?:rare(?:\\s+samples?)?|редк[иех]+|оранж[евыех]*)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`, 'i'),
  new RegExp(`(?:super\\s*samples?|супер[\\s\\-]*образц[ыов]?|розов[ыех]+)\\s*[:\\-]?\\s*${NUMBER_TOKEN}`, 'i'),
];

function hasExplicitValuedResourceLabel(input: string): boolean {
  const lines = input.split(/\r?\n/);
  for (const line of lines) {
    for (const regex of EXPLICIT_VALUED_LABEL_PATTERNS) {
      const m = line.match(regex);
      if (m?.[1] && fixNumericToken(m[1]) !== null) {
        return true;
      }
    }
  }
  return false;
}

// Other known HUD cap ratios that indicate a labeled/ratio dump rather than raw HD2 corner OCR
const OTHER_CAP_RATIO_REGEX =
  /\/\s*(?:5[0OoОо][,.\s\u00A0]?[0OoОо]{3}|5[0OoОо]{2}|[1lI|][0OoОо]{2})(?![0-9OoОоlI|Ss])/;

// Medals denominator anchor: "/ 350" or "/ 250" (never matches "/ 2500")
const MEDAL_ANCHOR_REGEX =
  /\/\s*([32][5Ss][0OoОо])(?![0-9OoОоlI|Ss,.][0-9OoОоlI|Ss])/;

function extractPureNumbers(
  segment: string,
  allowSpacedThousands = false
): number[] {
  const result: number[] = [];
  const matcher = allowSpacedThousands
    ? PURE_NUM_TOKEN_SPACED_GLOBAL
    : PURE_NUM_TOKEN_GLOBAL;
  matcher.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = matcher.exec(segment)) !== null) {
    const num = fixNumericToken(m[1]);
    if (num !== null) {
      result.push(num);
    }
  }
  return result;
}

function stripNonMedalFractions(text: string): string {
  // Remove fractions like "2,044 / 2,500" or "2 044 / 2 500" (same line or across newline) whose denominator is NOT 350 or 250.
  // Check trailing "/ 350" or "/ 250" in the callback (never in regex lookahead) so the denominator cannot backtrack.
  const numPat = `${DIGIT_CHAR}{1,3}(?:[,\\.\\u00A0\\u202F ]${DIGIT_CHAR}{3})+|${DIGIT_CHAR}+`;
  const fractionRegex = new RegExp(
    `(?<![0-9OoОоlI|Ss])(${numPat})[ \\t\\r\\n]*/[ \\t]*(${numPat})(?![0-9OoОоlI|Ss])`,
    'g'
  );
  return text.replace(
    fractionRegex,
    (full, _num: string, denomRaw: string, offset: number, source: string) => {
      const denom = fixNumericToken(denomRaw);
      if (denom === 350 || denom === 250) {
        return full;
      }
      const rest = source.slice(offset + full.length);
      if (/^[ \t]*\/[ \t]*[32][5Ss][0OoОо](?![0-9OoОоlI|Ss])/.test(rest)) {
        return full;
      }
      return ' ';
    }
  );
}

function assignField(
  values: Partial<ResourceBalances>,
  matched: Set<ResourceKey>,
  key: ResourceKey,
  rawToken: string
): void {
  if (matched.has(key)) return;
  const num = fixNumericToken(rawToken);
  if (num === null) return;
  values[key] = clampResourceValue(key, num);
  matched.add(key);
}

function setClamped(
  values: Partial<ResourceBalances>,
  matched: Set<ResourceKey>,
  key: ResourceKey,
  rawNumber: number
): void {
  values[key] = clampResourceValue(key, rawNumber);
  matched.add(key);
}

function parseRawHudByMedalAnchor(input: string): HudOcrParseResult | null {
  if (hasExplicitValuedResourceLabel(input)) return null;
  if (OTHER_CAP_RATIO_REGEX.test(input)) return null;

  const anchorCheck = input.match(MEDAL_ANCHOR_REGEX);
  if (!anchorCheck) return null;

  const values: Partial<ResourceBalances> = {};
  const matched = new Set<ResourceKey>();
  const warnings: string[] = [];

  // Strip FPS counters (e.g. "222 FPS", "240 FPS") captured from the top-left overlay
  let working = input.replace(/\b\d+\s*fps\b/gi, ' ');

  // Step A: Extract Level and remove that phrase from the token stream
  const levelMatch = working.match(LEVEL_REGEX);
  if (levelMatch?.[1]) {
    assignField(values, matched, 'level', levelMatch[1]);
    working = working.replace(levelMatch[0], ' ');
  }

  // Detach any glued currency glyph (Latin R or Cyrillic Р) immediately following a digit
  working = working.replace(/(?<=[0-9OoОоlI|Ss])[RР](?![A-Za-zА-Яа-яЁё0-9])/gi, ' ');

  // Step B: Remove non-medal fractions (e.g., XP "2,044 / 2,500" or "2 044 / 2 500")
  working = stripNonMedalFractions(working);

  // Step C: Locate medal cap anchor "/ 350" or "/ 250"
  const anchorMatch = working.match(MEDAL_ANCHOR_REGEX);
  if (!anchorMatch || anchorMatch.index === undefined) return null;

  const capVal = fixNumericToken(anchorMatch[1]) ?? 350;
  const beforeAnchor = working.slice(0, anchorMatch.index);
  const afterAnchor = working.slice(anchorMatch.index + anchorMatch[0].length);

  // Check Step D1: 2-line row-merged OCR layout, e.g.:
  //   30,980 R 83 Level 23
  //   940 / 350 36 177 27
  const beforeLines = beforeAnchor
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const lastBeforeLine = beforeLines[beforeLines.length - 1] ?? '';
  const anchorLineNums = extractPureNumbers(lastBeforeLine, true);
  const prevNonEmptyNumLines = beforeLines
    .slice(0, -1)
    .map((l) => extractPureNumbers(l, true))
    .filter((nums) => nums.length > 0);

  let resolvedBefore = false;
  if (
    anchorLineNums.length === 1 &&
    prevNonEmptyNumLines.length === 1 &&
    prevNonEmptyNumLines[0].length === 2
  ) {
    const [reqCandidate, medalsCandidate] = prevNonEmptyNumLines[0];
    if (medalsCandidate <= capVal) {
      setClamped(values, matched, 'requisition', reqCandidate);
      setClamped(values, matched, 'medals', medalsCandidate);
      setClamped(values, matched, 'superCredits', anchorLineNums[0]);
      resolvedBefore = true;
    }
  }

  // Step E (or D2 single-line merged fallback): Columnar scan before anchor
  if (!resolvedBefore) {
    const beforeNums = extractPureNumbers(beforeAnchor, true);
    if (beforeNums.length === 0) return null;

    // Single-line merged layout: "30,980 R 83 Level 23 / 940 / 350 36 177 27"
    if (
      beforeNums.length === 3 &&
      beforeNums[2] > capVal &&
      beforeNums[1] <= capVal
    ) {
      setClamped(values, matched, 'requisition', beforeNums[0]);
      setClamped(values, matched, 'medals', beforeNums[1]);
      setClamped(values, matched, 'superCredits', beforeNums[2]);
    } else {
      const medals = beforeNums[beforeNums.length - 1];
      setClamped(values, matched, 'medals', medals);
      const prefix = beforeNums.slice(0, -1);
      if (prefix.length === 2) {
        setClamped(values, matched, 'requisition', prefix[0]);
        setClamped(values, matched, 'superCredits', prefix[1]);
      } else if (prefix.length === 1) {
        setClamped(values, matched, 'superCredits', prefix[0]);
      } else if (prefix.length > 2) {
        setClamped(values, matched, 'requisition', prefix[prefix.length - 2]);
        setClamped(values, matched, 'superCredits', prefix[prefix.length - 1]);
        warnings.push(
          'Обнаружены лишние числа до блока медалей — проверьте значения R и SC.'
        );
      }
    }
  }

  // Collect samples after the medal cap anchor
  const afterNums = extractPureNumbers(afterAnchor);
  if (afterNums.length >= 3) {
    const [common, rare, sup] = afterNums;
    if (common <= 500 && rare <= 250 && sup <= 100) {
      setClamped(values, matched, 'commonSamples', common);
      setClamped(values, matched, 'rareSamples', rare);
      setClamped(values, matched, 'superSamples', sup);
    }
  }

  return {
    values,
    matchedFields: Array.from(matched),
    warnings,
  };
}

export function parseHudOcr(input: string): HudOcrParseResult {
  const values: Partial<ResourceBalances> = {};
  const matched = new Set<ResourceKey>();
  const warnings: string[] = [];

  if (!input.trim()) {
    return { values, matchedFields: [], warnings: [] };
  }

  // Priority pass: real raw Helldivers 2 HUD OCR without labels anchored on "/ 350" or "/ 250"
  const rawAnchorResult = parseRawHudByMedalAnchor(input);
  if (rawAnchorResult && rawAnchorResult.matchedFields.length > 0) {
    return rawAnchorResult;
  }

  const lines = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  // Pass 1: Explicit labeled EN/RU patterns.
  // Remove matched "label value [/ cap]" spans from ratioLines so Pass 2 won't double-count "Rare 140 / 250" as Medals.
  const capStripRegex = new RegExp(`\\s*/\\s*${NUMBER_TOKEN}`, 'g');
  const ratioLines: string[] = [];
  for (const line of lines) {
    let remainingForRatios = line;
    const cleaned = line.replace(capStripRegex, ' ');
    for (const { key, regex } of LABEL_PATTERNS) {
      if (matched.has(key)) continue;
      const match = cleaned.match(regex);
      if (match?.[1]) {
        const parsed = fixNumericToken(match[1]);
        if (parsed !== null) {
          assignField(values, matched, key, match[1]);
          const labelWithOptionalCap = new RegExp(
            `${regex.source}(?:\\s*/\\s*${NUMBER_TOKEN})?`,
            'i'
          );
          remainingForRatios = remainingForRatios.replace(labelWithOptionalCap, ' ');
        }
      }
    }
    if (remainingForRatios.trim()) {
      ratioLines.push(remainingForRatios.trim());
    }
  }

  // Pass 2: Unlabeled cap-ratio detection (e.g., "38500/50000", "210/350", "44O/5OO", "88/lOO")
  // Do NOT allow ASCII spaces inside numbers here so "210/350 440/500" stays two separate ratios.
  const ratioToken = `(${DIGIT_CHAR}+(?:[,\\.\\u00A0]${DIGIT_CHAR}+)*)`;
  const ratioRegex = new RegExp(`${ratioToken}\\s*/\\s*${ratioToken}`, 'g');
  const ratioMatches: Array<{ value: number; cap: number }> = [];
  for (const line of ratioLines) {
    let m: RegExpExecArray | null;
    ratioRegex.lastIndex = 0;
    while ((m = ratioRegex.exec(line)) !== null) {
      const value = fixNumericToken(m[1]);
      const cap = fixNumericToken(m[2]);
      if (value !== null && cap !== null) {
        ratioMatches.push({ value, cap });
      }
    }
  }

  for (const { value, cap } of ratioMatches) {
    if (cap === 50000 && !matched.has('requisition')) {
      values.requisition = clampResourceValue('requisition', value);
      matched.add('requisition');
    } else if (cap === 350 && !matched.has('medals')) {
      values.medals = clampResourceValue('medals', value);
      matched.add('medals');
    } else if (cap === 500 && !matched.has('commonSamples')) {
      values.commonSamples = clampResourceValue('commonSamples', value);
      matched.add('commonSamples');
    } else if (cap === 100 && !matched.has('superSamples')) {
      values.superSamples = clampResourceValue('superSamples', value);
      matched.add('superSamples');
    } else if (cap === 250) {
      if (!matched.has('medals')) {
        values.medals = clampResourceValue('medals', value);
        matched.add('medals');
      } else if (!matched.has('rareSamples')) {
        values.rareSamples = clampResourceValue('rareSamples', value);
        matched.add('rareSamples');
      }
    }
  }

  // Pass 3: Unlabeled positional fallback for raw HUD numeric dumps (3..7 values)
  if (matched.size === 0) {
    const rawNumbers = input
      .split(/[\r\n\t]+/)
      .flatMap((seg) => {
        const trimmed = seg.trim();
        if (
          new RegExp(
            `^${DIGIT_CHAR}{1,3}(?:[ \\u00A0\\u202F]${DIGIT_CHAR}{3})+$`
          ).test(trimmed)
        ) {
          return [trimmed];
        }
        return (
          seg.match(
            new RegExp(
              `\\b${DIGIT_CHAR}+(?:[,\\.\\u00A0\\u202F]${DIGIT_CHAR}+)*\\b`,
              'g'
            )
          ) ?? []
        );
      })
      .map((tok) => fixNumericToken(tok))
      .filter((n): n is number => n !== null);

    if (rawNumbers.length >= 3 && rawNumbers.length <= 7) {
      const positionalOrder: ResourceKey[] =
        rawNumbers.length === 3
          ? ['commonSamples', 'rareSamples', 'superSamples']
          : rawNumbers.length === 6
            ? [
                'requisition',
                'medals',
                'superCredits',
                'commonSamples',
                'rareSamples',
                'superSamples',
              ]
            : rawNumbers.length === 7
              ? [
                  'level',
                  'requisition',
                  'medals',
                  'superCredits',
                  'commonSamples',
                  'rareSamples',
                  'superSamples',
                ]
              : ['requisition', 'medals', 'superCredits', 'commonSamples', 'rareSamples'];

      positionalOrder.forEach((key, idx) => {
        const val = rawNumbers[idx];
        if (val !== undefined) {
          values[key] = clampResourceValue(key, val);
          matched.add(key);
        }
      });

      warnings.push(
        'Распознаны числа без подписей — проверьте соответствие полей перед применением.'
      );
    } else {
      warnings.push(
        'Не удалось уверенно распознать ресурсы. Укажите подписи (например, Medals 120) или вставьте сырой HUD с дробью / 350.'
      );
    }
  }

  return {
    values,
    matchedFields: Array.from(matched),
    warnings,
  };
}

const PAYOUT_HEADER_REGEX =
  /(?:squad\s+payout|\bsamples\b|\bcurrency\b|(?<![А-Яа-яЁё])(?:образц[ыа]|валют[аы]|наград[аы]|выплат[аы]|опыт)(?![А-Яа-яЁё]))/i;

const PAYOUT_TITLE_REGEX = /(?:squad\s+payout|выплат[аы]\s+отряду)/i;

const PAYOUT_SECTION_REGEX =
  /(?<![A-Za-zА-Яа-яЁё])(samples|образц[ыа]|currency|валют[аы]|xp|опыт)(?![A-Za-zА-Яа-яЁё])\s*[:\-]?/gi;

const PAYOUT_FALLBACK_CURRENCY_HEADER_REGEX =
  /(?<![A-Za-zА-Яа-яЁё])(?:наград[аы]|выплат[аы])(?![A-Za-zА-Яа-яЁё])\s*[:\-]?/gi;

const GLUED_ICON_NUMBER_REGEX = /(^|\s)[^\d\s]{1,2}(\d{1,5})(?=\s|$|[,;])/g;
const PRE_HEADER_COMMON_LINE_REGEX = /^(?:0|[^\d\s]{1,2})\s+(\d{1,2})$/;

export function detectOcrMode(rawText: string): OcrMode {
  if (!rawText.trim()) return 'hud';
  if (
    MEDAL_ANCHOR_REGEX.test(rawText) ||
    LEVEL_REGEX.test(rawText) ||
    hasExplicitValuedResourceLabel(rawText) ||
    OTHER_CAP_RATIO_REGEX.test(rawText)
  ) {
    return 'hud';
  }
  if (PAYOUT_HEADER_REGEX.test(rawText)) {
    return 'payout';
  }
  return 'hud';
}

function extractPayoutNumbers(
  segment: string,
  allowThousands: boolean,
  allowGluedIconPrefix = false
): number[] {
  let cleaned = segment
    .replace(/(?<![A-Za-zА-Яа-яЁё])[RР](?![A-Za-zА-Яа-яЁё])/g, ' ')
    .replace(/(?<![A-Za-zА-Яа-яЁё])[RР](?=[0-9OoОоlI|Ss])/g, ' ')
    .replace(/(?<=[0-9OoОоlI|Ss])[RР](?![A-Za-zА-Яа-яЁё0-9])/g, ' ')
    .replace(/\+(?=[0-9OoОоlI|Ss])/g, ' ');

  if (allowGluedIconPrefix) {
    cleaned = cleaned.replace(GLUED_ICON_NUMBER_REGEX, '$1$2');
  }

  const pattern = allowThousands
    ? new RegExp(
        `(?<![A-Za-zА-Яа-яЁё0-9])(${DIGIT_CHAR}{1,3}(?:[,\\.\\u00A0\\u202F]${DIGIT_CHAR}{3})+|${DIGIT_CHAR}{1,3}[ \\t]${DIGIT_CHAR}{3}(?!${DIGIT_CHAR})|${DIGIT_CHAR}+)(?![A-Za-zА-Яа-яЁё0-9])`,
        'g'
      )
    : new RegExp(`(?<![A-Za-zА-Яа-яЁё0-9])(${DIGIT_CHAR}+)(?![A-Za-zА-Яа-яЁё0-9])`, 'g');

  const nums: number[] = [];
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(cleaned)) !== null) {
    const num = fixNumericToken(match[1]);
    if (num !== null) {
      nums.push(num);
    }
  }
  return nums;
}

interface CurrencyEntry {
  value: number;
  hasRPrefix: boolean;
  hasDotColonPrefix: boolean;
  hasGluedIconPrefix: boolean;
  hasComma: boolean;
  hasThousandsSeparator: boolean;
}

const CURRENCY_ENTRY_REGEX = new RegExp(
  // Branch 1: thousands-formatted number with optional spaced R/Р or :/. prefix
  `(?:(?<=^|\\s)([RР]|[:.]{1,2})[ \\t]+)?(?<![A-Za-zА-Яа-яЁё0-9])(${DIGIT_CHAR}{1,3}(?:[,\\.\\u00A0\\u202F]${DIGIT_CHAR}{3})+|${DIGIT_CHAR}{1,3}[ \\t]${DIGIT_CHAR}{3}(?!${DIGIT_CHAR}))(?![A-Za-zА-Яа-яЁё0-9])` +
    `|` +
    // Branch 2: 1-2 glued non-digit icon chars immediately before a number (e.g. Ö7, ©7, O7, ®12, R2850, R4,240, :5)
    `(?:^|(?<=\\s))([^\\d\\s]{1,2})(\\d{1,3}(?:,\\d{3})+|\\d{1,5})(?=\\s|$|[,;])` +
    `|` +
    // Branch 3: standalone number with optional spaced R/Р or :/. prefix (e.g. R 2850, : 5, 10)
    `(?:(?<=^|\\s)([RР]|[:.]{1,2})[ \\t]+)?(?<![A-Za-zА-Яа-яЁё0-9])(${DIGIT_CHAR}+)(?![A-Za-zА-Яа-яЁё0-9])` +
    `|` +
    // Branch 4: standalone R / Р anchor marker (e.g. on its own line "R\n4,240" or "R, 5,315")
    `(?<![A-Za-zА-Яа-яЁё0-9])([RР])(?![A-Za-zА-Яа-яЁё0-9])`,
  'g'
);

function isValidMedalEntry(entry: CurrencyEntry): boolean {
  return entry.value < 100 && !entry.hasComma && !entry.hasThousandsSeparator;
}

function extractCurrencyEntries(segment: string): CurrencyEntry[] {
  const cleaned = segment
    .replace(/(?<=[0-9OoОоlI|Ss])[RР](?![A-Za-zА-Яа-яЁё0-9])/g, ' ')
    .replace(/\+(?=[0-9OoОоlI|Ss])/g, ' ');

  const entries: CurrencyEntry[] = [];
  let pendingR = false;
  CURRENCY_ENTRY_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CURRENCY_ENTRY_REGEX.exec(cleaned)) !== null) {
    if (match[2] !== undefined) {
      const value = fixNumericToken(match[2]);
      if (value !== null) {
        const prefix = match[1] ?? '';
        entries.push({
          value,
          hasRPrefix: pendingR || /^[RР]$/i.test(prefix),
          hasDotColonPrefix: /^[:.]{1,2}$/.test(prefix),
          hasGluedIconPrefix: false,
          hasComma: match[2].includes(','),
          hasThousandsSeparator: true,
        });
        pendingR = false;
      }
    } else if (match[4] !== undefined) {
      const value = fixNumericToken(match[4]);
      if (value !== null) {
        const glued = match[3] ?? '';
        const isR = /^[RР]$/i.test(glued);
        const isDotColon = /^[:.]{1,2}$/.test(glued);
        const hasComma = match[4].includes(',');
        entries.push({
          value,
          hasRPrefix: pendingR || isR,
          hasDotColonPrefix: isDotColon,
          hasGluedIconPrefix: !isR && !isDotColon,
          hasComma,
          hasThousandsSeparator: hasComma,
        });
        pendingR = false;
      }
    } else if (match[6] !== undefined) {
      const value = fixNumericToken(match[6]);
      if (value !== null) {
        const prefix = match[5] ?? '';
        entries.push({
          value,
          hasRPrefix: pendingR || /^[RР]$/i.test(prefix),
          hasDotColonPrefix: /^[:.]{1,2}$/.test(prefix),
          hasGluedIconPrefix: false,
          hasComma: false,
          hasThousandsSeparator: false,
        });
        pendingR = false;
      }
    } else if (match[7] !== undefined) {
      pendingR = true;
    }
  }
  return entries;
}

function extractPreHeaderCommonCandidate(preHeaderSlice: string): number | undefined {
  const lines = preHeaderSlice
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const m = PRE_HEADER_COMMON_LINE_REGEX.exec(lines[i]);
    if (m?.[1]) {
      const val = Number.parseInt(m[1], 10);
      if (Number.isFinite(val) && val >= 1 && val <= 99) {
        return val;
      }
    }
  }
  return undefined;
}

function classifyPayoutSection(header: string): 'samples' | 'currency' | 'xp' {
  const lower = header.toLowerCase();
  if (lower.startsWith('sample') || lower.startsWith('образц')) return 'samples';
  if (lower.startsWith('currenc') || lower.startsWith('валют')) return 'currency';
  return 'xp';
}

export function parseSquadPayoutOcr(rawText: string): SquadPayoutParseResult {
  const deltas: Partial<ResourceBalances> = {};
  let xp: number | undefined;
  let samplesAmbiguous = false;
  const warnings: string[] = [];

  if (!rawText.trim()) {
    return { deltas, samplesAmbiguous: false, matchedFields: [], warnings: [] };
  }

  const working = rawText.replace(/\b\d+\s*fps\b/gi, ' ');

  const headers: Array<{
    kind: 'samples' | 'currency' | 'xp';
    contentStart: number;
    headerStart: number;
  }> = [];

  PAYOUT_SECTION_REGEX.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = PAYOUT_SECTION_REGEX.exec(working)) !== null) {
    headers.push({
      kind: classifyPayoutSection(m[1]),
      headerStart: m.index,
      contentStart: m.index + m[0].length,
    });
  }

  const sectionText = new Map<'samples' | 'currency' | 'xp', string>();
  for (let i = 0; i < headers.length; i += 1) {
    const current = headers[i];
    const nextStart = headers[i + 1]?.headerStart ?? working.length;
    const slice = working.slice(current.contentStart, nextStart);
    const existing = sectionText.get(current.kind);
    if (existing === undefined) {
      sectionText.set(current.kind, slice);
    } else {
      // Concatenate repeated headers of the same section (e.g. "XP \n XP \n 780")
      sectionText.set(current.kind, `${existing}\n${slice}`);
    }
  }

  // Fallback for Russian dumps using "НАГРАДА" / "ВЫПЛАТА" without a separate "ВАЛЮТА" header
  if (!sectionText.has('currency')) {
    PAYOUT_FALLBACK_CURRENCY_HEADER_REGEX.lastIndex = 0;
    let fm: RegExpExecArray | null;
    while ((fm = PAYOUT_FALLBACK_CURRENCY_HEADER_REGEX.exec(working)) !== null) {
      const start = fm.index + fm[0].length;
      const nextHeader = headers.find((h) => h.headerStart >= start);
      const end = nextHeader ? nextHeader.headerStart : working.length;
      const slice = working.slice(start, end);
      if (extractPayoutNumbers(slice, true, true).length > 0) {
        sectionText.set('currency', slice);
        break;
      }
    }
  }

  // Check for an escaped common-samples line above SQUAD PAYOUT / SAMPLES (e.g. "D 34", "O 34", "0 34")
  const titleMatch = PAYOUT_TITLE_REGEX.exec(working);
  const earliestHeaderStart = Math.min(
    titleMatch?.index ?? working.length,
    headers[0]?.headerStart ?? working.length
  );
  const preHeaderCommonCandidate =
    earliestHeaderStart > 0
      ? extractPreHeaderCommonCandidate(working.slice(0, earliestHeaderStart))
      : undefined;

  // Parse CURRENCY first so any escaped samples before R (e.g. "12\nR\n4,240")
  // and any escaped super-samples entry after requisition (e.g. ": 5") are available for SAMPLES
  const currencyLeadingSampleCandidates: number[] = [];
  let currencySuperCandidate: number | undefined;
  const currencySlice = sectionText.get('currency');
  if (currencySlice !== undefined) {
    const entries = extractCurrencyEntries(currencySlice);
    if (entries.length > 0) {
      let reqIdx = entries.findIndex((entry) => entry.hasRPrefix);

      if (reqIdx !== -1) {
        // Any small numbers (<= 99) appearing before the R / Р anchor spilled over from SAMPLES
        for (let i = 0; i < reqIdx; i += 1) {
          const entry = entries[i];
          if (entry.value <= 99 && !entry.hasThousandsSeparator) {
            currencyLeadingSampleCandidates.push(entry.value);
          }
        }
      } else {
        // No R / Р anchor detected: guard against a spilled sample (< 100) before requisition (>= 200 or comma-formatted)
        reqIdx = 0;
        if (entries.length >= 2 && entries[0].value < 100 && !entries[0].hasThousandsSeparator) {
          const candidateIdx = entries.findIndex(
            (entry, idx) => idx >= 1 && (entry.value >= 200 || entry.hasComma)
          );
          if (
            candidateIdx !== -1 &&
            entries
              .slice(0, candidateIdx)
              .every((entry) => entry.value < 100 && !entry.hasThousandsSeparator)
          ) {
            for (let i = 0; i < candidateIdx; i += 1) {
              currencyLeadingSampleCandidates.push(entries[i].value);
            }
            reqIdx = candidateIdx;
          }
        }
      }

      deltas.requisition = entries[reqIdx].value;
      const rest = entries.slice(reqIdx + 1);

      if (rest.length >= 2) {
        // Among the entries after requisition, extract an escaped super-sample
        // (prefixed with : / . / :: or middle <= 15) and medals (< 100, no thousands separator).
        const superIdx = rest.findIndex((entry) => entry.hasDotColonPrefix);
        if (superIdx !== -1) {
          currencySuperCandidate = rest[superIdx].value;
          const medalEntry = rest.find(
            (entry, idx) => idx !== superIdx && isValidMedalEntry(entry)
          );
          if (medalEntry) {
            deltas.medals = medalEntry.value;
          }
        } else {
          const middle = rest[0];
          const last = rest[rest.length - 1];
          if (middle.value <= 15) {
            currencySuperCandidate = middle.value;
            if (isValidMedalEntry(last)) {
              deltas.medals = last.value;
            }
          } else if (last.hasGluedIconPrefix && isValidMedalEntry(last)) {
            deltas.medals = last.value;
          } else if (isValidMedalEntry(middle)) {
            deltas.medals = middle.value;
          }
        }
      } else if (rest.length === 1) {
        if (isValidMedalEntry(rest[0])) {
          deltas.medals = rest[0].value;
        }
      }
    }
  }

  const samplesSlice = sectionText.get('samples');
  if (
    samplesSlice !== undefined ||
    currencyLeadingSampleCandidates.length > 0 ||
    preHeaderCommonCandidate !== undefined ||
    currencySuperCandidate !== undefined
  ) {
    let nums =
      samplesSlice !== undefined ? extractPayoutNumbers(samplesSlice, false, true) : [];

    // Drop leading junk icon-twin "1" (e.g. "1 31") when commonSamples was already recovered above SQUAD PAYOUT
    if (
      preHeaderCommonCandidate !== undefined &&
      nums.length === 2 &&
      nums[0] === 1 &&
      (currencySuperCandidate !== undefined ||
        currencyLeadingSampleCandidates.length > 0 ||
        nums[1] > 12)
    ) {
      nums = [nums[1]];
    }

    if (currencyLeadingSampleCandidates.length > 0) {
      nums = [...nums, ...currencyLeadingSampleCandidates];
    }

    if (preHeaderCommonCandidate !== undefined) {
      if (nums.length >= 2) {
        deltas.commonSamples = preHeaderCommonCandidate;
        deltas.rareSamples = nums[0];
        deltas.superSamples = nums[1];
        samplesAmbiguous = false;
      } else if (nums.length === 1) {
        deltas.commonSamples = preHeaderCommonCandidate;
        deltas.rareSamples = nums[0];
        deltas.superSamples = currencySuperCandidate ?? 0;
        samplesAmbiguous = currencySuperCandidate === undefined;
      } else {
        deltas.commonSamples = preHeaderCommonCandidate;
        deltas.rareSamples = 0;
        deltas.superSamples = currencySuperCandidate ?? 0;
        samplesAmbiguous = true;
      }
    } else if (nums.length >= 3) {
      deltas.commonSamples = nums[0];
      deltas.rareSamples = nums[1];
      deltas.superSamples = nums[2];
      samplesAmbiguous = false;
    } else if (nums.length === 2) {
      deltas.commonSamples = nums[0];
      deltas.rareSamples = nums[1];
      deltas.superSamples = currencySuperCandidate ?? 0;
      samplesAmbiguous = currencySuperCandidate === undefined;
    } else if (nums.length === 1) {
      deltas.commonSamples = nums[0];
      deltas.rareSamples = 0;
      deltas.superSamples = currencySuperCandidate ?? 0;
      samplesAmbiguous = true;
    } else if (currencySuperCandidate !== undefined) {
      deltas.commonSamples = 0;
      deltas.rareSamples = 0;
      deltas.superSamples = currencySuperCandidate;
      samplesAmbiguous = true;
    }
  }

  const xpSlice = sectionText.get('xp');
  if (xpSlice !== undefined) {
    const nums = extractPayoutNumbers(xpSlice, true);
    if (nums.length >= 1) {
      xp = nums[0];
    }
  }

  const matchedFields = (Object.keys(deltas) as ResourceKey[]).filter(
    (key) => typeof deltas[key] === 'number' && (deltas[key] ?? 0) > 0
  );

  if (matchedFields.length === 0 && xp === undefined) {
    warnings.push(
      'Не удалось распознать награды SQUAD PAYOUT. Проверьте наличие секций SAMPLES / CURRENCY.'
    );
  }

  return {
    deltas,
    ...(xp !== undefined ? { xp } : {}),
    samplesAmbiguous,
    matchedFields,
    warnings,
  };
}
