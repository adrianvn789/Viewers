/**
 * Anonymize-Export API client for the horus-ai extension.
 *
 * Calls POST /api/v1/anonymize/export (gateway) and returns the streamed
 * ZIP blob with burnt-in annotation metadata (from response header).
 *
 * Auth pattern copied from Viewers/modes/horus/src/useLayoutPersistence.ts:
 * reads `ohif-token` from localStorage; falls back to `/api/dev-token`
 * during development.
 */

const ANON_BASE = '/api/v1/anonymize';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = localStorage.getItem('ohif-token');
  if (token) return { Authorization: `Bearer ${token}` };
  try {
    const res = await fetch('/api/dev-token');
    if (res.ok) {
      const data = await res.json();
      return { Authorization: `Bearer ${data.token}` };
    }
  } catch {
    /* ignore */
  }
  return {};
}

export interface AnonymizeExportResult {
  blob: Blob;
  burntInAnnotation: 'true' | 'false' | 'unknown';
  filename: string;
}

/**
 * POST a study_uid to the gateway and return the ZIP blob with metadata.
 * Throws Error(`Anonymize export failed: <status>`) on non-2xx.
 */
export async function anonymizeAndExportStudy(
  studyInstanceUID: string
): Promise<AnonymizeExportResult> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${ANON_BASE}/export`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ study_uid: studyInstanceUID }),
  });
  if (!response.ok) {
    throw new Error(`Anonymize export failed: ${response.status}`);
  }
  const burnt = (response.headers.get('X-Burnt-In-Annotation') || 'unknown') as
    | 'true'
    | 'false'
    | 'unknown';
  const cd = response.headers.get('Content-Disposition') || '';
  const match = cd.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : `anon-${studyInstanceUID.slice(0, 16)}.zip`;
  const blob = await response.blob();
  return { blob, burntInAnnotation: burnt, filename };
}

/**
 * Trigger a browser download for the given blob + filename.
 * Uses URL.createObjectURL + synthetic anchor click (OHIF convention).
 */
export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
