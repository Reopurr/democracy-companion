import { useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  Monitor,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { useProfiles } from '@/store/ProfileContext';
import { exportAppStateJson, parseImportedAppState } from '@/store/profileStorage';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const {
    state,
    activeProfile,
    toggleCrtScanlines,
    importState,
    resetActiveProfile,
  } = useProfiles();

  const [importText, setImportText] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleDownloadJson = () => {
    const json = exportAppStateJson(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const stamp = new Date().toISOString().slice(0, 10);
    a.download = `super-destroyer-backup-${stamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ kind: 'ok', text: 'Бэкап профилей сохранён в файл JSON.' });
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportAppStateJson(state));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusMessage({ kind: 'error', text: 'Не удалось скопировать в буфер обмена.' });
    }
  };

  const applyImportJson = (raw: string) => {
    const parsed = parseImportedAppState(raw);
    if (!parsed.ok) {
      setStatusMessage({ kind: 'error', text: parsed.error });
      return;
    }
    importState(parsed.state);
    setImportText('');
    setStatusMessage({
      kind: 'ok',
      text: `Импортировано профилей: ${parsed.state.profiles.length}.`,
    });
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      applyImportJson(String(reader.result ?? ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    resetActiveProfile();
    setConfirmReset(false);
    setStatusMessage({
      kind: 'ok',
      text: `Профиль «${activeProfile.name}» сброшен к начальному состоянию.`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setConfirmReset(false);
          onClose();
        }
      }}
    >
      <div className="w-full max-w-xl bg-[#13181E] border border-[#374659] chamfer-tr shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#263140]">
          <h2
            id="settings-modal-title"
            className="font-display text-[18px] font-bold tracking-wide text-[#FFE800]"
          >
            Настройки и резервное копирование
          </h2>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            aria-label="Закрыть настройки"
            className="p-1 text-[#94A3B8] hover:text-[#E6EDF3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Display settings */}
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#263140]">
            <div className="flex items-start gap-3">
              <Monitor className="w-4 h-4 text-[#FFE800] mt-0.5 shrink-0" />
              <div>
                <div className="text-[14px] font-semibold text-[#E6EDF3]">
                  CRT-сканлайны терминала
                </div>
                <div className="text-[12px] text-[#94A3B8]">
                  Лёгкий эффект экрана Суперэсминца поверх интерфейса
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.crtScanlines}
              onClick={toggleCrtScanlines}
              className={`relative w-11 h-6 rounded-full border hd2-transition shrink-0 ${
                state.settings.crtScanlines
                  ? 'bg-[#FFE800] border-[#FFE800]'
                  : 'bg-[#0B0E11] border-[#374659]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-[#0B0E11] hd2-transition ${
                  state.settings.crtScanlines
                    ? 'translate-x-5.5'
                    : 'translate-x-0.5 bg-[#94A3B8]'
                }`}
              />
            </button>
          </div>

          {/* Export / Import */}
          <div className="space-y-3 pb-4 border-b border-[#263140]">
            <div className="text-[14px] font-semibold text-[#E6EDF3]">
              Экспорт и импорт JSON
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B222C] border border-[#374659] hover:border-[#FFE800] text-[13px] font-medium text-[#E6EDF3] hd2-transition"
              >
                <Download className="w-4 h-4 text-[#FFE800]" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B222C] border border-[#374659] hover:border-[#38BDF8] text-[13px] font-medium text-[#E6EDF3] hd2-transition"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[#22C55E]" />
                ) : (
                  <Copy className="w-4 h-4 text-[#38BDF8]" />
                )}
                {copied ? 'Скопировано' : 'Копировать JSON'}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B222C] border border-[#374659] hover:border-[#22C55E] text-[13px] font-medium text-[#E6EDF3] hd2-transition"
              >
                <Upload className="w-4 h-4 text-[#22C55E]" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            <div className="flex gap-2">
              <textarea
                rows={2}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Или вставьте JSON-бэкап сюда..."
                className="flex-1 bg-[#0B0E11] border border-[#263140] focus:border-[#FFE800] px-2.5 py-1.5 font-mono text-[12px] text-[#E6EDF3] outline-none resize-none"
              />
              <button
                type="button"
                onClick={() => applyImportJson(importText)}
                disabled={!importText.trim()}
                className="px-3 py-1.5 bg-[#FFE800] text-[#0B0E11] text-[12px] font-bold disabled:opacity-40 self-end"
              >
                Загрузить
              </button>
            </div>
          </div>

          {/* Reset active profile */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[14px] font-semibold text-[#E6EDF3]">
                Сбросить текущий профиль
              </div>
              <div className="text-[12px] text-[#94A3B8]">
                {activeProfile.name} вернётся к заводскому состоянию
              </div>
            </div>
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 border border-[#374659] text-[12px] text-[#CBD5E1]"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-2.5 py-1 bg-[#EF4444] text-white text-[12px] font-semibold"
                >
                  Подтвердить
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#EF4444]/60 text-[13px] text-[#FCA5A5] hover:bg-[#EF4444]/15 hd2-transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Сбросить
              </button>
            )}
          </div>

          {statusMessage && (
            <p
              className={`text-[12px] px-3 py-2 border-l-2 ${
                statusMessage.kind === 'ok'
                  ? 'bg-[#0F1F16] border-[#22C55E] text-[#86EFAC]'
                  : 'bg-[#211214] border-[#EF4444] text-[#FCA5A5]'
              }`}
            >
              {statusMessage.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
