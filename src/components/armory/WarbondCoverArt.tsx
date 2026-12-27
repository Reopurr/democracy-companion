import { BilingualLabel } from '@/components/common/BilingualLabel';
import { GameAsset, SuperEarthIcon } from '@/components/icons';
import { useProfiles } from '@/store/ProfileContext';
import type { Warbond } from '@/types';

type SilhouetteKind =
  | 'super-earth'
  | 'crosshair'
  | 'blast'
  | 'flame'
  | 'biohazard'
  | 'lightning'
  | 'mech'
  | 'snowflake'
  | 'eagle-shield'
  | 'wheel'
  | 'dune'
  | 'star-skull';

const WARBOND_SILHOUETTE: Record<string, SilhouetteKind> = {
  'helldivers-mobilize': 'super-earth',
  'urban-legends': 'eagle-shield',
  'servants-of-freedom': 'super-earth',
  'scope-of-authority': 'crosshair',
  'redacted-regiment': 'crosshair',
  'borderline-justice': 'crosshair',
  'castellans-creed': 'eagle-shield',
  'masters-of-ceremony': 'eagle-shield',
  'truth-enforcers': 'star-skull',
  'democratic-detonation': 'blast',
  'siege-breakers': 'blast',
  'ironclad-democracy': 'blast',
  'steeled-veterans': 'blast',
  'freedoms-flame': 'flame',
  'entrenched-division': 'flame',
  'chemical-agents': 'biohazard',
  'viper-commandos': 'star-skull',
  'python-commandos': 'star-skull',
  'exo-experts': 'mech',
  'polar-patriots': 'snowflake',
  'cutting-edge': 'lightning',
  'control-group': 'lightning',
  'force-of-law': 'lightning',
  helldrivers: 'wheel',
  'desert-legionnaires': 'dune',
  'dust-devils': 'dune',
  'halo-odst': 'eagle-shield',
  'righteous-revenants': 'star-skull',
};

function ThematicSilhouette({ kind, color }: { kind: SilhouetteKind; color: string }) {
  const common = {
    viewBox: '0 0 120 120',
    fill: 'none',
    stroke: color,
    strokeWidth: 4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'w-28 h-28',
  };

  switch (kind) {
    case 'crosshair':
      return (
        <svg {...common}>
          <circle cx="60" cy="60" r="38" />
          <circle cx="60" cy="60" r="18" />
          <circle cx="60" cy="60" r="4" fill={color} stroke="none" />
          <line x1="60" y1="8" x2="60" y2="30" />
          <line x1="60" y1="90" x2="60" y2="112" />
          <line x1="8" y1="60" x2="30" y2="60" />
          <line x1="90" y1="60" x2="112" y2="60" />
        </svg>
      );
    case 'blast':
      return (
        <svg {...common}>
          <polygon
            points="60,8 71,36 101,25 84,51 112,64 81,71 91,101 64,83 52,112 45,81 15,91 33,64 6,52 36,44 26,15 52,33"
            fill={color}
            fillOpacity="0.45"
            strokeWidth="2.5"
          />
          <circle cx="60" cy="60" r="14" fill="#0D1116" stroke={color} />
        </svg>
      );
    case 'flame':
      return (
        <svg {...common}>
          <path
            d="M62 10 C68 28 92 40 92 68 C92 91 77 108 60 108 C41 108 26 91 26 69 C26 52 36 40 44 31 C43 44 50 48 53 43 C54 29 58 19 62 10 Z"
            fill={color}
            fillOpacity="0.4"
          />
          <path d="M60 56 C67 66 74 73 74 84 C74 93 68 99 60 99 C52 99 46 93 46 84 C46 73 53 66 60 56 Z" />
        </svg>
      );
    case 'biohazard':
      return (
        <svg {...common}>
          <circle cx="60" cy="60" r="11" />
          <path d="M60 18 A24 24 0 0 1 82 52 A14 14 0 0 0 60 40 A14 14 0 0 0 38 52 A24 24 0 0 1 60 18 Z" fill={color} fillOpacity="0.35" />
          <path d="M24 81 A24 24 0 0 1 49 48 A14 14 0 0 0 49 71 A14 14 0 0 0 68 83 A24 24 0 0 1 24 81 Z" fill={color} fillOpacity="0.35" />
          <path d="M96 81 A24 24 0 0 1 52 83 A14 14 0 0 0 71 71 A14 14 0 0 0 71 48 A24 24 0 0 1 96 81 Z" fill={color} fillOpacity="0.35" />
        </svg>
      );
    case 'lightning':
      return (
        <svg {...common}>
          <polygon
            points="69,10 28,66 56,66 47,110 92,50 63,50"
            fill={color}
            fillOpacity="0.45"
          />
          <circle cx="60" cy="60" r="46" strokeDasharray="8 8" strokeWidth="2.5" />
        </svg>
      );
    case 'mech':
      return (
        <svg {...common}>
          <rect x="34" y="24" width="52" height="36" rx="6" fill={color} fillOpacity="0.3" />
          <rect x="14" y="34" width="16" height="38" rx="3" />
          <rect x="90" y="34" width="16" height="38" rx="3" />
          <rect x="44" y="60" width="32" height="16" />
          <path d="M46 76 L38 106 M74 76 L82 106 M30 106 L48 106 M72 106 L90 106" />
          <rect x="46" y="34" width="28" height="10" fill={color} stroke="none" />
        </svg>
      );
    case 'snowflake':
      return (
        <svg {...common}>
          <line x1="60" y1="12" x2="60" y2="108" />
          <line x1="18" y1="36" x2="102" y2="84" />
          <line x1="18" y1="84" x2="102" y2="36" />
          <polygon points="60,36 81,48 81,72 60,84 39,72 39,48" fill={color} fillOpacity="0.3" />
          <circle cx="60" cy="60" r="8" fill={color} stroke="none" />
        </svg>
      );
    case 'eagle-shield':
      return (
        <svg {...common}>
          <path
            d="M60 12 L98 26 L94 64 C90 86 76 100 60 108 C44 100 30 86 26 64 L22 26 Z"
            fill={color}
            fillOpacity="0.28"
          />
          <path d="M36 52 L60 36 L84 52 L74 58 L60 49 L46 58 Z" fill={color} stroke="none" />
          <polygon points="60,58 65,70 78,70 67,78 71,90 60,83 49,90 53,78 42,70 55,70" fill={color} stroke="none" />
        </svg>
      );
    case 'wheel':
      return (
        <svg {...common}>
          <circle cx="60" cy="60" r="42" />
          <circle cx="60" cy="60" r="14" fill={color} fillOpacity="0.4" />
          <line x1="60" y1="18" x2="60" y2="46" />
          <line x1="23" y1="81" x2="48" y2="67" />
          <line x1="97" y1="81" x2="72" y2="67" />
          <circle cx="60" cy="60" r="28" strokeDasharray="6 6" strokeWidth="2.5" />
        </svg>
      );
    case 'dune':
      return (
        <svg {...common}>
          <circle cx="76" cy="34" r="14" fill={color} fillOpacity="0.45" stroke="none" />
          <path d="M10 86 Q38 46 68 74 T110 66 L110 104 L10 104 Z" fill={color} fillOpacity="0.35" />
          <path d="M10 96 Q48 70 84 92 T110 84" strokeWidth="3" />
        </svg>
      );
    case 'star-skull':
      return (
        <svg {...common}>
          <polygon
            points="60,12 72,44 106,44 78,64 89,98 60,77 31,98 42,64 14,44 48,44"
            fill={color}
            fillOpacity="0.28"
          />
          <circle cx="60" cy="56" r="14" />
          <circle cx="54" cy="54" r="3" fill={color} stroke="none" />
          <circle cx="66" cy="54" r="3" fill={color} stroke="none" />
        </svg>
      );
    case 'super-earth':
    default:
      return (
        <svg {...common}>
          <circle cx="60" cy="60" r="42" />
          <ellipse cx="60" cy="60" rx="19" ry="42" strokeWidth="3" />
          <line x1="18" y1="60" x2="102" y2="60" strokeWidth="3" />
          <path d="M24 38 H96 M24 82 H96" strokeWidth="2.5" />
        </svg>
      );
  }
}

interface WarbondCoverArtProps {
  warbond: Warbond;
  className?: string;
}

export function WarbondCoverArt({
  warbond,
  className = 'w-full h-28',
}: WarbondCoverArtProps) {
  const { state } = useProfiles();
  const isRu = state.settings.languageMode === 'ru';
  const accent = warbond.accentColor || '#FFE800';
  const tierTag = isRu
    ? warbond.tier === 'free'
      ? 'СТАНДАРТНЫЕ ЗАСЛУГИ'
      : warbond.tier === 'essential'
        ? 'БАЗОВЫЕ ЗАСЛУГИ'
        : warbond.tier === 'legendary'
          ? 'ЛЕГЕНДАРНЫЕ ЗАСЛУГИ'
          : 'ПРЕМИУМ-ЗАСЛУГИ'
    : warbond.tier === 'free'
      ? 'STANDARD WARBOND'
      : warbond.tier === 'essential'
        ? 'ESSENTIAL WARBOND'
        : warbond.tier === 'legendary'
          ? 'LEGENDARY WARBOND'
          : 'PREMIUM WARBOND';
  const silhouette = WARBOND_SILHOUETTE[warbond.id] ?? 'super-earth';

  const fallback = (
    <div
      className="relative w-full h-full overflow-hidden flex flex-col justify-center border-b border-[#263140] pl-4 pr-20"
      style={{
        background: `linear-gradient(120deg, #0D1116 0%, #141C24 48%, ${accent}2E 100%)`,
      }}
    >
      {/* Tactical diagonal texture */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-15"
        style={{
          backgroundImage: `repeating-linear-gradient(-45deg, transparent, transparent 10px, ${accent}22 10px, ${accent}22 12px)`,
        }}
      />
      {/* Left accent stripe */}
      <div
        aria-hidden="true"
        className="absolute left-0 top-0 bottom-0 w-1.5"
        style={{ backgroundColor: accent }}
      />

      {/* Right-edge subtle thematic SVG silhouette (opacity ~10%) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-2 top-1/2 -translate-y-1/2 opacity-[0.10]"
      >
        <ThematicSilhouette kind={silhouette} color={accent} />
      </div>

      {/* Single bilingual title inside banner (respects EN+RU / EN / RU mode) */}
      <div className="relative z-10 flex flex-col items-start gap-1 min-w-0">
        <div className="flex items-center gap-1.5 opacity-95">
          <SuperEarthIcon className="w-3.5 h-3.5 shrink-0" />
          <span
            className="text-[10px] font-mono font-bold tracking-[0.16em]"
            style={{ color: accent }}
          >
            {tierTag}
          </span>
        </div>
        <BilingualLabel
          nameEn={warbond.nameEn}
          nameRu={warbond.nameRu}
          className="max-w-full"
          primaryClassName="font-display font-bold text-[18px] leading-tight tracking-wide text-[#F8FAFC] group-hover:text-[#FFE800] hd2-transition uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
          secondaryClassName="text-[12px] text-[#CBD5E1] leading-snug drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]"
        />
      </div>
    </div>
  );

  return (
    <div className={`relative overflow-hidden bg-[#0D1116] ${className}`}>
      <GameAsset
        id={`warbond-${warbond.id}`}
        className="w-full h-full object-cover"
        fallbackSvg={fallback}
      />
    </div>
  );
}
