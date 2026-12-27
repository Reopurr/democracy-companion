interface IconProps {
  className?: string;
}

export function RequisitionIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="16" height="16" rx="1.5" fill="#FFE800" fillOpacity="0.18" stroke="#FFE800" strokeWidth="1.5" />
      <text
        x="10"
        y="14"
        textAnchor="middle"
        fill="#FFE800"
        fontSize="11.5"
        fontWeight="700"
        fontFamily="'Chakra Petch', sans-serif"
      >
        R
      </text>
    </svg>
  );
}

export function MedalIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="17" height="17" rx="1.5" fill="#FFE800" />
      <circle cx="10" cy="9" r="4.2" fill="#0B0E11" />
      <circle cx="8.4" cy="8.7" r="1.1" fill="#FFE800" />
      <circle cx="11.6" cy="8.7" r="1.1" fill="#FFE800" />
      <path d="M7.8 13.5H12.2V15.6H7.8V13.5Z" fill="#0B0E11" />
      <path d="M9.1 13.5V15.6M10.9 13.5V15.6" stroke="#FFE800" strokeWidth="0.9" />
    </svg>
  );
}

export function SuperCreditIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="17" height="17" rx="1.5" fill="#60D5FA" />
      <path
        d="M5.5 5H13.5V8H9.2V10.5H14.5V15H6.5V12H10.8V9.5H5.5V5Z"
        fill="#0B0E11"
      />
    </svg>
  );
}

export function CommonSampleIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="8" fill="#22C55E" fillOpacity="0.18" stroke="#22C55E" strokeWidth="1.5" />
      <circle cx="10" cy="10" r="3.6" fill="#22C55E" />
    </svg>
  );
}

export function RareSampleIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 3H16V17H4V3Z"
        fill="#F97316"
        fillOpacity="0.18"
        stroke="#F97316"
        strokeWidth="1.5"
      />
      <path d="M10 6L13.5 10L10 14L6.5 10L10 6Z" fill="#F97316" />
    </svg>
  );
}

export function SuperSampleIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 2L16.9 6V14L10 18L3.1 14V6L10 2Z"
        fill="#EC4899"
        fillOpacity="0.2"
        stroke="#EC4899"
        strokeWidth="1.5"
      />
      <circle cx="10" cy="10" r="3" fill="#EC4899" />
    </svg>
  );
}

export function LevelBadgeIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M4 13.5L10 7.5L16 13.5" stroke="#E6EDF3" strokeWidth="2.1" strokeLinecap="square" />
      <path d="M4 9.2L10 3.2L16 9.2" stroke="#FFE800" strokeWidth="2.1" strokeLinecap="square" />
      <path d="M5.5 16.5H14.5" stroke="#94A3B8" strokeWidth="1.5" />
    </svg>
  );
}
