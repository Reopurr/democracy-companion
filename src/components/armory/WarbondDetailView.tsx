import { useState } from 'react';
import { ArrowLeft, Check, CheckSquare, Eye, EyeOff, Lock, Square } from 'lucide-react';
import { BilingualLabel } from '@/components/common/BilingualLabel';
import {
  ArmorIcon,
  BoosterHexIcon,
  CapeIcon,
  EmoteIcon,
  GameAsset,
  GrenadeIcon,
  HelmetIcon,
  MedalIcon,
  PatternIcon,
  PlayerCardIcon,
  PrimaryWeaponIcon,
  SecondaryWeaponIcon,
  StatusDogEar,
  StratagemCategoryIcon,
  SuperCreditIcon,
  TitleIcon,
} from '@/components/icons';
import { STRATAGEM_BY_ID } from '@/data/stratagems';
import {
  getPageUnlockDeficit,
  getWarbondProgress,
  isWarbondPageUnlocked,
} from '@/engine/armoryHelpers';
import { useProfiles } from '@/store/ProfileContext';
import type { Warbond, WarbondItem } from '@/types';

interface WarbondDetailViewProps {
  warbond: Warbond;
  onBack: () => void;
}

const ITEM_TYPE_LABEL_RU: Record<WarbondItem['type'], string> = {
  primary: 'Основное',
  secondary: 'Дополнительное',
  grenade: 'Граната',
  armor: 'Броня',
  helmet: 'Шлем',
  cape: 'Плащ',
  booster: 'Бустер',
  stratagem: 'Стратагема',
  emote: 'Эмоция',
  victory_pose: 'Поза победы',
  player_card: 'Карточка',
  title: 'Титул',
  pattern: 'Раскраска',
  super_credits: 'Суперкредиты',
};

function renderItemIcon(item: WarbondItem) {
  switch (item.type) {
    case 'primary':
      return <PrimaryWeaponIcon className="w-12 h-8" />;
    case 'secondary':
      return <SecondaryWeaponIcon className="w-9 h-7" />;
    case 'grenade':
      return <GrenadeIcon className="w-8 h-8" />;
    case 'armor':
      return <ArmorIcon className="w-9 h-9" />;
    case 'helmet':
      return <HelmetIcon className="w-8 h-8" />;
    case 'cape':
      return <CapeIcon className="w-8 h-8" />;
    case 'booster':
      return <BoosterHexIcon className="w-9 h-9" />;
    case 'stratagem': {
      const strat = item.stratagemId ? STRATAGEM_BY_ID[item.stratagemId] : undefined;
      return (
        <StratagemCategoryIcon
          category={strat?.category ?? 'support'}
          className="w-9 h-9"
        />
      );
    }
    case 'emote':
    case 'victory_pose':
      return <EmoteIcon className="w-8 h-8" />;
    case 'player_card':
      return <PlayerCardIcon className="w-8 h-8" />;
    case 'title':
      return <TitleIcon className="w-8 h-8" />;
    case 'pattern':
      return <PatternIcon className="w-8 h-8" />;
    case 'super_credits':
      return <SuperCreditIcon className="w-8 h-8" />;
  }
}

const RETURN_ORIGIN_LABEL: Record<
  Exclude<NonNullable<ReturnType<typeof useProfiles>['warbondReturnOrigin']>, null>,
  { en: string; ru: string }
> = {
  roadmap: { en: 'Вернуться в ROADMAP', ru: 'Вернуться к Прокачке' },
  loadout: { en: 'Вернуться в LOADOUT', ru: 'Вернуться к Сборке билда' },
  'armory-stratagems': {
    en: 'Вернуться к стратагемам',
    ru: 'Вернуться к стратагемам',
  },
};

const ARMOR_CLASS_RU: Record<'light' | 'medium' | 'heavy', string> = {
  light: 'ЛЁГКАЯ',
  medium: 'СРЕДНЯЯ',
  heavy: 'ТЯЖЁЛАЯ',
};

export function WarbondDetailView({ warbond, onBack }: WarbondDetailViewProps) {
  const {
    state,
    activeProfile,
    isSandboxActive,
    isItemUnlocked,
    isWarbondOwned,
    toggleWarbondOwned,
    toggleWarbondItemUnlock,
    setWarbondItemsBatch,
    toggleHideCosmetics,
    warbondReturnOrigin,
    returnFromWarbond,
  } = useProfiles();

  const [selectedPageNum, setSelectedPageNum] = useState(1);
  const { hideCosmetics, languageMode } = state.settings;
  const isRu = languageMode === 'ru';

  const warbondOwned = isWarbondOwned(warbond.id);
  const progress = getWarbondProgress(warbond, isItemUnlocked);
  const activePage =
    warbond.pages.find((p) => p.pageNumber === selectedPageNum) ?? warbond.pages[0];

  const pageUnlocked =
    warbondOwned && isWarbondPageUnlocked(activePage, progress.medalsSpent);
  const pageDeficit = getPageUnlockDeficit(activePage, progress.medalsSpent);

  const visibleItems = hideCosmetics
    ? activePage.items.filter((i) => !i.isCosmetic)
    : activePage.items;
  const hiddenCosmeticCount = activePage.items.length - visibleItems.length;

  const pageItemIds = activePage.items.map((i) => i.id);
  const allWarbondItemIds = warbond.pages.flatMap((p) => p.items.map((i) => i.id));

  return (
    <div className="bg-[#13181E] border border-[#263140] p-4 space-y-4">
      {/* Header matching references/warbond-page-*.png (no Z / C badges) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#263140]">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {warbondReturnOrigin && (
              <button
                type="button"
                onClick={returnFromWarbond}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#FFE800] hover:bg-[#FFF04D] border border-[#FFE800] text-[#0B0E11] font-display font-bold text-[12px] tracking-wide hd2-transition shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                {isRu
                  ? RETURN_ORIGIN_LABEL[warbondReturnOrigin].ru
                  : RETURN_ORIGIN_LABEL[warbondReturnOrigin].en}
              </button>
            )}
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0B0E11] border border-[#374659] hover:border-[#FFE800] text-[12px] font-medium text-[#CBD5E1] hover:text-[#FFE800] hd2-transition shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Все Варбонды
            </button>
          </div>

          <div className="min-w-0">
            <BilingualLabel
              nameEn={warbond.nameEn.toUpperCase()}
              nameRu={warbond.nameRu}
              primaryClassName="font-display font-bold text-[20px] sm:text-[22px] tracking-wide text-[#E6EDF3]"
              secondaryClassName="text-[12px] text-[#94A3B8]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="font-mono tabular-nums text-[12px] text-[#CBD5E1]">
            {isRu ? 'ПРЕДМЕТЫ:' : 'ITEMS:'}{' '}
            <strong className="text-[#FFE800]">
              {progress.unlockedCount}/{progress.totalCount}
            </strong>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0B0E11] border border-[#263140] font-mono tabular-nums text-[12px] text-[#FFE800]">
            <MedalIcon className="w-3.5 h-3.5" />
            {progress.medalsSpent} / {progress.totalMedals}
          </div>

          {warbond.id !== 'helldivers-mobilize' && (
            <button
              type="button"
              disabled={isSandboxActive}
              onClick={() => toggleWarbondOwned(warbond.id, warbond.costSc)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-[12px] font-medium hd2-transition ${
                warbondOwned
                  ? 'bg-[#22C55E]/15 border-[#22C55E]/70 text-[#86EFAC]'
                  : 'bg-[#0B0E11] border-[#374659] text-[#CBD5E1] hover:border-[#FFE800]'
              }`}
            >
              <Check className={`w-3.5 h-3.5 ${warbondOwned ? 'opacity-100' : 'opacity-30'}`} />
              {warbondOwned ? 'Варбонд куплен' : `Купить (${warbond.costSc} SC)`}
            </button>
          )}
        </div>
      </div>

      {/* Action bar: Batch actions + Hide cosmetics toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1E2733]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isSandboxActive}
            onClick={() => setWarbondItemsBatch(warbond.id, pageItemIds, true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#1B222C] border border-[#374659] hover:border-[#22C55E] text-[12px] font-medium text-[#E6EDF3] disabled:opacity-45 hd2-transition"
          >
            <CheckSquare className="w-3.5 h-3.5 text-[#22C55E]" />
            Выбрать всю страницу
          </button>
          <button
            type="button"
            disabled={isSandboxActive}
            onClick={() => setWarbondItemsBatch(warbond.id, pageItemIds, false)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0B0E11] border border-[#263140] hover:border-[#EF4444]/70 text-[12px] font-medium text-[#CBD5E1] disabled:opacity-45 hd2-transition"
          >
            <Square className="w-3.5 h-3.5 text-[#94A3B8]" />
            Снять страницу
          </button>
          <button
            type="button"
            disabled={isSandboxActive}
            onClick={() => setWarbondItemsBatch(warbond.id, allWarbondItemIds, true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#FFE800]/10 border border-[#FFE800]/60 hover:bg-[#FFE800]/20 text-[12px] font-semibold text-[#FFE800] disabled:opacity-45 hd2-transition"
          >
            <Check className="w-3.5 h-3.5" />
            Отметить весь Варбонд
          </button>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={hideCosmetics}
          onClick={toggleHideCosmetics}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-[12px] font-medium hd2-transition ${
            hideCosmetics
              ? 'bg-[#FFE800]/15 border-[#FFE800]/70 text-[#FFE800]'
              : 'bg-[#0B0E11] border-[#263140] text-[#CBD5E1] hover:border-[#475569]'
          }`}
          title="Визуально скрывает шлемы, плащи, карточки, эмоции, титулы и раскраски. Подсчёт медалей не ломается."
        >
          {hideCosmetics ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          Скрыть косметику
        </button>
      </div>

      {/* Main layout: Left vertical page rail + Right bento grid */}
      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4 items-start">
        {/* Left page rail */}
        <aside className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0">
          {warbond.pages.map((page) => {
            const isSelected = page.pageNumber === activePage.pageNumber;
            const pUnlocked =
              warbondOwned && isWarbondPageUnlocked(page, progress.medalsSpent);
            const pDeficit = getPageUnlockDeficit(page, progress.medalsSpent);
            const pDone = page.items.filter((i) => isItemUnlocked(i.id)).length;
            const pTotal = page.items.length;

            return (
              <button
                key={page.pageNumber}
                type="button"
                onClick={() => setSelectedPageNum(page.pageNumber)}
                className={`relative text-left px-3 py-2 border hd2-transition shrink-0 md:shrink min-w-[132px] md:min-w-0 flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#1B222C] border-[#FFE800] hd2-focus-active'
                    : 'bg-[#0B0E11] border-[#263140] hover:border-[#475569]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-0 bottom-0 w-1"
                  style={{
                    backgroundColor:
                      pDone === pTotal && pTotal > 0
                        ? '#22C55E'
                        : pUnlocked
                          ? '#FFE800'
                          : '#334155',
                  }}
                />
                <div className="pl-1 min-w-0">
                  <div
                    className={`font-display font-bold text-[13px] ${
                      isSelected ? 'text-[#FFE800]' : 'text-[#E6EDF3]'
                    }`}
                  >
                    СТР. {page.pageNumber}
                  </div>
                  <div className="text-[10px] font-mono text-[#94A3B8] truncate tabular-nums">
                    {!warbondOwned
                      ? 'Нужен БП'
                      : pUnlocked
                        ? 'Открыта'
                        : `Ещё ${pDeficit} мед.`}
                  </div>
                </div>
                <span className="font-mono tabular-nums text-[11px] text-[#CBD5E1] shrink-0">
                  {pDone}/{pTotal}
                </span>
              </button>
            );
          })}

          <div className="hidden md:block mt-2 p-2.5 bg-[#0B0E11] border border-[#263140] text-[11px] text-[#94A3B8] space-y-1">
            <div className="flex justify-between font-mono tabular-nums">
              <span>Потрачено:</span>
              <span className="text-[#FFE800]">{progress.medalsSpent}</span>
            </div>
            <div className="flex justify-between font-mono tabular-nums">
              <span>Порог стр. {activePage.pageNumber}:</span>
              <span className="text-[#E6EDF3]">{activePage.medalsToUnlock}</span>
            </div>
            <div className="flex justify-between font-mono tabular-nums">
              <span>Всего в БП:</span>
              <span className="text-[#CBD5E1]">{progress.totalMedals}</span>
            </div>
          </div>
        </aside>

        {/* Right page content */}
        <div className="space-y-3">
          {/* Page status bar */}
          <div className="bg-[#0B0E11] border border-[#263140] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-display font-bold text-[15px] tracking-wider text-[#E6EDF3]">
              {!pageUnlocked && <Lock className="w-4 h-4 text-[#FFE800]" />}
              {isRu ? `СТРАНИЦА ${activePage.pageNumber}` : `PAGE ${activePage.pageNumber}`}
            </div>
            <div className="text-[12px] font-mono tabular-nums">
              {!warbondOwned ? (
                <span className="text-[#F59E0B]">Требуется Варбонд ({warbond.costSc} SC)</span>
              ) : pageUnlocked ? (
                <span className="text-[#86EFAC]">
                  Страница открыта (порог {activePage.medalsToUnlock} мед. выполнен)
                </span>
              ) : (
                <span className="text-[#FCD34D]">
                  Потратьте ещё {pageDeficit} мед. в этом Варбонде для открытия
                </span>
              )}
            </div>
          </div>

          {/* Bento grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {visibleItems.map((item) => {
              const owned = isItemUnlocked(item.id);
              const canBuy =
                pageUnlocked && activeProfile.resources.medals >= item.medalCost;
              const status = owned ? 'owned' : canBuy ? 'available' : 'locked';
              const colSpanClass =
                item.gridSpan?.colSpan === 2 ? 'sm:col-span-2' : '';

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isSandboxActive}
                  onClick={() => toggleWarbondItemUnlock(item.id, item.medalCost)}
                  className={`relative text-left bg-[#1B222C] border p-3.5 min-h-[118px] flex flex-col justify-between gap-3 hd2-transition overflow-hidden ${colSpanClass} ${
                    owned
                      ? 'border-[#22C55E]/55 hover:border-[#22C55E]'
                      : status === 'available'
                        ? 'border-[#374659] hover:border-[#FFE800]'
                        : 'border-[#263140] opacity-85 hover:border-[#475569]'
                  } ${isSandboxActive ? 'cursor-default' : ''}`}
                >
                  <div className="absolute top-0 right-0">
                    <StatusDogEar status={status} />
                  </div>

                  <div className="flex items-start gap-3 pr-9">
                    <div className="w-12 h-10 shrink-0 bg-[#0B0E11]/70 border border-[#263140] flex items-center justify-center">
                      <GameAsset
                        id={item.id}
                        className="w-10 h-8 object-contain"
                        fallbackSvg={renderItemIcon(item)}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <BilingualLabel
                        nameEn={item.nameEn}
                        nameRu={item.nameRu}
                        primaryClassName="font-display font-bold text-[14px] text-[#E6EDF3] leading-snug"
                        secondaryClassName="text-[11px] text-[#94A3B8] leading-snug"
                      />
                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        <span className="text-[10px] font-mono text-[#94A3B8]">
                          {ITEM_TYPE_LABEL_RU[item.type]}
                        </span>
                        {item.armorClass && (
                          <span className="px-1 py-0 bg-[#0B0E11] border border-[#263140] text-[10px] font-mono text-[#CBD5E1] uppercase">
                            {isRu ? ARMOR_CLASS_RU[item.armorClass] : item.armorClass}
                          </span>
                        )}
                        {item.type === 'stratagem' && (
                          <span className="px-1 py-0 bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-[10px] font-mono text-[#7DD3FC]">
                            {isRu ? 'Синхр. со Стратагемами' : 'Синхр. Stratagems'}
                          </span>
                        )}
                        {item.type === 'super_credits' && item.superCreditsAmount && (
                          <span className="px-1 py-0 bg-[#60D5FA]/15 border border-[#60D5FA]/40 text-[10px] font-mono text-[#60D5FA]">
                            +{item.superCreditsAmount} SC
                          </span>
                        )}
                      </div>
                      {item.armorPassive && (
                        <div className="text-[11px] text-[#CBD5E1] line-clamp-1 pt-0.5">
                          <span className="text-[#FFE800]">{item.armorPassive.nameRu}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#94A3B8] truncate">
                      {item.notesRu ?? (item.isCosmetic ? 'Косметический предмет' : '')}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#0B0E11] border border-[#374659] font-mono tabular-nums text-[12px] font-bold text-[#FFE800] shrink-0">
                      <MedalIcon className="w-3.5 h-3.5" />
                      {item.medalCost}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {hideCosmetics && hiddenCosmeticCount > 0 && (
            <div className="text-[11px] text-[#94A3B8] font-mono px-1">
              Скрыто косметических предметов на странице: {hiddenCosmeticCount} (они по-прежнему учитываются в расчёте медалей)
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
