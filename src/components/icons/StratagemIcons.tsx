import type { StratagemArrow, StratagemCategory, StratagemDepartmentId } from '@/types';

interface IconProps {
  className?: string;
}

export function SupportCategoryIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" fill="#0F1720" stroke="#38BDF8" strokeWidth="1.5" />
      <path d="M6 12H10M6 15.5H10M6 19H10" stroke="#E6EDF3" strokeWidth="1.8" />
      <path d="M13 13H24V16.5H20L18.5 21H16L17 16.5H13V13Z" fill="#38BDF8" />
      <path d="M24 14H26.5V15.5H24V14Z" fill="#38BDF8" />
    </svg>
  );
}

export function OffensiveCategoryIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" fill="#180F12" stroke="#EF4444" strokeWidth="1.5" />
      <path d="M16 5V16" stroke="#EF4444" strokeWidth="2.4" />
      <path d="M10.5 11.5L16 17L21.5 11.5" stroke="#EF4444" strokeWidth="2" />
      <path d="M7 24C9.5 19.5 13 18.5 16 21C19 18.5 22.5 19.5 25 24H7Z" fill="#EF4444" />
    </svg>
  );
}

export function DefensiveCategoryIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" fill="#0F1813" stroke="#22C55E" strokeWidth="1.5" />
      <rect x="11" y="9" width="10" height="5.5" fill="#22C55E" />
      <rect x="21" y="10.8" width="5" height="2" fill="#22C55E" />
      <path d="M14 14.5V20L9 25M18 14.5V20L23 25M16 14.5V25" stroke="#22C55E" strokeWidth="2" />
    </svg>
  );
}

export function StratagemCategoryIcon({
  category,
  className = 'w-6 h-6',
}: {
  category: StratagemCategory;
  className?: string;
}) {
  if (category === 'offensive') return <OffensiveCategoryIcon className={className} />;
  if (category === 'defensive') return <DefensiveCategoryIcon className={className} />;
  return <SupportCategoryIcon className={className} />;
}

export function PatrioticAdminIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M3 10H18V13H14.5L13 18H10.5L11.5 13H7L5.5 16H3.5L4.5 13H3V10Z" fill="#38BDF8" />
      <path d="M18 10.7H21V12.3H18V10.7Z" fill="#E6EDF3" />
    </svg>
  );
}

export function OrbitalCannonsIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="14" r="6" stroke="#EF4444" strokeWidth="1.6" />
      <path d="M12 3V14M8.5 7L12 11L15.5 7" stroke="#EF4444" strokeWidth="1.8" />
    </svg>
  );
}

export function HangarIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 4L21 15H15L12 12L9 15H3L12 4Z" fill="#EF4444" />
      <path d="M7 18H17" stroke="#E6EDF3" strokeWidth="1.7" />
    </svg>
  );
}

export function BridgeIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="7.5" stroke="#FFE800" strokeWidth="1.5" />
      <path d="M12 4.5V8M12 16V19.5M4.5 12H8M16 12H19.5" stroke="#FFE800" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2.2" fill="#FFE800" />
    </svg>
  );
}

export function EngineeringBayIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3L19.5 7.2V16.8L12 21L4.5 16.8V7.2L12 3Z"
        stroke="#38BDF8"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="12" r="2.8" fill="#38BDF8" />
    </svg>
  );
}

export function RoboticsWorkshopIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="5" width="12" height="6" fill="#22C55E" />
      <path d="M12 11V19M7 19L12 14L17 19" stroke="#22C55E" strokeWidth="1.8" />
    </svg>
  );
}

export function DepartmentIcon({
  department,
  className = 'w-5 h-5',
}: {
  department: StratagemDepartmentId;
  className?: string;
}) {
  switch (department) {
    case 'patriotic':
      return <PatrioticAdminIcon className={className} />;
    case 'orbital':
      return <OrbitalCannonsIcon className={className} />;
    case 'hangar':
      return <HangarIcon className={className} />;
    case 'bridge':
      return <BridgeIcon className={className} />;
    case 'engineering':
      return <EngineeringBayIcon className={className} />;
    case 'robotics':
      return <RoboticsWorkshopIcon className={className} />;
  }
}

export function StratagemArrowIcon({
  direction,
  className = 'w-3.5 h-3.5',
}: {
  direction: StratagemArrow;
  className?: string;
}) {
  const rotation =
    direction === 'up'
      ? 0
      : direction === 'right'
        ? 90
        : direction === 'down'
          ? 180
          : -90;

  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      style={{ transform: `rotate(${rotation}deg)` }}
      aria-hidden="true"
    >
      <path d="M8 2L14 9H10.3V14H5.7V9H2L8 2Z" fill="currentColor" />
    </svg>
  );
}
