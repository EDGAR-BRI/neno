import type { APIRoute } from 'astro';
import { getStorageMode, isValidPhotoData, sanitizePasses, upsertRsvp } from '../../lib/store';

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
      photoData?: string | null;
    };

    if (body.status !== 'si' && body.status !== 'no') {
      return jsonResponse({ error: 'Estado RSVP inválido' }, 400);
    }

    if (body.photoData !== undefined && body.photoData !== null && body.photoData !== '') {
      if (typeof body.photoData !== 'string' || !isValidPhotoData(body.photoData)) {
        return jsonResponse(
          { error: 'La foto es demasiado pesada o tiene un formato no válido. Intenta con otra imagen.' },
          400
        );
      }
    }

    const cleanName = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
    const cleanSong =
      body.status === 'si' && typeof body.song === 'string' ? body.song.trim().slice(0, 120) : '';

    if (body.status === 'si' && !cleanSong) {
      return jsonResponse({ error: 'La canción para el karaoke es obligatoria' }, 400);
    }
    const cleanMessage =
      typeof body.message === 'string' ? body.message.trim().slice(0, 300) : '';
    const cleanPasses = sanitizePasses(body.passes);

    const savedRecord = await upsertRsvp({
      id: body.id,
      name: cleanName,
      passes: cleanPasses,
      status: body.status,
      song: cleanSong,
      message: cleanMessage,
      photoData: body.photoData
    });

    return jsonResponse({ ok: true, invitation: savedRecord, storage: getStorageMode() });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected error';
    return jsonResponse({ error: message }, 500);
  }
};
