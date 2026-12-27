import { Sparkles } from 'lucide-react';
import { ShipModulesView } from '@/components/armory/ShipModulesView';
import { StratagemsView } from '@/components/armory/StratagemsView';
import { WarbondDetailView } from '@/components/armory/WarbondDetailView';
import { WarbondsView } from '@/components/armory/WarbondsView';
import { ARMORY_SUB_TABS, SHIP_DEPARTMENTS } from '@/data/constants';
import { SHIP_MODULES } from '@/data/shipModules';
import { STRATAGEMS } from '@/data/stratagems';
import { ALL_WARBOND_ITEMS, WARBOND_BY_ID } from '@/data/warbonds';
import { useProfiles } from '@/store/ProfileContext';

export function ArmoryShell() {
  const {
    state,
    isSandboxActive,
    setArmorySubTab,
    selectedWarbondId,
    setSelectedWarbondId,
    isItemUnlocked,
    isStratagemUnlocked,
    getShipModuleTier,
  } = useProfiles();

  const { armorySubTab, deductCurrencyOnPurchase } = state.settings;

  const selectedWarbond = selectedWarbondId
    ? WARBOND_BY_ID[selectedWarbondId] ?? null
    : null;

  const unlockedItemsCount = ALL_WARBOND_ITEMS.filter((i) => isItemUnlocked(i.id)).length;
  const unlockedStratagemsCount = STRATAGEMS.filter((s) => isStratagemUnlocked(s.id)).length;
  const unlockedModulesCount = SHIP_DEPARTMENTS.reduce(
    (sum, dept) => sum + getShipModuleTier(dept),
    0
  );

  return (
    <section className="max-w-[1600px] mx-auto px-3 sm:px-4 py-4 space-y-4">
      {/* Authentic HD2 Terminal Sub-tab Header (no Z / C badges) */}
      <div className="bg-[#13181E] border border-[#263140] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 max-w-full overflow-x-auto">
          <div
            role="tablist"
            aria-label="Подвкладки инвентаря"
            className="flex items-center gap-1 min-w-0"
          >
            {ARMORY_SUB_TABS.map((sub) => {
              const active = sub.id === armorySubTab;
              return (
                <button
                  key={sub.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setArmorySubTab(sub.id);
                    setSelectedWarbondId(null);
                  }}
                  className={`px-2.5 sm:px-3 py-1 font-display text-[13px] sm:text-[15px] font-bold tracking-wider whitespace-nowrap shrink-0 hd2-transition border-b-2 ${
                    active
                      ? 'text-[#FFE800] border-[#FFE800]'
                      : 'text-[#94A3B8] border-transparent hover:text-[#E6EDF3]'
                  }`}
                >
                  {state.settings.languageMode === 'ru' ? sub.labelRu : sub.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-[#94A3B8]">
          <span>
            БП: <strong className="text-[#E6EDF3]">{unlockedItemsCount}/{ALL_WARBOND_ITEMS.length}</strong>
          </span>
          <span>
            Стратагемы: <strong className="text-[#E6EDF3]">{unlockedStratagemsCount}/{STRATAGEMS.length}</strong>
          </span>
          <span>
            Модули: <strong className="text-[#E6EDF3]">{unlockedModulesCount}/{SHIP_MODULES.length}</strong>
          </span>
          {deductCurrencyOnPurchase && !isSandboxActive && (
            <span className="px-1.5 py-0.5 bg-[#FFE800]/15 border border-[#FFE800]/60 text-[#FFE800]">
              Списание ВКЛ
            </span>
          )}
        </div>
      </div>

      {/* Sandbox 100% notice */}
      {isSandboxActive && (
        <div className="border-l-4 border-[#FFE800] bg-[#1D1B10] px-4 py-2 flex items-center gap-2.5 text-[12px] text-[#FFE800]">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            Режим <strong>Песочница 100%</strong> — вся база предметов, стратагем и модулей T5 открыта автоматически (только просмотр). Чтобы редактировать, переключитесь на свой профиль или продублируйте Песочницу.
          </span>
        </div>
      )}

      {/* Sub-tab 1: WARBONDS */}
      {armorySubTab === 'warbonds' &&
        (selectedWarbond ? (
          <WarbondDetailView
            key={selectedWarbond.id}
            warbond={selectedWarbond}
            onBack={() => setSelectedWarbondId(null)}
          />
        ) : (
          <WarbondsView onSelectWarbond={setSelectedWarbondId} />
        ))}

      {/* Sub-tab 2: STRATAGEMS */}
      {armorySubTab === 'stratagems' && <StratagemsView />}

      {/* Sub-tab 3: SHIP MODULES */}
      {armorySubTab === 'ship-modules' && <ShipModulesView />}
    </section>
  );
}
