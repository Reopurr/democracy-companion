import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { BilingualLabel } from '@/components/common/BilingualLabel';
import {
  CommonSampleIcon,
  RareSampleIcon,
  RequisitionIcon,
  StratagemCategoryIcon,
  SuperCreditIcon,
  SuperSampleIcon,
} from '@/components/icons';
import {
  DEPARTMENT_META,
  RESOURCE_LIMITS,
  isResourceNearCap,
} from '@/data/constants';
import { SHIP_MODULES_BY_DEPT } from '@/data/shipModules';
import { computeShipTierClickTransition } from '@/engine/armoryHelpers';
import {
  localizeWarbondMustHave,
  pickLocalizedName,
} from '@/engine/localization';
import { buildRoadmapRecommendations } from '@/engine/progressionAdvisor';
import { useProfiles } from '@/store/ProfileContext';
import type { ResourceCost, ShipModule, WarbondPriorityTier } from '@/types';

const WB_PRIORITY_BADGE: Record<WarbondPriorityTier, string> = {
  S: 'bg-[#FFE800] text-[#0B0E11]',
  A: 'bg-[#22C55E]/20 border border-[#22C55E]/60 text-[#86EFAC]',
  B: 'bg-[#38BDF8]/15 border border-[#38BDF8]/50 text-[#7DD3FC]',
  C: 'bg-[#1B222C] border border-[#374659] text-[#94A3B8]',
  D: 'bg-[#2A1B1E] border border-[#EF4444]/40 text-[#FCA5A5]',
};

const MOD_PRIORITY_BADGE: Record<'S' | 'A' | 'B' | 'C', string> = {
  S: 'bg-[#FFE800] text-[#0B0E11]',
  A: 'bg-[#22C55E]/20 border border-[#22C55E]/60 text-[#86EFAC]',
  B: 'bg-[#38BDF8]/15 border border-[#38BDF8]/50 text-[#7DD3FC]',
  C: 'bg-[#1B222C] border border-[#374659] text-[#94A3B8]',
};

function CostBadges({ cost, isDeficit = false }: { cost: ResourceCost; isDeficit?: boolean }) {
  const prefix = isDeficit ? '−' : '';
  return (
    <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px]">
      {(cost.commonSamples ?? 0) > 0 && (
        <span className="inline-flex items-center gap-1 text-[#86EFAC]">
          <CommonSampleIcon className="w-3.5 h-3.5" />
          {prefix}
          {cost.commonSamples}
        </span>
      )}
      {(cost.rareSamples ?? 0) > 0 && (
        <span className="inline-flex items-center gap-1 text-[#FDBA74]">
          <RareSampleIcon className="w-3.5 h-3.5" />
          {prefix}
          {cost.rareSamples}
        </span>
      )}
      {(cost.superSamples ?? 0) > 0 && (
        <span className="inline-flex items-center gap-1 text-[#F9A8D4]">
          <SuperSampleIcon className="w-3.5 h-3.5" />
          {prefix}
          {cost.superSamples}
        </span>
      )}
      {(cost.requisition ?? 0) > 0 && (
        <span className="inline-flex items-center gap-1 text-[#FFE800]">
          <RequisitionIcon className="w-3.5 h-3.5" />
          {prefix}
          {cost.requisition?.toLocaleString('ru-RU')}
        </span>
      )}
    </div>
  );
}

export function RoadmapShell() {
  const {
    state,
    activeProfile,
    isSandboxActive,
    setActiveTab,
    setArmorySubTab,
    navigateToWarbond,
    toggleWarbondOwned,
    toggleStratagemUnlock,
    setShipModuleTier,
  } = useProfiles();

  const languageMode = state.settings.languageMode;
  const isRu = languageMode === 'ru';
  const [showAllWarbonds, setShowAllWarbonds] = useState(false);

  const r = activeProfile.resources;
  const roadmap = useMemo(
    () => buildRoadmapRecommendations(activeProfile),
    [activeProfile]
  );

  const capAlerts = (
    [
      'requisition',
      'medals',
      'commonSamples',
      'rareSamples',
      'superSamples',
    ] as const
  ).filter((k) => isResourceNearCap(k, r[k]));

  const visibleWarbonds = showAllWarbonds
    ? roadmap.nextWarbonds
    : roadmap.nextWarbonds.slice(0, 6);

  const goToArmory = (subTab: 'warbonds' | 'stratagems' | 'ship-modules') => {
    setArmorySubTab(subTab);
    setActiveTab('armory');
  };

  const handleBuyModule = (mod: ShipModule) => {
    const current = activeProfile.shipModuleTiers[mod.department] ?? 0;
    const transition = computeShipTierClickTransition(
      mod.department,
      current,
      mod.tier,
      SHIP_MODULES_BY_DEPT
    );
    setShipModuleTier(mod.department, transition.nextTier, transition.costDelta);
  };

  const mainModuleGoal = roadmap.nextTargetModules[0] ?? null;
  const secondaryModuleGoals = roadmap.nextTargetModules.slice(1);

  return (
    <section className="max-w-[1600px] mx-auto px-3 sm:px-4 py-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#263140]">
        <h1 className="font-display text-[20px] font-bold tracking-wide text-[#FFE800] flex items-center gap-2">
          <TrendingUp className="w-5 h-5" />
          {isRu ? 'СОВЕТНИК ПРОКАЧКИ' : 'ROADMAP — СОВЕТНИК ПРОКАЧКИ'}
        </h1>
        <span className="font-mono text-[12px] text-[#94A3B8]">
          Профиль: <strong className="text-[#E6EDF3]">{activeProfile.name}</strong>
        </span>
      </div>

      {isSandboxActive && (
        <div className="border-l-4 border-[#FFE800] bg-[#1D1B10] px-4 py-2.5 flex items-center gap-2.5 text-[13px] text-[#FFE800]">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            В режиме <strong>Песочница 100%</strong> все Варбонды, стратагемы и модули T5 уже открыты. Переключитесь на свой профиль для персональных рекомендаций.
          </span>
        </div>
      )}

      {capAlerts.length > 0 && (
        <div className="border-l-4 border-[#F59E0B] bg-[#1D170E] px-4 py-2.5 flex items-center gap-3 text-[13px] text-[#FCD34D]">
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#F59E0B]" />
          <span>
            Близко к лимиту (&gt;85%):{' '}
            <strong>
              {capAlerts.map((k) => RESOURCE_LIMITS[k].labelRu).join(', ')}
            </strong>{' '}
            — пора тратить, чтобы не сгорело в кап.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Column 1: Next Warbond (SC) */}
        <div className="bg-[#13181E] border border-[#263140] chamfer-tr p-4 space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#263140]">
            <h2 className="font-display text-[16px] font-bold text-[#E6EDF3] flex items-center gap-2">
              <SuperCreditIcon className="w-4 h-4" />
              Следующий Варбонд (SC)
            </h2>
            <span className="font-mono tabular-nums text-[13px] font-bold text-[#60D5FA]">
              {r.superCredits.toLocaleString('ru-RU')} SC
            </span>
          </div>

          {roadmap.nextWarbonds.length === 0 ? (
            <div className="text-[13px] text-[#86EFAC] bg-[#0F1913] border border-[#22C55E]/40 p-3 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              Все доступные Варбонды уже куплены!
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleWarbonds.map(({ warbond, netCostSc, deficitSc, progressRatio }, idx) => {
                const pct = Math.round(progressRatio * 100);
                return (
                  <div
                    key={warbond.id}
                    className={`bg-[#0B0E11] border p-3 space-y-2 ${
                      idx === 0 ? 'border-[#FFE800]/70' : 'border-[#263140]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigateToWarbond(warbond.id, 'roadmap')}
                        title={
                          isRu
                            ? `Открыть Варбонд «${warbond.nameRu}» в Инвентаре`
                            : `Открыть Варбонд ${warbond.nameEn} в Armory`
                        }
                        className="group text-left min-w-0 cursor-pointer"
                      >
                        <BilingualLabel
                          nameEn={warbond.nameEn}
                          nameRu={warbond.nameRu}
                          primaryClassName="font-display font-bold text-[14px] text-[#E6EDF3] group-hover:text-[#FFE800] hd2-transition"
                          secondaryClassName="text-[11px] text-[#94A3B8]"
                        />
                      </button>
                      <span
                        className={`px-1.5 py-0.5 font-mono text-[10px] font-bold shrink-0 ${WB_PRIORITY_BADGE[warbond.priorityTier]}`}
                      >
                        {warbond.priorityTier}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="h-1.5 bg-[#13181E] overflow-hidden">
                        <div
                          className="h-full hd2-transition"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: deficitSc === 0 ? '#22C55E' : '#60D5FA',
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className={deficitSc === 0 ? 'text-[#86EFAC]' : 'text-[#CBD5E1]'}>
                          {r.superCredits.toLocaleString('ru-RU')} /{' '}
                          {warbond.costSc.toLocaleString('ru-RU')} SC{' '}
                          {deficitSc === 0
                            ? '· Хватает!'
                            : `· не хватает ${deficitSc.toLocaleString('ru-RU')}`}
                        </span>
                        <span className="text-[#94A3B8]">
                          чистыми {netCostSc} SC
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {warbond.mustHaves.slice(0, 3).map((m) => {
                        const localized = localizeWarbondMustHave(
                          warbond,
                          m,
                          languageMode
                        );
                        return (
                          <span
                            key={m}
                            title={localized.tooltip}
                            className="px-1.5 py-0.5 bg-[#13181E] border border-[#263140] text-[10px] text-[#CBD5E1]"
                          >
                            {localized.label}
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#1E2733]">
                      <button
                        type="button"
                        onClick={() => navigateToWarbond(warbond.id, 'roadmap')}
                        title={
                          isRu
                            ? `Открыть Варбонд «${warbond.nameRu}» в Инвентаре`
                            : `Открыть Варбонд ${warbond.nameEn} в Armory`
                        }
                        className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-[#FFE800] cursor-pointer hd2-transition"
                      >
                        {isRu ? 'В Инвентарь' : 'В Armory'}{' '}
                        <ArrowRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWarbondOwned(warbond.id, warbond.costSc)}
                        className="px-2 py-0.5 bg-[#1B222C] border border-[#374659] hover:border-[#22C55E] text-[11px] text-[#E6EDF3] hd2-transition"
                      >
                        Отметить купленным
                      </button>
                    </div>
                  </div>
                );
              })}

              {roadmap.nextWarbonds.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllWarbonds((v) => !v)}
                  className="w-full py-1.5 bg-[#0B0E11] border border-[#263140] hover:border-[#FFE800] text-[12px] text-[#CBD5E1] hover:text-[#FFE800] hd2-transition"
                >
                  {showAllWarbonds
                    ? 'Свернуть список'
                    : `Показать все (${roadmap.nextWarbonds.length})`}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Column 2: Stratagems (R) */}
        <div className="bg-[#13181E] border border-[#263140] chamfer-tr p-4 space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#263140]">
            <h2 className="font-display text-[16px] font-bold text-[#E6EDF3] flex items-center gap-2">
              <RequisitionIcon className="w-4 h-4" />
              Стратагемы (R)
            </h2>
            <span className="font-mono tabular-nums text-[13px] font-bold text-[#FFE800]">
              {r.requisition.toLocaleString('ru-RU')} R
            </span>
          </div>

          {/* Buy now */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[12px] font-semibold text-[#86EFAC]">
              <span>Купить сейчас (Ур. ≤ {r.level})</span>
              <span className="font-mono text-[11px] text-[#94A3B8]">
                {roadmap.buyNowStratagems.length} шт.
              </span>
            </div>

            {roadmap.buyNowStratagems.length === 0 ? (
              <div className="text-[12px] text-[#94A3B8] bg-[#0B0E11] border border-[#263140] p-3">
                Нет доступных к покупке стратагем на текущем уровне и балансе R.
              </div>
            ) : (
              <div className="space-y-1.5">
                {roadmap.buyNowStratagems.slice(0, 6).map((s) => (
                  <div
                    key={s.id}
                    className="bg-[#0B0E11] border border-[#263140] p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <StratagemCategoryIcon
                        category={s.category}
                        className="w-7 h-7 shrink-0"
                      />
                      <div className="min-w-0">
                        <BilingualLabel
                          nameEn={s.nameEn}
                          nameRu={s.nameRu}
                          primaryClassName="font-display font-bold text-[13px] text-[#E6EDF3]"
                          secondaryClassName="text-[10px] text-[#94A3B8]"
                        />
                        <div className="flex items-center gap-2 text-[10px] font-mono text-[#94A3B8] tabular-nums mt-0.5">
                          <span
                            className={`px-1 ${MOD_PRIORITY_BADGE[s.priorityTier]}`}
                          >
                            {s.priorityTier}
                          </span>
                          <span className="text-[#FFE800]">
                            {s.costR.toLocaleString('ru-RU')} R
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleStratagemUnlock(s.id, s.costR)}
                      className="px-2 py-1 bg-[#22C55E]/15 border border-[#22C55E]/60 hover:bg-[#22C55E]/25 text-[11px] font-medium text-[#86EFAC] shrink-0 hd2-transition"
                    >
                      Открыть
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Save for next level thresholds */}
          <div className="space-y-2 pt-2 border-t border-[#263140]">
            <div className="text-[12px] font-semibold text-[#FCD34D]">
              Отложить к ближайшему порогу уровня
            </div>

            {roadmap.saveForLevelStratagems.length === 0 ? (
              <div className="text-[12px] text-[#94A3B8] bg-[#0B0E11] border border-[#263140] p-3">
                Все уровни с R-стратагемами уже достигнуты!
              </div>
            ) : (
              <div className="space-y-2">
                {roadmap.saveForLevelStratagems.slice(0, 3).map((group) => (
                  <div
                    key={group.level}
                    className="bg-[#0B0E11] border border-[#263140] p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[12px] font-mono">
                      <strong className="text-[#FFE800]">Уровень {group.level}</strong>
                      <span className="text-[#CBD5E1] tabular-nums">
                        Всего: {group.totalCostR.toLocaleString('ru-RU')} R
                      </span>
                    </div>
                    <div className="space-y-1">
                      {group.items.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span
                            className="text-[#E6EDF3] truncate"
                            title={languageMode === 'en-ru' ? s.nameRu : undefined}
                          >
                            [{s.priorityTier}] {pickLocalizedName(s, languageMode)}
                          </span>
                          <span className="font-mono text-[#94A3B8] tabular-nums shrink-0">
                            {s.costR.toLocaleString('ru-RU')} R
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => goToArmory('stratagems')}
              className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-[#FFE800]"
            >
              Открыть все стратагемы <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Column 3: Ship Modules (Samples) */}
        <div className="bg-[#13181E] border border-[#263140] chamfer-tr p-4 space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#263140]">
            <h2 className="font-display text-[16px] font-bold text-[#E6EDF3]">
              Модули корабля
            </h2>
            <div className="flex items-center gap-2.5 font-mono tabular-nums text-[12px]">
              <span className="inline-flex items-center gap-1 text-[#86EFAC]">
                <CommonSampleIcon className="w-3.5 h-3.5" />
                {r.commonSamples}
              </span>
              <span className="inline-flex items-center gap-1 text-[#FDBA74]">
                <RareSampleIcon className="w-3.5 h-3.5" />
                {r.rareSamples}
              </span>
              <span className="inline-flex items-center gap-1 text-[#F9A8D4]">
                <SuperSampleIcon className="w-3.5 h-3.5" />
                {r.superSamples}
              </span>
            </div>
          </div>

          {/* Buy now */}
          <div className="space-y-2">
            <div className="text-[12px] font-semibold text-[#86EFAC]">
              Купить прямо сейчас
            </div>

            {roadmap.buyNowModules.length === 0 ? (
              <div className="text-[12px] text-[#94A3B8] bg-[#0B0E11] border border-[#263140] p-3">
                Недостаточно образцов для следующего тира в ветках.
              </div>
            ) : (
              <div className="space-y-2">
                {roadmap.buyNowModules.map((mod) => (
                  <div
                    key={mod.id}
                    className="bg-[#0B0E11] border border-[#22C55E]/50 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono text-[#94A3B8]">
                          {isRu
                            ? DEPARTMENT_META[mod.department].shortRu
                            : DEPARTMENT_META[mod.department].shortEn}{' '}
                          · T{mod.tier}
                        </div>
                        <BilingualLabel
                          nameEn={mod.nameEn}
                          nameRu={mod.nameRu}
                          primaryClassName="font-display font-bold text-[13px] text-[#E6EDF3]"
                          secondaryClassName="text-[11px] text-[#94A3B8]"
                        />
                      </div>
                      <span
                        className={`px-1.5 py-0.5 font-mono text-[10px] font-bold shrink-0 ${MOD_PRIORITY_BADGE[mod.priorityTier]}`}
                      >
                        {mod.priorityTier}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#CBD5E1] leading-snug">
                      {mod.effectRu}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#1E2733]">
                      <CostBadges cost={mod.cost} />
                      <button
                        type="button"
                        onClick={() => handleBuyModule(mod)}
                        className="px-2 py-0.5 bg-[#22C55E]/15 border border-[#22C55E]/60 hover:bg-[#22C55E]/25 text-[11px] font-medium text-[#86EFAC] shrink-0 hd2-transition"
                      >
                        Улучшить
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Main Target */}
          <div className="space-y-2 pt-2 border-t border-[#263140]">
            <div className="text-[12px] font-semibold text-[#FFE800]">
              Главная цель (копи на это)
            </div>

            {!mainModuleGoal ? (
              <div className="text-[12px] text-[#86EFAC] bg-[#0F1913] border border-[#22C55E]/40 p-3">
                Все следующие тиры доступны или все 30 модулей открыты!
              </div>
            ) : (
              <div className="space-y-2">
                <div className="bg-[#0B0E11] border border-[#FFE800]/70 p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono text-[#FFE800]">
                        {isRu
                          ? DEPARTMENT_META[mainModuleGoal.module.department].shortRu
                          : DEPARTMENT_META[mainModuleGoal.module.department].shortEn}{' '}
                        · T{mainModuleGoal.module.tier}
                      </div>
                      <BilingualLabel
                        nameEn={mainModuleGoal.module.nameEn}
                        nameRu={mainModuleGoal.module.nameRu}
                        primaryClassName="font-display font-bold text-[14px] text-[#E6EDF3]"
                        secondaryClassName="text-[11px] text-[#94A3B8]"
                      />
                    </div>
                    <span
                      className={`px-1.5 py-0.5 font-mono text-[10px] font-bold shrink-0 ${MOD_PRIORITY_BADGE[mainModuleGoal.module.priorityTier]}`}
                    >
                      {mainModuleGoal.module.priorityTier}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#CBD5E1] leading-snug">
                    {mainModuleGoal.module.effectRu}
                  </p>
                  <div className="pt-1.5 border-t border-[#1E2733] space-y-1">
                    <div className="text-[10px] font-mono text-[#94A3B8]">
                      НЕ ХВАТАЕТ:
                    </div>
                    <CostBadges cost={mainModuleGoal.deficits} isDeficit />
                  </div>
                </div>

                {secondaryModuleGoals.length > 0 && (
                  <div className="space-y-1.5">
                    {secondaryModuleGoals.map(({ module: mod, deficits }) => (
                      <div
                        key={mod.id}
                        className="bg-[#0B0E11] border border-[#263140] p-2.5 flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[12px]">
                          <span
                            className="text-[#E6EDF3] font-medium truncate"
                            title={languageMode === 'en-ru' ? mod.nameRu : undefined}
                          >
                            {isRu
                              ? DEPARTMENT_META[mod.department].shortRu
                              : DEPARTMENT_META[mod.department].shortEn}{' '}
                            T{mod.tier} — {pickLocalizedName(mod, languageMode)}
                          </span>
                          <span
                            className={`px-1 font-mono text-[10px] font-bold shrink-0 ${MOD_PRIORITY_BADGE[mod.priorityTier]}`}
                          >
                            {mod.priorityTier}
                          </span>
                        </div>
                        <CostBadges cost={deficits} isDeficit />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => goToArmory('ship-modules')}
              className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-[#FFE800]"
            >
              Открыть модули корабля <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
