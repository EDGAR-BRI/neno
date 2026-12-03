import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export type RsvpStatus = 'pending' | 'si' | 'no';

export type StorageMode = 'neon' | 'redis' | 'vercel-tmp-json' | 'local-json';

export const MAX_PHOTO_DATA_LENGTH = 300_000;
const DATA_URL_IMAGE_RE = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export interface InvitationRecord {
  id: string;
  name: string;
  passes: number | null;
  sent: boolean;
  rsvpStatus: RsvpStatus;
  karaokeSong: string;
  rsvpMessage: string;
  hasPhoto: boolean;
  createdAt: string;
  confirmedAt: string | null;
}

interface StoredInvitationRecord extends InvitationRecord {
  photoData: string;
}

export interface InvitationPatch {
  sent?: boolean;
  name?: string;
  passes?: number | null;
  rsvpStatus?: RsvpStatus;
  karaokeSong?: string;
  rsvpMessage?: string;
  photoData?: string | null;
}

export interface RsvpUpsertInput {
  id?: string;
  name: string;
  passes: number | null;
  status: 'si' | 'no';
  song: string;
  message: string;
  photoData?: string | null;
}

export interface LinkSyncInput {
  id?: string;
  name: string;
  passes: number | null;
  status?: 'si' | 'no';
  song?: string;
  message?: string;
}

const REDIS_KEY = 'nayed17:invitations';
const LOCAL_DATA_FILE = path.join(process.cwd(), 'data', 'invitations.json');
const VERCEL_TMP_FILE = '/tmp/nayed17-invitations.json';

type SqlClient = NeonQueryFunction<false, false>;

let schemaReadyPromise: Promise<void> | null = null;
let schemaReadyUrl = '';

function getDatabaseUrl(): string {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    import.meta.env.DATABASE_URL ||
    import.meta.env.POSTGRES_URL ||
    ''
  ).trim();
}

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    import.meta.env.UPSTASH_REDIS_REST_URL ||
    import.meta.env.KV_REST_API_URL ||
    '';

  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    import.meta.env.UPSTASH_REDIS_REST_TOKEN ||
    import.meta.env.KV_REST_API_TOKEN ||
    '';

  if (url && token) {
    return { url: url.replace(/\/+$/, ''), token };
  }
  return null;
}

function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL);
}

function getJsonFilePath(): string {
  return isVercelRuntime() ? VERCEL_TMP_FILE : LOCAL_DATA_FILE;
}

export function getStorageMode(): StorageMode {
  if (getDatabaseUrl()) return 'neon';
  if (getRedisConfig()) return 'redis';
  return isVercelRuntime() ? 'vercel-tmp-json' : 'local-json';
}

export function createRecordId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function sanitizePasses(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 1) {
    return Math.min(20, Math.floor(value));
  }
  return null;
}

export function isValidPhotoData(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_PHOTO_DATA_LENGTH && DATA_URL_IMAGE_RE.test(trimmed);
}

export function sanitizePhotoData(value: unknown): string | null {
  if (value === undefined) return null;
  if (value === '' || value === null) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (isValidPhotoData(trimmed)) {
      return trimmed;
    }
  }
  return '';
}

function sanitizeStoredRecords(raw: unknown): StoredInvitationRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const rsvpStatus: RsvpStatus =
        item.rsvpStatus === 'si' || item.rsvpStatus === 'no' ? item.rsvpStatus : 'pending';
      const photoData =
        typeof item.photoData === 'string' && isValidPhotoData(item.photoData)
          ? item.photoData.trim()
          : '';

      return {
        id: typeof item.id === 'string' && item.id ? item.id : createRecordId(),
        name: typeof item.name === 'string' ? item.name.slice(0, 60) : 'Invitado',
        passes: sanitizePasses(item.passes),
        sent: Boolean(item.sent),
        rsvpStatus,
        karaokeSong: typeof item.karaokeSong === 'string' ? item.karaokeSong.slice(0, 120) : '',
        rsvpMessage: typeof item.rsvpMessage === 'string' ? item.rsvpMessage.slice(0, 300) : '',
        photoData,
        hasPhoto: Boolean(photoData),
        createdAt:
          typeof item.createdAt === 'string' && item.createdAt
            ? item.createdAt
            : new Date().toISOString(),
        confirmedAt: typeof item.confirmedAt === 'string' ? item.confirmedAt : null
      };
    });
}

function toPublicRecord(rec: StoredInvitationRecord): InvitationRecord {
  const { photoData: _omit, ...publicRecord } = rec;
  return {
    ...publicRecord,
    hasPhoto: Boolean(rec.photoData || rec.hasPhoto)
  };
}

export function sanitizeRecords(raw: unknown): InvitationRecord[] {
  return sanitizeStoredRecords(raw).map(toPublicRecord);
}

function toIsoTimestamp(value: unknown, fallback: string): string;
function toIsoTimestamp(value: unknown, fallback: null): string | null;
function toIsoTimestamp(value: unknown, fallback: string | null): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? fallback : value.toISOString();
  }
  if (typeof value === 'string' && value) {
    return value;
  }
  return fallback;
}

function mapRowToRecord(row: Record<string, unknown>): InvitationRecord {
  const rsvpStatus: RsvpStatus =
    row.rsvp_status === 'si' || row.rsvp_status === 'no' ? row.rsvp_status : 'pending';

  return {
    id: typeof row.id === 'string' && row.id ? row.id : createRecordId(),
    name: typeof row.name === 'string' ? row.name.slice(0, 60) : 'Invitado',
    passes: sanitizePasses(row.passes),
    sent: Boolean(row.sent),
    rsvpStatus,
    karaokeSong: typeof row.karaoke_song === 'string' ? row.karaoke_song.slice(0, 120) : '',
    rsvpMessage: typeof row.rsvp_message === 'string' ? row.rsvp_message.slice(0, 300) : '',
    hasPhoto: Boolean(row.has_photo),
    createdAt: toIsoTimestamp(row.created_at, new Date().toISOString()),
    confirmedAt: toIsoTimestamp(row.confirmed_at, null)
  };
}

async function ensureSchema(sql: SqlClient, dbUrl: string): Promise<void> {
  if (!schemaReadyPromise || schemaReadyUrl !== dbUrl) {
    schemaReadyUrl = dbUrl;
    schemaReadyPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS invitations (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          passes INTEGER,
          sent BOOLEAN NOT NULL DEFAULT FALSE,
          rsvp_status TEXT NOT NULL DEFAULT 'pending',
          karaoke_song TEXT NOT NULL DEFAULT '',
          rsvp_message TEXT NOT NULL DEFAULT '',
          photo_data TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          confirmed_at TIMESTAMPTZ
        )
      `;
      await sql`ALTER TABLE invitations ADD COLUMN IF NOT EXISTS photo_data TEXT NOT NULL DEFAULT ''`;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}

async function getReadyNeonClient(): Promise<SqlClient | null> {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) return null;
  const sql = neon(dbUrl);
  await ensureSchema(sql, dbUrl);
  return sql;
}

async function readAllNeon(sql: SqlClient): Promise<InvitationRecord[]> {
  const rows = await sql`
    SELECT
      id,
      name,
      passes,
      sent,
      rsvp_status,
      karaoke_song,
      rsvp_message,
      (photo_data <> '') AS has_photo,
      created_at,
      confirmed_at
    FROM invitations
    ORDER BY created_at DESC, id DESC
  `;
  return rows.map((row) => mapRowToRecord(row));
}

async function insertRowsNeon(
  sql: SqlClient,
  records: Array<InvitationRecord & { photoData?: string }>
): Promise<void> {
  for (const rec of records) {
    await sql`
      INSERT INTO invitations (
        id, name, passes, sent, rsvp_status, karaoke_song, rsvp_message, photo_data, created_at, confirmed_at
      )
      VALUES (
        ${rec.id},
        ${rec.name},
        ${rec.passes},
        ${rec.sent},
        ${rec.rsvpStatus},
        ${rec.karaokeSong},
        ${rec.rsvpMessage},
        ${rec.photoData ?? ''},
        ${rec.createdAt},
        ${rec.confirmedAt}
      )
      ON CONFLICT (id) DO NOTHING
    `;
  }
}

function applyInvitationPatch<T extends InvitationRecord & { photoData?: string }>(
  current: T,
  patch: InvitationPatch
): T {
  const hasStatusChange =
    patch.rsvpStatus === 'pending' || patch.rsvpStatus === 'si' || patch.rsvpStatus === 'no';
  const nextPhoto = sanitizePhotoData(patch.photoData);

  return {
    ...current,
    ...(typeof patch.sent === 'boolean' ? { sent: patch.sent } : {}),
    ...(typeof patch.name === 'string' && patch.name.trim()
      ? { name: patch.name.trim().slice(0, 60) }
      : {}),
    ...(patch.passes !== undefined ? { passes: sanitizePasses(patch.passes) } : {}),
    ...(hasStatusChange
      ? {
          rsvpStatus: patch.rsvpStatus,
          confirmedAt:
            patch.rsvpStatus === 'pending' ? null : current.confirmedAt || new Date().toISOString()
        }
      : {}),
    ...(typeof patch.karaokeSong === 'string'
      ? { karaokeSong: patch.karaokeSong.trim().slice(0, 120) }
      : {}),
    ...(typeof patch.rsvpMessage === 'string'
      ? { rsvpMessage: patch.rsvpMessage.trim().slice(0, 300) }
      : {}),
    ...(nextPhoto !== null
      ? {
          photoData: nextPhoto,
          hasPhoto: Boolean(nextPhoto)
        }
      : {})
  };
}

function buildStoredRsvpRecord(
  current: StoredInvitationRecord | null,
  input: RsvpUpsertInput,
  now: string
): StoredInvitationRecord {
  const nextPhoto = sanitizePhotoData(input.photoData);

  if (current) {
    const resolvedPhoto = nextPhoto !== null ? nextPhoto : current.photoData;
    return {
      ...current,
      name: current.name || input.name || 'Invitado',
      passes: current.passes ?? input.passes,
      sent: true,
      rsvpStatus: input.status,
      karaokeSong: input.song,
      rsvpMessage: input.message,
      photoData: resolvedPhoto,
      hasPhoto: Boolean(resolvedPhoto),
      confirmedAt: now
    };
  }

  const cleanId = typeof input.id === 'string' ? input.id.trim().slice(0, 64) : '';
  const resolvedPhoto = nextPhoto ?? '';
  return {
    id: cleanId || createRecordId(),
    name: input.name || 'Invitado sin nombre',
    passes: input.passes,
    sent: true,
    rsvpStatus: input.status,
    karaokeSong: input.song,
    rsvpMessage: input.message,
    photoData: resolvedPhoto,
    hasPhoto: Boolean(resolvedPhoto),
    createdAt: now,
    confirmedAt: now
  };
}

async function findNeonInvitation(
  sql: SqlClient,
  id: string,
  name: string
): Promise<InvitationRecord | null> {
  let matchedRows: Record<string, unknown>[] = [];
  if (id) {
    matchedRows = await sql`
      SELECT
        id,
        name,
        passes,
        sent,
        rsvp_status,
        karaoke_song,
        rsvp_message,
        (photo_data <> '') AS has_photo,
        created_at,
        confirmed_at
      FROM invitations
      WHERE id = ${id}
      LIMIT 1
    `;
  }
  if (matchedRows.length === 0 && name) {
    const normalized = normalizeName(name);
    matchedRows = await sql`
      SELECT
        id,
        name,
        passes,
        sent,
        rsvp_status,
        karaoke_song,
        rsvp_message,
        (photo_data <> '') AS has_photo,
        created_at,
        confirmed_at
      FROM invitations
      WHERE LOWER(REGEXP_REPLACE(BTRIM(name), '\\s+', ' ', 'g')) = ${normalized}
      LIMIT 1
    `;
  }
  return matchedRows.length > 0 ? mapRowToRecord(matchedRows[0]) : null;
}

async function updateRowNeon(
  sql: SqlClient,
  record: InvitationRecord,
  nextPhotoData: string | null
): Promise<void> {
  if (nextPhotoData !== null) {
    await sql`
      UPDATE invitations
      SET
        name = ${record.name},
        passes = ${record.passes},
        sent = ${record.sent},
        rsvp_status = ${record.rsvpStatus},
        karaoke_song = ${record.karaokeSong},
        rsvp_message = ${record.rsvpMessage},
        photo_data = ${nextPhotoData},
        confirmed_at = ${record.confirmedAt}
      WHERE id = ${record.id}
    `;
    return;
  }

  await sql`
    UPDATE invitations
    SET
      name = ${record.name},
      passes = ${record.passes},
      sent = ${record.sent},
      rsvp_status = ${record.rsvpStatus},
      karaoke_song = ${record.karaokeSong},
      rsvp_message = ${record.rsvpMessage},
      confirmed_at = ${record.confirmedAt}
    WHERE id = ${record.id}
  `;
}

function findFallbackInvitationIndex(
  existing: StoredInvitationRecord[],
  id: string,
  name: string
): number {
  let matchIndex = -1;
  if (id) {
    matchIndex = existing.findIndex((item) => item.id === id);
  }
  if (matchIndex === -1 && name) {
    const normalized = normalizeName(name);
    matchIndex = existing.findIndex((item) => normalizeName(item.name) === normalized);
  }
  return matchIndex;
}

async function readJsonFromFile(filePath: string): Promise<StoredInvitationRecord[]> {
  const content = await readFile(filePath, 'utf-8');
  return sanitizeStoredRecords(JSON.parse(content));
}

async function readFallbackStoredInvitations(): Promise<StoredInvitationRecord[]> {
  const redis = getRedisConfig();
  if (redis) {
    const res = await fetch(`${redis.url}/get/${encodeURIComponent(REDIS_KEY)}`, {
      headers: { Authorization: `Bearer ${redis.token}` },
      cache: 'no-store'
    });
    if (!res.ok) {
      throw new Error(`Redis read error (${res.status})`);
    }
    const payload = (await res.json()) as { result?: string | null };
    if (!payload.result) return [];
    try {
      return sanitizeStoredRecords(JSON.parse(payload.result));
    } catch {
      return [];
    }
  }

  const primaryPath = getJsonFilePath();
  try {
    return await readJsonFromFile(primaryPath);
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      // If running with read-only project root fallback, try /tmp
      if (primaryPath !== VERCEL_TMP_FILE) {
        try {
          return await readJsonFromFile(VERCEL_TMP_FILE);
        } catch {
          return [];
        }
      }
      return [];
    }
    throw err;
  }
}

async function writeFallbackStoredInvitations(records: StoredInvitationRecord[]): Promise<void> {
  const clean = sanitizeStoredRecords(records);
  const redis = getRedisConfig();

  if (redis) {
    const res = await fetch(redis.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redis.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(['SET', REDIS_KEY, JSON.stringify(clean)])
    });
    if (!res.ok) {
      throw new Error(`Redis write error (${res.status})`);
    }
    return;
  }

  const json = JSON.stringify(clean, null, 2);
  const primaryPath = getJsonFilePath();
  try {
    await mkdir(path.dirname(primaryPath), { recursive: true });
    await writeFile(primaryPath, json, 'utf-8');
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if ((code === 'EROFS' || code === 'EACCES') && primaryPath !== VERCEL_TMP_FILE) {
      await writeFile(VERCEL_TMP_FILE, json, 'utf-8');
      return;
    }
    throw err;
  }
}

export async function readInvitations(): Promise<InvitationRecord[]> {
  const sql = await getReadyNeonClient();
  if (sql) {
    return readAllNeon(sql);
  }
  const stored = await readFallbackStoredInvitations();
  return stored.map(toPublicRecord);
}

export async function readInvitationPhoto(
  id: string
): Promise<{ name: string; photoData: string } | null> {
  const cleanId = id.trim().slice(0, 64);
  if (!cleanId) return null;

  const sql = await getReadyNeonClient();
  if (sql) {
    const rows = await sql`
      SELECT name, photo_data
      FROM invitations
      WHERE id = ${cleanId}
      LIMIT 1
    `;
    if (rows.length === 0) return null;
    const row = rows[0];
    const photoData =
      typeof row.photo_data === 'string' && isValidPhotoData(row.photo_data)
        ? row.photo_data.trim()
        : '';
    if (!photoData) return null;
    return {
      name: typeof row.name === 'string' && row.name ? row.name : 'Invitado',
      photoData
    };
  }

  const stored = await readFallbackStoredInvitations();
  const found = stored.find((item) => item.id === cleanId);
  if (!found || !found.photoData) return null;
  return {
    name: found.name || 'Invitado',
    photoData: found.photoData
  };
}

export async function insertInvitations(records: InvitationRecord[]): Promise<InvitationRecord[]> {
  const cleanStored = sanitizeStoredRecords(records);
  const sql = await getReadyNeonClient();
  if (sql) {
    if (cleanStored.length > 0) {
      await insertRowsNeon(sql, cleanStored);
    }
    return readAllNeon(sql);
  }

  const existing = await readFallbackStoredInvitations();
  const seenIds = new Set(existing.map((item) => item.id));
  const newRecords = cleanStored.filter((item) => {
    if (seenIds.has(item.id)) return false;
    seenIds.add(item.id);
    return true;
  });
  if (newRecords.length === 0) return existing.map(toPublicRecord);
  const updatedList = [...newRecords, ...existing];
  await writeFallbackStoredInvitations(updatedList);
  return updatedList.map(toPublicRecord);
}

export async function restoreInvitationsIfEmpty(
  records: unknown[]
): Promise<InvitationRecord[]> {
  const restored = sanitizeStoredRecords(records);
  const sql = await getReadyNeonClient();
  if (sql) {
    const countRows = await sql`SELECT COUNT(*)::int AS count FROM invitations`;
    const count = Number(countRows[0]?.count ?? 0);
    if (count === 0 && restored.length > 0) {
      await insertRowsNeon(sql, restored);
    }
    return readAllNeon(sql);
  }

  const existing = await readFallbackStoredInvitations();
  if (existing.length > 0) return existing.map(toPublicRecord);
  if (restored.length > 0) {
    await writeFallbackStoredInvitations(restored);
  }
  return restored.map(toPublicRecord);
}

export async function updateInvitation(
  id: string,
  patch: InvitationPatch
): Promise<{ updated: InvitationRecord | null; invitations: InvitationRecord[] }> {
  const nextPhotoData = sanitizePhotoData(patch.photoData);
  const sql = await getReadyNeonClient();
  if (sql) {
    const rows = await sql`
      SELECT
        id,
        name,
        passes,
        sent,
        rsvp_status,
        karaoke_song,
        rsvp_message,
        (photo_data <> '') AS has_photo,
        created_at,
        confirmed_at
      FROM invitations
      WHERE id = ${id}
      LIMIT 1
    `;
    if (rows.length === 0) {
      return { updated: null, invitations: [] };
    }

    const current = mapRowToRecord(rows[0]);
    const updated = applyInvitationPatch(current, patch);
    await updateRowNeon(sql, updated, nextPhotoData);

    return { updated, invitations: await readAllNeon(sql) };
  }

  const existing = await readFallbackStoredInvitations();
  const index = existing.findIndex((item) => item.id === id);
  if (index === -1) {
    return { updated: null, invitations: existing.map(toPublicRecord) };
  }

  const updatedStored = applyInvitationPatch(existing[index], patch);
  const nextList = [...existing];
  nextList[index] = updatedStored;
  await writeFallbackStoredInvitations(nextList);

  return { updated: toPublicRecord(updatedStored), invitations: nextList.map(toPublicRecord) };
}

export async function upsertRsvp(input: RsvpUpsertInput): Promise<InvitationRecord> {
  const now = new Date().toISOString();
  const cleanId = typeof input.id === 'string' ? input.id.trim().slice(0, 64) : '';
  const nextPhoto = sanitizePhotoData(input.photoData);
  const sql = await getReadyNeonClient();
  if (sql) {
    const current = await findNeonInvitation(sql, cleanId, input.name);
    if (current) {
      const hasPhoto = nextPhoto !== null ? Boolean(nextPhoto) : current.hasPhoto;
      const saved: InvitationRecord = {
        ...current,
        name: current.name || input.name || 'Invitado',
        passes: current.passes ?? input.passes,
        sent: true,
        rsvpStatus: input.status,
        karaokeSong: input.song,
        rsvpMessage: input.message,
        hasPhoto,
        confirmedAt: now
      };
      await updateRowNeon(sql, saved, nextPhoto);
      return saved;
    }

    const newRecord: StoredInvitationRecord = buildStoredRsvpRecord(null, input, now);
    await insertRowsNeon(sql, [newRecord]);
    return toPublicRecord(newRecord);
  }

  const existing = await readFallbackStoredInvitations();
  const matchIndex = findFallbackInvitationIndex(existing, cleanId, input.name);

  const current = matchIndex !== -1 ? existing[matchIndex] : null;
  const saved = buildStoredRsvpRecord(current, input, now);
  const nextList = [...existing];

  if (matchIndex !== -1) {
    nextList[matchIndex] = saved;
  } else {
    nextList.unshift(saved);
  }

  await writeFallbackStoredInvitations(nextList);
  return toPublicRecord(saved);
}

export async function ensureInvitationFromLink(
  input: LinkSyncInput
): Promise<InvitationRecord | null> {
  const cleanId = typeof input.id === 'string' ? input.id.trim().slice(0, 64) : '';
  const cleanName = typeof input.name === 'string' ? input.name.trim().slice(0, 60) : '';
  if (!cleanName && !cleanId) return null;

  const cleanPasses = sanitizePasses(input.passes);
  const hasStatus = input.status === 'si' || input.status === 'no';
  const cleanStatus: RsvpStatus = hasStatus ? input.status! : 'pending';
  const cleanSong =
    input.status === 'si' && typeof input.song === 'string' ? input.song.trim().slice(0, 120) : '';
  const cleanMessage =
    typeof input.message === 'string' ? input.message.trim().slice(0, 300) : '';
  const now = new Date().toISOString();

  const buildRecoveredRecord = (
    current: StoredInvitationRecord | null
  ): StoredInvitationRecord => {
    if (!current) {
      return {
        id: cleanId || createRecordId(),
        name: cleanName || 'Invitado',
        passes: cleanPasses,
        sent: true,
        rsvpStatus: cleanStatus,
        karaokeSong: cleanSong,
        rsvpMessage: cleanMessage,
        photoData: '',
        hasPhoto: false,
        createdAt: now,
        confirmedAt: hasStatus ? now : null
      };
    }

    return {
      ...current,
      name: current.name || cleanName || 'Invitado',
      passes: current.passes ?? cleanPasses,
      sent: true,
      rsvpStatus: input.status!,
      karaokeSong: cleanSong,
      rsvpMessage: cleanMessage,
      confirmedAt: now
    };
  };

  const sql = await getReadyNeonClient();
  if (sql) {
    const current = await findNeonInvitation(sql, cleanId, cleanName);
    if (!current) {
      const created = buildRecoveredRecord(null);
      await insertRowsNeon(sql, [created]);
      return (await findNeonInvitation(sql, created.id, created.name)) ?? toPublicRecord(created);
    }

    if (hasStatus && current.rsvpStatus === 'pending') {
      const updated: InvitationRecord = {
        ...current,
        name: current.name || cleanName || 'Invitado',
        passes: current.passes ?? cleanPasses,
        sent: true,
        rsvpStatus: input.status!,
        karaokeSong: cleanSong,
        rsvpMessage: cleanMessage,
        confirmedAt: now
      };
      await updateRowNeon(sql, updated, null);
      return updated;
    }

    return current;
  }

  const existing = await readFallbackStoredInvitations();
  const matchIndex = findFallbackInvitationIndex(existing, cleanId, cleanName);

  if (matchIndex === -1) {
    const created = buildRecoveredRecord(null);
    await writeFallbackStoredInvitations([created, ...existing]);
    return toPublicRecord(created);
  }

  const current = existing[matchIndex];
  if (hasStatus && current.rsvpStatus === 'pending') {
    const updated = buildRecoveredRecord(current);
    const nextList = [...existing];
    nextList[matchIndex] = updated;
    await writeFallbackStoredInvitations(nextList);
    return toPublicRecord(updated);
  }

  return toPublicRecord(current);
}

export async function importInvitationsMerge(
  rawRecords: unknown[]
): Promise<{ importedCount: number; invitations: InvitationRecord[] }> {
  const clean = sanitizeStoredRecords(rawRecords);
  if (clean.length === 0) {
    return { importedCount: 0, invitations: await readInvitations() };
  }

  const sql = await getReadyNeonClient();
  if (sql) {
    for (const rec of clean) {
      await sql`
        INSERT INTO invitations (
          id, name, passes, sent, rsvp_status, karaoke_song, rsvp_message, photo_data, created_at, confirmed_at
        )
        VALUES (
          ${rec.id},
          ${rec.name},
          ${rec.passes},
          ${rec.sent},
          ${rec.rsvpStatus},
          ${rec.karaokeSong},
          ${rec.rsvpMessage},
          ${rec.photoData},
          ${rec.createdAt},
          ${rec.confirmedAt}
        )
        ON CONFLICT (id) DO UPDATE SET
          sent = invitations.sent OR EXCLUDED.sent,
          rsvp_status = CASE
            WHEN invitations.rsvp_status = 'pending' AND EXCLUDED.rsvp_status <> 'pending'
            THEN EXCLUDED.rsvp_status
            ELSE invitations.rsvp_status
          END,
          karaoke_song = CASE
            WHEN invitations.karaoke_song = '' AND EXCLUDED.karaoke_song <> ''
            THEN EXCLUDED.karaoke_song
            ELSE invitations.karaoke_song
          END,
          rsvp_message = CASE
            WHEN invitations.rsvp_message = '' AND EXCLUDED.rsvp_message <> ''
            THEN EXCLUDED.rsvp_message
            ELSE invitations.rsvp_message
          END,
          photo_data = CASE
            WHEN invitations.photo_data = '' AND EXCLUDED.photo_data <> ''
            THEN EXCLUDED.photo_data
            ELSE invitations.photo_data
          END,
          confirmed_at = COALESCE(invitations.confirmed_at, EXCLUDED.confirmed_at)
      `;
    }
    return { importedCount: clean.length, invitations: await readAllNeon(sql) };
  }

  const existing = await readFallbackStoredInvitations();
  const byId = new Map<string, number>();
  const nextList = [...existing];
  nextList.forEach((item, idx) => byId.set(item.id, idx));

  const newEntries: StoredInvitationRecord[] = [];
  for (const rec of clean) {
    const existingIdx = byId.get(rec.id);
    if (existingIdx === undefined) {
      newEntries.push(rec);
      byId.set(rec.id, -1);
      continue;
    }

    if (existingIdx >= 0) {
      const current = nextList[existingIdx];
      const mergedPhoto = !current.photoData && rec.photoData ? rec.photoData : current.photoData;
      nextList[existingIdx] = {
        ...current,
        sent: current.sent || rec.sent,
        rsvpStatus:
          current.rsvpStatus === 'pending' && rec.rsvpStatus !== 'pending'
            ? rec.rsvpStatus
            : current.rsvpStatus,
        karaokeSong: !current.karaokeSong && rec.karaokeSong ? rec.karaokeSong : current.karaokeSong,
        rsvpMessage: !current.rsvpMessage && rec.rsvpMessage ? rec.rsvpMessage : current.rsvpMessage,
        photoData: mergedPhoto,
        hasPhoto: Boolean(mergedPhoto),
        confirmedAt: current.confirmedAt ?? rec.confirmedAt
      };
    }
  }

  const mergedList = [...newEntries, ...nextList];
  await writeFallbackStoredInvitations(mergedList);
  return { importedCount: clean.length, invitations: mergedList.map(toPublicRecord) };
}

export async function deleteInvitation(id: string): Promise<InvitationRecord[]> {
  const sql = await getReadyNeonClient();
  if (sql) {
    await sql`DELETE FROM invitations WHERE id = ${id}`;
    return readAllNeon(sql);
  }

  const existing = await readFallbackStoredInvitations();
  const nextList = existing.filter((item) => item.id !== id);
  await writeFallbackStoredInvitations(nextList);
  return nextList.map(toPublicRecord);
}

export async function deleteAllInvitations(): Promise<InvitationRecord[]> {
  const sql = await getReadyNeonClient();
  if (sql) {
    await sql`DELETE FROM invitations`;
    return [];
  }

  await writeFallbackStoredInvitations([]);
  return [];
}
