import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  RotateCcw,
  Shield,
  Sparkles,
} from 'lucide-react';
import { BilingualLabel } from '@/components/common/BilingualLabel';
import {
  ArmorIcon,
  BoosterHexIcon,
  FactionIcon,
  GameAsset,
  GrenadeIcon,
  PrimaryWeaponIcon,
  SecondaryWeaponIcon,
  StratagemArrowIcon,
  StratagemCategoryIcon,
} from '@/components/icons';
import { FACTION_META } from '@/data/constants';
import { STRATAGEM_BY_ID, STRATAGEMS } from '@/data/stratagems';
import { WARBOND_ITEM_BY_ID } from '@/data/warbonds';
import {
  formatLoadoutForClipboard,
  isEqualAlternativeScore,
  solveLoadout,
} from '@/engine/loadoutSolver';
import { useProfiles } from '@/store/ProfileContext';
import type {
  ArmorClass,
  DifficultyTier,
  FactionId,
  LanguageMode,
  LoadoutSlotItem,
  LoadoutSlotKey,
  MissionTypeId,
  PartyGapModifier,
  PlaystyleId,
  StratagemCategory,
} from '@/types';

const FACTIONS: FactionId[] = ['terminids', 'automatons', 'illuminate'];

const MISSION_TYPES: Array<{ id: MissionTypeId; labelEn: string; labelRu: string }> = [
  { id: 'standard', labelEn: '40м Стандарт', labelRu: '40м Стандарт' },
  { id: 'blitz', labelEn: 'Блиц (12м)', labelRu: 'Блиц (12м)' },
  { id: 'eradicate', labelEn: 'Eradicate (15м)', labelRu: 'Истребление (15м)' },
  { id: 'defense', labelEn: 'Защита точки (20м)', labelRu: 'Защита точки (20м)' },
];

const DIFFICULTY_TIERS: Array<{
  id: DifficultyTier;
  code: string;
  label: string;
  hint: string;
}> = [
  {
    id: 'd1_d4',
    code: 'D1–D4',
    label: 'Лёгкая',
    hint: 'Минимум тяжёлой брони, нет Драконов · выше вес зачистки мелочи и турелей',
  },
  {
    id: 'd5_d7',
    code: 'D5–D7',
    label: 'Высокая',
    hint: 'Драконы, Титаны/Халки/Страйдеры · рост веса мобильного АТ и ПВО',
  },
  {
    id: 'd8_d10',
    code: 'D8–D10',
    label: 'Макс.',
    hint: 'Плотные бричи и элитки · приоритет анти-брича и тяжёлого АТ',
  },
];

const PLAYSTYLES: Array<{
  id: PlaystyleId;
  labelRu: string;
  hintRu: string;
  hintRuOnly?: string;
}> = [
  {
    id: 'solo_carry',
    labelRu: 'Универсальный солдат',
    hintRu: 'Solo Carry · закрывает все 4 роли',
    hintRuOnly: 'Универсал · закрывает все 4 роли',
  },
  {
    id: 'max_dps',
    labelRu: 'Макс. ДПС',
    hintRu: 'Максимальный урон и темп зачистки',
  },
  {
    id: 'speedrun_stealth',
    labelRu: 'Спидран / Стелс',
    hintRu: 'Лёгкая броня, мобильность и быстрый снос целей',
  },
  {
    id: 'tank_survival',
    labelRu: 'Танк / Выживание',
    hintRu: 'Тяжёлая броня, щиты и устойчивость',
  },
  {
    id: 'support',
    labelRu: 'Саппорт / Поддержка',
    hintRu: 'Патроны, стимы, контроль толпы и прикрытие отряда',
  },
];

const PARTY_GAPS: Array<{ id: PartyGapModifier; labelRu: string }> = [
  { id: 'balanced', labelRu: 'Сбалансировано' },
  { id: 'anti_tank', labelRu: 'Упор в Анти-танк' },
  { id: 'horde_clear', labelRu: 'Упор в зачистку орды' },
  { id: 'solo_oma', labelRu: 'Соло / One Man Army' },
];

const POPULAR_BOOSTERS: Array<{ id: string; labelEn: string; labelRu: string }> = [
  { id: 'booster-hellpod-space-optimization', labelEn: 'Space Optimization', labelRu: 'Оптимизация' },
  { id: 'booster-vitality-enhancement', labelEn: 'Vitality', labelRu: 'Живучесть' },
  { id: 'booster-stamina-enhancement', labelEn: 'Stamina', labelRu: 'Выносливость' },
  { id: 'booster-experimental-infusion', labelEn: 'Exp. Infusion', labelRu: 'Инфузия' },
  { id: 'booster-muscle-enhancement', labelEn: 'Muscle', labelRu: 'Мускулы' },
  { id: 'booster-localization-confusion', labelEn: 'Localization Conf.', labelRu: 'Помехи' },
  { id: 'booster-armed-resupply-pods', labelEn: 'Armed Resupply', labelRu: 'Турели на капсулах' },
  { id: 'booster-dead-sprint', labelEn: 'Dead Sprint', labelRu: 'Рывок на грани' },
];

const EQUIPMENT_SLOTS: Array<{
  key: LoadoutSlotKey;
  labelRu: string;
}> = [
  { key: 'primary', labelRu: 'Основное' },
  { key: 'secondary', labelRu: 'Дополнительное' },
  { key: 'grenade', labelRu: 'Граната' },
  { key: 'armor', labelRu: 'Броня' },
  { key: 'booster', labelRu: 'Бустер' },
];

const STRATAGEM_SLOTS: LoadoutSlotKey[] = [
  'stratagem1',
  'stratagem2',
  'stratagem3',
  'stratagem4',
];

const CATEGORY_BORDER_COLOR: Record<StratagemCategory, string> = {
  support: '#38BDF8',
  offensive: '#EF4444',
  defensive: '#22C55E',
};

const ARMOR_CLASS_META: Record<
  ArmorClass,
  {
    labelEn: string;
    shortLabelEn: string;
    labelRu: string;
    shortLabelRu: string;
    badgeClass: string;
  }
> = {
  light: {
    labelEn: 'LIGHT',
    shortLabelEn: 'LIGHT',
    labelRu: 'ЛЁГКАЯ',
    shortLabelRu: 'ЛЁГ',
    badgeClass: 'bg-[#22C55E]/15 border-[#22C55E]/60 text-[#86EFAC]',
  },
  medium: {
    labelEn: 'MEDIUM',
    shortLabelEn: 'MED',
    labelRu: 'СРЕДНЯЯ',
    shortLabelRu: 'СРЕД',
    badgeClass: 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#7DD3FC]',
  },
  heavy: {
    labelEn: 'HEAVY',
    shortLabelEn: 'HEAVY',
    labelRu: 'ТЯЖЁЛАЯ',
    shortLabelRu: 'ТЯЖ',
    badgeClass: 'bg-[#F59E0B]/15 border-[#F59E0B]/60 text-[#FCD34D]',
  },
};

function renderEquipmentFallback(slotKey: LoadoutSlotKey) {
  switch (slotKey) {
    case 'primary':
      return <PrimaryWeaponIcon className="w-8 h-6" />;
    case 'secondary':
      return <SecondaryWeaponIcon className="w-7 h-6" />;
    case 'grenade':
      return <GrenadeIcon className="w-6 h-6" />;
    case 'armor':
      return <ArmorIcon className="w-6 h-6" />;
    case 'booster':
    default:
      return <BoosterHexIcon className="w-7 h-7" />;
  }
}

function CoverageBar({ label, value }: { label: string; value: number }) {
  const covered = value >= 40;
  const barColor =
    value >= 75 ? '#22C55E' : value >= 40 ? '#FFE800' : '#EF4444';

  return (
    <div className="bg-[#0B0E11] border border-[#263140] px-2.5 py-2 space-y-1">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1 text-[#CBD5E1] font-medium truncate">
          {covered ? (
            <Check className="w-3 h-3 text-[#22C55E] shrink-0" />
          ) : (
            <AlertTriangle className="w-3 h-3 text-[#EF4444] shrink-0" />
          )}
          {label}
        </span>
        <span className="font-mono tabular-nums font-bold" style={{ color: barColor }}>
          {value}%
        </span>
      </div>
      <div className="h-1.5 bg-[#13181E] overflow-hidden">
        <div
          className="h-full hd2-transition"
          style={{ width: `${value}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  );
}

function SlotFooter({
  slot,
  isOverridden,
  languageMode,
  onPickAlternative,
  onResetOverride,
  onNavigateWarbond,
}: {
  slot: LoadoutSlotItem;
  isOverridden: boolean;
  languageMode: LanguageMode;
  onPickAlternative: (id: string) => void;
  onResetOverride: () => void;
  onNavigateWarbond: (warbondId: string) => void;
}) {
  const isRu = languageMode === 'ru';
  const upgradeItemLabel = slot.upgradeHint
    ? isRu
      ? slot.upgradeHint.itemNameRu || slot.upgradeHint.name.nameRu
      : slot.upgradeHint.name.nameEn
    : '';
  const upgradeWarbondLabel = slot.upgradeHint
    ? isRu
      ? slot.upgradeHint.warbondNameRu ?? slot.upgradeHint.sourceRu
      : slot.upgradeHint.warbondNameEn ?? slot.upgradeHint.sourceRu
    : '';

  return (
    <div className="mt-auto space-y-1.5 pt-2 border-t border-[#1E2733]">
      {slot.alternatives.length > 0 && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-mono text-[#64748B]">
            <span>АЛЬТЕРНАТИВЫ</span>
            {isOverridden && (
              <button
                type="button"
                onClick={onResetOverride}
                className="text-[#FFE800] hover:underline"
              >
                сбросить
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {slot.alternatives.map((alt) => {
              const isEqual = isEqualAlternativeScore(alt.score, slot.score);
              const altArmorClass =
                slot.slotKey === 'armor'
                  ? alt.armorClass ?? WARBOND_ITEM_BY_ID[alt.id]?.armorClass
                  : undefined;
              const altDisplayLabel = isRu ? alt.nameRu : alt.name.nameEn;
              const altTooltipName =
                languageMode === 'ru'
                  ? alt.nameRu
                  : languageMode === 'en'
                    ? alt.name.nameEn
                    : `${alt.name.nameEn} · ${alt.nameRu}`;

              return (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => onPickAlternative(alt.id)}
                  title={
                    isEqual
                      ? `Равноценный выбор — берите по вкусу (${altTooltipName})`
                      : `Заменить на ${altTooltipName} · вес ${alt.score.toFixed(1)}`
                  }
                  className={`inline-flex items-center gap-1.5 px-2 py-1 border text-[10px] text-left max-w-full hd2-transition ${
                    isEqual
                      ? 'bg-[#FFE800]/10 border-[#FFE800]/80 text-[#FFE800] hover:bg-[#FFE800]/20'
                      : 'bg-[#13181E] border-[#263140] hover:border-[#FFE800] hover:text-[#FFE800] text-[#CBD5E1]'
                  }`}
                >
                  <span className="min-w-0 leading-tight whitespace-normal break-words">
                    {altDisplayLabel}
                  </span>
                  {altArmorClass && (
                    <span
                      className={`px-1 py-0 border font-mono text-[9px] font-bold leading-tight uppercase shrink-0 ${ARMOR_CLASS_META[altArmorClass].badgeClass}`}
                    >
                      {isRu
                        ? ARMOR_CLASS_META[altArmorClass].shortLabelRu
                        : ARMOR_CLASS_META[altArmorClass].shortLabelEn}
                    </span>
                  )}
                  <span
                    className={`font-mono tabular-nums text-[10px] shrink-0 ${
                      isEqual ? 'font-bold text-[#FFE800]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {isEqual ? `= ${alt.score.toFixed(1)}` : alt.score.toFixed(1)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {slot.upgradeHint && (
        <div className="flex items-start gap-1 text-[10px] text-[#94A3B8] leading-snug pt-0.5">
          <ArrowUpRight className="w-3 h-3 text-[#60D5FA] shrink-0 mt-0.5" />
          <span className="min-w-0">
            Топ-апгрейд:{' '}
            <strong
              className="text-[#CBD5E1]"
              title={
                languageMode === 'en-ru'
                  ? slot.upgradeHint.itemNameRu || slot.upgradeHint.name.nameRu
                  : undefined
              }
            >
              {upgradeItemLabel}
            </strong>{' '}
            {slot.upgradeHint.warbondId ? (
              <span className="text-[#64748B]">
                (
                <button
                  type="button"
                  onClick={() => onNavigateWarbond(slot.upgradeHint!.warbondId!)}
                  title={
                    isRu
                      ? `Открыть Варбонд «${upgradeWarbondLabel}» в Инвентаре`
                      : languageMode === 'en-ru' && slot.upgradeHint.warbondNameRu
                        ? `Открыть Варбонд ${upgradeWarbondLabel} (${slot.upgradeHint.warbondNameRu}) в Armory`
                        : `Открыть Варбонд ${upgradeWarbondLabel} в Armory`
                  }
                  className="text-[#7DD3FC] hover:text-[#FFE800] hover:underline cursor-pointer hd2-transition"
                >
                  {upgradeWarbondLabel}
                </button>
                {slot.upgradeHint.page ? ` · Стр. ${slot.upgradeHint.page}` : ''})
              </span>
            ) : (
              <span className="text-[#64748B]">({slot.upgradeHint.sourceRu})</span>
            )}
          </span>
        </div>
      )}
    </div>
  );
}

export function LoadoutShell() {
  const {
    state,
    activeProfile,
    isSandboxActive,
    loadoutSelection,
    setLoadoutSelection,
    isStratagemUnlocked,
    navigateToWarbond,
  } = useProfiles();

  const languageMode = state.settings.languageMode;
  const isRu = languageMode === 'ru';
  const { faction, missionType } = loadoutSelection;
  const [difficulty, setDifficulty] = useState<DifficultyTier>('d8_d10');
  const [playstyle, setPlaystyle] = useState<PlaystyleId>('solo_carry');
  const [partyGap, setPartyGap] = useState<PartyGapModifier>('balanced');
  const [takenBoosters, setTakenBoosters] = useState<string[]>([]);
  const [overrides, setOverrides] = useState<Partial<Record<LoadoutSlotKey, string>>>({});
  const [copied, setCopied] = useState(false);

  // Clear manual overrides when switching faction, missionType, or profile
  useEffect(() => {
    setOverrides({});
  }, [faction, missionType, activeProfile.id]);

  const unlockedStratagemsCount = STRATAGEMS.filter((s) =>
    isStratagemUnlocked(s.id)
  ).length;

  const result = useMemo(
    () =>
      solveLoadout(
        {
          faction,
          missionType,
          difficulty,
          playstyle,
          partyGap,
          takenBoosters,
          overrides,
        },
        activeProfile,
        languageMode
      ),
    [
      faction,
      missionType,
      difficulty,
      playstyle,
      partyGap,
      takenBoosters,
      overrides,
      activeProfile,
      languageMode,
    ]
  );

  const setFaction = (nextFaction: FactionId) =>
    setLoadoutSelection({ ...loadoutSelection, faction: nextFaction });

  const setMissionType = (nextMissionType: MissionTypeId) =>
    setLoadoutSelection({ ...loadoutSelection, missionType: nextMissionType });

  const toggleTakenBooster = (boosterId: string) => {
    setTakenBoosters((prev) =>
      prev.includes(boosterId)
        ? prev.filter((id) => id !== boosterId)
        : [...prev, boosterId]
    );
    setOverrides((prev) => {
      if (prev.booster !== boosterId) return prev;
      const next = { ...prev };
      delete next.booster;
      return next;
    });
  };

  const setSlotOverride = (slotKey: LoadoutSlotKey, id: string) => {
    setOverrides((prev) => ({ ...prev, [slotKey]: id }));
  };

  const clearSlotOverride = (slotKey: LoadoutSlotKey) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[slotKey];
      return next;
    });
  };

  const handleCopyBuild = async () => {
    const text = formatLoadoutForClipboard(result, languageMode);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const overrideCount = Object.keys(overrides).length;
  const hasEquipmentOverride = EQUIPMENT_SLOTS.some(({ key }) =>
    Boolean(overrides[key])
  );

  return (
    <section className="max-w-[1600px] mx-auto px-3 sm:px-4 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4 items-start">
        {/* Left column: Controls */}
        <div className="bg-[#13181E] border border-[#263140] chamfer-tr p-4 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#263140]">
            <h1 className="font-display text-[20px] font-bold tracking-wide text-[#FFE800] flex items-center gap-2">
              <Shield className="w-5 h-5" />
              {isRu ? 'СБОРКА БИЛДА' : 'LOADOUT'}
            </h1>
            {overrideCount > 0 && (
              <button
                type="button"
                onClick={() => setOverrides({})}
                className="inline-flex items-center gap-1 px-2 py-1 bg-[#0B0E11] border border-[#374659] hover:border-[#FFE800] text-[11px] text-[#FFE800] hd2-transition"
              >
                <RotateCcw className="w-3 h-3" />
                Сброс ({overrideCount})
              </button>
            )}
          </div>

          {/* Faction */}
          <div className="space-y-2">
            <div className="text-[12px] font-medium text-[#CBD5E1]">Фракция</div>
            <div className="grid grid-cols-3 gap-1.5">
              {FACTIONS.map((f) => {
                const active = faction === f;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFaction(f)}
                    className={`flex flex-col items-center gap-1.5 p-2 border hd2-transition ${
                      active
                        ? 'bg-[#1B222C] hd2-focus-active text-[#FFE800]'
                        : 'bg-[#0B0E11] border-[#263140] text-[#CBD5E1] hover:border-[#475569]'
                    }`}
                  >
                    <FactionIcon faction={f} className="w-6 h-6" />
                    <BilingualLabel
                      nameEn={FACTION_META[f].nameEn}
                      nameRu={FACTION_META[f].nameRu}
                      primaryClassName="text-[11px] font-display font-bold"
                      secondaryClassName="text-[10px] text-[#94A3B8]"
                      className="items-center text-center"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mission Type */}
          <div className="space-y-2">
            <div className="text-[12px] font-medium text-[#CBD5E1]">Тип миссии</div>
            <div className="grid grid-cols-2 gap-1.5">
              {MISSION_TYPES.map((m) => {
                const active = missionType === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMissionType(m.id)}
                    className={`px-2.5 py-1.5 text-[12px] font-medium border hd2-transition ${
                      active
                        ? 'bg-[#FFE800] text-[#0B0E11] border-[#FFE800] font-bold'
                        : 'bg-[#0B0E11] border-[#263140] text-[#CBD5E1] hover:border-[#475569]'
                    }`}
                  >
                    {isRu ? m.labelRu : m.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty Tier */}
          <div className="space-y-1.5">
            <div className="text-[12px] font-medium text-[#CBD5E1]">Сложность</div>
            <div className="grid grid-cols-3 gap-1.5">
              {DIFFICULTY_TIERS.map((tier) => {
                const active = difficulty === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setDifficulty(tier.id)}
                    className={`flex flex-col items-center px-2 py-1.5 border hd2-transition ${
                      active
                        ? 'bg-[#FFE800] text-[#0B0E11] border-[#FFE800]'
                        : 'bg-[#0B0E11] border-[#263140] text-[#CBD5E1] hover:border-[#475569]'
                    }`}
                  >
                    <span className="font-mono text-[11px] font-bold leading-tight">
                      {tier.code}
                    </span>
                    <span
                      className={`text-[10px] leading-tight mt-0.5 ${
                        active ? 'text-[#0B0E11]/80 font-semibold' : 'text-[#94A3B8]'
                      }`}
                    >
                      {tier.label}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-[#94A3B8] leading-snug">
              {DIFFICULTY_TIERS.find((t) => t.id === difficulty)?.hint}
            </p>
          </div>

          {/* Playstyle */}
          <div className="space-y-2">
            <div className="text-[12px] font-medium text-[#CBD5E1]">Стиль игры</div>
            <div className="grid grid-cols-1 gap-1.5">
              {PLAYSTYLES.map((ps) => {
                const active = playstyle === ps.id;
                return (
                  <button
                    key={ps.id}
                    type="button"
                    onClick={() => setPlaystyle(ps.id)}
                    className={`text-left px-2.5 py-1.5 border hd2-transition ${
                      active
                        ? 'bg-[#1B222C] border-[#FFE800] text-[#FFE800]'
                        : 'bg-[#0B0E11] border-[#263140] text-[#CBD5E1] hover:border-[#475569]'
                    }`}
                  >
                    <div className="text-[12px] font-semibold leading-tight">
                      {ps.labelRu}
                    </div>
                    <div className="text-[10px] text-[#94A3B8] leading-tight mt-0.5">
                      {isRu && ps.hintRuOnly ? ps.hintRuOnly : ps.hintRu}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Party Gap Modifier */}
          <div className="space-y-2">
            <div className="text-[12px] font-medium text-[#CBD5E1]">
              Чего не хватает пати
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {PARTY_GAPS.map((gap) => {
                const active = partyGap === gap.id;
                return (
                  <button
                    key={gap.id}
                    type="button"
                    onClick={() => setPartyGap(gap.id)}
                    className={`px-2.5 py-1.5 text-[12px] font-medium border hd2-transition text-left ${
                      active
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#7DD3FC] font-bold'
                        : 'bg-[#0B0E11] border-[#263140] text-[#CBD5E1] hover:border-[#475569]'
                    }`}
                  >
                    {gap.labelRu}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Already taken boosters */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[12px] font-medium text-[#CBD5E1]">
              <span>Уже взято командой (бустеры)</span>
              {takenBoosters.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTakenBoosters([])}
                  className="text-[11px] font-mono text-[#94A3B8] hover:text-[#FFE800]"
                >
                  снять
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_BOOSTERS.map((b) => {
                const taken = takenBoosters.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => toggleTakenBooster(b.id)}
                    title={languageMode === 'en-ru' ? b.labelRu : undefined}
                    className={`px-2 py-1 text-[11px] border hd2-transition ${
                      taken
                        ? 'bg-[#EF4444]/15 border-[#EF4444]/70 text-[#FCA5A5] line-through'
                        : 'bg-[#0B0E11] border-[#263140] text-[#CBD5E1] hover:border-[#475569]'
                    }`}
                  >
                    {isRu ? b.labelRu : b.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[#263140] text-[11px] text-[#94A3B8] space-y-1">
            <div>
              Профиль: <strong className="text-[#E6EDF3]">{activeProfile.name}</strong>
            </div>
            <div>
              Пул:{' '}
              <strong className={isSandboxActive ? 'text-[#FFE800]' : 'text-[#22C55E]'}>
                {isSandboxActive
                  ? 'Все предметы и модули T5'
                  : `Стратагем: ${unlockedStratagemsCount} / ${STRATAGEMS.length}`}
              </strong>
            </div>
          </div>
        </div>

        {/* Right column: Solved Build */}
        <div className="bg-[#13181E] border border-[#263140] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#263140]">
            <div>
              <h2 className="font-display text-[18px] font-bold text-[#E6EDF3]">
                Сборка под {FACTION_META[faction].nameRu}
              </h2>
              <p className="text-[12px] text-[#94A3B8]">
                Строго из открытых предметов активного профиля · с учётом модулей корабля
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyBuild}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 border font-display font-bold text-[13px] tracking-wide hd2-transition ${
                copied
                  ? 'bg-[#22C55E] border-[#22C55E] text-[#0B0E11]'
                  : 'bg-[#FFE800] border-[#FFE800] text-[#0B0E11] hover:bg-[#FFF04D]'
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Скопировано' : 'Скопировать билд (RU)'}
            </button>
          </div>

          {/* 4-role coverage bars */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <CoverageBar label="Мелочь" value={result.coverage.chaff} />
            <CoverageBar label="Средняя броня" value={result.coverage.medPen} />
            <CoverageBar label="Анти-танк" value={result.coverage.antiTank} />
            <CoverageBar label="Спавнеры" value={result.coverage.spawner} />
          </div>

          {/* Synergies & Warnings */}
          {(result.synergyNotesRu.length > 0 || result.warningsRu.length > 0) && (
            <div className="space-y-1.5">
              {result.synergyNotesRu.map((note) => (
                <div
                  key={note}
                  className="border-l-2 border-[#22C55E] bg-[#0F1913] px-3 py-1.5 text-[12px] text-[#BBF7D0] flex items-start gap-2"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#22C55E] shrink-0 mt-0.5" />
                  <span>{note}</span>
                </div>
              ))}
              {result.warningsRu.map((warn, idx) => (
                <div
                  key={`warn-${idx}`}
                  className="border-l-2 border-[#F59E0B] bg-[#1D170E] px-3 py-1.5 text-[12px] text-[#FCD34D] flex items-start gap-2"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>{warn}</span>
                </div>
              ))}
            </div>
          )}

          {/* 5 Equipment slots */}
          <div className="space-y-2">
            <div className="text-[12px] font-medium text-[#CBD5E1]">
              Экипировка (5 слотов)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
              {EQUIPMENT_SLOTS.map(({ key, labelRu }) => {
                const slot = result.slots[key];
                const itemMeta = slot ? WARBOND_ITEM_BY_ID[slot.id] : undefined;
                const isOverridden = Boolean(overrides[key]);

                if (!slot) {
                  return (
                    <div
                      key={key}
                      className="bg-[#0B0E11] border border-dashed border-[#374659] p-3 flex flex-col gap-2"
                    >
                      <span className="text-[11px] font-mono text-[#94A3B8]">
                        {labelRu}
                      </span>
                      <div className="h-10 flex items-center justify-center bg-[#13181E] border border-[#1E2733]">
                        {renderEquipmentFallback(key)}
                      </div>
                      <span className="text-[12px] text-[#F59E0B]">
                        Нет доступного предмета
                      </span>
                    </div>
                  );
                }

                const armorClass =
                  key === 'armor'
                    ? slot.armorClass ?? itemMeta?.armorClass
                    : undefined;

                return (
                  <div
                    key={key}
                    className={`bg-[#0B0E11] border p-3 flex flex-col gap-2 ${
                      isOverridden ? 'border-[#FFE800]' : 'border-[#263140]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] font-mono text-[#94A3B8]">
                      <span>{labelRu}</span>
                      <span className="text-[#FFE800] font-bold tabular-nums">
                        {slot.score.toFixed(1)}
                      </span>
                    </div>
                    <div className="h-10 flex items-center justify-center bg-[#13181E] border border-[#1E2733]">
                      <GameAsset
                        id={slot.id}
                        fallbackSvg={renderEquipmentFallback(key)}
                        className="w-9 h-7"
                      />
                    </div>
                    <div className="flex items-start justify-between gap-1.5 min-w-0">
                      <BilingualLabel
                        nameEn={slot.name.nameEn}
                        nameRu={slot.name.nameRu}
                        wrap
                        className="flex-1 min-w-0"
                        primaryClassName="font-display font-bold text-[13px] text-[#E6EDF3] leading-tight whitespace-normal break-words"
                        secondaryClassName="text-[11px] text-[#94A3B8] leading-tight whitespace-normal break-words"
                      />
                      {armorClass && (
                        <span
                          className={`px-1.5 py-0.5 border font-mono text-[10px] font-bold tracking-wider uppercase shrink-0 ${ARMOR_CLASS_META[armorClass].badgeClass}`}
                        >
                          {isRu
                            ? ARMOR_CLASS_META[armorClass].labelRu
                            : ARMOR_CLASS_META[armorClass].labelEn}
                        </span>
                      )}
                    </div>
                    {key === 'armor' && itemMeta?.armorPassive && (
                      <div className="text-[10px] text-[#FFE800] leading-snug line-clamp-2">
                        {itemMeta.armorPassive.nameRu}
                      </div>
                    )}
                    <SlotFooter
                      slot={slot}
                      isOverridden={isOverridden}
                      languageMode={languageMode}
                      onPickAlternative={(id) => setSlotOverride(key, id)}
                      onResetOverride={() => clearSlotOverride(key)}
                      onNavigateWarbond={(warbondId) =>
                        navigateToWarbond(warbondId, 'loadout')
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4 Stratagem slots */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-medium text-[#CBD5E1]">
              <span>Стратагемы (4 слота)</span>
              {hasEquipmentOverride && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#7DD3FC]">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  {languageMode === 'en'
                    ? 'recalculated for gear overrides'
                    : 'пересчитано под выбранную экипировку'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
              {STRATAGEM_SLOTS.map((key, idx) => {
                const slot = result.slots[key];
                const strat = slot ? STRATAGEM_BY_ID[slot.id] : undefined;
                const isOverridden = Boolean(overrides[key]);
                const accent = strat
                  ? CATEGORY_BORDER_COLOR[strat.category]
                  : '#374659';

                if (!slot || !strat) {
                  return (
                    <div
                      key={key}
                      className="bg-[#0B0E11] border border-dashed border-[#374659] p-3 flex items-center gap-3 text-[#64748B]"
                    >
                      <div className="w-10 h-10 shrink-0 border border-[#1E2733] flex items-center justify-center font-mono text-[13px]">
                        {idx + 1}
                      </div>
                      <span className="text-[12px]">
                        {isRu
                          ? 'Откройте больше стратагем в Инвентаре'
                          : 'Откройте больше стратагем в ARMORY'}
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={key}
                    className={`bg-[#0B0E11] border p-3 flex flex-col gap-2.5 border-l-4 ${
                      isOverridden ? 'border-[#FFE800]' : 'border-[#263140]'
                    }`}
                    style={{ borderLeftColor: accent }}
                  >
                    <div className="flex items-start gap-2.5">
                      <GameAsset
                        id={strat.id}
                        className="w-10 h-10 shrink-0"
                        fallbackSvg={
                          <StratagemCategoryIcon
                            category={strat.category}
                            className="w-10 h-10"
                          />
                        }
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-mono text-[#64748B]">
                            СЛОТ {idx + 1}
                          </span>
                          <span className="text-[11px] font-mono font-bold text-[#FFE800] tabular-nums">
                            {slot.score.toFixed(1)}
                          </span>
                        </div>
                        <BilingualLabel
                          nameEn={slot.name.nameEn}
                          nameRu={slot.name.nameRu}
                          wrap
                          primaryClassName="font-display font-bold text-[13px] text-[#E6EDF3] leading-tight whitespace-normal break-words"
                          secondaryClassName="text-[11px] text-[#94A3B8] leading-tight whitespace-normal break-words"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 text-[#CBD5E1]">
                      {strat.code.map((dir, cIdx) => (
                        <span
                          key={cIdx}
                          className="w-4 h-4 bg-[#13181E] border border-[#263140] inline-flex items-center justify-center"
                        >
                          <StratagemArrowIcon direction={dir} className="w-3 h-3" />
                        </span>
                      ))}
                    </div>

                    <SlotFooter
                      slot={slot}
                      isOverridden={isOverridden}
                      languageMode={languageMode}
                      onPickAlternative={(id) => setSlotOverride(key, id)}
                      onResetOverride={() => clearSlotOverride(key)}
                      onNavigateWarbond={(warbondId) =>
                        navigateToWarbond(warbondId, 'loadout')
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
