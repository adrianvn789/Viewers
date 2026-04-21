/**
 * Typed fetch wrappers for /api/v1/remote-pacs and /api/v1/qr endpoints.
 *
 * Pattern source: Viewers/extensions/horus-ai/src/services/aiApi.ts
 * Auth source: ../auth (owned by Plan 04.3-03; Plan 04.3-02 ships a stub).
 */

import { getAuthHeaders } from '../auth';

const PACS_BASE = '/api/v1/remote-pacs';
const QR_BASE = '/api/v1/qr';

export interface RemotePacs {
  id: string;
  name: string;
  ae_title: string;
  host: string;
  port: number;
  calling_ae_title: string;
}

export interface QrJob {
  state: 'pending' | 'retrieving' | 'stored' | 'failed';
  error: string | null;
  completed_at: string | null;
}

async function jsonReq<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
      ...(init.headers || {}),
    },
  });
  if (!res.ok) {
    throw new Error(`${init.method || 'GET'} ${url} failed: ${res.status}`);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

export const listRemotePacs = (): Promise<RemotePacs[]> => jsonReq(PACS_BASE);

export const createRemotePacs = (
  body: Omit<RemotePacs, 'id'>
): Promise<RemotePacs> =>
  jsonReq(PACS_BASE, { method: 'POST', body: JSON.stringify(body) });

export const deleteRemotePacs = (id: string): Promise<void> =>
  jsonReq(`${PACS_BASE}/${id}`, { method: 'DELETE' });

export const echoPacs = (
  id: string
): Promise<{ ok: boolean; latency_ms?: number; error?: string }> =>
  jsonReq(`${PACS_BASE}/${id}/echo`, { method: 'POST', body: '{}' });

export const searchStudies = (
  pacsId: string,
  query: Record<string, string>
): Promise<{ studies: any[] }> =>
  jsonReq(`${QR_BASE}/search`, {
    method: 'POST',
    body: JSON.stringify({ pacs_id: pacsId, query }),
  });

export const retrieveStudy = (
  pacsId: string,
  studyUid: string
): Promise<{ job_id: string; state: string }> =>
  jsonReq(`${QR_BASE}/retrieve`, {
    method: 'POST',
    body: JSON.stringify({ pacs_id: pacsId, study_uid: studyUid }),
  });

export const getJobStatus = (jobId: string): Promise<QrJob> =>
  jsonReq(`${QR_BASE}/jobs/${jobId}`);
