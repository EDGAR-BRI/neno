import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export type RsvpStatus = 'pending' | 'si' | 'no';

export interface InvitationRecord {
  id: string;
  name: string;
  passes: number | null;
  sent: boolean;
  rsvpStatus: RsvpStatus;
  karaokeSong: string;
  rsvpMessage: string;
  createdAt: string;
  confirmedAt: string | null;
}

const REDIS_KEY = 'nayed17:invitations';
const LOCAL_DATA_FILE = path.join(process.cwd(), 'data', 'invitations.json');
const VERCEL_TMP_FILE = '/tmp/nayed17-invitations.json';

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

export function getStorageMode(): 'redis' | 'vercel-tmp-json' | 'local-json' {
  if (getRedisConfig()) return 'redis';
  return isVercelRuntime() ? 'vercel-tmp-json' : 'local-json';
}

export function createRecordId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function sanitizeRecords(raw: unknown): InvitationRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const rsvpStatus: RsvpStatus =
        item.rsvpStatus === 'si' || item.rsvpStatus === 'no' ? item.rsvpStatus : 'pending';
      const passes =
        typeof item.passes === 'number' && Number.isFinite(item.passes) && item.passes >= 1
          ? Math.min(20, Math.floor(item.passes))
          : null;

      return {
        id: typeof item.id === 'string' && item.id ? item.id : createRecordId(),
        name: typeof item.name === 'string' ? item.name.slice(0, 60) : 'Invitado',
        passes,
        sent: Boolean(item.sent),
        rsvpStatus,
        karaokeSong: typeof item.karaokeSong === 'string' ? item.karaokeSong.slice(0, 120) : '',
        rsvpMessage: typeof item.rsvpMessage === 'string' ? item.rsvpMessage.slice(0, 300) : '',
        createdAt:
          typeof item.createdAt === 'string' && item.createdAt
            ? item.createdAt
            : new Date().toISOString(),
        confirmedAt: typeof item.confirmedAt === 'string' ? item.confirmedAt : null
      };
    });
}

async function readJsonFromFile(filePath: string): Promise<InvitationRecord[]> {
  const content = await readFile(filePath, 'utf-8');
  return sanitizeRecords(JSON.parse(content));
}

export async function readInvitations(): Promise<InvitationRecord[]> {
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
      return sanitizeRecords(JSON.parse(payload.result));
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

export async function writeInvitations(records: InvitationRecord[]): Promise<void> {
  const clean = sanitizeRecords(records);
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
