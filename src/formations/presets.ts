import { createId } from '@/lib/utils';
import type { FormationDefinition, FormationId, LineupPlayer } from '@/types';

const GK_SLOT = { role: 'GK', isGoalkeeper: true, x: 50, y: 91 } as const;

export const FORMATIONS: readonly FormationDefinition[] = [
  {
    id: '4-3-3',
    label: '4-3-3',
    slots: [
      GK_SLOT,
      { role: 'LB', isGoalkeeper: false, x: 16, y: 74 },
      { role: 'LCB', isGoalkeeper: false, x: 38, y: 77 },
      { role: 'RCB', isGoalkeeper: false, x: 62, y: 77 },
      { role: 'RB', isGoalkeeper: false, x: 84, y: 74 },
      { role: 'LCM', isGoalkeeper: false, x: 28, y: 52 },
      { role: 'CDM', isGoalkeeper: false, x: 50, y: 58 },
      { role: 'RCM', isGoalkeeper: false, x: 72, y: 52 },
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
      { role: 'LCB', isGoalkeeper: false, x: 38, y: 77 },
      { role: 'RCB', isGoalkeeper: false, x: 62, y: 77 },
      { role: 'RB', isGoalkeeper: false, x: 84, y: 74 },
      { role: 'LM', isGoalkeeper: false, x: 16, y: 49 },
      { role: 'LCM', isGoalkeeper: false, x: 39, y: 52 },
      { role: 'RCM', isGoalkeeper: false, x: 61, y: 52 },
      { role: 'RM', isGoalkeeper: false, x: 84, y: 49 },
      { role: 'LST', isGoalkeeper: false, x: 38, y: 21 },
      { role: 'RST', isGoalkeeper: false, x: 62, y: 21 },
    ],
  },
  {
    id: '4-4-2-diamond',
    label: '4-4-2 (Diamond)',
    slots: [
      GK_SLOT,
      { role: 'LB', isGoalkeeper: false, x: 16, y: 74 },
      { role: 'LCB', isGoalkeeper: false, x: 38, y: 77 },
      { role: 'RCB', isGoalkeeper: false, x: 62, y: 77 },
      { role: 'RB', isGoalkeeper: false, x: 84, y: 74 },
      { role: 'CDM', isGoalkeeper: false, x: 50, y: 61 },
      { role: 'LCM', isGoalkeeper: false, x: 27, y: 48 },
      { role: 'RCM', isGoalkeeper: false, x: 73, y: 48 },
      { role: 'CAM', isGoalkeeper: false, x: 50, y: 36 },
      { role: 'LST', isGoalkeeper: false, x: 38, y: 19 },
      { role: 'RST', isGoalkeeper: false, x: 62, y: 19 },
    ],
  },
  {
    id: '4-2-3-1',
    label: '4-2-3-1',
    slots: [
      GK_SLOT,
      { role: 'LB', isGoalkeeper: false, x: 16, y: 75 },
      { role: 'LCB', isGoalkeeper: false, x: 38, y: 78 },
      { role: 'RCB', isGoalkeeper: false, x: 62, y: 78 },
      { role: 'RB', isGoalkeeper: false, x: 84, y: 75 },
      { role: 'LDM', isGoalkeeper: false, x: 38, y: 58 },
      { role: 'RDM', isGoalkeeper: false, x: 62, y: 58 },
      { role: 'LAM', isGoalkeeper: false, x: 20, y: 36 },
      { role: 'CAM', isGoalkeeper: false, x: 50, y: 38 },
      { role: 'RAM', isGoalkeeper: false, x: 80, y: 36 },
      { role: 'ST', isGoalkeeper: false, x: 50, y: 18 },
    ],
  },
  {
    id: '3-5-2',
    label: '3-5-2',
    slots: [
      GK_SLOT,
      { role: 'LCB', isGoalkeeper: false, x: 26, y: 76 },
      { role: 'CB', isGoalkeeper: false, x: 50, y: 78 },
      { role: 'RCB', isGoalkeeper: false, x: 74, y: 76 },
      { role: 'LWB', isGoalkeeper: false, x: 14, y: 51 },
      { role: 'LCM', isGoalkeeper: false, x: 36, y: 55 },
      { role: 'CDM', isGoalkeeper: false, x: 50, y: 44 },
      { role: 'RCM', isGoalkeeper: false, x: 64, y: 55 },
      { role: 'RWB', isGoalkeeper: false, x: 86, y: 51 },
      { role: 'LST', isGoalkeeper: false, x: 38, y: 20 },
      { role: 'RST', isGoalkeeper: false, x: 62, y: 20 },
    ],
  },
  {
    id: '3-4-3',
    label: '3-4-3',
    slots: [
      GK_SLOT,
      { role: 'LCB', isGoalkeeper: false, x: 26, y: 76 },
      { role: 'CB', isGoalkeeper: false, x: 50, y: 78 },
      { role: 'RCB', isGoalkeeper: false, x: 74, y: 76 },
      { role: 'LM', isGoalkeeper: false, x: 16, y: 50 },
      { role: 'LCM', isGoalkeeper: false, x: 39, y: 53 },
      { role: 'RCM', isGoalkeeper: false, x: 61, y: 53 },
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
      { role: 'LCB', isGoalkeeper: false, x: 38, y: 78 },
      { role: 'RCB', isGoalkeeper: false, x: 62, y: 78 },
      { role: 'RB', isGoalkeeper: false, x: 84, y: 75 },
      { role: 'CDM', isGoalkeeper: false, x: 50, y: 61 },
      { role: 'LM', isGoalkeeper: false, x: 16, y: 42 },
      { role: 'LCM', isGoalkeeper: false, x: 38, y: 44 },
      { role: 'RCM', isGoalkeeper: false, x: 62, y: 44 },
      { role: 'RM', isGoalkeeper: false, x: 84, y: 42 },
      { role: 'ST', isGoalkeeper: false, x: 50, y: 18 },
    ],
  },
  {
    id: 'custom',
    label: 'Custom',
    slots: [
      GK_SLOT,
      { role: 'P2', isGoalkeeper: false, x: 16, y: 74 },
      { role: 'P3', isGoalkeeper: false, x: 38, y: 77 },
      { role: 'P4', isGoalkeeper: false, x: 62, y: 77 },
      { role: 'P5', isGoalkeeper: false, x: 84, y: 74 },
      { role: 'P6', isGoalkeeper: false, x: 28, y: 52 },
      { role: 'P7', isGoalkeeper: false, x: 50, y: 58 },
      { role: 'P8', isGoalkeeper: false, x: 72, y: 52 },
      { role: 'P9', isGoalkeeper: false, x: 20, y: 24 },
      { role: 'P10', isGoalkeeper: false, x: 50, y: 18 },
      { role: 'P11', isGoalkeeper: false, x: 80, y: 24 },
    ],
  },
];

export function getFormationDefinition(formationId: FormationId): FormationDefinition {
  return FORMATIONS.find((f) => f.id === formationId) ?? FORMATIONS[0]!;
}

/**
 * Generates an initial 11-player lineup from a formation preset.
 */
export function createPlayersForFormation(formationId: FormationId): LineupPlayer[] {
  const def = getFormationDefinition(formationId);
  return def.slots.map((slot, index) => ({
    slotId: createId(),
    name: slot.role,
    shirtNumber: index + 1,
    x: slot.x,
    y: slot.y,
    role: slot.role,
  }));
}

/**
 * Applies a new formation preset to an existing starting eleven while preserving
 * assigned players (and keeping the goalkeeper in the GK slot when possible).
 * Choosing 'custom' preserves current coordinates without snapping.
 */
export function applyFormationToPlayers(
  formationId: FormationId,
  currentPlayers: LineupPlayer[]
): LineupPlayer[] {
  if (formationId === 'custom' && currentPlayers.length === 11) {
    return currentPlayers;
  }

  const def = getFormationDefinition(formationId);
  if (currentPlayers.length === 0) {
    return createPlayersForFormation(formationId);
  }

  return def.slots.map((slot, index) => {
    const existing = currentPlayers[index];
    if (!existing) {
      return {
        slotId: createId(),
        name: slot.role,
        shirtNumber: index + 1,
        x: slot.x,
        y: slot.y,
        role: slot.role,
      };
    }

    const isPlaceholderName = currentPlayers[index]?.role === existing.name;
    return {
      ...existing,
      name: isPlaceholderName ? slot.role : existing.name,
      x: slot.x,
      y: slot.y,
      role: slot.role,
    };
  });
}
