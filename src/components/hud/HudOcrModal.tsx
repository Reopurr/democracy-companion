import { useEffect, useState } from 'react';
import { ClipboardPaste, FileText, X } from 'lucide-react';
import {
  RESOURCE_LIMITS,
  SAMPLE_HUD_OCR_TEXT,
  clampResourceValue,
  formatResourceValue,
} from '@/data/constants';
import { parseHudOcr } from '@/engine/hudOcrParser';
import { useProfiles } from '@/store/ProfileContext';
import type { ResourceBalances, ResourceKey } from '@/types';

interface HudOcrModalProps {
  open: boolean;
  onClose: () => void;
}

export function HudOcrModal({ open, onClose }: HudOcrModalProps) {
  const { activeProfile, applyResourcePatch } = useProfiles();
  const [rawText, setRawText] = useState('');
  const [editableValues, setEditableValues] = useState<Partial<ResourceBalances>>({});
  const [warnings, setWarnings] = useState<string[]>([]);
  const [clipboardError, setClipboardError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setClipboardError(null);
  }, [open]);

  const runParse = (text: string) => {
    setRawText(text);
    const result = parseHudOcr(text);
    setEditableValues(result.values);
    setWarnings(result.warnings);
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

  const handleApply = () => {
    applyResourcePatch(editableValues);
    onClose();
  };

  if (!open) return null;

  const matchedKeys = Object.keys(editableValues) as ResourceKey[];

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
      <div className="w-full max-w-2xl bg-[#13181E] border border-[#374659] chamfer-tr shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#263140]">
          <h2
            id="hud-ocr-title"
            className="font-display text-[18px] font-bold tracking-wide text-[#FFE800]"
          >
            Вставка HUD-ресурсов (OCR)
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

        <div className="p-5 space-y-4">
          <p className="text-[13px] text-[#CBD5E1] leading-relaxed">
            Вставьте сырой OCR-текст правого верхнего угла игры (Ship Management / Esc или экран Warbonds).
            Парсер распознаёт колоночный вывод без подписей по якорю{' '}
            <code className="font-mono text-[#FFE800]">/ 350</code>, исправляет опечатки (
            <code className="font-mono text-[#FFE800]">O→0</code>,{' '}
            <code className="font-mono text-[#FFE800]">l→1</code>) и извлекает значения для профиля{' '}
            <strong className="text-[#E6EDF3]">{activeProfile.name}</strong>.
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
              Загрузить пример
            </button>
          </div>

          {clipboardError && (
            <p className="text-[12px] text-[#F59E0B]">{clipboardError}</p>
          )}

          <textarea
            rows={10}
            value={rawText}
            onChange={(e) => runParse(e.target.value)}
            placeholder={SAMPLE_HUD_OCR_TEXT}
            className="w-full bg-[#0B0E11] border border-[#263140] focus:border-[#FFE800] px-3 py-2.5 font-mono text-[13px] text-[#E6EDF3] outline-none resize-y"
          />

          {warnings.length > 0 && (
            <div className="space-y-1 border-l-2 border-[#F59E0B] pl-3 py-1 bg-[#1D180F]">
              {warnings.map((w, i) => (
                <p key={i} className="text-[12px] text-[#FCD34D]">
                  {w}
                </p>
              ))}
            </div>
          )}

          {matchedKeys.length > 0 && (
            <div className="border border-[#263140] overflow-hidden">
              <div className="grid grid-cols-[1fr_110px_130px] px-3 py-2 bg-[#0F141A] text-[12px] font-semibold text-[#94A3B8]">
                <span>Ресурс</span>
                <span className="text-right">Было</span>
                <span className="text-right">Станет</span>
              </div>
              <div className="divide-y divide-[#1E2733]">
                {matchedKeys.map((key) => {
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
                              [key]: clampResourceValue(key, Number.isFinite(num) ? num : meta.min),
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
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#263140] bg-[#0F141A]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 border border-[#374659] text-[13px] text-[#CBD5E1] hover:border-[#64748B]"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={matchedKeys.length === 0}
            className="px-4 py-1.5 bg-[#FFE800] text-[#0B0E11] font-display font-bold text-[14px] tracking-wide disabled:opacity-40 hover:bg-[#FFF266] hd2-transition"
          >
            Применить ({matchedKeys.length})
          </button>
        </div>
      </div>
    </div>
  );
}
