import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  ClipboardPaste,
  FileText,
  Plus,
  RotateCcw,
  ScanText,
  Sparkles,
  X,
} from 'lucide-react';
import {
  RESOURCE_LIMITS,
  SAMPLE_HUD_OCR_TEXT,
  SAMPLE_PAYOUT_OCR_TEXT,
  clampResourceValue,
  formatResourceValue,
} from '@/data/constants';
import {
  detectOcrMode,
  parseHudOcr,
  parseSquadPayoutOcr,
  type OcrMode,
} from '@/engine/hudOcrParser';
import { useProfiles } from '@/store/ProfileContext';
import type { ResourceBalances, ResourceKey, SpendableResourceKey } from '@/types';

interface HudOcrModalProps {
  open: boolean;
  onClose: () => void;
}

type ModalTab = 'ocr' | 'manual';

const LOOT_FIELDS: Array<{
  key: SpendableResourceKey;
  shortLabel: string;
  accentClass: string;
}> = [
  { key: 'requisition', shortLabel: 'R', accentClass: 'text-[#FDE047]' },
  { key: 'medals', shortLabel: 'Мед', accentClass: 'text-[#FCD34D]' },
  { key: 'superCredits', shortLabel: 'SC', accentClass: 'text-[#7DD3FC]' },
  { key: 'commonSamples', shortLabel: 'Зел', accentClass: 'text-[#86EFAC]' },
  { key: 'rareSamples', shortLabel: 'Орн', accentClass: 'text-[#FDBA74]' },
  { key: 'superSamples', shortLabel: 'Роз', accentClass: 'text-[#F0ABFC]' },
];

const QUICK_CHIPS: Array<{
  label: string;
  key: SpendableResourceKey;
  amount: number;
  className: string;
}> = [
  {
    label: '+15 Мед',
    key: 'medals',
    amount: 15,
    className:
      'border-[#F59E0B]/50 text-[#FCD34D] hover:bg-[#F59E0B]/15 hover:border-[#F59E0B]',
  },
  {
    label: '+45 Мед',
    key: 'medals',
    amount: 45,
    className:
      'border-[#F59E0B]/50 text-[#FCD34D] hover:bg-[#F59E0B]/15 hover:border-[#F59E0B]',
  },
  {
    label: '+55 Мед',
    key: 'medals',
    amount: 55,
    className:
      'border-[#F59E0B]/50 text-[#FCD34D] hover:bg-[#F59E0B]/15 hover:border-[#F59E0B]',
  },
  {
    label: '+10 SC',
    key: 'superCredits',
    amount: 10,
    className:
      'border-[#38BDF8]/50 text-[#7DD3FC] hover:bg-[#38BDF8]/15 hover:border-[#38BDF8]',
  },
];

function emptyDeltas(): Record<SpendableResourceKey, number> {
  return {
    requisition: 0,
    medals: 0,
    superCredits: 0,
    commonSamples: 0,
    rareSamples: 0,
    superSamples: 0,
  };
}

function parseNonNegInt(raw: string): number {
  const cleaned = raw.replace(/[^0-9]/g, '');
  if (!cleaned) return 0;
  const num = Number.parseInt(cleaned, 10);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export function HudOcrModal({ open, onClose }: HudOcrModalProps) {
  const { activeProfile, applyResourcePatch } = useProfiles();
  const [activeTab, setActiveTab] = useState<ModalTab>('ocr');

  // OCR state
  const [rawText, setRawText] = useState('');
  const [ocrMode, setOcrMode] = useState<OcrMode>('hud');
  const [editableValues, setEditableValues] = useState<Partial<ResourceBalances>>({});
  const [payoutDeltas, setPayoutDeltas] =
    useState<Record<SpendableResourceKey, number>>(emptyDeltas);
  const [payoutXp, setPayoutXp] = useState<number | undefined>(undefined);
  const [payoutLevelUp, setPayoutLevelUp] = useState(false);
  const [samplesAmbiguous, setSamplesAmbiguous] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [clipboardError, setClipboardError] = useState<string | null>(null);

  // Manual loot state
  const [manualDeltas, setManualDeltas] =
    useState<Record<SpendableResourceKey, number>>(emptyDeltas);
  const firstManualInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setClipboardError(null);
  }, [open]);

  useEffect(() => {
    if (open && activeTab === 'manual') {
      const id = window.setTimeout(() => {
        firstManualInputRef.current?.focus();
      }, 0);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [open, activeTab]);

  const resetOcrState = () => {
    setRawText('');
    setOcrMode('hud');
    setEditableValues({});
    setPayoutDeltas(emptyDeltas());
    setPayoutXp(undefined);
    setPayoutLevelUp(false);
    setSamplesAmbiguous(false);
    setWarnings([]);
    setClipboardError(null);
  };

  const resetManualState = () => {
    setManualDeltas(emptyDeltas());
  };

  const runParse = (text: string) => {
    setRawText(text);
    setClipboardError(null);
    const mode = detectOcrMode(text);
    setOcrMode(mode);

    if (mode === 'payout') {
      const result = parseSquadPayoutOcr(text);
      const nextDeltas = emptyDeltas();
      for (const { key } of LOOT_FIELDS) {
        const v = result.deltas[key];
        if (typeof v === 'number' && v > 0) {
          nextDeltas[key] = v;
        }
      }
      setPayoutDeltas(nextDeltas);
      setPayoutXp(result.xp);
      setSamplesAmbiguous(result.samplesAmbiguous);
      setEditableValues({});
      setWarnings(result.warnings);
    } else {
      const result = parseHudOcr(text);
      setEditableValues(result.values);
      setPayoutDeltas(emptyDeltas());
      setPayoutXp(undefined);
      setPayoutLevelUp(false);
      setSamplesAmbiguous(false);
      setWarnings(result.warnings);
    }
  };

  const handlePasteFromClipboard = async () => {
    setClipboardError(null);
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setClipboardError('Буфер обмена пуст.');
        return;
      }
      runParse(text);
    } catch {
      setClipboardError('Браузер заблокировал чтение буфера. Вставьте текст через Ctrl+V.');
    }
  };

  const handleShiftRareToSuper = () => {
    setPayoutDeltas((prev) => {
      if (prev.rareSamples <= 0) return prev;
      return {
        ...prev,
        superSamples: prev.superSamples + prev.rareSamples,
        rareSamples: 0,
      };
    });
    setSamplesAmbiguous(false);
  };

  const buildSumPatch = (
    deltas: Record<SpendableResourceKey, number>,
    levelUp: boolean
  ): Partial<ResourceBalances> => {
    const patch: Partial<ResourceBalances> = {};
    for (const { key } of LOOT_FIELDS) {
      const d = deltas[key];
      if (d > 0) {
        patch[key] = clampResourceValue(key, activeProfile.resources[key] + d);
      }
    }
    if (levelUp) {
      patch.level = clampResourceValue('level', activeProfile.resources.level + 1);
    }
    return patch;
  };

  const handleApplyHud = () => {
    applyResourcePatch(editableValues);
    resetOcrState();
    onClose();
  };

  const handleApplyPayout = () => {
    const patch = buildSumPatch(payoutDeltas, payoutLevelUp);
    if (Object.keys(patch).length === 0) return;
    applyResourcePatch(patch);
    resetOcrState();
    onClose();
  };

  const handleApplyManual = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const patch = buildSumPatch(manualDeltas, false);
    if (Object.keys(patch).length === 0) return;
    applyResourcePatch(patch);
    resetManualState();
    onClose();
  };

  if (!open) return null;

  const matchedHudKeys = Object.keys(editableValues) as ResourceKey[];
  const activePayoutKeys = LOOT_FIELDS.map((f) => f.key).filter(
    (k) => payoutDeltas[k] > 0
  );
  const payoutActionCount = activePayoutKeys.length + (payoutLevelUp ? 1 : 0);

  const activeManualKeys = LOOT_FIELDS.map((f) => f.key).filter(
    (k) => manualDeltas[k] > 0
  );

  const renderDeltaPreview = (
    deltas: Record<SpendableResourceKey, number>,
    includeLevelUp: boolean
  ) => {
    const rows: Array<{ key: ResourceKey; delta: number }> = [];
    if (includeLevelUp) {
      rows.push({ key: 'level', delta: 1 });
    }
    for (const { key } of LOOT_FIELDS) {
      if (deltas[key] > 0) {
        rows.push({ key, delta: deltas[key] });
      }
    }
    if (rows.length === 0) return null;

    return (
      <div className="border border-[#263140] overflow-hidden">
        <div className="grid grid-cols-[1fr_100px_130px] px-3 py-1.5 bg-[#0F141A] text-[11px] font-semibold text-[#94A3B8]">
          <span>Ресурс</span>
          <span className="text-right">Было</span>
          <span className="text-right">Станет</span>
        </div>
        <div className="divide-y divide-[#1E2733]">
          {rows.map(({ key, delta }) => {
            const meta = RESOURCE_LIMITS[key];
            const currentVal = activeProfile.resources[key];
            const rawNext = currentVal + delta;
            const nextVal = clampResourceValue(key, rawNext);
            const capped = nextVal < rawNext;
            const suspiciousSuper = key === 'superSamples' && delta > 12;
            return (
              <div
                key={key}
                className={`grid grid-cols-[1fr_100px_130px] items-center px-3 py-1.5 text-[12px] ${
                  suspiciousSuper ? 'bg-[#1D170E]' : ''
                }`}
              >
                <span className={suspiciousSuper ? 'text-[#FCD34D]' : 'text-[#E6EDF3]'}>
                  {meta.labelRu}{' '}
                  <span
                    className={`font-mono text-[11px] ${
                      suspiciousSuper ? 'text-[#F59E0B] font-bold' : 'text-[#22C55E]'
                    }`}
                  >
                    +{formatResourceValue(key, delta)}
                  </span>
                </span>
                <span className="text-right font-mono tabular-nums text-[#94A3B8]">
                  {formatResourceValue(key, currentVal)}
                </span>
                <span className="text-right font-mono tabular-nums font-bold text-[#FFE800]">
                  {formatResourceValue(key, nextVal)}
                  {capped && (
                    <span className="ml-1 text-[10px] font-normal text-[#F59E0B]">
                      (кап)
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hud-ocr-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#13181E] border border-[#374659] chamfer-tr shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#263140] bg-[#0F141A] shrink-0">
          <h2
            id="hud-ocr-title"
            className="font-display text-[18px] font-bold tracking-wide text-[#FFE800]"
          >
            Ресурсы / OCR
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="p-1 text-[#94A3B8] hover:text-[#E6EDF3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#263140] bg-[#0B0E11] shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('ocr')}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-display font-bold tracking-wide border-b-2 hd2-transition ${
              activeTab === 'ocr'
                ? 'border-[#FFE800] text-[#FFE800] bg-[#13181E]'
                : 'border-transparent text-[#94A3B8] hover:text-[#E6EDF3]'
            }`}
          >
            <ScanText className="w-4 h-4" />
            OCR (HUD / Итог миссии)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-display font-bold tracking-wide border-b-2 hd2-transition ${
              activeTab === 'manual'
                ? 'border-[#22C55E] text-[#86EFAC] bg-[#13181E]'
                : 'border-transparent text-[#94A3B8] hover:text-[#E6EDF3]'
            }`}
          >
            <Plus className="w-4 h-4" />
            + Лут вручную
          </button>
        </div>

        {/* Tab: OCR */}
        {activeTab === 'ocr' && (
          <>
            <div className="p-5 space-y-4">
              <p className="text-[13px] text-[#CBD5E1] leading-relaxed">
                Вставьте текст правого верхнего угла HUD (<strong>перезапись</strong> баланса) или экран{' '}
                <code className="font-mono text-[#86EFAC]">SQUAD PAYOUT</code> (
                <strong>+ прибавление</strong> к балансу) для профиля{' '}
                <strong className="text-[#E6EDF3]">{activeProfile.name}</strong>. Режим определяется автоматически.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePasteFromClipboard}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B222C] border border-[#374659] hover:border-[#FFE800] text-[13px] font-medium text-[#E6EDF3] hd2-transition"
                >
                  <ClipboardPaste className="w-4 h-4 text-[#FFE800]" />
                  Вставить из буфера
                </button>
                <button
                  type="button"
                  onClick={() => runParse(SAMPLE_HUD_OCR_TEXT)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B222C] border border-[#374659] hover:border-[#38BDF8] text-[13px] font-medium text-[#CBD5E1] hd2-transition"
                >
                  <FileText className="w-4 h-4 text-[#38BDF8]" />
                  Пример HUD
                </button>
                <button
                  type="button"
                  onClick={() => runParse(SAMPLE_PAYOUT_OCR_TEXT)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B222C] border border-[#374659] hover:border-[#22C55E] text-[13px] font-medium text-[#CBD5E1] hd2-transition"
                >
                  <Sparkles className="w-4 h-4 text-[#22C55E]" />
                  Пример SQUAD PAYOUT
                </button>
              </div>

              {clipboardError && (
                <p className="text-[12px] text-[#F59E0B]">{clipboardError}</p>
              )}

              <textarea
                rows={8}
                value={rawText}
                onChange={(e) => runParse(e.target.value)}
                placeholder={SAMPLE_HUD_OCR_TEXT}
                className="w-full bg-[#0B0E11] border border-[#263140] focus:border-[#FFE800] px-3 py-2.5 font-mono text-[13px] text-[#E6EDF3] outline-none resize-y"
              />

              {warnings.length > 0 && (
                <div className="space-y-1 border-l-2 border-[#F59E0B] pl-3 py-1.5 bg-[#1D180F]">
                  {warnings.map((w, i) => (
                    <p key={i} className="text-[12px] text-[#FCD34D]">
                      {w}
                    </p>
                  ))}
                </div>
              )}

              {/* HUD overwrite mode */}
              {ocrMode === 'hud' && matchedHudKeys.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span className="px-2 py-0.5 bg-[#38BDF8]/15 border border-[#38BDF8]/50 text-[#7DD3FC] font-bold">
                      Перезапись баланса (HUD)
                    </span>
                  </div>
                  <div className="border border-[#263140] overflow-hidden">
                    <div className="grid grid-cols-[1fr_110px_130px] px-3 py-2 bg-[#0F141A] text-[12px] font-semibold text-[#94A3B8]">
                      <span>Ресурс</span>
                      <span className="text-right">Было</span>
                      <span className="text-right">Станет</span>
                    </div>
                    <div className="divide-y divide-[#1E2733]">
                      {matchedHudKeys.map((key) => {
                        const meta = RESOURCE_LIMITS[key];
                        const nextVal = editableValues[key] ?? activeProfile.resources[key];
                        return (
                          <div
                            key={key}
                            className="grid grid-cols-[1fr_110px_130px] items-center px-3 py-2 text-[13px]"
                          >
                            <span className="text-[#E6EDF3]">{meta.labelRu}</span>
                            <span className="text-right font-mono tabular-nums text-[#94A3B8]">
                              {formatResourceValue(key, activeProfile.resources[key])}
                            </span>
                            <div className="flex justify-end">
                              <input
                                type="number"
                                min={meta.min}
                                max={meta.max}
                                value={nextVal}
                                onChange={(e) => {
                                  const num = Number.parseInt(e.target.value, 10);
                                  setEditableValues((prev) => ({
                                    ...prev,
                                    [key]: clampResourceValue(
                                      key,
                                      Number.isFinite(num) ? num : meta.min
                                    ),
                                  }));
                                }}
                                className="w-24 text-right bg-[#0B0E11] border border-[#374659] focus:border-[#FFE800] px-2 py-0.5 font-mono tabular-nums text-[13px] font-bold text-[#FFE800] outline-none"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* SQUAD PAYOUT additive mode */}
              {ocrMode === 'payout' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 bg-[#22C55E]/15 border border-[#22C55E]/60 text-[#86EFAC] text-[11px] font-mono font-bold">
                        + Прибавить к балансу (SQUAD PAYOUT)
                      </span>
                      {payoutXp !== undefined && (
                        <span className="px-2 py-0.5 bg-[#38BDF8]/15 border border-[#38BDF8]/50 text-[#7DD3FC] text-[11px] font-mono font-bold">
                          +{payoutXp.toLocaleString('ru-RU')} XP
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPayoutLevelUp((v) => !v)}
                      className={`px-2.5 py-1 border text-[11px] font-mono font-bold hd2-transition ${
                        payoutLevelUp
                          ? 'bg-[#FFE800] border-[#FFE800] text-[#0B0E11]'
                          : 'bg-[#0B0E11] border-[#374659] text-[#CBD5E1] hover:border-[#FFE800]'
                      }`}
                    >
                      +1 Ур.
                    </button>
                  </div>

                  {samplesAmbiguous && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-[#F59E0B] bg-[#1D170E] px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-[#FCD34D]">
                        <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />
                        OCR не видит цвет иконок — проверь редкость
                      </span>
                      <button
                        type="button"
                        disabled={payoutDeltas.rareSamples <= 0}
                        onClick={handleShiftRareToSuper}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B0E11] border border-[#F59E0B] hover:bg-[#F59E0B]/20 text-[11px] font-mono font-bold text-[#FCD34D] disabled:opacity-40 hd2-transition"
                      >
                        <ArrowRightLeft className="w-3 h-3" />
                        Орн → Роз
                      </button>
                    </div>
                  )}

                  {payoutDeltas.superSamples > 12 && (
                    <div className="flex items-center gap-2 border-l-2 border-[#F59E0B] bg-[#1D170E] px-3 py-2 text-[12px] text-[#FCD34D]">
                      <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />
                      <span>Слишком много супер-образцов — проверь сдвиг</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {LOOT_FIELDS.map(({ key, shortLabel, accentClass }) => {
                      const isSuspiciousSuper =
                        key === 'superSamples' && payoutDeltas.superSamples > 12;
                      return (
                        <label key={key} className="flex flex-col gap-1">
                          <span
                            className={`text-[11px] font-mono font-bold ${
                              isSuspiciousSuper ? 'text-[#FCD34D]' : accentClass
                            }`}
                          >
                            {shortLabel}
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={payoutDeltas[key] || ''}
                            placeholder="0"
                            onChange={(e) => {
                              const val = parseNonNegInt(e.target.value);
                              setPayoutDeltas((prev) => ({ ...prev, [key]: val }));
                            }}
                            className={`w-full border px-2 py-1.5 font-mono tabular-nums text-[13px] text-right outline-none ${
                              isSuspiciousSuper
                                ? 'bg-[#1D170E] border-[#F59E0B] focus:border-[#FFE800] text-[#FDE047]'
                                : 'bg-[#0B0E11] border-[#374659] focus:border-[#22C55E] text-[#E6EDF3]'
                            }`}
                          />
                        </label>
                      );
                    })}
                  </div>

                  {renderDeltaPreview(payoutDeltas, payoutLevelUp)}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#263140] bg-[#0F141A] shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 border border-[#374659] text-[13px] text-[#CBD5E1] hover:border-[#64748B]"
              >
                Отмена
              </button>
              {ocrMode === 'payout' ? (
                <button
                  type="button"
                  onClick={handleApplyPayout}
                  disabled={payoutActionCount === 0}
                  className="px-4 py-1.5 bg-[#22C55E] text-[#0B0E11] font-display font-bold text-[14px] tracking-wide disabled:opacity-40 hover:bg-[#4ADE80] hd2-transition"
                >
                  Прибавить ({payoutActionCount})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleApplyHud}
                  disabled={matchedHudKeys.length === 0}
                  className="px-4 py-1.5 bg-[#FFE800] text-[#0B0E11] font-display font-bold text-[14px] tracking-wide disabled:opacity-40 hover:bg-[#FFF266] hd2-transition"
                >
                  Применить ({matchedHudKeys.length})
                </button>
              )}
            </div>
          </>
        )}

        {/* Tab: Manual Loot */}
        {activeTab === 'manual' && (
          <form onSubmit={handleApplyManual} className="flex flex-col flex-1">
            <div className="p-5 space-y-4">
              <p className="text-[13px] text-[#CBD5E1] leading-relaxed">
                Введите прибавку к ресурсам для профиля{' '}
                <strong className="text-[#E6EDF3]">{activeProfile.name}</strong>. Переход между полями по{' '}
                <span className="hd2-keycap px-1 py-0.5 text-[10px]">Tab</span>, применить по{' '}
                <span className="hd2-keycap px-1 py-0.5 text-[10px]">Enter</span>.
              </p>

              {/* 6 fields in strict DOM Tab order */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {LOOT_FIELDS.map(({ key, shortLabel, accentClass }, idx) => (
                  <label key={key} className="flex flex-col gap-1">
                    <span className={`text-[11px] font-mono font-bold ${accentClass}`}>
                      {shortLabel}
                    </span>
                    <input
                      ref={idx === 0 ? firstManualInputRef : undefined}
                      type="number"
                      min={0}
                      value={manualDeltas[key] || ''}
                      placeholder="0"
                      onChange={(e) => {
                        const val = parseNonNegInt(e.target.value);
                        setManualDeltas((prev) => ({ ...prev, [key]: val }));
                      }}
                      className="w-full bg-[#0B0E11] border border-[#374659] focus:border-[#22C55E] px-2.5 py-2 font-mono tabular-nums text-[14px] font-bold text-[#E6EDF3] text-right outline-none"
                    />
                  </label>
                ))}
              </div>

              {/* Quick reward chips */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono text-[#94A3B8]">
                  Быстрые награды:
                </span>
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() =>
                      setManualDeltas((prev) => ({
                        ...prev,
                        [chip.key]: prev[chip.key] + chip.amount,
                      }))
                    }
                    className={`px-2.5 py-1 bg-[#0B0E11] border text-[12px] font-mono font-bold hd2-transition ${chip.className}`}
                  >
                    {chip.label}
                  </button>
                ))}
                {activeManualKeys.length > 0 && (
                  <button
                    type="button"
                    onClick={resetManualState}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-[#94A3B8] hover:text-[#E6EDF3]"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Сбросить
                  </button>
                )}
              </div>

              {renderDeltaPreview(manualDeltas, false)}
            </div>

            <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#263140] bg-[#0F141A] shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 border border-[#374659] text-[13px] text-[#CBD5E1] hover:border-[#64748B]"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={activeManualKeys.length === 0}
                className="px-4 py-1.5 bg-[#22C55E] text-[#0B0E11] font-display font-bold text-[14px] tracking-wide disabled:opacity-40 hover:bg-[#4ADE80] hd2-transition"
              >
                Прибавить лут
                {activeManualKeys.length > 0 ? ` (${activeManualKeys.length})` : ''}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
