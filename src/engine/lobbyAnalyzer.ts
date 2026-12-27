import { DIFFICULTY_META, MAP_MODIFIER_BY_ID } from '@/data/missions';
import { parseLobbiesFromOcr } from '@/engine/lobbyParser';
import type {
  DifficultyLevel,
  LobbyAnalysis,
  LobbyVerdict,
  MissionPhase,
  MissionTypeId,
  ParsedLobby,
  WipeRisk,
} from '@/types';

const VERDICT_RANK: Record<LobbyVerdict, number> = {
  INSTANT_GO: 4,
  WAIT_LONG: 3,
  GHOST_RISK: 2,
  TRAP_STALLED: 1,
};

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function getFallbackMissionStats(timeLimitMin: number): {
  baseDurationMin: number;
  baseXP: number;
  missionCategory: MissionTypeId;
} {
  if (timeLimitMin <= 12) {
    return { baseDurationMin: 9.5, baseXP: 320, missionCategory: 'blitz' };
  }
  if (timeLimitMin <= 15) {
    return { baseDurationMin: 8.0, baseXP: 250, missionCategory: 'eradicate' };
  }
  if (timeLimitMin <= 20) {
    return { baseDurationMin: 16.5, baseXP: 340, missionCategory: 'defense' };
  }
  return { baseDurationMin: 21.0, baseXP: 450, missionCategory: 'standard' };
}

function computeSpeedMultiplier(lobby: ParsedLobby): number {
  const { partySize, players } = lobby;
  if (partySize === 0) return 1.25;

  const veteranCount = players.filter((p) => p.role === 'veteran').length;
  const rookieCount = players.filter((p) => p.role === 'rookie').length;

  if (partySize >= 3) {
    if (veteranCount >= 2) return 1.0;
    if (rookieCount <= 1) return 1.12;
    return 1.28;
  }
  if (partySize === 2) {
    if (veteranCount === 2) return 1.22;
    if (rookieCount === 0) return 1.3;
    return 1.45;
  }
  return 1.65;
}

function computeWipeRisk(
  lobby: ParsedLobby,
  difficulty: DifficultyLevel,
  missionCategory: MissionTypeId,
  averageLevel: number
): WipeRisk {
  const { partySize, players } = lobby;
  if (partySize === 0) return 'medium';

  const meta = DIFFICULTY_META[difficulty];
  const underCount = players.filter((p) => p.level < meta.underleveledLvl).length;
  const anchorCount = players.filter((p) => p.level >= meta.anchorLvl).length;
  const maxLevel = Math.max(...players.map((p) => p.level));

  let hazard = 0;

  // Average level relative to selected difficulty expectation
  const ratio = averageLevel / meta.expectedAvgLvl;
  if (ratio < 0.5) hazard += 55;
  else if (ratio < 0.7) hazard += 38;
  else if (ratio < 0.9) hazard += 20;
  else if (ratio < 1.15) hazard += 5;
  else hazard -= 10;

  // Underleveled player share
  hazard += Math.round((underCount / partySize) * 30);

  // Party size penalty
  if (partySize === 1) {
    hazard += maxLevel >= meta.anchorLvl ? 8 : 22;
  } else if (partySize === 2) {
    hazard += 10;
  }

  // Anchor veteran mitigation
  if (anchorCount >= 2) {
    hazard -= 32;
  } else if (anchorCount === 1) {
    if (partySize === 1) {
      hazard -= 18;
    } else if (
      underCount === partySize - 1 &&
      difficulty >= 9 &&
      maxLevel < 100
    ) {
      hazard -= 15;
    } else {
      hazard -= 22;
    }
  } else {
    hazard += 12;
  }

  // Cramped arena pressure without an anchor
  if (
    (missionCategory === 'eradicate' || missionCategory === 'defense') &&
    anchorCount === 0 &&
    averageLevel < meta.expectedAvgLvl
  ) {
    hazard += 8;
  }

  if (hazard >= 55) return 'high';
  if (hazard >= 25) return 'medium';
  return 'low';
}

function getVerdictWindow(category: MissionTypeId): {
  goMin: number;
  goMax: number;
  ghostMin: number;
  lateBuffer: number;
} {
  if (category === 'eradicate') {
    return { goMin: 1.5, goMax: 4.5, ghostMin: -1.5, lateBuffer: 2.0 };
  }
  if (category === 'blitz') {
    return { goMin: 2.0, goMax: 6.0, ghostMin: -1.5, lateBuffer: 2.5 };
  }
  return { goMin: 2.5, goMax: 8.5, ghostMin: -1.5, lateBuffer: 3.0 };
}

function computeMissionPhase(
  elapsedMin: number,
  estimatedDurationMin: number,
  deltaTMin: number,
  goMin: number
): MissionPhase {
  if (deltaTMin < goMin) return 'extract';
  const progress =
    estimatedDurationMin > 0 ? elapsedMin / estimatedDurationMin : 0;
  if (progress < 0.22) return 'start';
  if (progress < 0.62) return 'objectives';
  if (progress < 0.86) return 'clear';
  return 'extract';
}

function buildSampleTags(lobby: ParsedLobby): string[] {
  const tags: string[] = [];
  const sampleYield = lobby.missionMatch?.sampleYield ?? 'medium';

  if (sampleYield === 'high') tags.push('Образцы: Высокий выход');
  else if (sampleYield === 'medium') tags.push('Образцы: Средний выход');
  else if (sampleYield === 'low') tags.push('Образцы: Мало образцов');
  else tags.push('Образцы: Нет на карте');

  for (const modId of lobby.modifiers) {
    const tag = MAP_MODIFIER_BY_ID[modId]?.sampleBonusTagRu;
    if (tag) tags.push(tag);
  }

  return tags;
}

function computeScore(
  verdict: LobbyVerdict,
  deltaTMin: number,
  goMin: number,
  goMax: number,
  wipeRisk: WipeRisk,
  sampleYield: string,
  xpPerMin: number
): number {
  const riskAdj = wipeRisk === 'low' ? 6 : wipeRisk === 'medium' ? -2 : -10;
  const sampleAdj =
    sampleYield === 'high' ? 4 : sampleYield === 'medium' ? 2 : 0;
  const xpAdj = Math.min(8, Math.max(0, Math.round((xpPerMin - 40) / 25)));

  if (verdict === 'INSTANT_GO') {
    const ideal = (goMin + goMax) / 2;
    const distPenalty = Math.round(Math.abs(deltaTMin - ideal) * 2.5);
    return Math.max(78, Math.min(100, 92 - distPenalty + riskAdj + sampleAdj));
  }

  if (verdict === 'WAIT_LONG') {
    const waitExcess = Math.max(0, deltaTMin - goMax);
    const raw = 66 - Math.round(waitExcess * 1.4) + riskAdj * 0.5 + sampleAdj;
    return Math.max(38, Math.min(68, Math.round(raw)));
  }

  if (verdict === 'GHOST_RISK') {
    const raw = 38 + Math.round(deltaTMin * 3) + riskAdj * 0.5 + xpAdj * 0.5;
    return Math.max(22, Math.min(48, Math.round(raw)));
  }

  // TRAP_STALLED
  const stallPenalty =
    deltaTMin < -1.5 ? Math.min(14, Math.round(Math.abs(deltaTMin) * 2)) : 0;
  const raw = 24 - stallPenalty + (wipeRisk === 'high' ? -6 : 0);
  return Math.max(5, Math.min(28, raw));
}

function buildReasons(
  lobby: ParsedLobby,
  difficulty: DifficultyLevel,
  verdict: LobbyVerdict,
  wipeRisk: WipeRisk,
  deltaTMin: number,
  averageLevel: number,
  xpPerMin: number,
  sampleTagsRu: string[]
): string[] {
  const reasons: string[] = [];
  const meta = DIFFICULTY_META[difficulty];

  if (verdict === 'INSTANT_GO') {
    reasons.push(
      `Оптимальное окно захода: осталось ~${Math.max(1, Math.round(deltaTMin))} мин до эвакуации.`
    );
  } else if (verdict === 'GHOST_RISK') {
    reasons.push(
      `Поздняя фаза (осталось ${round1(deltaTMin)} мин): высокий риск попасть на улетающий шаттл.`
    );
  } else if (verdict === 'WAIT_LONG') {
    reasons.push(
      `Ранняя фаза: до финиша ~${Math.round(deltaTMin)} мин, выгоднее подождать или выбрать другое лобби.`
    );
  } else if (deltaTMin < -1.5) {
    reasons.push(
      `Лобби перезрело (${round1(deltaTMin)} мин от прогноза): отряд либо улетел, либо завяз без подкреплений.`
    );
  } else {
    reasons.push(
      `Высокий риск вайпа на сложности ${difficulty} (${meta.nameRu}) — отряд сильно уступает уровню операции.`
    );
  }

  if (lobby.partySize > 0) {
    const anchorCount = lobby.players.filter(
      (p) => p.level >= meta.anchorLvl
    ).length;
    const riskLabel =
      wipeRisk === 'low'
        ? 'низкий'
        : wipeRisk === 'medium'
          ? 'средний'
          : 'высокий';
    const anchorNote =
      anchorCount > 0
        ? `есть «якорь» (≥${meta.anchorLvl} ур.)`
        : `нет «якоря» (≥${meta.anchorLvl} ур.)`;
    reasons.push(
      `Отряд: ${lobby.partySize} чел., средний ур. ${averageLevel} (${anchorNote}) — риск вайпа ${riskLabel}.`
    );
  } else {
    reasons.push(
      'Уровни игроков не распознаны — оценка риска вайпа выставлена как средняя.'
    );
  }

  const colonyBonus = sampleTagsRu.find((t) => t.startsWith('+'));
  reasons.push(
    colonyBonus
      ? `Оценка доходности: ~${xpPerMin} XP/мин (×${meta.xpMultiplier.toFixed(1)}), ${colonyBonus}.`
      : `Оценка доходности: ~${xpPerMin} XP/мин (множитель сложности ×${meta.xpMultiplier.toFixed(1)}).`
  );

  return reasons.slice(0, 3);
}

export function analyzeLobby(
  lobby: ParsedLobby,
  difficulty: DifficultyLevel
): LobbyAnalysis {
  const meta = DIFFICULTY_META[difficulty];
  const fallback = getFallbackMissionStats(lobby.timeLimitMin);
  const baseDurationMin =
    lobby.missionMatch?.baseDurationMin ?? fallback.baseDurationMin;
  const baseXP = lobby.missionMatch?.baseXP ?? fallback.baseXP;
  const missionCategory =
    lobby.missionMatch?.missionCategory ?? fallback.missionCategory;

  const modifierDeltaMin = lobby.modifiers.reduce(
    (sum, modId) => sum + (MAP_MODIFIER_BY_ID[modId]?.durationDeltaMin ?? 0),
    0
  );

  const speedMult = computeSpeedMultiplier(lobby);
  const estimatedDurationMin = Math.min(
    lobby.timeLimitMin - 1,
    Math.max(4, round1((baseDurationMin + modifierDeltaMin) * speedMult))
  );

  const elapsedMin = lobby.elapsedSeconds / 60;
  const deltaTMin = round1(estimatedDurationMin - elapsedMin);

  const averageLevel =
    lobby.partySize > 0
      ? Math.round(
          lobby.players.reduce((sum, p) => sum + p.level, 0) / lobby.partySize
        )
      : 0;

  const wipeRisk = computeWipeRisk(
    lobby,
    difficulty,
    missionCategory,
    averageLevel
  );

  const { goMin, goMax, ghostMin, lateBuffer } =
    getVerdictWindow(missionCategory);

  let verdict: LobbyVerdict;
  if (deltaTMin < ghostMin || wipeRisk === 'high') {
    verdict = 'TRAP_STALLED';
  } else if (elapsedMin >= lobby.timeLimitMin - lateBuffer || deltaTMin < goMin) {
    verdict = 'GHOST_RISK';
  } else if (deltaTMin <= goMax) {
    verdict = 'INSTANT_GO';
  } else {
    verdict = 'WAIT_LONG';
  }

  const phase = computeMissionPhase(
    elapsedMin,
    estimatedDurationMin,
    deltaTMin,
    goMin
  );

  const totalEstimatedXP = Math.round(baseXP * meta.xpMultiplier);
  const effectiveMinutes =
    deltaTMin >= 1.5
      ? deltaTMin + 1.0
      : deltaTMin >= -1.5
        ? Math.max(2.5, deltaTMin + 1.5)
        : Math.max(6.0, 6.0 + Math.abs(deltaTMin));
  const xpPerMin = Math.round(totalEstimatedXP / effectiveMinutes);

  const sampleTagsRu = buildSampleTags(lobby);
  const score = computeScore(
    verdict,
    deltaTMin,
    goMin,
    goMax,
    wipeRisk,
    lobby.missionMatch?.sampleYield ?? 'medium',
    xpPerMin
  );

  const reasonsRu = buildReasons(
    lobby,
    difficulty,
    verdict,
    wipeRisk,
    deltaTMin,
    averageLevel,
    xpPerMin,
    sampleTagsRu
  );

  return {
    lobby,
    difficulty,
    speedMult,
    estimatedDurationMin,
    deltaTMin,
    wipeRisk,
    verdict,
    score,
    phase,
    xpPerMin,
    totalEstimatedXP,
    xpMultiplier: meta.xpMultiplier,
    averageLevel,
    reasonsRu,
    sampleTagsRu,
  };
}

export function analyzeLobbiesFromOcr(
  rawText: string,
  difficulty: DifficultyLevel
): LobbyAnalysis[] {
  return parseLobbiesFromOcr(rawText)
    .map((lobby) => analyzeLobby(lobby, difficulty))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const rankDiff = VERDICT_RANK[b.verdict] - VERDICT_RANK[a.verdict];
      if (rankDiff !== 0) return rankDiff;
      return b.xpPerMin - a.xpPerMin;
    });
}
