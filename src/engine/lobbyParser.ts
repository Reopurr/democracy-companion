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
const MAX_PLAYER_LEVEL = 999;

const LEVEL_LINE_REGEX = new RegExp(
  `^\\s*(?:(?:l[e3]?v[e3l1i|]*|lvl|ур)\\.|(?:l[e3]?v[e3l1i|]*|lvl|ур|уровень)(?=\\s|[:\\-]|[0-9]))\\s*[:\\-]?\\s*(${DIGIT_TOKEN}{1,3})(?=$|[^a-zа-яё0-9])(?:\\s+(.+))?`,
  'i'
);

const TIME_LIMIT_REGEX = new RegExp(
  `(?:^|[^a-zа-яё0-9])(${DIGIT_TOKEN}{1,2})\\s*(?:minutes?|mins?|минут[аы]?)(?=$|[^a-zа-яё0-9])`,
  'i'
);

const ELAPSED_MS_REGEX = new RegExp(
  `(?:^|[^a-zа-яё0-9])(${DIGIT_TOKEN}{1,2})\\s*(?:m|м|min|мин\\.?)\\s*[:.,]?\\s*(${DIGIT_TOKEN}{1,2})\\s*(?:s|с|sec|сек\\.?)?(?=$|[^a-zа-яё0-9])`,
  'i'
);

const ELAPSED_COLON_REGEX = new RegExp(
  `(?:^|[^a-zа-яё0-9])(${DIGIT_TOKEN}{1,2})\\s*:\\s*(${DIGIT_TOKEN}{2})(?=$|[^a-zа-яё0-9])`
);

const ELAPSED_S_ONLY_REGEX = new RegExp(
  `^\\s*(${DIGIT_TOKEN}{1,2})\\s*(?:s|с|sec|сек\\.?)\\s*$`,
  'i'
);

const ELAPSED_M_ONLY_REGEX = new RegExp(
  `^\\s*(${DIGIT_TOKEN}{1,2})\\s*(?:m|м|min|мин\\.?)\\s*$`,
  'i'
);

const LAPSED_LABEL_REGEX =
  /(?:e?lapsed\s*time|time\s*on\s*surface|на\s*поверхности|время\s*на\s*поверхности|прошло\s*времени)/i;

const DELIMITER_LINE_REGEX = /^[-=_*#]{3,}$/;

const FACTION_HEADER_LINE_REGEX =
  /^(?:term[i1l]n[i1l]?d?s?|aut[o0]mat(?:[o0]n?s?)?|[i1l]{2,3}um[i1l]n(?:at[e3]?s?)?|терминид[ыаое]?|автоматон[ыаое]?|просветл[еёа-я]{0,9})$/i;

const DESCRIPTION_START_REGEX =
  /^(?:locate\s+and\s+destroy|destroy\s+(?:the|all|terminid|automaton|illuminate)|sabotage\s+the|abotage\s+the|evacuate\s+|eliminate\s+|activate\s+|protect\s+|defend\s+|найдите\s+и\s+уничтожьте|уничтожьте\s+|защитите\s+|эвакуируйте\s+)/i;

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
  /^(?:(?:megafact(?:ory)?|mega\s*factory|colony|mega\s*city|city|urban|колони[яи]?|мегафабрик[аи]?|мегаполис[ае]?)\s+(?:missi[o0]?n?|мисси[яи]|операц[ия]*)|(?:missi[o0]?n?|мисси[яи]|операц[ия]*)\s+(?:в\s+)?(?:колони[ия]|мегафабрик[еа]|мегаполис[еа]))$/i;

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

function parseLevelLine(
  line: string
): { level: number; inlineName: string } | null {
  const match = line.match(LEVEL_LINE_REGEX);
  if (!match) return null;
  const level = fixOcrDigits(match[1]);
  if (level === null || level < 1 || level > MAX_PLAYER_LEVEL) return null;
  return { level, inlineName: match[2]?.trim() ?? '' };
}

function stripEdgePunctuation(line: string): string {
  return line.trim().replace(/^[^a-zа-яё0-9]+|[^a-zа-яё0-9]+$/gi, '');
}

function isElapsedLine(line: string): boolean {
  return parseElapsedSeconds(line) !== null;
}

function parseElapsedSeconds(line: string): number | null {
  if (TIME_LIMIT_REGEX.test(line) || LEVEL_LINE_REGEX.test(line)) {
    return null;
  }

  const ms = line.match(ELAPSED_MS_REGEX);
  if (ms && /\d/.test(ms[1] + ms[2])) {
    const mins = fixOcrDigits(ms[1]);
    const secs = fixOcrDigits(ms[2]);
    if (mins !== null && secs !== null && mins <= 60 && secs < 60) {
      return mins * 60 + secs;
    }
  }

  const colon = line.match(ELAPSED_COLON_REGEX);
  if (colon && /\d/.test(colon[1] + colon[2])) {
    const mins = fixOcrDigits(colon[1]);
    const secs = fixOcrDigits(colon[2]);
    if (mins !== null && secs !== null && mins <= 60 && secs < 60) {
      return mins * 60 + secs;
    }
  }

  const sOnly = line.match(ELAPSED_S_ONLY_REGEX);
  if (sOnly && /\d/.test(sOnly[1])) {
    const secs = fixOcrDigits(sOnly[1]);
    if (secs !== null && secs <= 59) {
      return secs;
    }
  }

  const mOnly = line.match(ELAPSED_M_ONLY_REGEX);
  if (mOnly && /\d/.test(mOnly[1])) {
    const mins = fixOcrDigits(mOnly[1]);
    if (mins !== null && mins <= 60) {
      return mins * 60;
    }
  }

  return null;
}

function isExplicitFactionHeader(line: string): boolean {
  const cleaned = stripEdgePunctuation(line);
  if (!cleaned || cleaned.length > 36) return false;
  return FACTION_HEADER_LINE_REGEX.test(cleaned);
}

function isModifierHeader(line: string): boolean {
  const cleaned = stripEdgePunctuation(line);
  if (!cleaned) return false;
  return MODIFIER_HEADER_REGEX.test(cleaned);
}

function isMissionDescriptionLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  const words = trimmed.split(/\s+/);
  if (words.length >= 3 && /[.!?]$/.test(trimmed)) return true;
  if (words.length >= 5) return true;
  return DESCRIPTION_START_REGEX.test(trimmed);
}

function tokenizeTitle(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-zа-яё0-9]+/i)
    .filter((t) => t.length > 0);
}

function tokensMatchFuzzy(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4) return false;
  if (a.includes(b) || b.includes(a)) return true;
  const maxDist = Math.max(a.length, b.length) >= 7 ? 2 : 1;
  if (Math.abs(a.length - b.length) > maxDist) return false;
  return levenshtein(a, b) <= maxDist;
}

function matchMissionTitleLine(line: string): MissionDefinition | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 60) return null;
  if (isMissionDescriptionLine(trimmed)) return null;
  if (isExplicitFactionHeader(trimmed)) return null;
  if (isModifierHeader(trimmed)) return null;
  if (LEVEL_LINE_REGEX.test(trimmed)) return null;
  if (parseTimeLimit(trimmed) !== null) return null;
  if (isElapsedLine(trimmed)) return null;
  if (LAPSED_LABEL_REGEX.test(trimmed)) return null;

  const lineTokens = tokenizeTitle(trimmed);
  if (lineTokens.length < 2 || lineTokens.length > 7) return null;

  let bestMission: MissionDefinition | null = null;
  let bestScore = 0;

  for (const mission of MISSIONS) {
    const singleWordKeywords = mission.keywords
      .map((kw) => kw.toLowerCase().trim())
      .filter((kw) => !kw.includes(' ') && kw.length >= 5);

    for (const candidateName of [mission.nameEn, mission.nameRu]) {
      const titleTokens = tokenizeTitle(candidateName);
      if (titleTokens.length < 2) continue;

      let matched = 0;
      let hasLongMatch = false;
      const usedLineIndices = new Set<number>();

      for (const titleTok of titleTokens) {
        const idx = lineTokens.findIndex(
          (lt, li) => !usedLineIndices.has(li) && tokensMatchFuzzy(lt, titleTok)
        );
        if (idx !== -1) {
          matched += 1;
          usedLineIndices.add(idx);
          if (Math.max(titleTok.length, lineTokens[idx].length) >= 5) {
            hasLongMatch = true;
          }
        }
      }

      if (matched < titleTokens.length) {
        for (let li = 0; li < lineTokens.length; li++) {
          if (usedLineIndices.has(li)) continue;
          const lt = lineTokens[li];
          if (lt.length < 5) continue;
          if (singleWordKeywords.some((kw) => tokensMatchFuzzy(lt, kw))) {
            matched += 1;
            usedLineIndices.add(li);
            hasLongMatch = true;
          }
        }
      }

      const qualified =
        titleTokens.length === 2
          ? matched >= 2 && lineTokens.length <= 4
          : matched >= Math.ceil(titleTokens.length * 0.66) &&
            matched / lineTokens.length >= 0.6 &&
            hasLongMatch;

      if (qualified) {
        const coverage = matched / titleTokens.length;
        const precision = matched / lineTokens.length;
        const score = matched * 10 + coverage * 5 + precision * 5;
        if (score > bestScore) {
          bestScore = score;
          bestMission = mission;
        }
      }
    }
  }

  return bestMission;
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

  const blocks: string[] = [];
  const rawLines = normalized.split('\n');

  let currentLines: string[] = [];
  let hasFactionHeader = false;
  let hasModifier = false;
  let hasMissionTitle = false;
  let hasTimeLimit = false;
  let hasElapsedLabel = false;
  let hasElapsed = false;
  let hasPlayers = false;
  let expectingNickname = false;

  const flush = () => {
    const cleaned = currentLines.join('\n').trim();
    if (cleaned) {
      blocks.push(cleaned);
    }
    currentLines = [];
    hasFactionHeader = false;
    hasModifier = false;
    hasMissionTitle = false;
    hasTimeLimit = false;
    hasElapsedLabel = false;
    hasElapsed = false;
    hasPlayers = false;
    expectingNickname = false;
  };

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) {
      // Blank lines in PowerToys OCR are layout spacing, not card boundaries
      continue;
    }
    if (DELIMITER_LINE_REGEX.test(line)) {
      flush();
      continue;
    }

    if (expectingNickname) {
      expectingNickname = false;
      if (isLikelyNickname(line)) {
        currentLines.push(line);
        continue;
      }
    }

    const levelInfo = parseLevelLine(line);
    const isTimeLimit = parseTimeLimit(line) !== null;
    const isTimer = isElapsedLine(line);
    const isLapsed = LAPSED_LABEL_REGEX.test(line);
    const isFactionHeader = isExplicitFactionHeader(line);
    const isModifier = isModifierHeader(line);
    const isMissionTitle = matchMissionTitleLine(line) !== null;

    const hasBodyFields = hasTimeLimit || hasElapsed || hasPlayers;
    const hasMeaningfulFields = hasMissionTitle || hasBodyFields;

    const startsNewCard =
      (isFactionHeader &&
        ((hasFactionHeader && hasMeaningfulFields) || hasBodyFields)) ||
      (isModifier && ((hasModifier && hasMeaningfulFields) || hasBodyFields)) ||
      (isMissionTitle &&
        ((hasMissionTitle && hasMeaningfulFields) ||
          (hasPlayers && (hasTimeLimit || hasElapsed)) ||
          (hasTimeLimit && hasElapsed))) ||
      (isTimeLimit && hasTimeLimit) ||
      (isLapsed && (hasElapsedLabel || hasElapsed)) ||
      (isTimer && hasElapsed && hasMeaningfulFields);

    if (startsNewCard) {
      flush();
    }

    currentLines.push(line);

    if (levelInfo) {
      hasPlayers = true;
      if (!levelInfo.inlineName) {
        expectingNickname = true;
      } else if (!isLikelyNickname(levelInfo.inlineName)) {
        if (parseTimeLimit(levelInfo.inlineName) !== null) hasTimeLimit = true;
        if (isElapsedLine(levelInfo.inlineName)) hasElapsed = true;
        if (LAPSED_LABEL_REGEX.test(levelInfo.inlineName)) hasElapsedLabel = true;
        expectingNickname = false;
      } else {
        expectingNickname = false;
      }
    } else {
      expectingNickname = false;
    }

    if (isFactionHeader) hasFactionHeader = true;
    if (isModifier) hasModifier = true;
    if (isMissionTitle) hasMissionTitle = true;
    if (isTimeLimit) hasTimeLimit = true;
    if (isLapsed) {
      hasElapsedLabel = true;
      if (parseElapsedSeconds(line.replace(LAPSED_LABEL_REGEX, ' ')) !== null) {
        hasElapsed = true;
      }
    }
    if (isTimer) hasElapsed = true;
  }

  flush();

  return blocks;
}

function isLikelyNickname(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 40) return false;
  if (DELIMITER_LINE_REGEX.test(trimmed)) return false;
  if (LEVEL_LINE_REGEX.test(trimmed)) return false;
  if (parseTimeLimit(trimmed) !== null) return false;
  if (isElapsedLine(trimmed)) return false;
  if (LAPSED_LABEL_REGEX.test(trimmed)) return false;
  if (isExplicitFactionHeader(trimmed)) return false;
  if (isModifierHeader(trimmed)) return false;
  if (isMissionDescriptionLine(trimmed)) return false;
  if (matchMissionTitleLine(trimmed) !== null) return false;
  return true;
}

function extractMissionTitleRaw(contentLines: string[]): string {
  const candidate = contentLines.find((line) => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    if (isExplicitFactionHeader(trimmed)) return false;
    if (isModifierHeader(trimmed)) return false;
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
  const inlineMetadataLines: string[] = [];
  const players: ParsedPlayer[] = [];
  let parsedTimeLimit: 12 | 15 | 20 | 40 | null = null;
  let elapsedSeconds = 0;
  let hasElapsed = false;

  // Pass 1: Extract players (Level + inline or next-line nickname)
  for (let i = 0; i < lines.length; i++) {
    const levelInfo = parseLevelLine(lines[i]);
    if (!levelInfo) continue;

    excludedIndices.add(i);
    let name = '';

    if (levelInfo.inlineName) {
      if (isLikelyNickname(levelInfo.inlineName)) {
        name = levelInfo.inlineName;
      } else {
        inlineMetadataLines.push(levelInfo.inlineName);
      }
    }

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
      level: levelInfo.level,
      role: classifyPlayerRole(levelInfo.level),
    });
  }

  // Pass 2: Extract time limit & elapsed time from remaining lines and inline metadata
  const applyTimeMetadata = (line: string): boolean => {
    if (parsedTimeLimit === null) {
      const limit = parseTimeLimit(line);
      if (limit !== null) {
        parsedTimeLimit = limit;
        return true;
      }
    }

    if (LAPSED_LABEL_REGEX.test(line)) {
      const inlineElapsed = parseElapsedSeconds(
        line.replace(LAPSED_LABEL_REGEX, ' ')
      );
      if (inlineElapsed !== null && !hasElapsed) {
        elapsedSeconds = inlineElapsed;
        hasElapsed = true;
      }
      return true;
    }

    if (!hasElapsed) {
      const secs = parseElapsedSeconds(line);
      if (secs !== null) {
        elapsedSeconds = secs;
        hasElapsed = true;
        return true;
      }
    }

    return false;
  };

  for (let i = 0; i < lines.length; i++) {
    if (excludedIndices.has(i)) continue;
    if (applyTimeMetadata(lines[i])) {
      excludedIndices.add(i);
    }
  }

  for (const metaLine of inlineMetadataLines) {
    applyTimeMetadata(metaLine);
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
