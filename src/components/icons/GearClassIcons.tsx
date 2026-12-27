interface IconProps {
  className?: string;
}

export function PrimaryWeaponIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 32 20" fill="none" className={className} aria-hidden="true">
      <path d="M2 8.5H23L25 7H30V9.5H26.5L25 11H18L16.5 15H13.5L14.5 11H9L7 15H4L5 11H2V8.5Z" fill="#E6EDF3" />
      <rect x="11" y="5.5" width="7" height="2" fill="#FFE800" />
    </svg>
  );
}

export function SecondaryWeaponIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 20" fill="none" className={className} aria-hidden="true">
      <path d="M4 6H20V9.5H12.5L10.5 16H6.5L8.2 9.5H4V6Z" fill="#E6EDF3" />
      <rect x="14" y="4.5" width="4" height="1.2" fill="#FFE800" />
    </svg>
  );
}

export function GrenadeIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M10 4H14V6.5H10V4Z" fill="#FFE800" />
      <path d="M14 5L17.5 7.5V12" stroke="#CBD5E1" strokeWidth="1.5" />
      <rect x="7" y="7" width="10" height="13" rx="4" fill="#CBD5E1" />
      <path d="M7.5 11.5H16.5M7.5 15.5H16.5M12 7.5V19.5" stroke="#13181E" strokeWidth="1.2" />
    </svg>
  );
}

export function ArmorIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M8.5 3.5H15.5L19 7L17.5 11L15.5 10.2V20.5H8.5V10.2L6.5 11L5 7L8.5 3.5Z"
        fill="#CBD5E1"
        stroke="#0B0E11"
        strokeWidth="0.6"
      />
      <path d="M9.5 7.5H14.5L13.5 13H10.5L9.5 7.5Z" fill="#FFE800" />
    </svg>
  );
}

export function BoosterHexIcon({ className = 'w-7 h-7' }: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path d="M14 2L24.5 8V20L14 26L3.5 20V8L14 2Z" fill="#FFE800" />
      <circle cx="14" cy="14" r="6" stroke="#0B0E11" strokeWidth="1.8" />
      <circle cx="14" cy="14" r="2.2" fill="#0B0E11" />
      <path d="M14 8L20 14" stroke="#0B0E11" strokeWidth="1.8" />
    </svg>
  );
}

export function HelmetIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M6.5 11C6.5 6.8 9 4 12 4C15 4 17.5 6.8 17.5 11V17L12 20L6.5 17V11Z" fill="#94A3B8" />
      <path d="M7.8 11H16.2V13.5L12 15L7.8 13.5V11Z" fill="#0B0E11" />
      <path d="M11 4.5H13V10H11V4.5Z" fill="#FFE800" />
    </svg>
  );
}

export function CapeIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M8 3H16L18.5 21L12 18.5L5.5 21L8 3Z" fill="#94A3B8" />
      <path d="M10.5 3H13.5L12.7 16L11.3 16L10.5 3Z" fill="#FFE800" />
    </svg>
  );
}

export function EmoteIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="6" r="2.5" fill="#CBD5E1" />
      <path d="M6 11L12 9.5L18 11L15 13V20H9V13L6 11Z" fill="#CBD5E1" />
    </svg>
  );
}

export function PlayerCardIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="2.5" width="12" height="19" fill="#374659" stroke="#CBD5E1" strokeWidth="1.2" />
      <path d="M6 15L18 9V12L6 18V15Z" fill="#FFE800" />
    </svg>
  );
}

export function PatternIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" fill="#263140" stroke="#94A3B8" strokeWidth="1.2" />
      <path d="M4 16L16 4H20L4 20V16Z" fill="#FFE800" />
    </svg>
  );
}

export function TitleIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3L14.6 8.5L20.5 9.2L16.2 13.3L17.3 19.2L12 16.3L6.7 19.2L7.8 13.3L3.5 9.2L9.4 8.5L12 3Z" fill="#FFE800" />
    </svg>
  );
}
