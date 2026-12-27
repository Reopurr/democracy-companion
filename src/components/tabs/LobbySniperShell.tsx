import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  ClipboardPaste,
  Clock,
  Crosshair,
  FileText,
  FlaskConical,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { BilingualLabel } from '@/components/common/BilingualLabel';
import { FactionIcon } from '@/components/icons';
import { FACTION_META } from '@/data/constants';
import { DIFFICULTY_META, MAP_MODIFIER_BY_ID } from '@/data/missions';
import { analyzeLobbiesFromOcr } from '@/engine/lobbyAnalyzer';
import { useProfiles } from '@/store/ProfileContext';
import type {
  DifficultyLevel,
  FactionId,
  LobbyAnalysis,
  LobbyVerdict,
  MissionPhase,
  SquadRoleLevel,
  WipeRisk,
} from '@/types';

const DIFFICULTIES: DifficultyLevel[] = [6, 7, 8, 9, 10];
const FACTIONS: FactionId[] = ['terminids', 'automatons', 'illuminate'];

const SAMPLE_MULTI_LOBBY_OCR = `AUTOMATON
MEGAFACTORY MISSIO
SABOTAGE SUPPLY BASES
abotage the Megafactory's fuel and mmunition depots.
40 MINUTES
lapsed time on surface
Level 8
Duke#5333
Level 60
StaringScarab25
1m 16s

TERMINID
COLONY MISSION
PURGE HATCHERIES
40 MINUTES
Elapsed time on surface
Level 95
LibertyPrime
Level 110
DemocracyBot
Level 48
EagleOne
13m 20s

ILLUMINATE
CITY MISSION
ERADICATE ILLUMINATE FORCES
15 MINUTES
Elapsed time on surface
Level 12
RookieOne
Level 9
NewDiver
5m 40s`;

const VERDICT_STYLES: Record<
  LobbyVerdict,
  {
    label: string;
    shortRu: string;
    border: string;
    bg: string;
    text: string;
    badgeBg: string;
  }
> = {
  INSTANT_GO: {
    label: 'INSTANT GO',
    shortRu: 'ЗАХОДИТЬ СЕЙЧАС',
    border: 'border-[#22C55E]',
    bg: 'bg-[#0F1813]',
    text: 'text-[#22C55E]',
    badgeBg: 'bg-[#22C55E]/20 border-[#22C55E]/60 text-[#86EFAC]',
  },
  GHOST_RISK: {
    label: 'GHOST RISK',
    shortRu: 'РИСК ШАТТЛА',
    border: 'border-[#F59E0B]',
    bg: 'bg-[#1C170D]',
    text: 'text-[#F59E0B]',
    badgeBg: 'bg-[#F59E0B]/20 border-[#F59E0B]/60 text-[#FCD34D]',
  },
  WAIT_LONG: {
    label: 'WAIT / LONG',
    shortRu: 'ДОЛГО СИДЕТЬ',
    border: 'border-[#38BDF8]',
    bg: 'bg-[#0E1721]',
    text: 'text-[#38BDF8]',
    badgeBg: 'bg-[#38BDF8]/20 border-[#38BDF8]/60 text-[#7DD3FC]',
  },
  TRAP_STALLED: {
    label: 'TRAP / STALLED',
    shortRu: 'ЛОВУШКА / СТОП',
    border: 'border-[#EF4444]',
    bg: 'bg-[#1E1113]',
    text: 'text-[#EF4444]',
    badgeBg: 'bg-[#EF4444]/20 border-[#EF4444]/60 text-[#FCA5A5]',
  },
};

const WIPE_RISK_META: Record<WipeRisk, { labelRu: string; className: string }> = {
  low: {
    labelRu: 'Низкий',
    className: 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#86EFAC]',
  },
  medium: {
    labelRu: 'Средний',
    className: 'bg-[#F59E0B]/15 border-[#F59E0B]/50 text-[#FCD34D]',
  },
  high: {
    labelRu: 'Высокий',
    className: 'bg-[#EF4444]/20 border-[#EF4444]/60 text-[#FCA5A5]',
  },
};

const ROLE_CHIP_STYLES: Record<SquadRoleLevel, string> = {
  veteran: 'border-[#FFE800]/60 bg-[#FFE800]/10 text-[#FFE800]',
  experienced: 'border-[#22C55E]/50 bg-[#22C55E]/10 text-[#86EFAC]',
  mid: 'border-[#38BDF8]/50 bg-[#38BDF8]/10 text-[#7DD3FC]',
  rookie: 'border-[#EF4444]/50 bg-[#EF4444]/10 text-[#FCA5A5]',
};

const PHASES: Array<{ id: MissionPhase; labelRu: string }> = [
  { id: 'start', labelRu: 'Старт' },
  { id: 'objectives', labelRu: 'Цели' },
  { id: 'clear', labelRu: 'Зачистка' },
  { id: 'extract', labelRu: 'Эвакуация' },
];

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}м ${String(secs).padStart(2, '0')}с`;
}

function formatRemainingRange(deltaTMin: number): string {
  if (deltaTMin <= 0) {
    return deltaTMin < -1.5 ? 'Превышен прогноз' : 'Шаттл / финиш';
  }
  const low = Math.max(1, Math.floor(deltaTMin - 1));
  const high = Math.max(low + 1, Math.ceil(deltaTMin + 1));
  return `~${low}–${high} мин`;
}

function PhaseTimeline({ analysis }: { analysis: LobbyAnalysis }) {
  const currentIdx = PHASES.findIndex((p) => p.id === analysis.phase);
  const elapsedMin = analysis.lobby.elapsedSeconds / 60;
  const pct =
    analysis.estimatedDurationMin > 0
      ? Math.min(100, Math.max(0, Math.round((elapsedMin / analysis.estimatedDurationMin) * 100)))
      : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8]">
        <span>Фаза миссии</span>
        <span className="tabular-nums text-[#CBD5E1]">
          {formatElapsed(analysis.lobby.elapsedSeconds)} / ~{analysis.estimatedDurationMin} мин ({pct}%)
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {PHASES.map((phase, idx) => {
          const isActive = idx === currentIdx;
          const isDone = idx < currentIdx;
          return (
            <div key={phase.id} className="space-y-1">
              <div
                className={`h-2 border ${
                  isActive
                    ? 'bg-[#FFE800] border-[#FFE800] shadow-[0_0_8px_rgba(255,232,0,0.45)]'
                    : isDone
                      ? 'bg-[#22C55E]/70 border-[#22C55E]'
                      : 'bg-[#0B0E11] border-[#263140]'
                }`}
              />
              <div
                className={`text-[10px] font-mono truncate ${
                  isActive
                    ? 'text-[#FFE800] font-bold'
                    : isDone
                      ? 'text-[#86EFAC]'
                      : 'text-[#64748B]'
                }`}
              >
                {phase.labelRu}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LobbyCard({
  analysis,
  isBestPick,
  onBuildLoadout,
}: {
  analysis: LobbyAnalysis;
  isBestPick: boolean;
  onBuildLoadout: () => void;
}) {
  const { lobby } = analysis;
  const vStyle = VERDICT_STYLES[analysis.verdict];
  const wStyle = WIPE_RISK_META[analysis.wipeRisk];
  const diffMeta = DIFFICULTY_META[analysis.difficulty];
  const factionMeta = lobby.faction ? FACTION_META[lobby.faction] : null;

  return (
    <article
      className={`relative border-l-4 ${vStyle.border} ${
        isBestPick
          ? 'border border-[#FFE800] hd2-focus-active'
          : 'border border-[#263140]'
      } ${vStyle.bg} chamfer-tr p-3.5 space-y-3`}
    >
      {/* Top row: Verdict + Best Pick + Score + Wipe Risk */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2 py-0.5 border font-display font-bold text-[13px] tracking-wider ${vStyle.badgeBg}`}
          >
            {vStyle.label}
          </span>
          <span className="text-[11px] font-mono text-[#CBD5E1]">
            {vStyle.shortRu}
          </span>
          {isBestPick && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FFE800] text-[#0B0E11] font-display font-bold text-[11px] tracking-wider">
              <Award className="w-3.5 h-3.5" />
              BEST PICK
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 border text-[11px] font-mono ${wStyle.className}`}
          >
            <AlertTriangle className="w-3 h-3" />
            Вайп: {wStyle.labelRu}
          </span>
          <div className="px-2 py-0.5 bg-[#0B0E11] border border-[#374659] font-mono tabular-nums text-[12px] font-bold text-[#FFE800]">
            {analysis.score}/100
          </div>
        </div>
      </div>

      {/* Mission & Faction header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#263140]/80">
        <div className="flex items-center gap-2.5 min-w-0">
          {lobby.faction ? (
            <FactionIcon faction={lobby.faction} className="w-6 h-6 shrink-0" />
          ) : (
            <Crosshair className="w-5 h-5 text-[#94A3B8] shrink-0" />
          )}
          <div className="min-w-0">
            {lobby.missionMatch ? (
              <BilingualLabel
                nameEn={lobby.missionMatch.nameEn}
                nameRu={lobby.missionMatch.nameRu}
                primaryClassName="font-display font-bold text-[16px] text-[#E6EDF3]"
                secondaryClassName="text-[11px] text-[#94A3B8]"
              />
            ) : (
              <div className="font-display font-bold text-[15px] text-[#E6EDF3] truncate">
                {lobby.missionTitleRaw}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {factionMeta && (
            <span className="px-2 py-0.5 bg-[#0B0E11] border border-[#263140] text-[11px] font-medium text-[#CBD5E1]">
              {factionMeta.nameRu}
            </span>
          )}
          <span className="px-2 py-0.5 bg-[#0B0E11] border border-[#263140] font-mono tabular-nums text-[11px] text-[#CBD5E1]">
            {lobby.timeLimitMin} мин
          </span>
          {lobby.modifiers.map((modId) => {
            const mod = MAP_MODIFIER_BY_ID[modId];
            return (
              <span
                key={modId}
                className="px-2 py-0.5 bg-[#1B222C] border border-[#374659] font-mono text-[10px] uppercase tracking-wider text-[#FFE800]"
              >
                {mod.nameEn}
              </span>
            );
          })}
        </div>
      </div>

      {/* Phase Timeline */}
      <PhaseTimeline analysis={analysis} />

      {/* 4 Compact Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
        <div className="bg-[#0B0E11]/85 border border-[#263140] p-2.5 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#94A3B8]">
            <Clock className="w-3 h-3" />
            Осталось до финиша
          </div>
          <div className={`font-mono tabular-nums text-[14px] font-bold ${vStyle.text}`}>
            {formatRemainingRange(analysis.deltaTMin)}
          </div>
          <div className="text-[10px] font-mono text-[#64748B] tabular-nums">
            Δt = {analysis.deltaTMin >= 0 ? `+${analysis.deltaTMin}` : analysis.deltaTMin} мин
          </div>
        </div>

        <div className="bg-[#0B0E11]/85 border border-[#263140] p-2.5 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#94A3B8]">
            <Zap className="w-3 h-3" />
            Оценка XP / мин
          </div>
          <div className="font-mono tabular-nums text-[14px] font-bold text-[#FFE800]">
            ~{analysis.xpPerMin} XP/мин
          </div>
          <div className="text-[10px] font-mono text-[#64748B] tabular-nums">
            ×{analysis.xpMultiplier.toFixed(1)} · Сл. {analysis.difficulty} ({analysis.totalEstimatedXP} XP)
          </div>
        </div>

        <div className="bg-[#0B0E11]/85 border border-[#263140] p-2.5 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#94A3B8]">
            <Users className="w-3 h-3" />
            Отряд ({lobby.partySize} чел.)
          </div>
          <div className="font-mono tabular-nums text-[13px] font-bold text-[#E6EDF3]">
            {lobby.partySize > 0 ? `Ср. ур. ${analysis.averageLevel}` : 'Нет данных'}
          </div>
          <div className="text-[10px] font-mono text-[#64748B] tabular-nums">
            Темп ×{analysis.speedMult.toFixed(2)} · Якорь ≥{diffMeta.anchorLvl}
          </div>
        </div>

        <div className="bg-[#0B0E11]/85 border border-[#263140] p-2.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#94A3B8]">
            <FlaskConical className="w-3 h-3" />
            Образцы и карта
          </div>
          <div className="flex flex-wrap gap-1">
            {analysis.sampleTagsRu.map((tag) => {
              const isColonyBonus = tag.startsWith('+');
              return (
                <span
                  key={tag}
                  className={`px-1.5 py-0.5 text-[10px] font-mono border ${
                    isColonyBonus
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/60 text-[#86EFAC]'
                      : 'bg-[#13181E] border-[#263140] text-[#CBD5E1]'
                  }`}
                >
                  {tag}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Squad roster chips */}
      {lobby.players.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {lobby.players.map((player, idx) => (
            <span
              key={`${player.name}-${player.level}-${idx}`}
              className={`px-2 py-0.5 border font-mono text-[11px] tabular-nums ${ROLE_CHIP_STYLES[player.role]}`}
            >
              Lv.{player.level} <span className="font-sans">{player.name}</span>
            </span>
          ))}
        </div>
      )}

      {/* Tactical bullets + Build handoff button */}
      <div className="pt-2 border-t border-[#263140]/80 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <ul className="space-y-1 text-[12px] text-[#CBD5E1]">
          {analysis.reasonsRu.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className={`mt-1.5 w-1.5 h-1.5 shrink-0 ${vStyle.border.replace('border-', 'bg-')}`} />
              <span>{reason}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onBuildLoadout}
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#FFE800] hover:bg-[#FFF04D] text-[#0B0E11] font-display font-bold text-[13px] tracking-wide chamfer-sm hd2-transition"
        >
          Собрать билд
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
}

export function LobbySniperShell() {
  const {
    navigateToLoadout,
    lobbyOcrText: rawInput,
    setLobbyOcrText: setRawInput,
    lobbyDifficulty: difficulty,
    setLobbyDifficulty: setDifficulty,
    clearLobbyOcr,
  } = useProfiles();
  const [clipboardError, setClipboardError] = useState<string | null>(null);

  const analyses = useMemo(
    () => analyzeLobbiesFromOcr(rawInput, difficulty),
    [rawInput, difficulty]
  );

  const diffMeta = DIFFICULTY_META[difficulty];

  const handlePasteAndAnalyze = async () => {
    setClipboardError(null);
    if (!navigator.clipboard?.readText) {
      setClipboardError(
        'Буфер обмена недоступен в этом браузере. Вставьте текст вручную через Ctrl+V.'
      );
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setClipboardError('Буфер обмена пуст — сначала скопируйте OCR-текст лобби.');
        return;
      }
      setRawInput(text);
    } catch {
      setClipboardError(
        'Нет доступа к буферу обмена. Разрешите доступ или вставьте текст через Ctrl+V.'
      );
    }
  };

  return (
    <section className="max-w-[1600px] mx-auto px-3 sm:px-4 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-4 items-start">
        {/* Left column: OCR Input & Difficulty */}
        <div className="bg-[#13181E] border border-[#263140] chamfer-tr p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#263140]">
            <h1 className="font-display text-[20px] font-bold tracking-wide text-[#FFE800] flex items-center gap-2">
              <Crosshair className="w-5 h-5" />
              LOBBY SNIPER
            </h1>
            <span className="font-mono text-[11px] text-[#94A3B8]">
              ×{diffMeta.xpMultiplier.toFixed(1)} XP
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#CBD5E1]">Сложность операции</span>
              <span className="font-mono text-[11px] text-[#94A3B8]">
                {diffMeta.nameRu} · Якорь ≥{diffMeta.anchorLvl} ур.
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Сложность"
              className="grid grid-cols-5 border border-[#263140] bg-[#0B0E11]"
            >
              {DIFFICULTIES.map((lvl) => {
                const active = difficulty === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setDifficulty(lvl)}
                    className={`py-2 font-mono tabular-nums text-[14px] font-bold border-r last:border-r-0 border-[#263140] hd2-transition ${
                      active
                        ? 'bg-[#FFE800] text-[#0B0E11]'
                        : 'text-[#CBD5E1] hover:bg-[#1B222C]'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <textarea
              rows={9}
              value={rawInput}
              onChange={(e) => {
                setClipboardError(null);
                setRawInput(e.target.value);
              }}
              onPaste={(e) => {
                const pasted = e.clipboardData?.getData('text');
                if (typeof pasted === 'string' && pasted.trim()) {
                  setClipboardError(null);
                  // Let browser insert cleanly if replacing selection; auto-analyze on empty paste immediately
                  if (!rawInput.trim()) {
                    e.preventDefault();
                    setRawInput(pasted);
                  }
                }
              }}
              placeholder="Вставьте сырой OCR с карты галактики (1, 2 или 3 лобби подряд). Анализ запускается автоматически при Ctrl+V."
              className="w-full bg-[#0B0E11] border border-[#263140] focus:border-[#FFE800] px-3 py-2.5 font-mono text-[12px] text-[#E6EDF3] placeholder:text-[#64748B] outline-none resize-y hd2-transition"
            />

            <button
              type="button"
              onClick={handlePasteAndAnalyze}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-[#FFE800] hover:bg-[#FFF04D] text-[#0B0E11] font-display font-bold text-[14px] tracking-wide chamfer-sm hd2-transition"
            >
              <ClipboardPaste className="w-4 h-4" />
              Вставить и разобрать
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setClipboardError(null);
                  setRawInput(SAMPLE_MULTI_LOBBY_OCR);
                }}
                className="inline-flex items-center justify-center gap-1.5 py-1.5 bg-[#1B222C] border border-[#374659] hover:border-[#FFE800] text-[12px] font-medium text-[#CBD5E1] hd2-transition"
              >
                <FileText className="w-3.5 h-3.5" />
                Пример (3 лобби)
              </button>
              <button
                type="button"
                onClick={() => {
                  setClipboardError(null);
                  clearLobbyOcr();
                }}
                disabled={!rawInput}
                className="inline-flex items-center justify-center gap-1.5 py-1.5 bg-[#0B0E11] border border-[#263140] hover:border-[#EF4444]/70 text-[12px] font-medium text-[#94A3B8] hover:text-[#FCA5A5] disabled:opacity-40 hd2-transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Очистить
              </button>
            </div>

            {clipboardError && (
              <div className="p-2 bg-[#1E1113] border border-[#EF4444]/60 text-[11px] text-[#FCA5A5]">
                {clipboardError}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[#263140] space-y-2">
            <div className="text-[11px] text-[#94A3B8] font-mono uppercase">
              Поддерживаемые фракции:
            </div>
            <div className="grid grid-cols-3 gap-2">
              {FACTIONS.map((faction) => (
                <div
                  key={faction}
                  className="flex flex-col items-center gap-1 py-2 px-1 bg-[#0B0E11] border border-[#1F2937]"
                >
                  <FactionIcon faction={faction} className="w-5 h-5" />
                  <BilingualLabel
                    nameEn={FACTION_META[faction].nameEn}
                    nameRu={FACTION_META[faction].nameRu}
                    primaryClassName="text-[11px] font-display font-bold text-[#E6EDF3]"
                    secondaryClassName="text-[10px] text-[#94A3B8]"
                    className="items-center text-center"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column: Analysis Results OR Verdict Matrix Blueprint */}
        <div className="bg-[#13181E] border border-[#263140] p-4 space-y-3">
          <div className="pb-3 border-b border-[#263140] flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-[17px] font-bold text-[#E6EDF3]">
              Карточки оценки лобби (Сложность {difficulty} · {diffMeta.nameRu})
            </h2>
            <span className="font-mono text-[12px] text-[#94A3B8] tabular-nums">
              {rawInput.trim()
                ? `Распознано лобби: ${analyses.length}`
                : 'Вставьте OCR-текст слева для мгновенного анализа'}
            </span>
          </div>

          {analyses.length > 0 ? (
            <div className="space-y-3">
              {analyses.map((analysis, idx) => (
                <LobbyCard
                  key={analysis.lobby.id}
                  analysis={analysis}
                  isBestPick={analyses.length > 1 && idx === 0}
                  onBuildLoadout={() =>
                    navigateToLoadout(
                      analysis.lobby.faction ?? 'terminids',
                      analysis.lobby.missionMatch?.missionCategory ?? 'standard'
                    )
                  }
                />
              ))}
            </div>
          ) : rawInput.trim() ? (
            <div className="p-6 bg-[#0B0E11] border border-dashed border-[#374659] text-center space-y-1.5">
              <div className="font-display font-bold text-[15px] text-[#F59E0B]">
                Не удалось распознать данные лобби
              </div>
              <p className="text-[12px] text-[#94A3B8]">
                Проверьте, что в тексте есть фракция, название миссии, таймер (например, `40 MINUTES`, `1m 16s`) или уровни игроков (`Level 60`).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border-l-4 border-[#22C55E] bg-[#0F1813] p-3.5">
                <div className="font-display font-bold text-[15px] text-[#22C55E]">
                  INSTANT GO
                </div>
                <p className="text-[13px] text-[#CBD5E1] mt-1">
                  2.5–8.5 мин до финиша (1.5–4.5 для Eradicate), низкий или средний риск вайпа. Оптимальный XP/мин.
                </p>
              </div>
              <div className="border-l-4 border-[#F59E0B] bg-[#1C170D] p-3.5">
                <div className="font-display font-bold text-[15px] text-[#F59E0B]">
                  GHOST RISK
                </div>
                <p className="text-[13px] text-[#CBD5E1] mt-1">
                  Меньше 2.5 мин до конца или шаттл уже на подлёте. Риск пустого экрана загрузки.
                </p>
              </div>
              <div className="border-l-4 border-[#38BDF8] bg-[#0E1721] p-3.5">
                <div className="font-display font-bold text-[15px] text-[#38BDF8]">
                  WAIT / LONG
                </div>
                <p className="text-[13px] text-[#CBD5E1] mt-1">
                  Больше 8.5 мин до завершения — слишком ранняя фаза миссии.
                </p>
              </div>
              <div className="border-l-4 border-[#EF4444] bg-[#1E1113] p-3.5">
                <div className="font-display font-bold text-[15px] text-[#EF4444]">
                  TRAP / STALLED
                </div>
                <p className="text-[13px] text-[#CBD5E1] mt-1">
                  Перезревшее лобби (&lt; -1.5 мин) или высокий риск вайпа отряда для выбранной сложности.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
