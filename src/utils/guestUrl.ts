export interface GuestInfo {
  id: string;
  name: string;
  passes: number | null;
}

/**
 * Reads guest personalization parameters from the current browser URL.
 * Supports `?invitado=`, `?nombre=`, or `?para=`, plus optional `?pases=` / `?personas=` and `?id=`.
 */
export function getGuestFromUrl(): GuestInfo {
  if (typeof window === 'undefined') {
    return { id: '', name: '', passes: null };
  }

  const params = new URLSearchParams(window.location.search);
  const id = (params.get('id') || '').trim().slice(0, 64);

  const rawName =
    params.get('invitado') ||
    params.get('nombre') ||
    params.get('para') ||
    '';

  const cleanName = rawName.trim().slice(0, 60);

  const rawPasses = params.get('pases') || params.get('personas');
  let passes: number | null = null;
  if (rawPasses !== null && rawPasses.trim() !== '') {
    const parsed = Number.parseInt(rawPasses, 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 20) {
      passes = parsed;
    }
  }

  return { id, name: cleanName, passes };
}

/**
 * Builds a personalized invitation URL for a given guest name, optional pass count, and optional record ID.
 */
export function buildGuestInvitationUrl(
  origin: string,
  name: string,
  passes?: number | null,
  id?: string
): string {
  const url = new URL('/', origin);
  const cleanName = name.trim();
  if (cleanName) {
    url.searchParams.set('invitado', cleanName);
  }
  if (passes && passes >= 1) {
    url.searchParams.set('pases', String(passes));
  }
  if (id && id.trim()) {
    url.searchParams.set('id', id.trim());
  }
  return url.toString();
}
