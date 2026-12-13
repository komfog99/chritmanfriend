import { createInitialParticipants } from '../data/family';
import {
  generateConstrainedAssignments,
  getEligibleRecipientsForWheel,
  validateAssignments,
} from './matching';
import type {
  DrawAuditResult,
  EventMeta,
  EventStats,
  FamilyId,
  Participant,
  SecretAssignment,
} from '../types/santa';

const DB_NAME = 'FamilySecretSantaDB_v1';
const DB_VERSION = 1;
const STORE_PARTICIPANTS = 'participants';
const STORE_ASSIGNMENTS = 'assignments';
const STORE_META = 'meta';
const STORE_SESSIONS = 'sessions';

export const DEFAULT_ADMIN_PASSCODE = 'NORTHPOLE2026';

interface AdminSessionRecord {
  token: string;
  createdAt: string;
  expiresAt: number;
}

interface BackupPayload {
  version: 1;
  exportedAt: string;
  participants: Participant[];
  assignments: SecretAssignment[];
  meta: EventMeta;
}

// In-memory fallback if IndexedDB is blocked in a restricted sandbox iframe
let memoryMode = false;
const memParticipants = new Map<string, Participant>();
const memAssignments = new Map<string, SecretAssignment>();
let memMeta: EventMeta | null = null;
const memSessions = new Map<string, AdminSessionRecord>();

// Atomic in-process draw lock to prevent simultaneous duplicate draw actions
const activeDrawLocks = new Set<string>();

// Cross-tab real-time synchronization
const syncChannel: BroadcastChannel | null =
  typeof window !== 'undefined' && 'BroadcastChannel' in window
    ? new BroadcastChannel('family-secret-santa-db-sync')
    : null;

type SyncListener = () => void;
const syncListeners = new Set<SyncListener>();

if (syncChannel) {
  syncChannel.onmessage = () => {
    syncListeners.forEach((fn) => fn());
  };
}

export function subscribeToDbUpdates(listener: SyncListener): () => void {
  syncListeners.add(listener);
  return () => {
    syncListeners.delete(listener);
  };
}

function broadcastUpdate(): void {
  try {
    syncChannel?.postMessage({ type: 'DB_UPDATED', at: Date.now() });
  } catch {
    // ignore channel errors
  }
  syncListeners.forEach((fn) => fn());
}

export function nowTimestamp(): number {
  return Date.now();
}

function createId(prefix: string): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}-${hex}`;
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Deterministic fallback hash for non-secure contexts
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (memoryMode || typeof indexedDB === 'undefined') {
      reject(new Error('IDB_UNAVAILABLE'));
      return;
    }
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_PARTICIPANTS)) {
          db.createObjectStore(STORE_PARTICIPANTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_ASSIGNMENTS)) {
          db.createObjectStore(STORE_ASSIGNMENTS, { keyPath: 'giverId' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
          db.createObjectStore(STORE_SESSIONS, { keyPath: 'token' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
    } catch (err) {
      reject(err);
    }
  });
}

function idbGetAll<T>(store: IDBObjectStore): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

function idbGet<T>(store: IDBObjectStore, key: IDBValidKey): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

function waitForTx(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

let initPromise: Promise<void> | null = null;

export async function initDatabase(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = performInit().catch((err) => {
    initPromise = null;
    throw err;
  });
  return initPromise;
}

async function performInit(): Promise<void> {
  try {
    const db = await openDb();
    const tx = db.transaction([STORE_PARTICIPANTS, STORE_ASSIGNMENTS, STORE_META], 'readonly');
    const existingParticipants = await idbGetAll<Participant>(tx.objectStore(STORE_PARTICIPANTS));
    const existingAssignments = await idbGetAll<SecretAssignment>(tx.objectStore(STORE_ASSIGNMENTS));
    const existingMeta = await idbGet<EventMeta>(tx.objectStore(STORE_META), 'singleton');
    db.close();

    if (existingParticipants.length === 15 && existingAssignments.length === 15 && existingMeta) {
      const audit = validateAssignments(existingParticipants, existingAssignments);
      if (audit.valid) return;
    }

    const participants = existingParticipants.length === 15 ? existingParticipants : createInitialParticipants();
    const assignments = generateConstrainedAssignments(participants);
    const salt = existingMeta?.adminSalt ?? createId('salt');
    const passwordHash =
      existingMeta?.adminPasswordHash ?? (await sha256Hex(`${salt}:${DEFAULT_ADMIN_PASSCODE}`));
    const nowIso = new Date().toISOString();

    const meta: EventMeta = {
      key: 'singleton',
      eventId: existingMeta?.eventId ?? createId('xmas'),
      createdAt: existingMeta?.createdAt ?? nowIso,
      assignmentsGeneratedAt: nowIso,
      adminPasswordHash: passwordHash,
      adminSalt: salt,
      drawCount: participants.filter((p) => p.hasDrawn).length,
    };

    const writeDb = await openDb();
    const writeTx = writeDb.transaction(
      [STORE_PARTICIPANTS, STORE_ASSIGNMENTS, STORE_META],
      'readwrite',
    );
    const pStore = writeTx.objectStore(STORE_PARTICIPANTS);
    const aStore = writeTx.objectStore(STORE_ASSIGNMENTS);
    const mStore = writeTx.objectStore(STORE_META);

    pStore.clear();
    for (const p of participants) pStore.put(p);
    aStore.clear();
    for (const a of assignments) aStore.put(a);
    mStore.put(meta);

    await waitForTx(writeTx);
    writeDb.close();
  } catch {
    // Fallback to in-memory persistence if IndexedDB is unavailable
    memoryMode = true;
    if (memParticipants.size === 0) {
      const participants = createInitialParticipants();
      const assignments = generateConstrainedAssignments(participants);
      const salt = createId('salt');
      const passwordHash = await sha256Hex(`${salt}:${DEFAULT_ADMIN_PASSCODE}`);
      const nowIso = new Date().toISOString();
      for (const p of participants) memParticipants.set(p.id, p);
      for (const a of assignments) memAssignments.set(a.giverId, a);
      memMeta = {
        key: 'singleton',
        eventId: createId('xmas'),
        createdAt: nowIso,
        assignmentsGeneratedAt: nowIso,
        adminPasswordHash: passwordHash,
        adminSalt: salt,
        drawCount: 0,
      };
    }
  }
}

async function readAllRaw(): Promise<{
  participants: Participant[];
  assignments: SecretAssignment[];
  meta: EventMeta;
}> {
  await initDatabase();
  if (memoryMode) {
    return {
      participants: Array.from(memParticipants.values()).sort((a, b) => a.id.localeCompare(b.id)),
      assignments: Array.from(memAssignments.values()),
      meta: memMeta!,
    };
  }
  const db = await openDb();
  const tx = db.transaction([STORE_PARTICIPANTS, STORE_ASSIGNMENTS, STORE_META], 'readonly');
  const participants = (await idbGetAll<Participant>(tx.objectStore(STORE_PARTICIPANTS))).sort(
    (a, b) => a.id.localeCompare(b.id),
  );
  const assignments = await idbGetAll<SecretAssignment>(tx.objectStore(STORE_ASSIGNMENTS));
  const meta = (await idbGet<EventMeta>(tx.objectStore(STORE_META), 'singleton'))!;
  db.close();
  return { participants, assignments, meta };
}

/**
 * Public participant list: never includes secret assignment information.
 */
export async function getPublicParticipants(): Promise<Participant[]> {
  const { participants } = await readAllRaw();
  return participants.map((p) => ({ ...p }));
}

export async function getEventStats(): Promise<EventStats> {
  const { participants, assignments, meta } = await readAllRaw();
  const completed = participants.filter((p) => p.hasDrawn).length;
  const audit = validateAssignments(participants, assignments);
  return {
    total: participants.length,
    completed,
    pending: participants.length - completed,
    eventId: meta.eventId,
    assignmentsGeneratedAt: meta.assignmentsGeneratedAt,
    audit,
  };
}

/**
 * Returns ONLY the eligible candidates to display on the horizontal spinning reel
 * before the spin is committed. Never exposes which candidate is pre-assigned.
 */
export async function getWheelPreviewPool(participantId: string): Promise<{
  participant: Participant;
  eligiblePool: Participant[];
}> {
  const { participants, assignments } = await readAllRaw();
  const participant = participants.find((p) => p.id === participantId);
  if (!participant) {
    throw new Error('Participant not found.');
  }
  if (participant.hasDrawn) {
    throw new Error(`${participant.name} has already completed their Secret Santa draw.`);
  }

  const completedGiverIds = new Set(participants.filter((p) => p.hasDrawn).map((p) => p.id));
  const claimedRecipientIds = new Set(
    assignments
      .filter((a) => completedGiverIds.has(a.giverId))
      .map((a) => a.recipientId),
  );

  const eligiblePool = getEligibleRecipientsForWheel(participant, participants, claimedRecipientIds);
  return { participant, eligiblePool };
}

/**
 * Atomically executes a participant's draw inside a single database transaction.
 * Guarantees:
 * - Nobody can draw twice (even under simultaneous double-clicks or multiple tabs).
 * - Returns the pre-generated, backend-validated recipient for the spinning wheel to land on.
 */
export async function commitParticipantDraw(participantId: string): Promise<{
  giver: Participant;
  recipient: Participant;
  eligiblePool: Participant[];
}> {
  await initDatabase();

  if (activeDrawLocks.has(participantId)) {
    throw new Error('A draw is already in progress for this participant.');
  }
  activeDrawLocks.add(participantId);

  try {
    const nowIso = new Date().toISOString();

    if (memoryMode) {
      const giver = memParticipants.get(participantId);
      if (!giver) throw new Error('Participant not found.');
      if (giver.hasDrawn) throw new Error(`${giver.name} has already completed their draw.`);

      const assignment = memAssignments.get(participantId);
      if (!assignment) throw new Error('Assignment missing for participant.');

      const recipient = memParticipants.get(assignment.recipientId);
      if (!recipient) throw new Error('Assigned recipient not found.');

      const allParticipants = Array.from(memParticipants.values());
      const allAssignments = Array.from(memAssignments.values());
      const completedGiverIds = new Set(allParticipants.filter((p) => p.hasDrawn).map((p) => p.id));
      const claimedRecipientIds = new Set(
        allAssignments.filter((a) => completedGiverIds.has(a.giverId)).map((a) => a.recipientId),
      );
      const eligiblePool = getEligibleRecipientsForWheel(giver, allParticipants, claimedRecipientIds);

      const updatedGiver: Participant = { ...giver, hasDrawn: true, drawnAt: nowIso };
      memParticipants.set(giver.id, updatedGiver);
      memAssignments.set(giver.id, { ...assignment, revealedAt: nowIso });
      if (memMeta) {
        memMeta = { ...memMeta, drawCount: memMeta.drawCount + 1 };
      }

      broadcastUpdate();
      return { giver: updatedGiver, recipient: { ...recipient }, eligiblePool };
    }

    const db = await openDb();
    try {
      const tx = db.transaction(
        [STORE_PARTICIPANTS, STORE_ASSIGNMENTS, STORE_META],
        'readwrite',
      );
      const pStore = tx.objectStore(STORE_PARTICIPANTS);
      const aStore = tx.objectStore(STORE_ASSIGNMENTS);
      const mStore = tx.objectStore(STORE_META);

      const allParticipants = await idbGetAll<Participant>(pStore);
      const allAssignments = await idbGetAll<SecretAssignment>(aStore);
      const meta = await idbGet<EventMeta>(mStore, 'singleton');

      const giver = allParticipants.find((p) => p.id === participantId);
      if (!giver) {
        tx.abort();
        throw new Error('Participant not found.');
      }
      if (giver.hasDrawn) {
        tx.abort();
        throw new Error(`${giver.name} has already completed their Secret Santa draw.`);
      }

      const assignment = allAssignments.find((a) => a.giverId === participantId);
      if (!assignment) {
        tx.abort();
        throw new Error('Pre-generated assignment not found.');
      }

      const recipient = allParticipants.find((p) => p.id === assignment.recipientId);
      if (!recipient) {
        tx.abort();
        throw new Error('Assigned recipient not found.');
      }

      // Compute eligible pool BEFORE marking this participant drawn so their recipient is included
      const completedGiverIds = new Set(allParticipants.filter((p) => p.hasDrawn).map((p) => p.id));
      const claimedRecipientIds = new Set(
        allAssignments.filter((a) => completedGiverIds.has(a.giverId)).map((a) => a.recipientId),
      );
      const eligiblePool = getEligibleRecipientsForWheel(giver, allParticipants, claimedRecipientIds);

      const updatedGiver: Participant = { ...giver, hasDrawn: true, drawnAt: nowIso };
      pStore.put(updatedGiver);
      aStore.put({ ...assignment, revealedAt: nowIso });
      if (meta) {
        mStore.put({ ...meta, drawCount: completedGiverIds.size + 1 });
      }

      await waitForTx(tx);
      broadcastUpdate();
      return { giver: updatedGiver, recipient: { ...recipient }, eligiblePool };
    } finally {
      db.close();
    }
  } finally {
    activeDrawLocks.delete(participantId);
  }
}

/* ==========================================================================
   ADMINISTRATOR AUTHENTICATION & MANAGEMENT
   ========================================================================== */

export async function authenticateAdmin(passcode: string): Promise<string | null> {
  const { meta } = await readAllRaw();
  const candidateHash = await sha256Hex(`${meta.adminSalt}:${passcode.trim()}`);
  if (candidateHash !== meta.adminPasswordHash) {
    return null;
  }

  const session: AdminSessionRecord = {
    token: createId('adm'),
    createdAt: new Date().toISOString(),
    expiresAt: Date.now() + 1000 * 60 * 60 * 6, // 6 hours
  };

  if (memoryMode) {
    memSessions.set(session.token, session);
    return session.token;
  }

  const db = await openDb();
  const tx = db.transaction(STORE_SESSIONS, 'readwrite');
  tx.objectStore(STORE_SESSIONS).put(session);
  await waitForTx(tx);
  db.close();
  return session.token;
}

export async function verifyAdminSession(token: string | null): Promise<boolean> {
  if (!token) return false;
  await initDatabase();

  if (memoryMode) {
    const s = memSessions.get(token);
    return Boolean(s && s.expiresAt > Date.now());
  }

  const db = await openDb();
  const tx = db.transaction(STORE_SESSIONS, 'readonly');
  const s = await idbGet<AdminSessionRecord>(tx.objectStore(STORE_SESSIONS), token);
  db.close();
  return Boolean(s && s.expiresAt > Date.now());
}

export async function logoutAdmin(token: string | null): Promise<void> {
  if (!token) return;
  if (memoryMode) {
    memSessions.delete(token);
    return;
  }
  const db = await openDb();
  const tx = db.transaction(STORE_SESSIONS, 'readwrite');
  tx.objectStore(STORE_SESSIONS).delete(token);
  await waitForTx(tx);
  db.close();
}

async function assertAdmin(token: string | null): Promise<void> {
  const ok = await verifyAdminSession(token);
  if (!ok) {
    throw new Error('Unauthorized: valid administrator session required.');
  }
}

export async function adminChangePasscode(token: string, newPasscode: string): Promise<void> {
  await assertAdmin(token);
  if (newPasscode.trim().length < 6) {
    throw new Error('Passcode must be at least 6 characters.');
  }
  const { meta } = await readAllRaw();
  const newSalt = createId('salt');
  const newHash = await sha256Hex(`${newSalt}:${newPasscode.trim()}`);
  const updatedMeta: EventMeta = { ...meta, adminSalt: newSalt, adminPasswordHash: newHash };

  if (memoryMode) {
    memMeta = updatedMeta;
    return;
  }
  const db = await openDb();
  const tx = db.transaction(STORE_META, 'readwrite');
  tx.objectStore(STORE_META).put(updatedMeta);
  await waitForTx(tx);
  db.close();
}

export async function adminUpdateParticipant(
  token: string,
  participantId: string,
  updates: Partial<Pick<Participant, 'name' | 'familyId' | 'photo'>>,
): Promise<Participant> {
  await assertAdmin(token);
  const { participants, assignments, meta } = await readAllRaw();
  const idx = participants.findIndex((p) => p.id === participantId);
  if (idx === -1) throw new Error('Participant not found.');

  const current = participants[idx];
  const anyDrawn = participants.some((p) => p.hasDrawn);

  const nextFamilyId: FamilyId = updates.familyId ?? current.familyId;
  const familyChanged = nextFamilyId !== current.familyId;

  const updated: Participant = {
    ...current,
    name: updates.name !== undefined ? updates.name.trim() || current.name : current.name,
    familyId: nextFamilyId,
    photo: updates.photo !== undefined ? updates.photo : current.photo,
  };

  const nextParticipants = [...participants];
  nextParticipants[idx] = updated;

  let nextAssignments = assignments;
  let nextMeta = meta;

  if (familyChanged) {
    if (anyDrawn) {
      // Only allow family change after draws start if existing assignments remain valid
      const audit = validateAssignments(nextParticipants, assignments);
      if (!audit.valid) {
        throw new Error(
          'Cannot change family group after draws have started because it would violate an existing Secret Santa assignment. Reset the event first.',
        );
      }
    } else {
      // Regenerate & validate fresh assignments for the updated family structure
      nextAssignments = generateConstrainedAssignments(nextParticipants);
      nextMeta = { ...meta, assignmentsGeneratedAt: new Date().toISOString() };
    }
  }

  if (memoryMode) {
    memParticipants.set(updated.id, updated);
    if (nextAssignments !== assignments) {
      memAssignments.clear();
      for (const a of nextAssignments) memAssignments.set(a.giverId, a);
      memMeta = nextMeta;
    }
    broadcastUpdate();
    return updated;
  }

  const db = await openDb();
  const tx = db.transaction([STORE_PARTICIPANTS, STORE_ASSIGNMENTS, STORE_META], 'readwrite');
  tx.objectStore(STORE_PARTICIPANTS).put(updated);
  if (nextAssignments !== assignments) {
    const aStore = tx.objectStore(STORE_ASSIGNMENTS);
    aStore.clear();
    for (const a of nextAssignments) aStore.put(a);
    tx.objectStore(STORE_META).put(nextMeta);
  }
  await waitForTx(tx);
  db.close();
  broadcastUpdate();
  return updated;
}

export async function adminResetEvent(token: string, allowAfterDrawsStarted = false): Promise<EventStats> {
  await assertAdmin(token);
  const { participants, meta } = await readAllRaw();
  const completedCount = participants.filter((p) => p.hasDrawn).length;

  if (completedCount > 0 && !allowAfterDrawsStarted) {
    throw new Error(
      `${completedCount} participant(s) have already completed their draw. Confirm force reset to regenerate all 15 assignments.`,
    );
  }

  const resetParticipants: Participant[] = participants.map((p) => ({
    ...p,
    hasDrawn: false,
    drawnAt: null,
  }));

  const freshAssignments = generateConstrainedAssignments(resetParticipants);
  const nowIso = new Date().toISOString();
  const updatedMeta: EventMeta = {
    ...meta,
    eventId: createId('xmas'),
    assignmentsGeneratedAt: nowIso,
    drawCount: 0,
  };

  if (memoryMode) {
    memParticipants.clear();
    for (const p of resetParticipants) memParticipants.set(p.id, p);
    memAssignments.clear();
    for (const a of freshAssignments) memAssignments.set(a.giverId, a);
    memMeta = updatedMeta;
    broadcastUpdate();
    return getEventStats();
  }

  const db = await openDb();
  const tx = db.transaction([STORE_PARTICIPANTS, STORE_ASSIGNMENTS, STORE_META], 'readwrite');
  const pStore = tx.objectStore(STORE_PARTICIPANTS);
  const aStore = tx.objectStore(STORE_ASSIGNMENTS);
  pStore.clear();
  for (const p of resetParticipants) pStore.put(p);
  aStore.clear();
  for (const a of freshAssignments) aStore.put(a);
  tx.objectStore(STORE_META).put(updatedMeta);
  await waitForTx(tx);
  db.close();
  broadcastUpdate();
  return getEventStats();
}

export async function adminRunAudit(token: string): Promise<DrawAuditResult> {
  await assertAdmin(token);
  const { participants, assignments } = await readAllRaw();
  return validateAssignments(participants, assignments);
}

export async function adminExportBackup(token: string): Promise<string> {
  await assertAdmin(token);
  const { participants, assignments, meta } = await readAllRaw();
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    participants,
    assignments,
    meta,
  };
  return JSON.stringify(payload, null, 2);
}

export async function adminImportBackup(token: string, rawJson: string): Promise<EventStats> {
  await assertAdmin(token);
  const parsed = JSON.parse(rawJson) as BackupPayload;
  if (
    !parsed ||
    parsed.version !== 1 ||
    !Array.isArray(parsed.participants) ||
    !Array.isArray(parsed.assignments) ||
    !parsed.meta
  ) {
    throw new Error('Invalid backup file format.');
  }

  const audit = validateAssignments(parsed.participants, parsed.assignments);
  if (!audit.valid) {
    throw new Error(`Backup failed integrity check: ${audit.errors.join('; ')}`);
  }

  if (memoryMode) {
    memParticipants.clear();
    for (const p of parsed.participants) memParticipants.set(p.id, p);
    memAssignments.clear();
    for (const a of parsed.assignments) memAssignments.set(a.giverId, a);
    memMeta = parsed.meta;
    broadcastUpdate();
    return getEventStats();
  }

  const db = await openDb();
  const tx = db.transaction([STORE_PARTICIPANTS, STORE_ASSIGNMENTS, STORE_META], 'readwrite');
  const pStore = tx.objectStore(STORE_PARTICIPANTS);
  const aStore = tx.objectStore(STORE_ASSIGNMENTS);
  pStore.clear();
  for (const p of parsed.participants) pStore.put(p);
  aStore.clear();
  for (const a of parsed.assignments) aStore.put(a);
  tx.objectStore(STORE_META).put(parsed.meta);
  await waitForTx(tx);
  db.close();
  broadcastUpdate();
  return getEventStats();
}
