import { useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  CommonSampleIcon,
  LevelBadgeIcon,
  MedalIcon,
  RareSampleIcon,
  RequisitionIcon,
  SuperCreditIcon,
  SuperSampleIcon,
} from '@/components/icons';
import {
  RESOURCE_LIMITS,
  formatResourceValue,
  isResourceNearCap,
  parseResourceInput,
} from '@/data/constants';
import type { ResourceKey } from '@/types';

interface ResourceCounterProps {
  resourceKey: ResourceKey;
  value: number;
  onChange: (nextValue: number) => void;
}

function renderIcon(key: ResourceKey) {
  switch (key) {
    case 'level':
      return <LevelBadgeIcon className="w-4 h-4 shrink-0" />;
    case 'requisition':
      return <RequisitionIcon className="w-4 h-4 shrink-0" />;
    case 'medals':
      return <MedalIcon className="w-4 h-4 shrink-0" />;
    case 'superCredits':
      return <SuperCreditIcon className="w-4 h-4 shrink-0" />;
    case 'commonSamples':
      return <CommonSampleIcon className="w-4 h-4 shrink-0" />;
    case 'rareSamples':
      return <RareSampleIcon className="w-4 h-4 shrink-0" />;
    case 'superSamples':
      return <SuperSampleIcon className="w-4 h-4 shrink-0" />;
  }
}

export function ResourceCounter({ resourceKey, value, onChange }: ResourceCounterProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const inputRef = useRef<HTMLInputElement | null>(null);
  const committedRef = useRef(false);

  const meta = RESOURCE_LIMITS[resourceKey];
  const nearCap = isResourceNearCap(resourceKey, value);
  const ratio = meta.cap ? Math.min(1, value / meta.cap) : 0;

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const startEdit = () => {
    committedRef.current = false;
    setDraft(String(value));
    setEditing(true);
  };

  const commit = () => {
    if (committedRef.current) return;
    committedRef.current = true;
    const nextValue = parseResourceInput(resourceKey, value, draft);
    if (nextValue !== null) {
      onChange(nextValue);
    }
    setEditing(false);
  };

  const cancel = () => {
    committedRef.current = true;
    setDraft(String(value));
    setEditing(false);
  };

  const tooltip = nearCap
    ? `${meta.labelRu}: ${formatResourceValue(resourceKey, value)} / ${meta.cap?.toLocaleString('ru-RU')} — Скоро сгорит в кап — пора тратить. Клик для ввода (+15, -30 или 42).`
    : meta.cap
      ? `${meta.labelRu} (${meta.labelEn}): ${formatResourceValue(resourceKey, value)} / ${meta.cap.toLocaleString('ru-RU')}. Клик для ввода (+15, -30 или 42).`
      : `${meta.labelRu} (${meta.labelEn}). Клик для ввода (+15, -30 или 42).`;

  return (
    <div
      title={tooltip}
      className={`relative flex items-center gap-1.5 px-1.5 sm:px-2 py-1 border hd2-transition min-w-[66px] ${
        nearCap
          ? 'bg-[#241B0E] border-[#F59E0B] text-[#FCD34D]'
          : editing
            ? 'bg-[#1B222C] border-[#FFE800]'
            : 'bg-[#13181E] border-[#263140] hover:border-[#475569]'
      }`}
    >
      {renderIcon(resourceKey)}
      <div className="flex flex-col leading-none min-w-0">
        <span className="text-[10px] font-mono tracking-wider text-[#94A3B8] uppercase">
          {meta.shortLabel}
        </span>
        {editing ? (
          <input
            ref={inputRef}
            type="text"
            inputMode="text"
            value={draft}
            placeholder="+15 или 42"
            title="Введите число (42) или изменение (+15, -30) и нажмите Enter"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commit();
              } else if (e.key === 'Escape') {
                cancel();
              }
            }}
            aria-label={meta.labelRu}
            className="w-20 bg-transparent font-mono tabular-nums text-[13px] font-bold text-[#FFE800] placeholder:text-[10px] placeholder:font-normal placeholder:text-[#64748B] outline-none p-0 m-0"
          />
        ) : (
          <button
            type="button"
            onClick={startEdit}
            className={`text-left font-mono tabular-nums text-[13px] font-bold hd2-transition ${
              nearCap ? 'text-[#FBBF24]' : 'text-[#E6EDF3] hover:text-[#FFE800]'
            }`}
          >
            {formatResourceValue(resourceKey, value)}
          </button>
        )}
      </div>

      {nearCap && (
        <AlertTriangle
          className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 ml-0.5"
          aria-label="Скоро сгорит в кап — пора тратить"
        />
      )}

      {meta.cap !== null && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#1F2937] overflow-hidden"
        >
          <span
            className="block h-full"
            style={{
              width: `${Math.round(ratio * 100)}%`,
              backgroundColor: nearCap ? '#F59E0B' : '#38BDF8',
            }}
          />
        </span>
      )}
    </div>
  );
}
