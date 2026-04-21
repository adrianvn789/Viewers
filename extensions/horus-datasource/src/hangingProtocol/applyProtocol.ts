/**
 * Apply an anatomy-appropriate hanging protocol to the current viewer session.
 *
 * Precedence (locked — never re-order):
 *   1. Saved study_layouts row from Phase 04.2 wins — we skip protocol apply
 *      entirely and let useLayoutPersistence.restore() handle it.
 *   2. Backend resolver (/api/v1/hanging-protocols/resolve?studyInstanceUID=…)
 *      returns an OHIF v3 protocol JSON: register + setProtocol.
 *   3. No match -> return 'default' so caller can keep the OHIF 1x1 default.
 *
 * Returns a small string so the caller (mode lifecycle hook) and E2E tests
 * can observe which branch ran. Never throws — all failures degrade to
 * 'default' with a warn-log.
 */

import { getAuthHeaders } from '../auth';

const GW = '/api/v1';

export type ApplyOutcome = 'protocol' | 'saved-layout' | 'default';

export async function applyProtocol(
  servicesManager: any,
  studyInstanceUID: string,
): Promise<ApplyOutcome> {
  if (!studyInstanceUID) return 'default';

  const headers = await getAuthHeaders();

  // 1. Saved layout wins (Phase 04.2 study_layouts). Non-null JSON means a
  //    row exists; useLayoutPersistence.restore() will apply it.
  try {
    const saved = await fetch(
      `${GW}/layouts/${encodeURIComponent(studyInstanceUID)}`,
      { headers },
    );
    if (saved.ok) {
      const layout = await saved.json();
      if (layout && (layout.numRows || layout.layout_data)) {
        // eslint-disable-next-line no-console
        console.log(
          '[hangingProtocol] saved layout exists for',
          studyInstanceUID,
          '— protocol apply skipped',
        );
        return 'saved-layout';
      }
    }
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn(
      '[hangingProtocol] saved-layout lookup failed; falling through to resolver',
      e,
    );
  }

  // 2. Backend resolver
  let body: any;
  try {
    const res = await fetch(
      `${GW}/hanging-protocols/resolve?studyInstanceUID=${encodeURIComponent(
        studyInstanceUID,
      )}`,
      { headers },
    );
    if (!res.ok) {
      // eslint-disable-next-line no-console
      console.warn(
        '[hangingProtocol] resolve HTTP',
        res.status,
        '— using default 1x1',
      );
      return 'default';
    }
    body = await res.json();
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[hangingProtocol] resolve fetch failed — using default', e);
    return 'default';
  }

  if (!body || !body.protocol) {
    return 'default';
  }

  // 3. Register + apply
  try {
    const { hangingProtocolService } = servicesManager.services;
    if (!hangingProtocolService) {
      // eslint-disable-next-line no-console
      console.warn('[hangingProtocol] hangingProtocolService missing');
      return 'default';
    }
    const protocol = body.protocol;
    if (typeof hangingProtocolService.addProtocol === 'function') {
      hangingProtocolService.addProtocol(protocol.id, protocol);
    }
    if (typeof hangingProtocolService.setProtocol === 'function') {
      await hangingProtocolService.setProtocol(protocol.id);
    }
    // eslint-disable-next-line no-console
    console.log(
      `[hangingProtocol] applied ${body.protocolId} (${body.name})`,
    );
    return 'protocol';
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('[hangingProtocol] apply failed', e);
    return 'default';
  }
}
