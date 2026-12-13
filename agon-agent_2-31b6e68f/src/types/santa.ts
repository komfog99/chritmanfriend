export type FamilyId = 1 | 2 | 3 | 4 | 5;

export interface FamilyGroup {
  id: FamilyId;
  name: string;
  accentColor: string;
  badgeBg: string;
}

export interface Participant {
  id: string;
  name: string;
  familyId: FamilyId;
  photo: string;
  hasDrawn: boolean;
  drawnAt: string | null;
}

export interface SecretAssignment {
  giverId: string;
  recipientId: string;
  createdAt: string;
  revealedAt: string | null;
}

export interface DrawAuditResult {
  valid: boolean;
  totalParticipants: number;
  totalAssignments: number;
  selfAssignments: number;
  sameFamilyAssignments: number;
  duplicateRecipients: number;
  missingGivers: number;
  missingRecipients: number;
  errors: string[];
}

export interface EventMeta {
  key: 'singleton';
  eventId: string;
  createdAt: string;
  assignmentsGeneratedAt: string;
  adminPasswordHash: string;
  adminSalt: string;
  drawCount: number;
}

export interface EventStats {
  total: number;
  completed: number;
  pending: number;
  eventId: string;
  assignmentsGeneratedAt: string;
  audit: DrawAuditResult;
}

export type AppScreen =
  | 'welcome'
  | 'select'
  | 'transition'
  | 'wheel'
  | 'reveal'
  | 'admin';

export interface AudioPreferences {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  volume: number;
}
