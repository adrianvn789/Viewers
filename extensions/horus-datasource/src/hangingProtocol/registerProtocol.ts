/**
 * Pre-register custom protocols at viewer boot.
 *
 * v1 defers custom-protocol pre-registration and relies on per-study resolve()
 * for dynamic application. This helper ships as a no-op hook so Plan 04.3-04
 * (UI glue) can import a stable symbol without a later refactor.
 */

import { getAuthHeaders } from '../auth';

export async function registerAllProtocols(
  _servicesManager: any,
): Promise<void> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/v1/hanging-protocols', { headers });
    if (!res.ok) return;
    // NOTE: list endpoint returns metadata only (no ohif_json). Full protocol
    // JSON is fetched per-study via /resolve. Intentionally no-op here.
    await res.json();
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[hangingProtocol] registerAllProtocols skipped', e);
  }
}
