export type PresetFormationId =
  | '4-3-3'
  | '4-4-2'
  | '4-4-2-diamond'
  | '4-2-3-1'
  | '3-5-2'
  | '3-4-3'
  | '4-1-4-1'
  | 'custom';

export type FormationId = PresetFormationId | `custom-${string}`;

export type PitchOrientation = 'vertical' | 'horizontal';

/** Legacy single-position bucket kept for v1 database/backup migration compatibility. */
export type LegacyPreferredPosition = 'GK' | 'DEF' | 'MID' | 'FWD';

/** Football Manager-inspired exact 11-a-side tactical position codes. */
export type PositionCode =
  | 'GK'
  | 'LB'
  | 'CB'
  | 'RB'
  | 'LWB'
  | 'RWB'
  | 'CDM'
  | 'LM'
  | 'CM'
  | 'RM'
  | 'CAM'
  | 'LW'
  | 'RW'
  | 'ST';

export type PositionFamiliarity =
  | 'natural'
  | 'accomplished'
  | 'out-of-position'
  | 'unknown';

export interface Player {
  id: string;
  name: string;
  shirtNumber: number;
  /** Ordered list of preferred positions; index 0 is primary/most preferred. */
  preferredPositions: PositionCode[];
  /** @deprecated Legacy v1 field, migrated to preferredPositions. */
  preferredPosition?: LegacyPreferredPosition;
  createdAt: string;
  updatedAt: string;
}

export interface LineupPlayer {
  /** Stable slot ID within this lineup. */
  slotId: string;
  /** Optional reference to a local squad player; omitted for ad-hoc or shared players. */
  playerId?: string;
  /** True when the tactical slot has no player assigned yet. */
  isEmpty?: boolean;
  /** Snapshot of the player's display name at the time of lineup creation/edit. */
  name: string;
  /** Snapshot of the player's shirt number (undefined when slot is empty). */
  shirtNumber?: number;
  /** Normalized canonical vertical X coordinate (0-100). */
  x: number;
  /** Normalized canonical vertical Y coordinate (0-100, where 0 is top attacking goal, 100 is bottom own goal). */
  y: number;
  /** Tactical role label (dynamically updated from pitch zone or formation preset). */
  role?: PositionCode;
}

export interface LineupSubstitute {
  id: string;
  playerId?: string;
  name: string;
  shirtNumber: number;
  preferredPositions?: PositionCode[];
  /** @deprecated Legacy v1 field. */
  preferredPosition?: LegacyPreferredPosition;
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
  role: PositionCode;
  isGoalkeeper: boolean;
  x: number;
  y: number;
}

export interface FormationDefinition {
  id: FormationId;
  label: string;
  slots: FormationSlot[];
}

export interface CustomFormation {
  id: `custom-${string}`;
  label: string;
  slots: FormationSlot[];
  createdAt: string;
  updatedAt: string;
}

export interface SharePayloadV1 {
  v: 1;
  name: string;
  opponent?: string;
  matchDate?: string;
  formation: FormationId;
  pitchOrientation: PitchOrientation;
  startingPlayers: Array<{
    isEmpty?: boolean;
    name: string;
    shirtNumber?: number;
    x: number;
    y: number;
    role?: string;
  }>;
  substitutes: Array<{
    name: string;
    shirtNumber: number;
    preferredPositions?: PositionCode[];
    preferredPosition?: LegacyPreferredPosition;
  }>;
  notes?: string;
}

export interface SharedSquadPlayer {
  name: string;
  shirtNumber: number;
  preferredPositions: PositionCode[];
}

export interface SquadSharePayloadV1 {
  v: 1;
  squadName?: string;
  players: SharedSquadPlayer[];
}

export interface BackupFileV2 {
  version: 2;
  exportedAt: string;
  players: Player[];
  lineups: Lineup[];
  customFormations?: CustomFormation[];
}

export type BackupFile = BackupFileV2;
