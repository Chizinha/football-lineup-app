export type FormationId =
  | '4-3-3'
  | '4-4-2'
  | '4-4-2-diamond'
  | '4-2-3-1'
  | '3-5-2'
  | '3-4-3'
  | '4-1-4-1'
  | 'custom';

export type PitchOrientation = 'vertical' | 'horizontal';

export type PreferredPosition = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface Player {
  id: string;
  name: string;
  shirtNumber: number;
  preferredPosition?: PreferredPosition;
  createdAt: string;
  updatedAt: string;
}

export interface LineupPlayer {
  /** Stable slot ID within this lineup (e.g. for unassigned or custom slots). */
  slotId: string;
  /** Optional reference to a local squad player; omitted or stale in shared/snapshot lineups. */
  playerId?: string;
  /** Snapshot of the player's display name at the time of lineup creation/edit. */
  name: string;
  /** Snapshot of the player's shirt number. */
  shirtNumber: number;
  /** Normalized canonical vertical X coordinate (0-100). */
  x: number;
  /** Normalized canonical vertical Y coordinate (0-100, where 0 is top attacking goal, 100 is bottom own goal). */
  y: number;
  /** Optional tactical role label (e.g. 'GK', 'CB', 'ST'). */
  role?: string;
}

export interface LineupSubstitute {
  id: string;
  playerId?: string;
  name: string;
  shirtNumber: number;
  preferredPosition?: PreferredPosition;
}

export interface Lineup {
  id: string;
  name: string;
  opponent?: string;
  matchDate?: string;
  formation: FormationId;
  pitchOrientation: PitchOrientation;
  startingPlayers: LineupPlayer[];
  substitutes: LineupSubstitute[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FormationSlot {
  role: string;
  isGoalkeeper: boolean;
  x: number;
  y: number;
}

export interface FormationDefinition {
  id: FormationId;
  label: string;
  slots: FormationSlot[];
}

export interface SharePayloadV1 {
  v: 1;
  name: string;
  opponent?: string;
  matchDate?: string;
  formation: FormationId;
  pitchOrientation: PitchOrientation;
  startingPlayers: Array<{
    name: string;
    shirtNumber: number;
    x: number;
    y: number;
    role?: string;
  }>;
  substitutes: Array<{
    name: string;
    shirtNumber: number;
    preferredPosition?: PreferredPosition;
  }>;
  notes?: string;
}

export interface BackupFileV1 {
  version: 1;
  exportedAt: string;
  players: Player[];
  lineups: Lineup[];
}
