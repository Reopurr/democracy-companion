import { MAP_MODIFIERS, MISSIONS } from '@/data/missions';
import type {
  FactionId,
  MapModifierId,
  MissionDefinition,
  ParsedLobby,
  ParsedPlayer,
  SquadRoleLevel,
} from '@/types';

const DIGIT_TOKEN = '[0-9OoОоQlI|!SsBb]';

const LEVEL_LINE_REGEX = new RegExp(
  `^\\s*(?:l[e3]?v[e3l1i|]*|lvl|ур\\.?|уровень)\\s*[:\\-]?\\s*(${DIGIT_TOKEN}{1,3})\\b(?:\\s+(.+))?`,
  'i'
);

const TIME_LIMIT_REGEX = new RegExp(
  `(${DIGIT_TOKEN}{1,2})\\s*(?:minutes?|mins?|минут[ы]?)\\b`,
  'i'
);

const ELAPSED_MS_REGEX = new RegExp(
  `(?:^|[^a-zа-я0-9])(${DIGIT_TOKEN}{1,2})\\s*(?:m|min|мин)\\s*[:.,]?\\s*(${DIGIT_TOKEN}{1,2})\\s*(?:s|sec|сек)?(?=$|[^a-zа-я0-9])`,
  'i'
);

const ELAPSED_COLON_REGEX = new RegExp(
  `(?:^|[^0-9])(${DIGIT_TOKEN}{1,2})\\s*:\\s*(${DIGIT_TOKEN}{2})\\b`
);

const ELAPSED_S_ONLY_REGEX = new RegExp(
  `(?:^|\\s)(${DIGIT_TOKEN}{1,2})\\s*(?:s|sec|сек)(?:\\b|$)`,
  'i'
);

const ELAPSED_M_ONLY_REGEX = new RegExp(
  `(?:^|\\s)(${DIGIT_TOKEN}{1,2})\\s*m(?:\\b|$)`,
  'i'
);

const LAPSED_LABEL_REGEX = /(?:e?lapsed\s*time|time\s*on\s*surface|на\s*поверхности)/i;

const DELIMITER_LINE_REGEX = /^[-=_*#]{3,}$/;

const FACTION_PATTERNS: Array<{ faction: FactionId; regex: RegExp }> = [
  {
    faction: 'terminids',
    regex: /(?:termini|term[i1l]n|терминид)/i,
  },
  {
    faction: 'automatons',
    regex: /(?:automat|aut[o0]mat|автоматон)/i,
  },
  {
    faction: 'illuminate',
    regex: /(?:illumin|[i1l]{2}umin|просветл)/i,
  },
];

const FACTION_HINT_PATTERNS: Array<{ faction: FactionId; regex: RegExp }> = [
  {
    faction: 'terminids',
    regex: /(?:hatcher|e-?710|nurser|bug\s*hole|spore|терминид)/i,
  },
  {
    faction: 'automatons',
    regex: /(?:megafact|fabricat|command\s*bunk|orbital\s*cannon|bio-?processor|air\s*base)/i,
  },
  {
    faction: 'illuminate',
    regex: /(?:overship|oversight|warp\s*ship|monolith|invasion\s*fleet|cognitive)/i,
  },
];

const MODIFIER_HEADER_REGEX =
  /(?:megafact(?:ory)?|mega\s*factory|colony|mega\s*city|city\s*missio|urban\s*missio).*(?:missi[o0]?n?|операц)/i;

const VALID_TIME_LIMITS: Array<12 | 15 | 20 | 40> = [12, 15, 20, 40];

export function fixOcrDigits(raw: string): number | null {
  const compact = raw.replace(/\s+/g, '');
  if (!compact || !/^[0-9OoОоQlI|!SsBb]+$/.test(compact)) {
    return null;
  }
  const normalized = compact
    .replace(/[OoОоQ]/g, '0')
    .replace(/[lI|!]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8');

  const parsed = Number.parseInt(normalized, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function classifyPlayerRole(level: number): SquadRoleLevel {
  if (level >= 80) return 'veteran';
  if (level >= 30) return 'experienced';
  if (level >= 20) return 'mid';
  return 'rookie';
}

function isElapsedLine(line: string): boolean {
  if (TIME_LIMIT_REGEX.test(line)) return false;
  if (LEVEL_LINE_REGEX.test(line)) return false;
  return (
    ELAPSED_MS_REGEX.test(line) ||
    ELAPSED_COLON_REGEX.test(line) ||
    ELAPSED_S_ONLY_REGEX.test(line) ||
    ELAPSED_M_ONLY_REGEX.test(line)
  );
}

function parseElapsedSeconds(line: string): number | null {
  if (TIME_LIMIT_REGEX.test(line) || LEVEL_LINE_REGEX.test(line)) {
    return null;
  }

  const ms = line.match(ELAPSED_MS_REGEX);
  if (ms) {
    const mins = fixOcrDigits(ms[1]);
    const secs = fixOcrDigits(ms[2]);
    if (mins !== null && secs !== null && mins <= 60 && secs < 60) {
      return mins * 60 + secs;
    }
  }

  const colon = line.match(ELAPSED_COLON_REGEX);
  if (colon) {
    const mins = fixOcrDigits(colon[1]);
    const secs = fixOcrDigits(colon[2]);
    if (mins !== null && secs !== null && mins <= 60 && secs < 60) {
      return mins * 60 + secs;
    }
  }

  const sOnly = line.match(ELAPSED_S_ONLY_REGEX);
  if (sOnly) {
    const secs = fixOcrDigits(sOnly[1]);
    if (secs !== null && secs <= 59) {
      return secs;
    }
  }

  const mOnly = line.match(ELAPSED_M_ONLY_REGEX);
  if (mOnly) {
    const mins = fixOcrDigits(mOnly[1]);
    if (mins !== null && mins <= 60) {
      return mins * 60;
    }
  }

  return null;
}

function isExplicitFactionHeader(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 36) return false;
  return FACTION_PATTERNS.some((p) => p.regex.test(trimmed));
}

function isModifierHeader(line: string): boolean {
  const trimmed = line.trim();
  return MODIFIER_HEADER_REGEX.test(trimmed);
}

function parseTimeLimit(line: string): 12 | 15 | 20 | 40 | null {
  const m = line.match(TIME_LIMIT_REGEX);
  if (!m) return null;
  const num = fixOcrDigits(m[1]);
  if (num === null) return null;

  if (VALID_TIME_LIMITS.includes(num as 12 | 15 | 20 | 40)) {
    return num as 12 | 15 | 20 | 40;
  }

  for (const valid of VALID_TIME_LIMITS) {
    if (Math.abs(num - valid) <= 1) {
      return valid;
    }
  }
  return null;
}

function detectFaction(text: string): FactionId | null {
  for (const { faction, regex } of FACTION_PATTERNS) {
    if (regex.test(text)) return faction;
  }
  for (const { faction, regex } of FACTION_HINT_PATTERNS) {
    if (regex.test(text)) return faction;
  }
  return null;
}

function detectModifiers(text: string): MapModifierId[] {
  const lower = text.toLowerCase();
  const found: MapModifierId[] = [];
  for (const mod of MAP_MODIFIERS) {
    if (mod.keywords.some((kw) => lower.includes(kw))) {
      found.push(mod.id);
    }
  }
  return found;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function fuzzyTokenMatch(tokens: string[], keyword: string): boolean {
  if (keyword.includes(' ') || keyword.length < 5) return false;
  const maxDist = keyword.length >= 8 ? 2 : 1;
  for (const token of tokens) {
    if (token.length < 4) continue;
    if (Math.abs(token.length - keyword.length) > maxDist) continue;
    if (levenshtein(token, keyword) <= maxDist) {
      return true;
    }
    // Truncated OCR prefix/suffix (e.g. "abotage" -> "sabotage", "eradicat" -> "eradicate")
    if (
      token.length >= 5 &&
      (keyword.includes(token) || token.includes(keyword))
    ) {
      return true;
    }
  }
  return false;
}

function matchMission(
  contentLines: string[],
  faction: FactionId | null,
  parsedTimeLimit: 12 | 15 | 20 | 40 | null
): MissionDefinition | null {
  const joined = contentLines.join(' ').toLowerCase();
  const normalizedJoined = joined.replace(/[^a-zа-яё0-9\-\s]+/gi, ' ');
  const tokens = normalizedJoined
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);

  let bestMission: MissionDefinition | null = null;
  let bestScore = 0;

  for (const mission of MISSIONS) {
    let score = 0;
    const enLower = mission.nameEn.toLowerCase();
    const ruLower = mission.nameRu.toLowerCase();

    if (normalizedJoined.includes(enLower) || normalizedJoined.includes(ruLower)) {
      score += 100;
    }

    const matchedKeywords = new Set<string>();
    for (const kw of mission.keywords) {
      const kwLower = kw.toLowerCase();
      if (joined.includes(kwLower)) {
        score += 15 + kwLower.length * 2;
        matchedKeywords.add(kwLower);
      } else if (fuzzyTokenMatch(tokens, kwLower)) {
        score += 12 + kwLower.length;
        matchedKeywords.add(kwLower);
      }
    }

    // Penalize pure generic matches when faction/time conflict
    if (score > 0) {
      if (faction) {
        score += mission.factions.includes(faction) ? 20 : -25;
      }
      if (parsedTimeLimit !== null) {
        score += mission.timeLimitMin === parsedTimeLimit ? 25 : -20;
      }
    } else if (
      faction &&
      parsedTimeLimit !== null &&
      mission.factions.includes(faction) &&
      mission.timeLimitMin === parsedTimeLimit &&
      mission.missionCategory === 'eradicate'
    ) {
      // Weak fallback only if user explicitly entered faction + 15m without title
      score = 10;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMission = mission;
    }
  }

  return bestScore >= 20 ? bestMission : null;
}

export function splitIntoLobbyBlocks(rawText: string): string[] {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) return [];

  // Pre-split on explicit separator lines or 2+ blank lines
  const coarseChunks = normalized
    .split(/\n\s*[-=_*#]{3,}\s*\n|\n{3,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const blocks: string[] = [];

  for (const chunk of coarseChunks) {
    const rawLines = chunk.split('\n');
    let currentLines: string[] = [];
    let hasPlayers = false;
    let hasElapsed = false;
    let hasTimeLimit = false;
    let prevLineWasLevel = false;
    let prevLineWasBlank = false;

    const flush = () => {
      const cleaned = currentLines.join('\n').trim();
      if (cleaned) {
        blocks.push(cleaned);
      }
      currentLines = [];
      hasPlayers = false;
      hasElapsed = false;
      hasTimeLimit = false;
      prevLineWasLevel = false;
      prevLineWasBlank = false;
    };

    for (const rawLine of rawLines) {
      const line = rawLine.trim();
      if (!line) {
        prevLineWasBlank = true;
        prevLineWasLevel = false;
        continue;
      }
      if (DELIMITER_LINE_REGEX.test(line)) {
        flush();
        continue;
      }

      const isLevel = LEVEL_LINE_REGEX.test(line);
      const isTimeLimit = parseTimeLimit(line) !== null;
      const isTimer = isElapsedLine(line);
      const isLapsed = LAPSED_LABEL_REGEX.test(line);

      // Guard: line right after "Level X" that isn't a level/timer/time-limit is a nickname.
      if (prevLineWasLevel && !isLevel && !isTimer && !isTimeLimit && !isLapsed) {
        currentLines.push(line);
        prevLineWasLevel = false;
        prevLineWasBlank = false;
        continue;
      }

      const hasEnoughContext =
        hasPlayers || hasElapsed || (hasTimeLimit && currentLines.length >= 3);

      const isNewHeader =
        isExplicitFactionHeader(line) ||
        isModifierHeader(line) ||
        (prevLineWasBlank && hasElapsed && !isLevel && !isTimer && !isLapsed);

      if (hasEnoughContext && isNewHeader) {
        flush();
      }

      currentLines.push(line);
      if (isLevel) {
        hasPlayers = true;
        // Only expect nickname on next line when current line has no inline nickname
        const levelMatch = line.match(LEVEL_LINE_REGEX);
        prevLineWasLevel = !levelMatch?.[2]?.trim();
      } else {
        prevLineWasLevel = false;
      }
      if (isTimeLimit) hasTimeLimit = true;
      if (isTimer) hasElapsed = true;
      prevLineWasBlank = false;
    }

    flush();
  }

  return blocks;
}

const EXACT_FACTION_HEADER_REGEX =
  /^(?:terminids?|automatons?|illuminates?|терминид[ы]?|автоматон[ы]?|просветл[её]нн[ые]+)$/i;

function isLikelyNickname(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 40) return false;
  if (LEVEL_LINE_REGEX.test(trimmed)) return false;
  if (parseTimeLimit(trimmed) !== null) return false;
  if (isElapsedLine(trimmed)) return false;
  if (LAPSED_LABEL_REGEX.test(trimmed)) return false;
  if (EXACT_FACTION_HEADER_REGEX.test(trimmed)) return false;
  if (isModifierHeader(trimmed)) return false;
  return true;
}

function extractMissionTitleRaw(contentLines: string[]): string {
  const candidate = contentLines.find((line) => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    if (isExplicitFactionHeader(trimmed) && trimmed.split(/\s+/).length <= 2) {
      return false;
    }
    if (MODIFIER_HEADER_REGEX.test(trimmed)) return false;
    if (LAPSED_LABEL_REGEX.test(trimmed)) return false;
    if (TIME_LIMIT_REGEX.test(trimmed)) return false;
    return trimmed.length >= 4;
  });
  return candidate ?? contentLines[0] ?? 'Неизвестная миссия';
}

export function parseSingleLobbyBlock(
  blockText: string,
  index = 0
): ParsedLobby | null {
  const lines = blockText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  const excludedIndices = new Set<number>();
  const players: ParsedPlayer[] = [];
  let parsedTimeLimit: 12 | 15 | 20 | 40 | null = null;
  let elapsedSeconds = 0;
  let hasElapsed = false;

  // Pass 1: Extract players (Level + inline or next-line nickname)
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(LEVEL_LINE_REGEX);
    if (!match) continue;

    const rawLevel = fixOcrDigits(match[1]);
    if (rawLevel === null || rawLevel < 1 || rawLevel > 150) continue;

    excludedIndices.add(i);
    let name = match[2]?.trim() ?? '';

    if (!name && i + 1 < lines.length && isLikelyNickname(lines[i + 1])) {
      name = lines[i + 1].trim();
      excludedIndices.add(i + 1);
      i += 1;
    }

    if (!name) {
      name = `Diver #${players.length + 1}`;
    }

    players.push({
      name,
      level: rawLevel,
      role: classifyPlayerRole(rawLevel),
    });
  }

  // Pass 2: Extract time limit & elapsed time from remaining lines
  for (let i = 0; i < lines.length; i++) {
    if (excludedIndices.has(i)) continue;
    const line = lines[i];

    if (parsedTimeLimit === null) {
      const limit = parseTimeLimit(line);
      if (limit !== null) {
        parsedTimeLimit = limit;
        excludedIndices.add(i);
        continue;
      }
    }

    if (LAPSED_LABEL_REGEX.test(line)) {
      excludedIndices.add(i);
      const inlineElapsed = parseElapsedSeconds(line.replace(LAPSED_LABEL_REGEX, ' '));
      if (inlineElapsed !== null && !hasElapsed) {
        elapsedSeconds = inlineElapsed;
        hasElapsed = true;
      }
      continue;
    }

    if (!hasElapsed) {
      const secs = parseElapsedSeconds(line);
      if (secs !== null) {
        elapsedSeconds = secs;
        hasElapsed = true;
        excludedIndices.add(i);
      }
    }
  }

  // Pass 3: Detect faction, modifiers, and mission on clean non-player/non-timer lines
  const contentLines = lines.filter((_, idx) => !excludedIndices.has(idx));
  const contentText = contentLines.join('\n');

  let faction = detectFaction(contentText);
  const modifiers = detectModifiers(contentText);
  const missionMatch = matchMission(contentLines, faction, parsedTimeLimit);

  if (!faction && missionMatch && missionMatch.factions.length === 1) {
    faction = missionMatch.factions[0];
  }

  const timeLimitMin = parsedTimeLimit ?? missionMatch?.timeLimitMin ?? 40;
  const missionTitleRaw = missionMatch
    ? missionMatch.nameEn
    : extractMissionTitleRaw(contentLines);

  // Skip pure garbage blocks with zero recognizable lobby signals
  const signalCount =
    (faction ? 1 : 0) +
    (missionMatch ? 1 : 0) +
    (parsedTimeLimit !== null ? 1 : 0) +
    (hasElapsed ? 1 : 0) +
    (players.length > 0 ? 1 : 0);

  if (signalCount === 0) {
    return null;
  }

  const confidenceRaw =
    (faction ? 0.22 : 0) +
    (missionMatch ? 0.28 : 0) +
    (parsedTimeLimit !== null ? 0.14 : 0) +
    (hasElapsed ? 0.18 : 0) +
    (players.length > 0 ? 0.18 : 0);

  return {
    id: `lobby-${index + 1}-${timeLimitMin}-${elapsedSeconds}-${players.length}`,
    rawText: blockText,
    faction,
    missionMatch,
    missionTitleRaw,
    modifiers,
    timeLimitMin,
    elapsedSeconds,
    players,
    partySize: players.length,
    confidence: Math.round(Math.min(1, confidenceRaw) * 100) / 100,
  };
}

export function parseLobbiesFromOcr(rawText: string): ParsedLobby[] {
  const blocks = splitIntoLobbyBlocks(rawText);
  const results: ParsedLobby[] = [];

  for (const block of blocks) {
    const parsed = parseSingleLobbyBlock(block, results.length);
    if (parsed) {
      results.push(parsed);
    }
  }

  return results;
}
