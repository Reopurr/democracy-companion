import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { BilingualLabel } from '@/components/common/BilingualLabel';
import {
  DepartmentIcon,
  GameAsset,
  MedalIcon,
  RequisitionIcon,
  StatusDogEar,
  StratagemArrowIcon,
  StratagemCategoryIcon,
} from '@/components/icons';
import { DEPARTMENT_META, SHIP_DEPARTMENTS } from '@/data/constants';
import {
  BASE_STRATAGEMS_BY_DEPT,
  STRATAGEMS,
  WARBOND_STRATAGEMS,
} from '@/data/stratagems';
import { WARBONDS, WARBOND_ITEM_BY_ID } from '@/data/warbonds';
import { useProfiles } from '@/store/ProfileContext';
import type { Stratagem, StratagemDepartmentId } from '@/types';

type DeptFilter = 'all' | StratagemDepartmentId | 'warbonds';

export function StratagemsView() {
  const {
    state,
    activeProfile,
    isSandboxActive,
    isStratagemUnlocked,
    toggleStratagemUnlock,
    navigateToWarbond,
  } = useProfiles();
  const isRu = state.settings.languageMode === 'ru';
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<DeptFilter>('all');

  const totalUnlocked = useMemo(
    () => STRATAGEMS.filter((s) => isStratagemUnlocked(s.id)).length,
    [isStratagemUnlocked]
  );

  const warbondStratagemsUnlocked = useMemo(
    () => WARBOND_STRATAGEMS.filter((s) => isStratagemUnlocked(s.id)).length,
    [isStratagemUnlocked]
  );

  const visibleDepartments = useMemo(() => {
    if (deptFilter === 'warbonds') return [];
    const q = search.trim().toLowerCase();
    const depts = deptFilter === 'all' ? SHIP_DEPARTMENTS : [deptFilter];

    return depts
      .map((dept) => {
        const allInDept = BASE_STRATAGEMS_BY_DEPT[dept];
        const unlockedInDept = allInDept.filter((s) => isStratagemUnlocked(s.id)).length;
        const filtered = q
          ? allInDept.filter(
              (s) =>
                s.nameEn.toLowerCase().includes(q) ||
                s.nameRu.toLowerCase().includes(q)
            )
          : allInDept;
        return {
          dept,
          unlockedInDept,
          totalInDept: allInDept.length,
          items: filtered,
        };
      })
      .filter((group) => group.items.length > 0);
  }, [search, deptFilter, isStratagemUnlocked]);

  const warbondGroups = useMemo(() => {
    return WARBONDS.map((wb) => {
      const items = WARBOND_STRATAGEMS.filter((s) => s.warbondId === wb.id);
      return {
        warbond: wb,
        allItems: items,
        unlockedInWb: items.filter((s) => isStratagemUnlocked(s.id)).length,
        totalInWb: items.length,
      };
    }).filter((g) => g.totalInWb > 0);
  }, [isStratagemUnlocked]);

  const visibleWarbondGroups = useMemo(() => {
    if (deptFilter !== 'all' && deptFilter !== 'warbonds') return [];
    const q = search.trim().toLowerCase();

    return warbondGroups
      .map((group) => {
        if (!q) {
          return { ...group, items: group.allItems };
        }
        const wbMatches =
          group.warbond.nameEn.toLowerCase().includes(q) ||
          group.warbond.nameRu.toLowerCase().includes(q);
        const filtered = wbMatches
          ? group.allItems
          : group.allItems.filter(
              (s) =>
                s.nameEn.toLowerCase().includes(q) ||
                s.nameRu.toLowerCase().includes(q)
            );
        return { ...group, items: filtered };
      })
      .filter((group) => group.items.length > 0);
  }, [search, deptFilter, warbondGroups]);

  const renderStratagemRow = (strat: Stratagem) => {
    const owned = isStratagemUnlocked(strat.id);
    const isWarbondStrat = Boolean(strat.warbondId && strat.warbondItemId);
    const wbItem = strat.warbondItemId
      ? WARBOND_ITEM_BY_ID[strat.warbondItemId]
      : undefined;

    const canAfford = isWarbondStrat
      ? activeProfile.resources.medals >= (wbItem?.medalCost ?? 0)
      : activeProfile.resources.level >= strat.levelRequired &&
        activeProfile.resources.requisition >= strat.costR;
    const dogEarStatus = owned ? 'owned' : canAfford ? 'available' : 'locked';

    return (
      <button
        key={strat.id}
        type="button"
        disabled={isSandboxActive}
        onClick={() => toggleStratagemUnlock(strat.id, strat.costR)}
        className={`relative w-full text-left hd2-row-texture border flex items-center justify-between gap-3 pr-14 pl-3 py-2 hd2-transition overflow-hidden ${
          owned
            ? 'border-[#2E3A48] hover:border-[#22C55E]'
            : 'border-[#263140] hover:border-[#FFE800]/80'
        } ${isSandboxActive ? 'cursor-default' : ''}`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <GameAsset
            id={strat.id}
            className="w-9 h-9 shrink-0"
            fallbackSvg={
              <StratagemCategoryIcon
                category={strat.category}
                className="w-9 h-9"
              />
            }
          />
          <div className="min-w-0 flex-1">
            <BilingualLabel
              nameEn={strat.nameEn}
              nameRu={strat.nameRu}
              primaryClassName="font-display font-bold text-[15px] tracking-wide text-[#E6EDF3]"
              secondaryClassName="text-[11px] text-[#94A3B8]"
            />
          </div>
        </div>

        {/* Arrow code */}
        <div className="hidden lg:flex items-center gap-0.5 text-[#CBD5E1] shrink-0">
          {strat.code.map((arrow, idx) => (
            <StratagemArrowIcon
              key={`${strat.id}-${idx}`}
              direction={arrow}
              className="w-3.5 h-3.5"
            />
          ))}
        </div>

        {/* Requirement & Cost */}
        <div className="hidden sm:flex items-center gap-3 shrink-0 font-mono tabular-nums text-[12px] min-w-[165px] justify-end">
          {isWarbondStrat ? (
            <>
              {wbItem?.page ? (
                <span className="text-[#94A3B8]">Стр. {wbItem.page}</span>
              ) : null}
              <span className="inline-flex items-center gap-1 text-[#FFE800] min-w-[46px] justify-end">
                <MedalIcon className="w-3.5 h-3.5" />
                {wbItem?.medalCost ?? 0}
              </span>
            </>
          ) : (
            <>
              <span className="text-[#94A3B8]">
                {isRu ? `УР. ${strat.levelRequired}` : `LVL ${strat.levelRequired}`}
              </span>
              <span className="inline-flex items-center gap-1 text-[#FFE800] min-w-[72px] justify-end">
                <RequisitionIcon className="w-3.5 h-3.5" />
                {strat.costR.toLocaleString('ru-RU')}
              </span>
            </>
          )}
        </div>

        <div className="absolute top-0 right-0">
          <StatusDogEar status={dogEarStatus} />
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top filter bar */}
      <div className="bg-[#13181E] border border-[#263140] p-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[220px] max-w-xs flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск стратагемы или Варбонда..."
              className="w-full bg-[#0B0E11] border border-[#263140] focus:border-[#FFE800] pl-8 pr-3 py-1.5 text-[13px] text-[#E6EDF3] placeholder:text-[#64748B] outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setDeptFilter('all')}
              className={`px-2.5 py-1.5 text-[12px] font-medium border hd2-transition ${
                deptFilter === 'all'
                  ? 'bg-[#FFE800] text-[#0B0E11] border-[#FFE800] font-bold'
                  : 'bg-[#0B0E11] text-[#CBD5E1] border-[#263140] hover:border-[#475569]'
              }`}
            >
              Все отделы
            </button>
            {SHIP_DEPARTMENTS.map((dept) => {
              const active = deptFilter === dept;
              return (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setDeptFilter(dept)}
                  className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-mono border hd2-transition ${
                    active
                      ? 'bg-[#1B222C] text-[#FFE800] border-[#FFE800] font-bold'
                      : 'bg-[#0B0E11] text-[#94A3B8] border-[#263140] hover:text-[#E6EDF3]'
                  }`}
                >
                  <DepartmentIcon department={dept} className="w-3.5 h-3.5" />
                  <span>
                    {isRu
                      ? DEPARTMENT_META[dept].shortRu
                      : DEPARTMENT_META[dept].shortEn}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDeptFilter('warbonds')}
              className={`px-2.5 py-1.5 text-[11px] font-mono border hd2-transition ${
                deptFilter === 'warbonds'
                  ? 'bg-[#1B222C] text-[#FFE800] border-[#FFE800] font-bold'
                  : 'bg-[#0B0E11] text-[#7DD3FC] border-[#263140] hover:border-[#38BDF8]/60 hover:text-[#FFE800]'
              }`}
            >
              ВАРБОНДЫ
            </button>
          </div>
        </div>

        <div className="font-mono tabular-nums text-[12px] text-[#94A3B8] shrink-0">
          Открыто: <strong className="text-[#FFE800]">{totalUnlocked}</strong> / {STRATAGEMS.length}
        </div>
      </div>

      {/* 6 Base Ship Departments (R-cost stratagems only) */}
      {visibleDepartments.length > 0 && (
        <div className="space-y-5">
          {visibleDepartments.map(({ dept, unlockedInDept, totalInDept, items }) => {
            const meta = DEPARTMENT_META[dept];
            return (
              <div key={dept} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 px-1 pb-1 border-b border-[#263140]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <DepartmentIcon department={dept} className="w-5 h-5 shrink-0" />
                    <BilingualLabel
                      nameEn={meta.nameEn.toUpperCase()}
                      nameRu={meta.nameRu}
                      primaryClassName="font-display font-bold text-[17px] tracking-wider text-[#E6EDF3]"
                      secondaryClassName="text-[11px] text-[#94A3B8]"
                    />
                  </div>
                  <span className="font-mono tabular-nums text-[13px] font-bold text-[#CBD5E1] shrink-0">
                    {unlockedInDept}/{totalInDept}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {items.map(renderStratagemRow)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Separate section: Warbond Stratagems grouped by Warbond */}
      {visibleWarbondGroups.length > 0 && (
        <div
          className={`space-y-5 ${
            visibleDepartments.length > 0 ? 'pt-4 border-t-2 border-[#263140]' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="font-display font-bold text-[19px] tracking-wider text-[#FFE800]">
              СТРАТАГЕМЫ ИЗ ВАРБОНДОВ
            </h2>
            <span className="font-mono tabular-nums text-[13px] font-bold text-[#CBD5E1] shrink-0">
              {warbondStratagemsUnlocked}/{WARBOND_STRATAGEMS.length}
            </span>
          </div>

          {visibleWarbondGroups.map(({ warbond, unlockedInWb, totalInWb, items }) => (
            <div key={warbond.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 px-1 pb-1 border-b border-[#263140]">
                <button
                  type="button"
                  onClick={() =>
                    navigateToWarbond(warbond.id, 'armory-stratagems')
                  }
                  title={
                    isRu
                      ? 'Открыть Варбонд в Инвентаре'
                      : 'Открыть Варбонд в Armory'
                  }
                  className="group flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-5 shrink-0 border border-[#263140]"
                    style={{ backgroundColor: warbond.accentColor }}
                  />
                  <BilingualLabel
                    nameEn={warbond.nameEn.toUpperCase()}
                    nameRu={warbond.nameRu}
                    primaryClassName="font-display font-bold text-[17px] tracking-wider text-[#E6EDF3] group-hover:text-[#FFE800] hd2-transition"
                    secondaryClassName="text-[11px] text-[#94A3B8]"
                  />
                  <ArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-[#FFE800] shrink-0 hd2-transition" />
                </button>
                <span className="font-mono tabular-nums text-[13px] font-bold text-[#CBD5E1] shrink-0">
                  {unlockedInWb}/{totalInWb}
                </span>
              </div>

              <div className="space-y-1.5">
                {items.map(renderStratagemRow)}
              </div>
            </div>
          ))}
        </div>
      )}

      {visibleDepartments.length === 0 && visibleWarbondGroups.length === 0 && (
        <div className="bg-[#13181E] border border-dashed border-[#374659] p-8 text-center text-[13px] text-[#94A3B8]">
          Ничего не найдено по заданному запросу.
        </div>
      )}
    </div>
  );
}
