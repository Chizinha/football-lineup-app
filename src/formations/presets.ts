import { snapToPitchGrid } from '@/lib/coordinates';
import { createId } from '@/lib/utils';
import type {
  CustomFormation,
  FormationDefinition,
  FormationId,
  LineupPlayer,
} from '@/types';
import { resolveRoleFromCoords } from './roles';

const GK_SLOT = { role: 'GK', isGoalkeeper: true, x: 50, y: 91 } as const;

export const FORMATIONS: readonly FormationDefinition[] = [
  {
    id: '4-3-3',
    label: '4-3-3',
    slots: [
      GK_SLOT,
      { role: 'LB', isGoalkeeper: false, x: 16, y: 74 },
      { role: 'CB', isGoalkeeper: false, x: 38, y: 77 },
      { role: 'CB', isGoalkeeper: false, x: 62, y: 77 },
      { role: 'RB', isGoalkeeper: false, x: 84, y: 74 },
      { role: 'CM', isGoalkeeper: false, x: 28, y: 51 },
      { role: 'CDM', isGoalkeeper: false, x: 50, y: 58 },
      { role: 'CM', isGoalkeeper: false, x: 72, y: 51 },
      { role: 'LW', isGoalkeeper: false, x: 20, y: 24 },
      { role: 'ST', isGoalkeeper: false, x: 50, y: 18 },
      { role: 'RW', isGoalkeeper: false, x: 80, y: 24 },
    ],
  },
  {
    id: '4-4-2',
    label: '4-4-2',
    slots: [
      GK_SLOT,
      { role: 'LB', isGoalkeeper: false, x: 16, y: 74 },
      { role: 'CB', isGoalkeeper: false, x: 38, y: 77 },
      { role: 'CB', isGoalkeeper: false, x: 62, y: 77 },
      { role: 'RB', isGoalkeeper: false, x: 84, y: 74 },
      { role: 'LM', isGoalkeeper: false, x: 16, y: 49 },
      { role: 'CM', isGoalkeeper: false, x: 39, y: 52 },
      { role: 'CM', isGoalkeeper: false, x: 61, y: 52 },
      { role: 'RM', isGoalkeeper: false, x: 84, y: 49 },
      { role: 'ST', isGoalkeeper: false, x: 38, y: 20 },
      { role: 'ST', isGoalkeeper: false, x: 62, y: 20 },
    ],
  },
  {
    id: '4-4-2-diamond',
    label: '4-4-2 (Diamond)',
    slots: [
      GK_SLOT,
      { role: 'LB', isGoalkeeper: false, x: 16, y: 74 },
      { role: 'CB', isGoalkeeper: false, x: 38, y: 77 },
      { role: 'CB', isGoalkeeper: false, x: 62, y: 77 },
      { role: 'RB', isGoalkeeper: false, x: 84, y: 74 },
      { role: 'CDM', isGoalkeeper: false, x: 50, y: 61 },
      { role: 'CM', isGoalkeeper: false, x: 30, y: 48 },
      { role: 'CM', isGoalkeeper: false, x: 70, y: 48 },
      { role: 'CAM', isGoalkeeper: false, x: 50, y: 35 },
      { role: 'ST', isGoalkeeper: false, x: 38, y: 19 },
      { role: 'ST', isGoalkeeper: false, x: 62, y: 19 },
    ],
  },
  {
    id: '4-2-3-1',
    label: '4-2-3-1',
    slots: [
      GK_SLOT,
      { role: 'LB', isGoalkeeper: false, x: 16, y: 75 },
      { role: 'CB', isGoalkeeper: false, x: 38, y: 78 },
      { role: 'CB', isGoalkeeper: false, x: 62, y: 78 },
      { role: 'RB', isGoalkeeper: false, x: 84, y: 75 },
      { role: 'CDM', isGoalkeeper: false, x: 38, y: 58 },
      { role: 'CDM', isGoalkeeper: false, x: 62, y: 58 },
      { role: 'LW', isGoalkeeper: false, x: 20, y: 35 },
      { role: 'CAM', isGoalkeeper: false, x: 50, y: 36 },
      { role: 'RW', isGoalkeeper: false, x: 80, y: 35 },
      { role: 'ST', isGoalkeeper: false, x: 50, y: 18 },
    ],
  },
  {
    id: '3-5-2',
    label: '3-5-2',
    slots: [
      GK_SLOT,
      { role: 'CB', isGoalkeeper: false, x: 28, y: 76 },
      { role: 'CB', isGoalkeeper: false, x: 50, y: 78 },
      { role: 'CB', isGoalkeeper: false, x: 72, y: 76 },
      { role: 'LWB', isGoalkeeper: false, x: 14, y: 58 },
      { role: 'CM', isGoalkeeper: false, x: 36, y: 52 },
      { role: 'CDM', isGoalkeeper: false, x: 50, y: 60 },
      { role: 'CM', isGoalkeeper: false, x: 64, y: 52 },
      { role: 'RWB', isGoalkeeper: false, x: 86, y: 58 },
      { role: 'ST', isGoalkeeper: false, x: 38, y: 20 },
      { role: 'ST', isGoalkeeper: false, x: 62, y: 20 },
    ],
  },
  {
    id: '3-4-3',
    label: '3-4-3',
    slots: [
      GK_SLOT,
      { role: 'CB', isGoalkeeper: false, x: 28, y: 76 },
      { role: 'CB', isGoalkeeper: false, x: 50, y: 78 },
      { role: 'CB', isGoalkeeper: false, x: 72, y: 76 },
      { role: 'LM', isGoalkeeper: false, x: 16, y: 50 },
      { role: 'CM', isGoalkeeper: false, x: 39, y: 53 },
      { role: 'CM', isGoalkeeper: false, x: 61, y: 53 },
      { role: 'RM', isGoalkeeper: false, x: 84, y: 50 },
      { role: 'LW', isGoalkeeper: false, x: 21, y: 24 },
      { role: 'ST', isGoalkeeper: false, x: 50, y: 18 },
      { role: 'RW', isGoalkeeper: false, x: 79, y: 24 },
    ],
  },
  {
    id: '4-1-4-1',
    label: '4-1-4-1',
    slots: [
      GK_SLOT,
      { role: 'LB', isGoalkeeper: false, x: 16, y: 75 },
      { role: 'CB', isGoalkeeper: false, x: 38, y: 78 },
      { role: 'CB', isGoalkeeper: false, x: 62, y: 78 },
      { role: 'RB', isGoalkeeper: false, x: 84, y: 75 },
      { role: 'CDM', isGoalkeeper: false, x: 50, y: 61 },
      { role: 'LM', isGoalkeeper: false, x: 16, y: 44 },
      { role: 'CM', isGoalkeeper: false, x: 38, y: 45 },
      { role: 'CM', isGoalkeeper: false, x: 62, y: 45 },
      { role: 'RM', isGoalkeeper: false, x: 84, y: 44 },
      { role: 'ST', isGoalkeeper: false, x: 50, y: 18 },
    ],
  },
  {
    id: 'custom',
    label: 'Custom',
    slots: [
      GK_SLOT,
      { role: 'LB', isGoalkeeper: false, x: 16, y: 74 },
      { role: 'CB', isGoalkeeper: false, x: 38, y: 77 },
      { role: 'CB', isGoalkeeper: false, x: 62, y: 77 },
      { role: 'RB', isGoalkeeper: false, x: 84, y: 74 },
      { role: 'CM', isGoalkeeper: false, x: 28, y: 51 },
      { role: 'CDM', isGoalkeeper: false, x: 50, y: 58 },
      { role: 'CM', isGoalkeeper: false, x: 72, y: 51 },
      { role: 'LW', isGoalkeeper: false, x: 20, y: 24 },
      { role: 'ST', isGoalkeeper: false, x: 50, y: 18 },
      { role: 'RW', isGoalkeeper: false, x: 80, y: 24 },
    ],
  },
];

export function getFormationDefinition(
  formationId: FormationId,
  customFormations?: CustomFormation[]
): FormationDefinition {
  if (formationId.startsWith('custom-')) {
    const customMatch = customFormations?.find((f) => f.id === formationId);
    if (customMatch) {
      return {
        id: customMatch.id,
        label: customMatch.label,
        slots: customMatch.slots,
      };
    }
    return FORMATIONS.find((f) => f.id === 'custom') ?? FORMATIONS[0]!;
  }
  return FORMATIONS.find((f) => f.id === formationId) ?? FORMATIONS[0]!;
}

/**
 * Generates an initial 11-slot formation of unassigned/empty tactical positions.
 */
export function createPlayersForFormation(formationId: FormationId): LineupPlayer[] {
  const def = getFormationDefinition(formationId);
  return def.slots.map((slot) => {
    const snapped = snapToPitchGrid(slot.x, slot.y);
    return {
      slotId: createId(),
      isEmpty: true,
      name: '',
      shirtNumber: undefined,
      x: snapped.x,
      y: snapped.y,
      role: slot.role,
    };
  });
}

/**
 * Clears an assigned player from a tactical slot while keeping the slot coordinates and role.
 */
export function clearPitchSlot(slot: LineupPlayer): LineupPlayer {
  return {
    slotId: slot.slotId,
    isEmpty: true,
    name: '',
    shirtNumber: undefined,
    x: slot.x,
    y: slot.y,
    role: slot.role ?? resolveRoleFromCoords(slot.x, slot.y),
  };
}

/**
 * Applies a new formation preset to an existing starting eleven while preserving
 * assigned players (and keeping empty slots empty).
 * Choosing 'custom' preserves current coordinates without snapping.
 */
export function applyFormationToPlayers(
  formationId: FormationId,
  currentPlayers: LineupPlayer[],
  customFormations?: CustomFormation[]
): LineupPlayer[] {
  if (formationId === 'custom' && currentPlayers.length === 11) {
    return currentPlayers;
  }

  const def = getFormationDefinition(formationId, customFormations);
  if (currentPlayers.length === 0) {
    return createPlayersForFormation(formationId);
  }

  return def.slots.map((slot, index) => {
    const snapped = snapToPitchGrid(slot.x, slot.y);
    const existing = currentPlayers[index];
    if (!existing || existing.isEmpty) {
      return {
        slotId: existing?.slotId ?? createId(),
        isEmpty: true,
        name: '',
        shirtNumber: undefined,
        x: snapped.x,
        y: snapped.y,
        role: slot.role,
      };
    }

    return {
      ...existing,
      isEmpty: false,
      x: snapped.x,
      y: snapped.y,
      role: slot.role,
    };
  });
}
