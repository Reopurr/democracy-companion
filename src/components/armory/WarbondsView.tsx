import { useMemo, useState } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Check,
  Search,
} from 'lucide-react';
import { WarbondCoverArt } from '@/components/armory/WarbondCoverArt';
import { MedalIcon, SuperCreditIcon } from '@/components/icons';
import { WARBONDS } from '@/data/warbonds';
import { getWarbondProgress } from '@/engine/armoryHelpers';
import { localizeWarbondMustHave } from '@/engine/localization';
import { useProfiles } from '@/store/ProfileContext';
import type { Warbond, WarbondPriorityTier, WarbondTier } from '@/types';

type TierFilter = 'all' | WarbondTier;
type PriorityFilter = 'all' | WarbondPriorityTier;
type OwnedFilter = 'all' | 'owned' | 'unowned';
type SortOption =
  | 'buy_order'
  | 'priority_tier'
  | 'release_date'
  | 'net_sc'
  | 'progress_pct'
  | 'medals_remaining';
type SortDir = 'asc' | 'desc';

const TIER_FILTERS: Array<{ id: TierFilter; labelEn: string; labelRu: string }> = [
  { id: 'all', labelEn: 'Все', labelRu: 'Все' },
  { id: 'free', labelEn: 'Бесплатный', labelRu: 'Бесплатный' },
  { id: 'premium', labelEn: 'Premium', labelRu: 'Премиум' },
  { id: 'essential', labelEn: 'Essential', labelRu: 'Базовый' },
  { id: 'legendary', labelEn: 'Legendary', labelRu: 'Легендарный' },
];

const TIER_BADGE_LABEL_RU: Record<WarbondTier, string> = {
  free: 'БЕСПЛАТНО',
  premium: 'ПРЕМИУМ',
  essential: 'БАЗОВЫЙ',
  legendary: 'ЛЕГЕНДАРНЫЙ',
};

const PRIORITY_FILTERS: Array<{ id: PriorityFilter; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'S', label: 'S' },
  { id: 'A', label: 'A' },
  { id: 'B', label: 'B' },
  { id: 'C', label: 'C' },
  { id: 'D', label: 'D' },
];

const SORT_OPTIONS: Array<{
  id: SortOption;
  labelRu: string;
  defaultDir: SortDir;
}> = [
  {
    id: 'buy_order',
    labelRu: 'По порядку покупки (ROI / приоритет)',
    defaultDir: 'asc',
  },
  { id: 'priority_tier', labelRu: 'По тир-листу (S → D)', defaultDir: 'asc' },
  {
    id: 'release_date',
    labelRu: 'По дате выхода (как в игре)',
    defaultDir: 'desc',
  },
  {
    id: 'net_sc',
    labelRu: 'По чистой цене SC (с учётом кешбэка)',
    defaultDir: 'asc',
  },
  { id: 'progress_pct', labelRu: 'По прогрессу открытия (%)', defaultDir: 'desc' },
  {
    id: 'medals_remaining',
    labelRu: 'По оставшимся медалям',
    defaultDir: 'asc',
  },
];

const PRIORITY_RANK: Record<WarbondPriorityTier, number> = {
  S: 0,
  A: 1,
  B: 2,
  C: 3,
  D: 4,
};

const TIER_BADGE_STYLES: Record<WarbondTier, string> = {
  free: 'border-[#FFE800]/60 bg-[#FFE800]/10 text-[#FFE800]',
  premium: 'border-[#60D5FA]/60 bg-[#60D5FA]/10 text-[#60D5FA]',
  essential: 'border-[#A855F7]/60 bg-[#A855F7]/10 text-[#D8B4FE]',
  legendary: 'border-[#F59E0B]/60 bg-[#F59E0B]/10 text-[#FCD34D]',
};

const PRIORITY_STYLES: Record<WarbondPriorityTier, string> = {
  S: 'bg-[#FFE800] text-[#0B0E11]',
  A: 'bg-[#22C55E]/20 border border-[#22C55E]/60 text-[#86EFAC]',
  B: 'bg-[#38BDF8]/15 border border-[#38BDF8]/50 text-[#7DD3FC]',
  C: 'bg-[#1B222C] border border-[#374659] text-[#94A3B8]',
  D: 'bg-[#2A1B1E] border border-[#EF4444]/40 text-[#FCA5A5]',
};

interface WarbondsViewProps {
  onSelectWarbond: (warbondId: string) => void;
}

export function WarbondsView({ onSelectWarbond }: WarbondsViewProps) {
  const {
    state,
    activeProfile,
    isSandboxActive,
    isItemUnlocked,
    isWarbondOwned,
    toggleWarbondOwned,
  } = useProfiles();
  const languageMode = state.settings.languageMode;
  const isRu = languageMode === 'ru';
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [ownedFilter, setOwnedFilter] = useState<OwnedFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('buy_order');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const handleSortChange = (next: SortOption) => {
    setSortBy(next);
    const meta = SORT_OPTIONS.find((o) => o.id === next);
    setSortDir(meta?.defaultDir ?? 'asc');
  };

  const enrichedWarbonds = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = WARBONDS.filter((wb) => {
      if (tierFilter !== 'all' && wb.tier !== tierFilter) return false;
      if (priorityFilter !== 'all' && wb.priorityTier !== priorityFilter) {
        return false;
      }
      const owned = isWarbondOwned(wb.id);
      if (ownedFilter === 'owned' && !owned) return false;
      if (ownedFilter === 'unowned' && owned) return false;
      if (!q) return true;
      if (
        wb.nameEn.toLowerCase().includes(q) ||
        wb.nameRu.toLowerCase().includes(q) ||
        wb.mustHaves.some((m) => m.toLowerCase().includes(q))
      ) {
        return true;
      }
      return wb.pages.some((p) =>
        p.items.some(
          (item) =>
            item.nameEn.toLowerCase().includes(q) ||
            item.nameRu.toLowerCase().includes(q)
        )
      );
    }).map((wb) => {
      const progress = getWarbondProgress(wb, isItemUnlocked);
      const pct =
        progress.totalCount > 0
          ? Math.round((progress.unlockedCount / progress.totalCount) * 100)
          : 0;
      const netCost = Math.max(0, wb.costSc - wb.cashbackSc);
      const medalsRemaining = Math.max(0, progress.totalMedals - progress.medalsSpent);
      return {
        wb,
        owned: isWarbondOwned(wb.id),
        progress,
        pct,
        netCost,
        medalsRemaining,
      };
    });

    const mult = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      let cmp = 0;
      switch (sortBy) {
        case 'buy_order':
          cmp = a.wb.buyOrder - b.wb.buyOrder;
          break;
        case 'priority_tier':
          cmp =
            PRIORITY_RANK[a.wb.priorityTier] - PRIORITY_RANK[b.wb.priorityTier] ||
            a.wb.buyOrder - b.wb.buyOrder;
          break;
        case 'release_date': {
          cmp = a.wb.releaseDate.localeCompare(b.wb.releaseDate);
          if (cmp === 0) {
            if (a.wb.id === 'helldivers-mobilize') cmp = -1;
            else if (b.wb.id === 'helldivers-mobilize') cmp = 1;
            else cmp = a.wb.buyOrder - b.wb.buyOrder;
          }
          break;
        }
        case 'net_sc':
          cmp = a.netCost - b.netCost || a.wb.buyOrder - b.wb.buyOrder;
          break;
        case 'progress_pct':
          cmp = a.pct - b.pct || a.wb.buyOrder - b.wb.buyOrder;
          break;
        case 'medals_remaining':
          cmp =
            a.medalsRemaining - b.medalsRemaining ||
            a.wb.buyOrder - b.wb.buyOrder;
          break;
      }
      return cmp * mult;
    });

    return list;
  }, [
    search,
    tierFilter,
    priorityFilter,
    ownedFilter,
    sortBy,
    sortDir,
    isWarbondOwned,
    isItemUnlocked,
  ]);

  const ownedCount = WARBONDS.filter((wb) => isWarbondOwned(wb.id)).length;
  const userSc = activeProfile.resources.superCredits;

  return (
    <div className="space-y-4">
      {/* Filter & Sort toolbar */}
      <div className="bg-[#13181E] border border-[#263140] p-3 space-y-2.5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[210px] max-w-xs">
              <Search className="w-4 h-4 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск Варбонда или предмета..."
                className="w-full bg-[#0B0E11] border border-[#263140] focus:border-[#FFE800] pl-8 pr-3 py-1.5 text-[13px] text-[#E6EDF3] placeholder:text-[#64748B] outline-none"
              />
            </div>

            <div
              role="radiogroup"
              aria-label="Фильтр по типу Варбонда"
              className="inline-flex border border-[#263140] bg-[#0B0E11] overflow-x-auto max-w-full"
            >
              {TIER_FILTERS.map((f) => {
                const active = tierFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTierFilter(f.id)}
                    className={`px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap border-r last:border-r-0 border-[#263140] hd2-transition ${
                      active
                        ? 'bg-[#FFE800] text-[#0B0E11] font-bold'
                        : 'text-[#CBD5E1] hover:bg-[#1B222C]'
                    }`}
                  >
                    {isRu ? f.labelRu : f.labelEn}
                  </button>
                );
              })}
            </div>

            {/* Compact priority tier filter: Все | S | A | B | C | D */}
            <div
              role="radiogroup"
              aria-label="Фильтр по тиру полезности"
              className="inline-flex border border-[#263140] bg-[#0B0E11]"
            >
              {PRIORITY_FILTERS.map((pf) => {
                const active = priorityFilter === pf.id;
                return (
                  <button
                    key={pf.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPriorityFilter(pf.id)}
                    className={`px-2 py-1.5 text-[12px] font-mono font-bold whitespace-nowrap border-r last:border-r-0 border-[#263140] hd2-transition ${
                      active
                        ? 'bg-[#1B222C] text-[#FFE800]'
                        : 'text-[#94A3B8] hover:text-[#E6EDF3] hover:bg-[#13181E]'
                    }`}
                  >
                    {pf.label}
                  </button>
                );
              })}
            </div>

            <div
              role="radiogroup"
              aria-label="Фильтр по покупке"
              className="inline-flex border border-[#263140] bg-[#0B0E11]"
            >
              {(
                [
                  { id: 'all', label: 'Все' },
                  { id: 'owned', label: 'Куплены' },
                  { id: 'unowned', label: 'Не куплены' },
                ] as const
              ).map((opt) => {
                const active = ownedFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setOwnedFilter(opt.id)}
                    className={`px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap border-r last:border-r-0 border-[#263140] hd2-transition ${
                      active
                        ? 'bg-[#1B222C] text-[#FFE800] font-bold'
                        : 'text-[#94A3B8] hover:text-[#E6EDF3]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="font-mono text-[12px] text-[#94A3B8] tabular-nums shrink-0">
            Куплено: <strong className="text-[#FFE800]">{ownedCount}</strong> /{' '}
            {WARBONDS.length}
          </div>
        </div>

        {/* Sort row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1E2733]">
          <div className="flex items-center gap-2 min-w-0 max-w-full">
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#94A3B8] shrink-0">
              {sortDir === 'desc' ? (
                <ArrowDownWideNarrow className="w-4 h-4 text-[#FFE800]" />
              ) : (
                <ArrowUpNarrowWide className="w-4 h-4 text-[#FFE800]" />
              )}
              Сортировка:
            </span>
            <select
              aria-label="Сортировка Варбондов"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              className="bg-[#0B0E11] border border-[#263140] focus:border-[#FFE800] px-2.5 py-1 text-[12px] text-[#E6EDF3] outline-none max-w-full"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.labelRu}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              title={
                sortDir === 'asc'
                  ? 'По возрастанию (нажмите для инверсии)'
                  : 'По убыванию (нажмите для инверсии)'
              }
              aria-label="Инвертировать направление сортировки"
              className="inline-flex items-center justify-center w-8 h-[28px] bg-[#0B0E11] border border-[#263140] hover:border-[#FFE800] text-[#FFE800] font-mono text-[14px] font-bold hd2-transition shrink-0"
            >
              {sortDir === 'asc' ? '↑' : '↓'}
            </button>
          </div>

          <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
            Показано: {enrichedWarbonds.length} из {WARBONDS.length}
          </div>
        </div>
      </div>

      {/* Warbonds grid */}
      {enrichedWarbonds.length === 0 ? (
        <div className="bg-[#13181E] border border-dashed border-[#374659] p-8 text-center text-[13px] text-[#94A3B8]">
          Ничего не найдено по заданным фильтрам.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {enrichedWarbonds.map(
            ({ wb, owned, progress, pct, netCost, medalsRemaining }: {
              wb: Warbond;
              owned: boolean;
              progress: ReturnType<typeof getWarbondProgress>;
              pct: number;
              netCost: number;
              medalsRemaining: number;
            }) => {
              const scDeficit = Math.max(0, wb.costSc - userSc);
              const showScAffordability = !isSandboxActive && !owned && wb.costSc > 0;

              return (
                <article
                  key={wb.id}
                  onClick={() => onSelectWarbond(wb.id)}
                  className={`group cursor-pointer bg-[#13181E] border hd2-transition chamfer-tr overflow-hidden flex flex-col ${
                    owned
                      ? 'border-[#263140] hover:border-[#FFE800]'
                      : 'border-[#263140]/80 hover:border-[#60D5FA]'
                  }`}
                >
                  {/* Banner with single bilingual title + subtle SVG silhouette */}
                  <div className="relative">
                    <WarbondCoverArt warbond={wb} className="w-full h-[116px]" />

                    {/* Priority badge top-right (above price badge, keeps left title clear) */}
                    <span
                      className={`absolute top-2 right-2 px-1.5 py-0.5 font-mono text-[10px] font-bold ${PRIORITY_STYLES[wb.priorityTier]}`}
                    >
                      {isRu ? `ТИР ${wb.priorityTier}` : `${wb.priorityTier}-TIER`}
                    </span>

                    {/* Tier + SC cost badge bottom-right */}
                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 border font-mono text-[10px] font-bold uppercase bg-[#0B0E11]/85 ${TIER_BADGE_STYLES[wb.tier]}`}
                      >
                        {isRu
                          ? TIER_BADGE_LABEL_RU[wb.tier]
                          : wb.tier === 'free'
                            ? 'FREE'
                            : wb.tier}
                      </span>
                      {wb.costSc > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#0B0E11]/90 border border-[#374659] font-mono tabular-nums text-[11px] font-bold text-[#60D5FA]">
                          <SuperCreditIcon className="w-3 h-3" />
                          {wb.costSc.toLocaleString('ru-RU')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body: immediately progress / medals / cashback + 3 contrast chips */}
                  <div className="p-3.5 flex-1 flex flex-col gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[12px] font-mono tabular-nums">
                        <span className="text-[#CBD5E1]">
                          Открыто{' '}
                          <strong className="text-[#E6EDF3]">
                            {progress.unlockedCount}/{progress.totalCount}
                          </strong>
                        </span>
                        <span
                          className={
                            pct === 100
                              ? 'text-[#22C55E] font-bold'
                              : 'text-[#FFE800] font-bold'
                          }
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-[#0B0E11] border border-[#263140] overflow-hidden">
                        <div
                          className="h-full hd2-transition"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct === 100 ? '#22C55E' : '#FFE800',
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#94A3B8] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <MedalIcon className="w-3 h-3" />
                          {progress.medalsSpent}/{progress.totalMedals}
                          {medalsRemaining > 0 && (
                            <span className="text-[#64748B]">
                              (ост. {medalsRemaining})
                            </span>
                          )}
                        </span>
                        <span className="truncate">
                          {wb.costSc > 0
                            ? wb.cashbackSc > 0
                              ? `Чистыми ${netCost} SC (+${wb.cashbackSc})`
                              : 'Без кешбэка SC'
                            : `+${wb.cashbackSc} SC внутри`}
                        </span>
                      </div>
                    </div>

                    {/* 3 contrast mini-chips of key items */}
                    {wb.mustHaves.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {wb.mustHaves.slice(0, 3).map((item) => {
                          const localized = localizeWarbondMustHave(
                            wb,
                            item,
                            languageMode
                          );
                          return (
                            <span
                              key={item}
                              title={localized.tooltip}
                              className="px-2 py-0.5 bg-[#0B0E11] border border-[#374659] text-[11px] font-medium text-[#E6EDF3] leading-snug max-w-full truncate"
                            >
                              {localized.label}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Footer: SC affordability badge (unowned on normal profile) + Purchased toggle */}
                    <div className="mt-auto pt-2.5 border-t border-[#263140] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {showScAffordability ? (
                          scDeficit === 0 ? (
                            <span className="px-2 py-0.5 bg-[#22C55E]/15 border border-[#22C55E]/60 font-mono text-[11px] font-bold text-[#86EFAC] whitespace-nowrap">
                              Хватает SC
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-[#F59E0B]/15 border border-[#F59E0B]/60 font-mono tabular-nums text-[11px] font-bold text-[#FCD34D] whitespace-nowrap">
                              Не хватает {scDeficit.toLocaleString('ru-RU')} SC
                            </span>
                          )
                        ) : (
                          <span className="text-[11px] font-mono text-[#94A3B8] whitespace-nowrap">
                            Стр.: {wb.pages.length} · {wb.releaseDate.slice(0, 4)}
                          </span>
                        )}
                      </div>

                      {wb.id === 'helldivers-mobilize' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#22C55E]/15 border border-[#22C55E]/50 text-[11px] font-medium text-[#86EFAC] shrink-0">
                          <Check className="w-3 h-3" />
                          Включён
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isSandboxActive}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWarbondOwned(wb.id, wb.costSc);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-[12px] font-medium hd2-transition shrink-0 ${
                            owned
                              ? 'bg-[#22C55E]/15 border-[#22C55E]/70 text-[#86EFAC] hover:bg-[#22C55E]/25'
                              : 'bg-[#0B0E11] border-[#374659] text-[#CBD5E1] hover:border-[#FFE800] hover:text-[#FFE800]'
                          } ${isSandboxActive ? 'opacity-80 cursor-default' : ''}`}
                        >
                          <span
                            className={`w-3.5 h-3.5 border inline-flex items-center justify-center ${
                              owned
                                ? 'bg-[#22C55E] border-[#22C55E] text-[#0B0E11]'
                                : 'border-[#64748B]'
                            }`}
                          >
                            {owned && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          Куплен
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            }
          )}
        </div>
      )}
    </div>
  );
}
