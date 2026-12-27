export type DogEarStatus = 'owned' | 'available' | 'locked';

interface StatusDogEarProps {
  status: DogEarStatus;
  size?: 'sm' | 'md';
}

export function StatusDogEar({ status, size = 'md' }: StatusDogEarProps) {
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  const fill =
    status === 'owned'
      ? '#22C55E'
      : status === 'available'
        ? '#FFE800'
        : '#526071';

  return (
    <svg
      viewBox="0 0 36 36"
      className={`${dim} pointer-events-none select-none shrink-0`}
      aria-hidden="true"
    >
      <polygon points="0,0 36,0 36,36" fill={fill} />
      {status === 'owned' ? (
        <path
          d="M19.5 11.2L22.6 14.3L28.8 7.8"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="square"
          strokeLinejoin="miter"
          fill="none"
        />
      ) : (
        <g fill="#0B0E11">
          <path
            d="M21.8 9.2V7.6C21.8 6.1 23 4.9 24.5 4.9C26 4.9 27.2 6.1 27.2 7.6V9.2"
            fill="none"
            stroke="#0B0E11"
            strokeWidth="1.8"
          />
          <rect x="20.4" y="9" width="8.2" height="6.8" rx="0.8" />
        </g>
      )}
    </svg>
  );
}
