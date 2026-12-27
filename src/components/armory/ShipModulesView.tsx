import { useMemo } from 'react';
import { BilingualLabel } from '@/components/common/BilingualLabel';
import {
  CommonSampleIcon,
  DepartmentIcon,
  RareSampleIcon,
  RequisitionIcon,
  StatusDogEar,
  SuperSampleIcon,
} from '@/components/icons';
import { DEPARTMENT_META, SHIP_DEPARTMENTS } from '@/data/constants';
import { SHIP_MODULES, SHIP_MODULES_BY_DEPT } from '@/data/shipModules';
import {
  canAffordCost,
  computeShipTierClickTransition,
  getRemainingShipModulesCost,
} from '@/engine/armoryHelpers';
import { useProfiles } from '@/store/ProfileContext';
import type { ShipModuleDepartmentId } from '@/types';

const PRIORITY_STYLES: Record<'S' | 'A' | 'B' | 'C', string> = {
  S: 'bg-[#FFE800] text-[#0B0E11]',
  A: 'bg-[#22C55E]/20 border border-[#22C55E]/60 text-[#86EFAC]',
  B: 'bg-[#38BDF8]/15 border border-[#38BDF8]/50 text-[#7DD3FC]',
  C: 'bg-[#1B222C] border border-[#374659] text-[#94A3B8]',
};

export function ShipModulesView() {
  const {
    state,
    activeProfile,
    isSandboxActive,
    getShipModuleTier,
    setShipModuleTier,
  } = useProfiles();
  const isRu = state.settings.languageMode === 'ru';

  const currentTiers = useMemo(() => {
    const map = {} as Record<ShipModuleDepartmentId, number>;
    for (const dept of SHIP_DEPARTMENTS) {
      map[dept] = getShipModuleTier(dept);
    }
    return map;
  }, [getShipModuleTier]);

  const unlockedTotal = useMemo(
    () => SHIP_DEPARTMENTS.reduce((sum, d) => sum + currentTiers[d], 0),
    [currentTiers]
  );

  const remainingCost = useMemo(
    () => getRemainingShipModulesCost(currentTiers, SHIP_MODULES),
    [currentTiers]
  );

  const handleTierClick = (dept: ShipModuleDepartmentId, clickedTier: number) => {
    if (isSandboxActive) return;
    const transition = computeShipTierClickTransition(
      dept,
      currentTiers[dept],
      clickedTier,
      SHIP_MODULES_BY_DEPT
    );
    setShipModuleTier(dept, transition.nextTier, transition.costDelta);
  };

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="bg-[#13181E] border border-[#263140] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-[18px] tracking-wide text-[#E6EDF3]">
            {isRu
              ? 'МОДУЛИ КОРАБЛЯ — 6 ОТСЕКОВ (ТИР 1 → 5)'
              : 'МОДУЛИ КОРАБЛЯ — 6 ОТСЕКОВ (TIER 1 → 5)'}
          </h2>
          <p className="text-[12px] text-[#94A3B8]">
            Зависимый клик: выбор Тира N включает 1..N, снятие Тира N снимает N..5.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[12px]">
          <span className="text-[#CBD5E1]">
            Открыто: <strong className="text-[#FFE800]">{unlockedTotal}</strong> / {SHIP_MODULES.length}
          </span>
          {unlockedTotal < SHIP_MODULES.length && (
            <div className="flex items-center gap-2.5 text-[#94A3B8]">
              <span>Осталось:</span>
              <span className="inline-flex items-center gap-1 text-[#86EFAC]">
                <CommonSampleIcon className="w-3.5 h-3.5" />
                {remainingCost.commonSamples ?? 0}
              </span>
              <span className="inline-flex items-center gap-1 text-[#FDBA74]">
                <RareSampleIcon className="w-3.5 h-3.5" />
                {remainingCost.rareSamples ?? 0}
              </span>
              <span className="inline-flex items-center gap-1 text-[#F9A8D4]">
                <SuperSampleIcon className="w-3.5 h-3.5" />
                {remainingCost.superSamples ?? 0}
              </span>
              {(remainingCost.requisition ?? 0) > 0 && (
                <span className="inline-flex items-center gap-1 text-[#FFE800]">
                  <RequisitionIcon className="w-3.5 h-3.5" />
                  {(remainingCost.requisition ?? 0).toLocaleString('ru-RU')}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 6 department branches */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {SHIP_DEPARTMENTS.map((dept) => {
          const meta = DEPARTMENT_META[dept];
          const currentTier = currentTiers[dept];
          const modules = SHIP_MODULES_BY_DEPT[dept];

          return (
            <section
              key={dept}
              className="bg-[#13181E] border border-[#263140] chamfer-tr p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#263140]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <DepartmentIcon department={dept} className="w-5 h-5 shrink-0" />
                  <BilingualLabel
                    nameEn={meta.nameEn}
                    nameRu={meta.nameRu}
                    primaryClassName="font-display font-bold text-[15px] text-[#E6EDF3]"
                    secondaryClassName="text-[11px] text-[#94A3B8]"
                  />
                </div>
                <span className="font-mono tabular-nums text-[13px] font-bold text-[#FFE800] shrink-0">
                  T{currentTier}/5
                </span>
              </div>

              <div className="space-y-1.5">
                {modules.map((mod) => {
                  const owned = mod.tier <= currentTier;
                  const isNextTier = mod.tier === currentTier + 1;
                  const affordable = canAffordCost(activeProfile.resources, mod.cost);
                  const status = owned
                    ? 'owned'
                    : isNextTier && affordable
                      ? 'available'
                      : 'locked';

                  return (
                    <button
                      key={mod.id}
                      type="button"
                      disabled={isSandboxActive}
                      onClick={() => handleTierClick(dept, mod.tier)}
                      className={`relative w-full text-left border pl-3 pr-12 py-2.5 hd2-transition overflow-hidden space-y-1.5 ${
                        owned
                          ? 'bg-[#101C16] border-[#22C55E]/60 hover:border-[#22C55E]'
                          : isNextTier
                            ? 'bg-[#1B222C] border-[#374659] hover:border-[#FFE800]'
                            : 'bg-[#0B0E11] border-[#263140] hover:border-[#475569]'
                      } ${isSandboxActive ? 'cursor-default' : ''}`}
                    >
                      <div className="absolute top-0 right-0">
                        <StatusDogEar status={status} size="sm" />
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 font-mono text-[11px] font-bold shrink-0 ${
                              owned
                                ? 'bg-[#22C55E] text-[#0B0E11]'
                                : 'bg-[#0B0E11] border border-[#374659] text-[#CBD5E1]'
                            }`}
                          >
                            T{mod.tier}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 font-mono text-[10px] font-bold shrink-0 ${PRIORITY_STYLES[mod.priorityTier]}`}
                          >
                            {mod.priorityTier}
                          </span>
                          <BilingualLabel
                            nameEn={mod.nameEn}
                            nameRu={mod.nameRu}
                            primaryClassName="font-display font-bold text-[14px] text-[#E6EDF3]"
                            secondaryClassName="text-[11px] text-[#94A3B8]"
                          />
                        </div>
                      </div>

                      <div className="text-[12px] text-[#CBD5E1] leading-snug">
                        {mod.effectRu}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-[11px]">
                        {typeof mod.cost.commonSamples === 'number' && (
                          <span className="inline-flex items-center gap-1 text-[#86EFAC]">
                            <CommonSampleIcon className="w-3.5 h-3.5" />
                            {mod.cost.commonSamples}
                          </span>
                        )}
                        {typeof mod.cost.rareSamples === 'number' && (
                          <span className="inline-flex items-center gap-1 text-[#FDBA74]">
                            <RareSampleIcon className="w-3.5 h-3.5" />
                            {mod.cost.rareSamples}
                          </span>
                        )}
                        {typeof mod.cost.superSamples === 'number' && (
                          <span className="inline-flex items-center gap-1 text-[#F9A8D4]">
                            <SuperSampleIcon className="w-3.5 h-3.5" />
                            {mod.cost.superSamples}
                          </span>
                        )}
                        {typeof mod.cost.requisition === 'number' && (
                          <span className="inline-flex items-center gap-1 text-[#FFE800]">
                            <RequisitionIcon className="w-3.5 h-3.5" />
                            {mod.cost.requisition.toLocaleString('ru-RU')}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
