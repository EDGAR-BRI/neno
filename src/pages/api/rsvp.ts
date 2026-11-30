import type { APIRoute } from 'astro';
import {
  createRecordId,
  getStorageMode,
  normalizeName,
  readInvitations,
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

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = (await request.json()) as {
      id?: string;
      name?: string;
      passes?: number | null;
      status?: 'si' | 'no';
      song?: string;
      message?: string;
    };

    if (body.status !== 'si' && body.status !== 'no') {
      return jsonResponse({ error: 'Estado RSVP inválido' }, 400);
    }

    const cleanName = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
    const cleanSong =
      body.status === 'si' && typeof body.song === 'string' ? body.song.trim().slice(0, 120) : '';
    const cleanMessage =
      typeof body.message === 'string' ? body.message.trim().slice(0, 300) : '';
    const cleanPasses =
      typeof body.passes === 'number' && Number.isFinite(body.passes) && body.passes >= 1
        ? Math.min(20, Math.floor(body.passes))
        : null;

    const existing = await readInvitations();
    const now = new Date().toISOString();

    let matchIndex = -1;
    if (body.id) {
      matchIndex = existing.findIndex((item) => item.id === body.id);
    }
    if (matchIndex === -1 && cleanName) {
      const normalized = normalizeName(cleanName);
      matchIndex = existing.findIndex((item) => normalizeName(item.name) === normalized);
    }

    let savedRecord: InvitationRecord;
    let nextList: InvitationRecord[];

    if (matchIndex !== -1) {
      const current = existing[matchIndex];
      savedRecord = {
        ...current,
        name: current.name || cleanName || 'Invitado',
        passes: current.passes ?? cleanPasses,
        sent: true,
        rsvpStatus: body.status,
        karaokeSong: cleanSong,
        rsvpMessage: cleanMessage,
        confirmedAt: now
      };
      nextList = [...existing];
      nextList[matchIndex] = savedRecord;
    } else {
      savedRecord = {
        id: createRecordId(),
        name: cleanName || 'Invitado sin nombre',
        passes: cleanPasses,
        sent: true,
        rsvpStatus: body.status,
        karaokeSong: cleanSong,
        rsvpMessage: cleanMessage,
        createdAt: now,
        confirmedAt: now
      };
      nextList = [savedRecord, ...existing];
    }

    await writeInvitations(nextList);
    return jsonResponse({ ok: true, invitation: savedRecord, storage: getStorageMode() });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected error';
    if (message === 'STORAGE_NOT_CONFIGURED') {
      return jsonResponse(
        {
          error: 'STORAGE_NOT_CONFIGURED',
          message: 'Almacenamiento remoto no configurado aún.'
        },
        503
      );
    }
    return jsonResponse({ error: message }, 500);
  }
};
