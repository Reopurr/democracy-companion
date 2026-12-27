import type { FactionId } from '@/types';

interface IconProps {
  className?: string;
}

export function SuperEarthIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13.5" stroke="#FFE800" strokeWidth="1.8" />
      <circle cx="16" cy="16" r="9.5" stroke="#FFE800" strokeWidth="1.2" opacity="0.55" />
      <ellipse cx="16" cy="16" rx="4.5" ry="9.5" stroke="#FFE800" strokeWidth="1.2" opacity="0.7" />
      <path d="M6.5 16H25.5" stroke="#FFE800" strokeWidth="1.2" opacity="0.7" />
      <path d="M8.5 11.5H23.5" stroke="#FFE800" strokeWidth="1" opacity="0.55" />
      <path d="M8.5 20.5H23.5" stroke="#FFE800" strokeWidth="1" opacity="0.55" />
      <path
        d="M16 7.5L17.8 11.8L22.2 12.1L18.8 15L19.9 19.3L16 17L12.1 19.3L13.2 15L9.8 12.1L14.2 11.8L16 7.5Z"
        fill="#FFE800"
      />
      <path d="M5 10.5L9.5 16L5 21.5" stroke="#FFE800" strokeWidth="1.5" strokeLinecap="square" />
      <path d="M27 10.5L22.5 16L27 21.5" stroke="#FFE800" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

export function TerminidsIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2L15 7L20 5L17.5 11L21 15L15.5 16L12 22L8.5 16L3 15L6.5 11L4 5L9 7L12 2Z"
        fill="#F59E0B"
        fillOpacity="0.2"
        stroke="#F59E0B"
        strokeWidth="1.5"
        strokeLinejoin="miter"
      />
      <path d="M9.5 10L12 13L14.5 10" stroke="#F59E0B" strokeWidth="1.6" />
      <circle cx="12" cy="15.5" r="1.4" fill="#F59E0B" />
    </svg>
  );
}

export function AutomatonsIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5L19 6V12.5L16.5 19.5L12 21.5L7.5 19.5L5 12.5V6L12 2.5Z"
        fill="#EF4444"
        fillOpacity="0.18"
        stroke="#EF4444"
        strokeWidth="1.5"
      />
      <path d="M7.5 10.5H10.5L12 12L13.5 10.5H16.5" stroke="#EF4444" strokeWidth="1.7" />
      <path d="M9.5 16H14.5" stroke="#EF4444" strokeWidth="1.5" />
      <path d="M12 5V8" stroke="#EF4444" strokeWidth="1.5" />
    </svg>
  );
}

export function IlluminateIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5L21 12L12 21.5L3 12L12 2.5Z"
        fill="#38BDF8"
        fillOpacity="0.16"
        stroke="#38BDF8"
        strokeWidth="1.5"
      />
      <circle cx="12" cy="12" r="3" fill="#38BDF8" />
      <path d="M12 5.5V7.8M12 16.2V18.5M5.5 12H7.8M16.2 12H18.5" stroke="#38BDF8" strokeWidth="1.5" />
    </svg>
  );
}

export function FactionIcon({
  faction,
  className = 'w-5 h-5',
}: {
  faction: FactionId;
  className?: string;
}) {
  if (faction === 'terminids') return <TerminidsIcon className={className} />;
  if (faction === 'automatons') return <AutomatonsIcon className={className} />;
  return <IlluminateIcon className={className} />;
}
