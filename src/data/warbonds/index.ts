import type { Warbond, WarbondItem } from '@/types';
import { HELLDIVERS_MOBILIZE } from './mobilize';
import {
  CUTTING_EDGE,
  DEMOCRATIC_DETONATION,
  POLAR_PATRIOTS,
  STEELED_VETERANS,
} from './premium2024a';
import {
  CHEMICAL_AGENTS,
  FREEDOMS_FLAME,
  TRUTH_ENFORCERS,
  URBAN_LEGENDS,
  VIPER_COMMANDOS,
} from './premium2024b';
import {
  BORDERLINE_JUSTICE,
  FORCE_OF_LAW,
  MASTERS_OF_CEREMONY,
  SERVANTS_OF_FREEDOM,
} from './premium2025a';
import {
  CONTROL_GROUP,
  DUST_DEVILS,
  PYTHON_COMMANDOS,
} from './premium2025b';
import {
  ENTRENCHED_DIVISION,
  EXO_EXPERTS,
  IRONCLAD_DEMOCRACY,
  REDACTED_REGIMENT,
  SCOPE_OF_AUTHORITY,
  SIEGE_BREAKERS,
} from './premium2026';
import {
  CASTELLANS_CREED,
  DESERT_LEGIONNAIRES,
  HALO_ODST,
  HELLDRIVERS,
  RIGHTEOUS_REVENANTS,
} from './specialWarbonds';
import { STARTER_EQUIPMENT } from './starterEquipment';

export { ARMOR_PASSIVES } from './armorPassives';
export { STARTER_EQUIPMENT } from './starterEquipment';

export const WARBONDS: Warbond[] = [
  HELLDIVERS_MOBILIZE,
  // Essential
  HELLDRIVERS,
  // Premium (chronological)
  STEELED_VETERANS,
  CUTTING_EDGE,
  DEMOCRATIC_DETONATION,
  POLAR_PATRIOTS,
  VIPER_COMMANDOS,
  FREEDOMS_FLAME,
  CHEMICAL_AGENTS,
  TRUTH_ENFORCERS,
  URBAN_LEGENDS,
  SERVANTS_OF_FREEDOM,
  BORDERLINE_JUSTICE,
  MASTERS_OF_CEREMONY,
  FORCE_OF_LAW,
  CONTROL_GROUP,
  DUST_DEVILS,
  PYTHON_COMMANDOS,
  REDACTED_REGIMENT,
  SIEGE_BREAKERS,
  ENTRENCHED_DIVISION,
  EXO_EXPERTS,
  IRONCLAD_DEMOCRACY,
  SCOPE_OF_AUTHORITY,
  // Legendary crossovers
  HALO_ODST,
  RIGHTEOUS_REVENANTS,
  CASTELLANS_CREED,
  DESERT_LEGIONNAIRES,
];

export const WARBOND_BY_ID: Record<string, Warbond> = Object.fromEntries(
  WARBONDS.map((wb) => [wb.id, wb])
);

export const ALL_WARBOND_ITEMS: WarbondItem[] = WARBONDS.flatMap((wb) =>
  wb.pages.flatMap((p) => p.items)
);

export const WARBOND_ITEM_BY_ID: Record<string, WarbondItem> = Object.fromEntries(
  [...STARTER_EQUIPMENT, ...ALL_WARBOND_ITEMS].map((item) => [item.id, item])
);

export const WARBOND_STRATAGEM_ITEM_BY_STRATAGEM_ID: Record<string, WarbondItem> =
  Object.fromEntries(
    ALL_WARBOND_ITEMS.filter(
      (item): item is WarbondItem & { stratagemId: string } =>
        item.type === 'stratagem' && typeof item.stratagemId === 'string'
    ).map((item) => [item.stratagemId, item])
  );
