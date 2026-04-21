/**
 * Shared JWT accessor for horus-datasource fetch helpers.
 *
 * STUB: Plan 04.3-03 OWNS this file and will replace it with the full
 * localStorage + /api/dev-token implementation. Plan 04.3-02 ships this
 * minimal shim so bundling does not fail if Plan 02 lands before Plan 03.
 *
 * Pattern source: Viewers/modes/horus/src/useLayoutPersistence.ts:20-37
 * (canonical 'ohif-token' localStorage key, /api/dev-token fallback).
 */

let cachedDevToken: string | null = null;

export async function getAccessToken(): Promise<string> {
  const stored =
    typeof window !== 'undefined'
      ? window.localStorage.getItem('ohif-token')
      : null;
  if (stored) return stored;

  if (cachedDevToken) return cachedDevToken;
  try {
    const res = await fetch('/api/dev-token');
    if (res.ok) {
      const body = await res.json();
      if (body && typeof body.token === 'string') {
        cachedDevToken = body.token;
        return cachedDevToken;
      }
    }
  } catch (e) {
    // Dev-token fetch is best-effort; empty token surfaces as 401 to caller.
    // eslint-disable-next-line no-console
    console.warn('[horus-datasource/auth] dev-token fetch failed', e);
  }
  return '';
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
