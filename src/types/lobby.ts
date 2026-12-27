import type { MissionTypeId } from './armory';
import type { BilingualText, FactionId } from './common';

export type DifficultyLevel = 6 | 7 | 8 | 9 | 10;

export type MapModifierId = 'colony' | 'megafactory' | 'city';

export interface MapModifierDefinition extends BilingualText {
  id: MapModifierId;
  keywords: string[];
  durationDeltaMin: number;
  sampleBonusTagRu?: string;
}

export type MissionPace = 'fast' | 'normal' | 'slow';

export type SampleYield = 'high' | 'medium' | 'low' | 'none';

export interface MissionDefinition extends BilingualText {
  id: string;
  factions: FactionId[];
  keywords: string[];
  timeLimitMin: 12 | 15 | 20 | 40;
  baseDurationMin: number;
  pace: MissionPace;
  sampleYield: SampleYield;
  baseXP: number;
  missionCategory: MissionTypeId;
}

export type SquadRoleLevel = 'veteran' | 'experienced' | 'mid' | 'rookie';

export interface ParsedPlayer {
  name: string;
  level: number;
  role: SquadRoleLevel;
}

export interface ParsedLobby {
  id: string;
  rawText: string;
  faction: FactionId | null;
  missionMatch: MissionDefinition | null;
  missionTitleRaw: string;
  modifiers: MapModifierId[];
  timeLimitMin: number;
  elapsedSeconds: number;
  players: ParsedPlayer[];
  partySize: number;
  confidence: number;
}

export type LobbyVerdict = 'INSTANT_GO' | 'GHOST_RISK' | 'WAIT_LONG' | 'TRAP_STALLED';

export type WipeRisk = 'low' | 'medium' | 'high';

export type MissionPhase = 'start' | 'objectives' | 'clear' | 'extract';

export interface LobbyAnalysis {
  lobby: ParsedLobby;
  difficulty: DifficultyLevel;
  speedMult: number;
  estimatedDurationMin: number;
  deltaTMin: number;
  wipeRisk: WipeRisk;
  verdict: LobbyVerdict;
  score: number;
  phase: MissionPhase;
  xpPerMin: number;
  totalEstimatedXP: number;
  xpMultiplier: number;
  averageLevel: number;
  reasonsRu: string[];
  sampleTagsRu: string[];
}
