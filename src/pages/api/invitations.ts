import type { APIRoute } from 'astro';
import {
  createRecordId,
  getStorageMode,
  readInvitations,
  sanitizeRecords,
  writeInvitations,
  type InvitationRecord
} from '../../lib/store';

export const prerender = false;

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function handleError(err: unknown): Response {
  const message = err instanceof Error ? err.message : 'Unexpected error';
  return jsonResponse({ error: message }, 500);
}

function sanitizePasses(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 1) {
    return Math.min(20, Math.floor(value));
  }
  return null;
}

export const GET: APIRoute = async () => {
  try {
    const invitations = await readInvitations();
    return jsonResponse({ invitations, storage: getStorageMode() });
  } catch (err) {
    return handleError(err);
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = (await request.json()) as {
      name?: string;
      passes?: number | null;
      karaokeSong?: string;
      rsvpStatus?: 'pending' | 'si' | 'no';
      batch?: Array<{ name?: string; passes?: number | null }>;
      restore?: unknown[];
    };

    if (Array.isArray(body.restore)) {
      const restored = sanitizeRecords(body.restore);
      const existing = await readInvitations();
      const merged = existing.length > 0 ? existing : restored;
      if (existing.length === 0 && restored.length > 0) {
        await writeInvitations(merged);
      }
      return jsonResponse({
        created: merged,
        invitations: merged,
        storage: getStorageMode()
      });
    }

    const existing = await readInvitations();
    const now = new Date().toISOString();
    const created: InvitationRecord[] = [];

    if (Array.isArray(body.batch)) {
      for (const entry of body.batch) {
        const cleanName = typeof entry.name === 'string' ? entry.name.trim().slice(0, 60) : '';
        if (!cleanName) continue;
        created.push({
          id: createRecordId(),
          name: cleanName,
          passes: sanitizePasses(entry.passes),
          sent: false,
          rsvpStatus: 'pending',
          karaokeSong: '',
          rsvpMessage: '',
          createdAt: now,
          confirmedAt: null
        });
      }
    } else {
      const cleanName = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
      if (!cleanName) {
        return jsonResponse({ error: 'Nombre requerido' }, 400);
      }
      const cleanSong =
        typeof body.karaokeSong === 'string' ? body.karaokeSong.trim().slice(0, 120) : '';
      const status =
        body.rsvpStatus === 'si' || body.rsvpStatus === 'no' ? body.rsvpStatus : 'pending';

      created.push({
        id: createRecordId(),
        name: cleanName,
        passes: sanitizePasses(body.passes),
        sent: false,
        rsvpStatus: status,
        karaokeSong: cleanSong,
        rsvpMessage: '',
        createdAt: now,
        confirmedAt: status === 'pending' ? null : now
      });
    }

    if (created.length === 0) {
      return jsonResponse({ error: 'No se recibieron invitados válidos' }, 400);
    }

    const updatedList = [...created, ...existing];
    await writeInvitations(updatedList);
    return jsonResponse(
      { created, invitations: updatedList, storage: getStorageMode() },
      201
    );
  } catch (err) {
    return handleError(err);
  }
};

export const PATCH: APIRoute = async ({ request }) => {
  try {
    const body = (await request.json()) as {
      id?: string;
      sent?: boolean;
      name?: string;
      passes?: number | null;
      rsvpStatus?: 'pending' | 'si' | 'no';
      karaokeSong?: string;
      rsvpMessage?: string;
    };

    if (!body.id) {
      return jsonResponse({ error: 'ID requerido' }, 400);
    }

    const existing = await readInvitations();
    const index = existing.findIndex((item) => item.id === body.id);
    if (index === -1) {
      return jsonResponse({ error: 'Invitación no encontrada' }, 404);
    }

    const current = existing[index];
    const updated: InvitationRecord = {
      ...current,
      ...(typeof body.sent === 'boolean' ? { sent: body.sent } : {}),
      ...(typeof body.name === 'string' && body.name.trim()
        ? { name: body.name.trim().slice(0, 60) }
        : {}),
      ...(body.passes !== undefined ? { passes: sanitizePasses(body.passes) } : {}),
      ...(body.rsvpStatus === 'pending' || body.rsvpStatus === 'si' || body.rsvpStatus === 'no'
        ? {
            rsvpStatus: body.rsvpStatus,
            confirmedAt: body.rsvpStatus === 'pending' ? null : current.confirmedAt || new Date().toISOString()
          }
        : {}),
      ...(typeof body.karaokeSong === 'string'
        ? { karaokeSong: body.karaokeSong.trim().slice(0, 120) }
        : {}),
      ...(typeof body.rsvpMessage === 'string'
        ? { rsvpMessage: body.rsvpMessage.trim().slice(0, 300) }
        : {})
    };

    const nextList = [...existing];
    nextList[index] = updated;
    await writeInvitations(nextList);

    return jsonResponse({ updated, invitations: nextList, storage: getStorageMode() });
  } catch (err) {
    return handleError(err);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  try {
    const body = (await request.json()) as { id?: string; all?: boolean };
    const existing = await readInvitations();

    let nextList: InvitationRecord[];
    if (body.all === true) {
      nextList = [];
    } else if (body.id) {
      nextList = existing.filter((item) => item.id !== body.id);
    } else {
      return jsonResponse({ error: 'Se requiere id o all=true' }, 400);
    }

    await writeInvitations(nextList);
    return jsonResponse({ invitations: nextList, storage: getStorageMode() });
  } catch (err) {
    return handleError(err);
  }
};
