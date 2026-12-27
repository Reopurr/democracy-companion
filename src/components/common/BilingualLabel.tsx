import { useProfiles } from '@/store/ProfileContext';
import type { BilingualText } from '@/types';

interface BilingualLabelProps extends BilingualText {
  className?: string;
  primaryClassName?: string;
  secondaryClassName?: string;
  inline?: boolean;
  wrap?: boolean;
}

export function BilingualLabel({
  nameEn,
  nameRu,
  className = '',
  primaryClassName = 'font-display font-bold tracking-wide text-[#E6EDF3]',
  secondaryClassName = 'font-sans text-[12px] text-[#94A3B8] leading-tight',
  inline = false,
  wrap = false,
}: BilingualLabelProps) {
  const { state } = useProfiles();
  const mode = state.settings.languageMode;
  const wrapClass = wrap ? 'whitespace-normal break-words' : 'truncate';

  if (mode === 'en') {
    return (
      <span className={`${wrap ? 'whitespace-normal break-words ' : ''}${primaryClassName} ${className}`}>
        {nameEn}
      </span>
    );
  }

  if (mode === 'ru') {
    return (
      <span className={`${wrap ? 'whitespace-normal break-words ' : ''}${primaryClassName} ${className}`}>
        {nameRu}
      </span>
    );
  }

  if (inline) {
    return (
      <span className={`inline-flex flex-wrap items-baseline gap-x-2 ${className}`}>
        <span className={primaryClassName}>{nameEn}</span>
        <span className={secondaryClassName}>{nameRu}</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex flex-col min-w-0 ${className}`}>
      <span className={`${wrapClass} ${primaryClassName}`}>{nameEn}</span>
      <span className={`${wrapClass} ${secondaryClassName}`}>{nameRu}</span>
    </span>
  );
}
