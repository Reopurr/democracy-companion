import { useEffect, useRef, useState } from 'react';
import { HelpCircle, Info, ScanText, Settings } from 'lucide-react';
import { ProfileMenu } from '@/components/hud/ProfileMenu';
import { ResourceCounter } from '@/components/hud/ResourceCounter';
import { SuperEarthIcon } from '@/components/icons';
import { RESOURCE_ORDER } from '@/data/constants';
import { getVisibleTabs } from '@/engine/secretGate';
import { useProfiles } from '@/store/ProfileContext';
import type { LanguageMode } from '@/types';

interface TopHudBarProps {
  onOpenHudOcr: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
}

const LANG_OPTIONS: Array<{ id: LanguageMode; label: string }> = [
  { id: 'en-ru', label: 'EN+RU' },
  { id: 'en', label: 'EN' },
  { id: 'ru', label: 'RU' },
];

export function TopHudBar({
  onOpenHudOcr,
  onOpenSettings,
  onOpenHelp,
}: TopHudBarProps) {
  const {
    state,
    activeProfile,
    isSniperUnlocked,
    setActiveTab,
    setLanguageMode,
    updateResource,
    toggleDeductCurrency,
  } = useProfiles();

  const visibleTabs = getVisibleTabs(isSniperUnlocked);
  const { activeTab, languageMode, deductCurrencyOnPurchase } = state.settings;
  const [infoHovered, setInfoHovered] = useState(false);
  const [infoPinned, setInfoPinned] = useState(false);
  const infoRef = useRef<HTMLDivElement | null>(null);

  const infoVisible = infoHovered || infoPinned;

  useEffect(() => {
    if (!infoPinned) return;
    const onOutsideClick = (event: MouseEvent) => {
      if (infoRef.current && !infoRef.current.contains(event.target as Node)) {
        setInfoPinned(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setInfoPinned(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [infoPinned]);

  return (
    <header className="sticky top-0 z-40 bg-[#0D1116]/95 backdrop-blur-sm border-b border-[#263140]">
      {/* Band 1: Brand, Tabs, Profile, Language, Settings */}
      <div className="max-w-[1600px] mx-auto px-3 sm:px-4 min-h-[48px] py-1.5 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 border-b border-[#1E2733]">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 min-w-0 max-w-full">
          <div className="flex items-center gap-2 shrink-0">
            <SuperEarthIcon className="w-6 h-6" />
            <div className="flex flex-col leading-none">
              <span className="font-display font-bold text-[14px] sm:text-[15px] tracking-[0.05em] text-[#FFE800] whitespace-nowrap">
                SUPER DESTROYER
              </span>
              <span className="text-[10px] font-mono tracking-wider text-[#94A3B8] whitespace-nowrap">
                TACTICAL COMPANION
              </span>
            </div>
          </div>

          <nav
            aria-label="Основные разделы"
            className="flex items-center border border-[#263140] bg-[#0B0E11] max-w-full overflow-x-auto"
          >
            {visibleTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-[12px] sm:text-[13px] font-display font-bold tracking-wide whitespace-nowrap shrink-0 hd2-transition border-r last:border-r-0 border-[#263140] ${
                    isActive
                      ? 'bg-[#FFE800] text-[#0B0E11]'
                      : 'text-[#CBD5E1] hover:bg-[#1B222C] hover:text-[#FFE800]'
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-4 h-4 text-[10px] ${
                      isActive
                        ? 'bg-[#0B0E11] text-[#FFE800] font-mono font-bold rounded-[2px]'
                        : 'hd2-keycap'
                    }`}
                  >
                    {tab.hotkey}
                  </span>
                  <span>{languageMode === 'ru' ? tab.labelRu : tab.labelEn}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 max-w-full flex-wrap sm:flex-nowrap shrink-0">
          <ProfileMenu />

          <div
            role="radiogroup"
            aria-label="Язык названий"
            className="inline-flex border border-[#263140] bg-[#0B0E11]"
          >
            {LANG_OPTIONS.map((opt) => {
              const active = languageMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setLanguageMode(opt.id)}
                  className={`px-2 py-1 text-[11px] font-mono font-bold hd2-transition ${
                    active
                      ? 'bg-[#1B222C] text-[#FFE800]'
                      : 'text-[#94A3B8] hover:text-[#E6EDF3]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenHelp}
            title="Как пользоваться (памятка)"
            aria-label="Открыть памятку"
            className="p-1.5 bg-[#13181E] border border-[#263140] text-[#CBD5E1] hover:border-[#FFE800] hover:text-[#FFE800] hd2-transition"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Настройки и Export/Import JSON"
            aria-label="Открыть настройки"
            className="p-1.5 bg-[#13181E] border border-[#263140] text-[#CBD5E1] hover:border-[#FFE800] hover:text-[#FFE800] hd2-transition"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Band 2: Resource counters, OCR modal trigger, Currency deduction toggle */}
      <div className="max-w-[1600px] mx-auto px-3 sm:px-4 py-1.5 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap xl:flex-nowrap">
          {RESOURCE_ORDER.map((key) => (
            <ResourceCounter
              key={key}
              resourceKey={key}
              value={activeProfile.resources[key]}
              onChange={(val) => updateResource(key, val)}
            />
          ))}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenHudOcr}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#13181E] border border-[#374659] hover:border-[#FFE800] text-[12px] font-semibold text-[#E6EDF3] hd2-transition whitespace-nowrap"
          >
            <ScanText className="w-3.5 h-3.5 text-[#FFE800]" />
            Вставить HUD (OCR)
          </button>

          <div className="inline-flex items-center gap-1.5">
            <label className="inline-flex items-center gap-2 select-none cursor-pointer">
              <button
                type="button"
                role="switch"
                aria-checked={deductCurrencyOnPurchase}
                onClick={toggleDeductCurrency}
                className={`relative w-9 h-5 rounded-full border hd2-transition shrink-0 ${
                  deductCurrencyOnPurchase
                    ? 'bg-[#FFE800] border-[#FFE800]'
                    : 'bg-[#0B0E11] border-[#374659]'
                }`}
              >
                <span
                  className={`block w-3.5 h-3.5 rounded-full hd2-transition ${
                    deductCurrencyOnPurchase
                      ? 'translate-x-4.5 bg-[#0B0E11]'
                      : 'translate-x-0.5 bg-[#94A3B8]'
                  }`}
                />
              </button>
              <span className="text-[12px] text-[#CBD5E1] whitespace-nowrap">
                Списывать валюту
              </span>
            </label>

            <div
              ref={infoRef}
              className="relative inline-flex items-center"
              onMouseEnter={() => setInfoHovered(true)}
              onMouseLeave={() => setInfoHovered(false)}
            >
              <button
                type="button"
                onClick={() => setInfoPinned((v) => !v)}
                aria-label="Пояснение к режиму списания валюты"
                aria-expanded={infoVisible}
                className={`w-5 h-5 rounded-full border inline-flex items-center justify-center hd2-transition ${
                  infoVisible
                    ? 'border-[#FFE800] bg-[#1B222C] text-[#FFE800]'
                    : 'border-[#374659] bg-[#13181E] text-[#94A3B8] hover:border-[#FFE800] hover:text-[#FFE800]'
                }`}
              >
                <Info className="w-3 h-3" />
              </button>

              {infoVisible && (
                <div
                  role="tooltip"
                  className="absolute right-0 top-full mt-2 w-72 sm:w-80 z-50 bg-[#13181E] border border-[#FFE800]/70 chamfer-tr shadow-2xl p-3 text-[12px] leading-relaxed text-[#CBD5E1] space-y-1.5"
                >
                  <p>
                    <strong className="text-[#E6EDF3]">Выкл</strong> — удобно при первичной настройке, чтобы просто отметить уже купленное без изменения баланса.
                  </p>
                  <p>
                    <strong className="text-[#FFE800]">Вкл</strong> — покупка нового предмета/стратагемы/модуля сама вычитает его цену из баланса, а снятие галочки возвращает обратно.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
