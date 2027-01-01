import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Dices,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  X,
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
import { matchesStratagemQuery } from '@/engine/armoryHelpers';
import {
  formatLoadoutForClipboard,
  isEqualAlternativeScore,
  solveFreshLoadout,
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
  MissionModifier,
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

const MODIFIER_GROUPS: Array<{
  id: 'environment' | 'operation' | 'dss';
  labelEn: string;
  labelRu: string;
  items: Array<{
    id: MissionModifier;
    labelEn: string;
    labelRu: string;
    tooltipEn: string;
    tooltipRu: string;
    tooltipEnRu: string;
  }>;
}> = [
  {
    id: 'environment',
    labelEn: 'Environment',
    labelRu: 'Среда',
    items: [
      {
        id: 'urban_jungle',
        labelEn: 'Urban / Jungle',
        labelRu: 'Город / Джунгли',
        tooltipEn:
          'Obstacles penalize barrages and Eagle bombs; boosts sentries (non-mortar), exosuits, gas, and drones.',
        tooltipRu:
          'Преграды штрафуют залпы и бомбы Орла · бонус турелям (кроме миномётов), мехам, газу и дронам.',
        tooltipEnRu:
          'Urban / Jungle: преграды штрафуют залпы и бомбы Орла · бонус турелям (кроме миномётов), мехам, газу и дронам.',
      },
      {
        id: 'extreme_heat',
        labelEn: 'Extreme Heat',
        labelRu: 'Жара',
        tooltipEn:
          'Overheat penalizes laser/heat weapons; boosts ballistics and Stamina Enhancement (+1.8).',
        tooltipRu:
          'Перегрев штрафует лазерное и тепловое оружие · бонус баллистике и Выносливости (+1.8).',
        tooltipEnRu:
          'Extreme Heat: перегрев штрафует лазеры · бонус баллистике и Stamina Enhancement (+1.8).',
      },
      {
        id: 'extreme_cold',
        labelEn: 'Extreme Cold',
        labelRu: 'Холод',
        tooltipEn:
          'Faster cooling boosts laser/heat stratagems (+1.6) and equipment (+1.5).',
        tooltipRu:
          'Ускоренное охлаждение усиливает лазерные стратагемы (+1.6) и экипировку (+1.5).',
        tooltipEnRu:
          'Extreme Cold: ускоренное охлаждение усиливает лазеры (+1.6 стратагемы / +1.5 оружие).',
      },
      {
        id: 'acid_storms',
        labelEn: 'Acid Storms',
        labelRu: 'Кислотные бури',
        tooltipEn:
          'Lowers armor class: boosts high-ROF/med-pen weapons, sentries, drones, and survivability; −0.5 single-target AT overkill.',
        tooltipRu:
          'Снижают броню: бонус скорострельному/среднему оружию, турелям, дронам и выживаемости · −0.5 Spear/Рельса.',
        tooltipEnRu:
          'Acid Storms: снижают броню — бонус скорострельному/среднему оружию, турелям, дронам и выживаемости · −0.5 Spear/Railcannon.',
      },
    ],
  },
  {
    id: 'operation',
    labelEn: 'Operation',
    labelRu: 'Усложнения',
    items: [
      {
        id: 'complex_plotting',
        labelEn: '+50% Call-in',
        labelRu: '+50% вызов',
        tooltipEn:
          'Complex Stratagem Plotting: penalizes delayed strikes; boosts Railcannon, Laser, Strafing Run, support gear, backpacks, and sentries.',
        tooltipRu:
          '+50% время вызова: штраф ударам с задержкой · бонус Рельсе, Лазеру, Бреющему, поддержке, рюкзакам и турелям.',
        tooltipEnRu:
          'Complex Plotting (+50% call-in): штраф ударам с задержкой · бонус Railcannon, Laser, Strafing, поддержке, рюкзакам и турелям.',
      },
      {
        id: 'orbital_fluctuations',
        labelEn: '+25% CD',
        labelRu: '+25% КД',
        tooltipEn:
          'Orbital Fluctuations: penalizes long-CD orbitals (≥180s); boosts short-CD stratagems and multi-charge Eagles.',
        tooltipRu:
          '+25% КД стратагем: штраф долгим орбиталкам (≥180с) · бонус коротким КД и многозарядным Орлам.',
        tooltipEnRu:
          'Orbital Fluctuations (+25% CD): штраф долгим орбиталкам (≥180с) · бонус коротким КД и многозарядным Орлам.',
      },
      {
        id: 'poor_intel',
        labelEn: 'Poor Intel',
        labelRu: 'Скрытые цели',
        tooltipEn:
          'Hidden objectives: boosts Scout armor (+2.0), UAV Recon (+2.2), Stamina (+1.0), mobility packs, and FRV.',
        tooltipRu:
          'Скрытые цели: бонус броне Разведчик (+2.0), БПЛА-разведке (+2.2), Выносливости (+1.0), ранцам и FRV.',
        tooltipEnRu:
          'Poor Intel: бонус броне Scout (+2.0), UAV Recon (+2.2), Stamina (+1.0), мобильным ранцам и FRV.',
      },
    ],
  },
  {
    id: 'dss',
    labelEn: 'DSS / Bonus',
    labelRu: 'DSS / Бонус',
    items: [
      {
        id: 'dss_exosuit_reserves',
        labelEn: 'DSS: Mechs −35%',
        labelRu: 'DSS: Мехи −35%',
        tooltipEn:
          'DSS Exosuit Reserves (−35% CD): strong +3.2 boost to all Exosuits and seeds them into solver candidates.',
        tooltipRu:
          'DSS: Мехи −35% КД — сильный бонус +3.2 всем экзокостюмам для попадания в топ-4.',
        tooltipEnRu:
          'DSS Exosuit Reserves (−35% CD): сильный бонус +3.2 всем экзокостюмам для попадания в топ-4.',
      },
      {
        id: 'free_offensive_stratagem',
        labelEn: 'Free Strike',
        labelRu: 'Беспл. ударка',
        tooltipEn:
          'Weapons Experimentation (free red strike): −0.8 to offensive stratagems, +0.7 to support, backpacks, sentries, and vehicles.',
        tooltipRu:
          'Бесплатная ударная стратагема: −0.8 красным стратагемам, +0.7 поддержке, рюкзакам, турелям и технике.',
        tooltipEnRu:
          'Weapons Experimentation: −0.8 красным стратагемам, +0.7 поддержке, рюкзакам, турелям и технике.',
      },
    ],
  },
];

const CATEGORY_ORDER: StratagemCategory[] = ['support', 'offensive', 'defensive'];

const CATEGORY_LABEL_RU: Record<StratagemCategory, string> = {
  support: 'Поддержка',
  offensive: 'Атака',
  defensive: 'Оборона',
};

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
  const [modifiers, setModifiers] = useState<MissionModifier[]>([]);
  const [playstyle, setPlaystyle] = useState<PlaystyleId>('solo_carry');
  const [partyGap, setPartyGap] = useState<PartyGapModifier>('balanced');
  const [takenBoosters, setTakenBoosters] = useState<string[]>([]);
  const [overrides, setOverrides] = useState<Partial<Record<LoadoutSlotKey, string>>>({});
  const [anchorStratagemId, setAnchorStratagemId] = useState<string | null>(null);
  const [excludedStratagemIds, setExcludedStratagemIds] = useState<string[]>([]);
  const [recentAnchorIds, setRecentAnchorIds] = useState<string[]>([]);
  const [freshSoftPenalizeIds, setFreshSoftPenalizeIds] = useState<string[]>([]);
  const [freshSoftPenaltyWeight, setFreshSoftPenaltyWeight] = useState<number>(1.5);
  const [anchorMenuOpen, setAnchorMenuOpen] = useState(false);
  const [anchorSearch, setAnchorSearch] = useState('');
  const [copied, setCopied] = useState(false);
  const anchorMenuRef = useRef<HTMLDivElement>(null);

  // Clear manual overrides & soft freshness penalties when switching faction or missionType
  useEffect(() => {
    setOverrides({});
    setFreshSoftPenalizeIds([]);
  }, [faction, missionType]);

  // Reset session-scoped diversity state when switching profile
  useEffect(() => {
    setOverrides({});
    setAnchorStratagemId(null);
    setExcludedStratagemIds([]);
    setRecentAnchorIds([]);
    setFreshSoftPenalizeIds([]);
    setAnchorMenuOpen(false);
    setAnchorSearch('');
  }, [activeProfile.id]);

  // Close searchable anchor menu on outside click or Escape
  useEffect(() => {
    if (!anchorMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        anchorMenuRef.current &&
        !anchorMenuRef.current.contains(e.target as Node)
      ) {
        setAnchorMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAnchorMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [anchorMenuOpen]);

  const unlockedStratagems = useMemo(
    () => STRATAGEMS.filter((s) => isStratagemUnlocked(s.id)),
    [isStratagemUnlocked]
  );
  const unlockedStratagemsCount = unlockedStratagems.length;

  const unlockedAvailableStratagems = useMemo(() => {
    const excludedSet = new Set(excludedStratagemIds);
    return unlockedStratagems.filter((s) => !excludedSet.has(s.id));
  }, [unlockedStratagems, excludedStratagemIds]);

  const canExcludeMore = unlockedAvailableStratagems.length > 4;

  const formatStratName = (strat: { nameEn: string; nameRu: string }): string => {
    if (languageMode === 'ru') return strat.nameRu;
    if (languageMode === 'en') return strat.nameEn;
    return `${strat.nameEn} · ${strat.nameRu}`;
  };

  const formatStratShort = (strat: { nameEn: string; nameRu: string }): string =>
    isRu ? strat.nameRu : strat.nameEn;

  const groupedAnchorOptions = useMemo(() => {
    const filtered = unlockedAvailableStratagems.filter((s) =>
      matchesStratagemQuery(s, anchorSearch)
    );
    return CATEGORY_ORDER.map((category) => ({
      category,
      labelRu: CATEGORY_LABEL_RU[category],
      items: filtered
        .filter((s) => s.category === category)
        .sort((a, b) => formatStratShort(a).localeCompare(formatStratShort(b))),
    })).filter((group) => group.items.length > 0);
  }, [unlockedAvailableStratagems, anchorSearch, isRu]);

  const result = useMemo(
    () =>
      solveLoadout(
        {
          faction,
          missionType,
          difficulty,
          modifiers,
          playstyle,
          partyGap,
          takenBoosters,
          overrides,
          anchorStratagemId,
          excludedStratagemIds,
          softPenalizeIds:
            freshSoftPenalizeIds.length > 0 ? freshSoftPenalizeIds : undefined,
          softPenaltyWeight: freshSoftPenaltyWeight,
        },
        activeProfile,
        languageMode
      ),
    [
      faction,
      missionType,
      difficulty,
      modifiers,
      playstyle,
      partyGap,
      takenBoosters,
      overrides,
      anchorStratagemId,
      excludedStratagemIds,
      freshSoftPenalizeIds,
      freshSoftPenaltyWeight,
      activeProfile,
      languageMode,
    ]
  );

  const activeAnchorStrat = result.activeAnchorId
    ? STRATAGEM_BY_ID[result.activeAnchorId]
    : undefined;

  const clearStratagemOverrides = () => {
    setOverrides((prev) => {
      const next = { ...prev };
      for (const key of STRATAGEM_SLOTS) {
        delete next[key];
      }
      return next;
    });
  };

  const handleSelectAnchor = (nextAnchorId: string | null) => {
    setAnchorStratagemId(nextAnchorId);
    setFreshSoftPenalizeIds([]);
    clearStratagemOverrides();
    setAnchorMenuOpen(false);
    setAnchorSearch('');
  };

  const handleFreshLoadout = () => {
    const currentIds = STRATAGEM_SLOTS.map((k) => result.slots[k]?.id).filter(
      (id): id is string => Boolean(id)
    );
    const fresh = solveFreshLoadout(
      {
        faction,
        missionType,
        difficulty,
        modifiers,
        playstyle,
        partyGap,
        takenBoosters,
        overrides,
        excludedStratagemIds,
      },
      activeProfile,
      {
        currentStratagemIds: currentIds,
        recentAnchorIds,
      },
      languageMode
    );
    clearStratagemOverrides();
    setAnchorStratagemId(fresh.pickedAnchorId);
    setFreshSoftPenalizeIds(currentIds);
    setFreshSoftPenaltyWeight(fresh.usedFallback ? 3.5 : 1.5);
    if (fresh.pickedAnchorId) {
      setRecentAnchorIds((prev) =>
        [fresh.pickedAnchorId!, ...prev.filter((id) => id !== fresh.pickedAnchorId)].slice(
          0,
          6
        )
      );
    }
    setAnchorMenuOpen(false);
  };

  const handleExcludeStratagem = (stratId: string) => {
    if (!canExcludeMore) return;
    setExcludedStratagemIds((prev) =>
      prev.includes(stratId) ? prev : [...prev, stratId]
    );
    if (anchorStratagemId === stratId) {
      setAnchorStratagemId(null);
      setFreshSoftPenalizeIds([]);
    }
    setOverrides((prev) => {
      const next = { ...prev };
      for (const key of STRATAGEM_SLOTS) {
        if (next[key] === stratId) delete next[key];
      }
      return next;
    });
  };

  const handleRemoveExcluded = (stratId: string) => {
    setExcludedStratagemIds((prev) => prev.filter((id) => id !== stratId));
  };

  const setFaction = (nextFaction: FactionId) =>
    setLoadoutSelection({ ...loadoutSelection, faction: nextFaction });

  const setMissionType = (nextMissionType: MissionTypeId) =>
    setLoadoutSelection({ ...loadoutSelection, missionType: nextMissionType });

  const toggleModifier = (mod: MissionModifier) => {
    setModifiers((prev) =>
      prev.includes(mod) ? prev.filter((id) => id !== mod) : [...prev, mod]
    );
  };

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

          {/* Conditions & Modifiers (multi-select) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#CBD5E1]">
              <span>
                {languageMode === 'en'
                  ? 'Conditions & Modifiers'
                  : 'Условия и модификаторы'}
              </span>
              {modifiers.length > 0 && (
                <span className="inline-flex items-center gap-1.5 shrink-0">
                  <span className="px-1.5 py-0.5 bg-[#FFE800]/15 border border-[#FFE800]/60 text-[#FFE800] font-mono text-[10px] font-bold leading-none tabular-nums">
                    {modifiers.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setModifiers([])}
                    className="text-[11px] font-mono text-[#94A3B8] hover:text-[#FFE800] hd2-transition"
                  >
                    {languageMode === 'en' ? 'Reset' : 'Сбросить'}
                  </button>
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              {MODIFIER_GROUPS.map((group) => (
                <div key={group.id} className="space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                    {languageMode === 'en' ? group.labelEn : group.labelRu}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {group.items.map((item) => {
                      const active = modifiers.includes(item.id);
                      const label =
                        languageMode === 'en' ? item.labelEn : item.labelRu;
                      const tooltip =
                        languageMode === 'en'
                          ? item.tooltipEn
                          : languageMode === 'ru'
                            ? item.tooltipRu
                            : item.tooltipEnRu;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleModifier(item.id)}
                          title={tooltip}
                          className={`px-2 py-1 text-[11px] leading-tight border hd2-transition ${
                            active
                              ? 'bg-[#FFE800] text-[#0B0E11] border-[#FFE800] font-bold'
                              : 'bg-[#0B0E11] border-[#263140] text-[#CBD5E1] hover:border-[#475569]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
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

          {/* Anchor & Off-Meta Variety Bar */}
          <div className="flex flex-wrap items-center gap-2 bg-[#0B0E11] border border-[#263140] p-2">
            <div ref={anchorMenuRef} className="relative flex-1 min-w-[220px]">
              <button
                type="button"
                onClick={() => setAnchorMenuOpen((prev) => !prev)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 border text-[12px] hd2-transition ${
                  activeAnchorStrat
                    ? 'bg-[#1B222C] border-[#FFE800] text-[#FFE800]'
                    : 'bg-[#13181E] border-[#263140] text-[#CBD5E1] hover:border-[#475569]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                  <Anchor className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {activeAnchorStrat ? (
                      <>
                        <span className="text-[#94A3B8] font-normal">Якорь: </span>
                        <strong className="font-semibold">
                          {formatStratShort(activeAnchorStrat)}
                        </strong>
                      </>
                    ) : (
                      'Собрать вокруг: Авто (Мета)'
                    )}
                  </span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#94A3B8]" />
              </button>

              {anchorMenuOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-[#0B0E11] border border-[#374659] shadow-2xl">
                  <div className="p-1.5 border-b border-[#263140] flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                    <input
                      type="text"
                      value={anchorSearch}
                      onChange={(e) => setAnchorSearch(e.target.value)}
                      placeholder="Поиск стратагемы..."
                      autoFocus
                      className="w-full bg-transparent text-[12px] text-[#E6EDF3] placeholder:text-[#64748B] focus:outline-none"
                    />
                    {anchorSearch && (
                      <button
                        type="button"
                        onClick={() => setAnchorSearch('')}
                        className="text-[#64748B] hover:text-[#CBD5E1]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto p-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => handleSelectAnchor(null)}
                      className={`w-full text-left px-2 py-1.5 text-[12px] flex items-center justify-between hd2-transition ${
                        !anchorStratagemId
                          ? 'bg-[#FFE800]/15 text-[#FFE800] font-bold'
                          : 'text-[#CBD5E1] hover:bg-[#1B222C]'
                      }`}
                    >
                      <span>Авто (Мета)</span>
                      {!anchorStratagemId && <Check className="w-3.5 h-3.5" />}
                    </button>

                    {groupedAnchorOptions.map((group) => (
                      <div key={group.category} className="space-y-0.5 pt-1">
                        <div className="px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                          {group.labelRu}
                        </div>
                        {group.items.map((strat) => {
                          const selected = strat.id === anchorStratagemId;
                          return (
                            <button
                              key={strat.id}
                              type="button"
                              onClick={() => handleSelectAnchor(strat.id)}
                              className={`w-full text-left px-2 py-1 text-[11px] flex items-center gap-2 hd2-transition ${
                                selected
                                  ? 'bg-[#FFE800]/15 text-[#FFE800] font-bold'
                                  : 'text-[#CBD5E1] hover:bg-[#1B222C]'
                              }`}
                            >
                              <span
                                className="w-1.5 h-1.5 shrink-0"
                                style={{
                                  backgroundColor:
                                    CATEGORY_BORDER_COLOR[strat.category],
                                }}
                              />
                              <span className="truncate flex-1">
                                {formatStratName(strat)}
                              </span>
                              {selected && <Check className="w-3 h-3 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    ))}

                    {groupedAnchorOptions.length === 0 && (
                      <div className="px-2 py-3 text-center text-[11px] text-[#64748B]">
                        Ничего не найдено
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleFreshLoadout}
              title="Подобрать свежий играбельный офф-мета билд вокруг нового якоря"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#13181E] border border-[#38BDF8]/70 hover:bg-[#38BDF8]/15 text-[#7DD3FC] font-display font-bold text-[12px] tracking-wide hd2-transition"
            >
              <Dices className="w-3.5 h-3.5" />
              Свежий билд
            </button>

            {(anchorStratagemId !== null || freshSoftPenalizeIds.length > 0) && (
              <button
                type="button"
                onClick={() => handleSelectAnchor(null)}
                title="Сбросить якорь и вернуться к Авто (Мета)"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#13181E] border border-[#374659] hover:border-[#FFE800] text-[11px] text-[#CBD5E1] hover:text-[#FFE800] hd2-transition"
              >
                <RotateCcw className="w-3 h-3" />
                Сбросить якорь
              </button>
            )}
          </div>

          {/* Excluded stratagems chip bar */}
          {excludedStratagemIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 bg-[#1A1013] border border-[#EF4444]/40 px-2.5 py-1.5 text-[11px]">
              <span className="text-[#FCA5A5] font-medium mr-1">Исключены:</span>
              {excludedStratagemIds.map((id) => {
                const strat = STRATAGEM_BY_ID[id];
                const label = strat ? formatStratShort(strat) : id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleRemoveExcluded(id)}
                    title="Вернуть стратагему в пул"
                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#0B0E11] border border-[#EF4444]/60 text-[#FCA5A5] hover:border-[#FFE800] hover:text-[#FFE800] hd2-transition"
                  >
                    <span>{label}</span>
                    <X className="w-3 h-3" />
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setExcludedStratagemIds([])}
                className="ml-auto text-[11px] font-mono text-[#94A3B8] hover:text-[#FFE800] underline"
              >
                Сбросить
              </button>
            </div>
          )}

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
                      slot.isAnchor || isOverridden
                        ? 'border-[#FFE800]'
                        : 'border-[#263140]'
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
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#64748B]">
                            <span>СЛОТ {idx + 1}</span>
                            {slot.isAnchor && (
                              <span className="px-1 py-0 bg-[#FFE800]/20 border border-[#FFE800]/80 text-[#FFE800] text-[9px] font-bold tracking-wider">
                                ЯКОРЬ
                              </span>
                            )}
                          </span>
                          <div className="inline-flex items-center gap-1 shrink-0">
                            <span className="text-[11px] font-mono font-bold text-[#FFE800] tabular-nums">
                              {slot.score.toFixed(1)}
                            </span>
                            <button
                              type="button"
                              disabled={!canExcludeMore}
                              onClick={() => handleExcludeStratagem(strat.id)}
                              title={
                                canExcludeMore
                                  ? 'Исключить на сессию'
                                  : 'Нельзя исключить: должно остаться минимум 4 стратагемы'
                              }
                              className={`w-4 h-4 inline-flex items-center justify-center border hd2-transition ${
                                canExcludeMore
                                  ? 'border-[#263140] text-[#64748B] hover:border-[#EF4444] hover:text-[#FCA5A5] hover:bg-[#EF4444]/10'
                                  : 'border-[#1E2733] text-[#374659] cursor-not-allowed'
                              }`}
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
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
                      onPickAlternative={(id) =>
                        slot.isAnchor
                          ? handleSelectAnchor(id)
                          : setSlotOverride(key, id)
                      }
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
