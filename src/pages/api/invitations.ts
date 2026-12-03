import type { APIRoute } from 'astro';
import {
  createRecordId,
  deleteAllInvitations,
  deleteInvitation,
  ensureInvitationFromLink,
  getStorageMode,
  importInvitationsMerge,
  insertInvitations,
  isValidPhotoData,
  readInvitations,
  restoreInvitationsIfEmpty,
  sanitizePasses,
  updateInvitation,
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
      batch?: Array<{
        id?: string;
        name?: string;
        passes?: number | null;
        sent?: boolean;
        rsvpStatus?: 'pending' | 'si' | 'no';
        karaokeSong?: string;
        rsvpMessage?: string;
      }>;
      restore?: unknown[];
      importJson?: unknown[];
      syncFromLink?: {
        id?: string;
        name?: string;
        passes?: number | null;
        status?: 'si' | 'no';
        song?: string;
        message?: string;
      };
    };

    if (Array.isArray(body.importJson)) {
      const { importedCount, invitations } = await importInvitationsMerge(body.importJson);
      if (importedCount === 0) {
        return jsonResponse({ error: 'El JSON no contiene invitados válidos' }, 400);
      }
      return jsonResponse({
        ok: true,
        importedCount,
        invitations,
        storage: getStorageMode()
      });
    }

    if (body.syncFromLink && typeof body.syncFromLink === 'object') {
      const link = body.syncFromLink;
      const invitation = await ensureInvitationFromLink({
        id: link.id,
        name: typeof link.name === 'string' ? link.name : '',
        passes: sanitizePasses(link.passes),
        status: link.status === 'si' || link.status === 'no' ? link.status : undefined,
        song: typeof link.song === 'string' ? link.song : undefined,
        message: typeof link.message === 'string' ? link.message : undefined
      });
      return jsonResponse({
        ok: true,
        invitation,
        storage: getStorageMode()
      });
    }

    if (Array.isArray(body.restore)) {
      const invitations = await restoreInvitationsIfEmpty(body.restore);
      return jsonResponse({
        created: invitations,
        invitations,
        storage: getStorageMode()
      });
    }

    const now = new Date().toISOString();
    const created: InvitationRecord[] = [];

    if (Array.isArray(body.batch)) {
      for (const entry of body.batch) {
        const cleanName = typeof entry.name === 'string' ? entry.name.trim().slice(0, 60) : '';
        if (!cleanName) continue;
        const cleanId =
          typeof entry.id === 'string' && entry.id.trim()
            ? entry.id.trim().slice(0, 64)
            : createRecordId();
        const status =
          entry.rsvpStatus === 'si' || entry.rsvpStatus === 'no' ? entry.rsvpStatus : 'pending';
        const cleanSong =
          status === 'si' && typeof entry.karaokeSong === 'string'
            ? entry.karaokeSong.trim().slice(0, 120)
            : '';
        const cleanMessage =
          typeof entry.rsvpMessage === 'string' ? entry.rsvpMessage.trim().slice(0, 300) : '';

        created.push({
          id: cleanId,
          name: cleanName,
          passes: sanitizePasses(entry.passes),
          sent: Boolean(entry.sent),
          rsvpStatus: status,
          karaokeSong: cleanSong,
          rsvpMessage: cleanMessage,
          hasPhoto: false,
          createdAt: now,
          confirmedAt: status === 'pending' ? null : now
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
        hasPhoto: false,
        createdAt: now,
        confirmedAt: status === 'pending' ? null : now
      });
    }

    if (created.length === 0) {
      return jsonResponse({ error: 'No se recibieron invitados válidos' }, 400);
    }

    const updatedList = await insertInvitations(created);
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
      photoData?: string | null;
    };

    if (!body.id) {
      return jsonResponse({ error: 'ID requerido' }, 400);
    }

    if (body.photoData !== undefined && body.photoData !== null && body.photoData !== '') {
      if (typeof body.photoData !== 'string' || !isValidPhotoData(body.photoData)) {
        return jsonResponse({ error: 'Formato o tamaño de foto inválido' }, 400);
      }
    }

    const { updated, invitations } = await updateInvitation(body.id, {
      sent: body.sent,
      name: body.name,
      passes: body.passes,
      rsvpStatus: body.rsvpStatus,
      karaokeSong: body.karaokeSong,
      rsvpMessage: body.rsvpMessage,
      photoData: body.photoData
    });

    if (!updated) {
      return jsonResponse({ error: 'Invitación no encontrada' }, 404);
    }

    return jsonResponse({ updated, invitations, storage: getStorageMode() });
  } catch (err) {
    return handleError(err);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  try {
    const body = (await request.json()) as { id?: string; all?: boolean };

    let nextList: InvitationRecord[];
    if (body.all === true) {
      nextList = await deleteAllInvitations();
    } else if (body.id) {
      nextList = await deleteInvitation(body.id);
    } else {
      return jsonResponse({ error: 'Se requiere id o all=true' }, 400);
    }

    return jsonResponse({ invitations: nextList, storage: getStorageMode() });
  } catch (err) {
    return handleError(err);
  }
};
