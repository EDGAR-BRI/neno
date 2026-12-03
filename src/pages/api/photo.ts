import type { APIRoute } from 'astro';
import { readInvitationPhoto } from '../../lib/store';

export const prerender = false;

function slugifyName(name: string): string {
  const ascii = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || 'invitado';
}

export const GET: APIRoute = async ({ url }) => {
  const id = (url.searchParams.get('id') || '').trim().slice(0, 64);
  if (!id) {
    return new Response(JSON.stringify({ error: 'ID requerido' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  try {
    const result = await readInvitationPhoto(id);
    if (!result || !result.photoData) {
      return new Response('Foto no encontrada', { status: 404 });
    }

    const match = result.photoData.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/);
    if (!match) {
      return new Response('Foto no encontrada', { status: 404 });
    }

    const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
    const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
    const bytes = new Uint8Array(Buffer.from(match[2], 'base64'));

    const headers = new Headers({
      'Content-Type': mimeType,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });

    if (url.searchParams.get('download') === '1') {
      headers.set(
        'Content-Disposition',
        `attachment; filename="foto-${slugifyName(result.name)}.${ext}"`
      );
    }

    return new Response(bytes, { status: 200, headers });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }
};
