/**
 * Polling list of in-flight Q/R retrieval jobs.
 *
 * Polls GET /api/v1/qr/jobs/{id} every 2000ms + Math.random()*500ms jitter
 * (Pitfall: thundering herd). Stops when all jobs reach a terminal state
 * (stored | failed).
 */

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getJobStatus, QrJob } from './api';

export interface JobItem {
  jobId: string;
  studyUid: string;
  state: QrJob['state'];
  error: string | null;
}

const POLL_BASE_MS = 2000;
const POLL_JITTER_MS = 500;

const colorFor = (s: QrJob['state']): string =>
  ({
    pending: '#888',
    retrieving: '#d4a017',
    stored: '#3a8f3a',
    failed: '#c0392b',
  }[s]);

export const RetrievalJobsList: React.FC<{
  jobs: JobItem[];
  onUpdate: (j: JobItem) => void;
}> = ({ jobs, onUpdate }) => {
  const { t } = useTranslation('Horus');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const active = jobs.some(
      j => j.state === 'pending' || j.state === 'retrieving'
    );
    if (!active) return;
    const handle = setInterval(
      () => setTick(x => x + 1),
      POLL_BASE_MS + Math.random() * POLL_JITTER_MS
    );
    return () => clearInterval(handle);
  }, [jobs]);

  useEffect(() => {
    let cancelled = false;
    const active = jobs.filter(
      j => j.state === 'pending' || j.state === 'retrieving'
    );
    Promise.all(
      active.map(async j => {
        try {
          const r = await getJobStatus(j.jobId);
          if (
            !cancelled &&
            (r.state !== j.state || r.error !== j.error)
          ) {
            onUpdate({ ...j, state: r.state, error: r.error });
          }
        } catch {
          /* swallow transient errors; polling retries next tick */
        }
      })
    );
    return () => {
      cancelled = true;
    };
  }, [tick, jobs, onUpdate]);

  if (!jobs.length) return null;

  return (
    <table data-testid="qr-jobs-list" style={{ marginTop: 12, width: '100%' }}>
      <thead>
        <tr>
          <th>{t('remotePacs.jobs.study')}</th>
          <th>{t('remotePacs.jobs.state')}</th>
        </tr>
      </thead>
      <tbody>
        {jobs.map(j => (
          <tr key={j.jobId} data-testid="remote-pacs-job-row">
            <td>{j.studyUid}</td>
            <td>
              <span style={{ color: colorFor(j.state), fontWeight: 600 }}>
                {t(`remotePacs.jobs.${j.state}`)}
              </span>
              {j.error && (
                <span style={{ marginLeft: 6, opacity: 0.8 }}>· {j.error}</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default RetrievalJobsList;
