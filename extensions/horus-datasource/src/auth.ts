/**
 * Shared JWT accessor for horus-datasource fetch helpers.
 *
 * Plan 04.3-03 OWNS this file (Plan 04.3-02 shipped an identical STUB to avoid
 * bundling failures when it landed first). This is the final implementation.
 *
 * Pattern source: Viewers/modes/horus/src/useLayoutPersistence.ts:20-37
 * — single source of truth for Bearer tokens.
 *
 * Resolution order:
 *   1. localStorage['ohif-token'] (login flow stashes it here)
 *   2. GET /api/dev-token (gateway dev mode, DEV_TOKEN_ENABLED=true)
 *   3. '' (empty Bearer -> 401, surface to caller)
 */

let cachedDevToken: string | null = null;

/**
 * Clear the cached dev-token. Useful for tests and for forcing a re-fetch
 * after the gateway restarts with a rotated secret.
 */
export function clearCachedDevToken(): void {
  cachedDevToken = null;
}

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
