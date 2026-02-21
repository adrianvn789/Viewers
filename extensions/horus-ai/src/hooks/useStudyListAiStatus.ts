import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * React hook that fetches batch AI status for visible study list rows.
 *
 * Calls `POST /api/v1/ai/studies/ai-status/batch` with an array of
 * StudyInstanceUIDs and returns a map of study_id -> overall status.
 *
 * Features:
 * - Debounces requests by 300ms to avoid excessive calls during scroll
 * - Polls every 30 seconds to catch updates for studies still processing
 * - Re-fetches when studyUIDs array changes
 */
export function useStudyListAiStatus(
  studyUIDs: string[]
): Record<string, string> {
  const [statusMap, setStatusMap] = useState<Record<string, string>>({});
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevUIDsRef = useRef<string>('');

  const fetchBatchStatus = useCallback(async (uids: string[]) => {
    if (!uids.length) {
      setStatusMap({});
      return;
    }

    try {
      const response = await fetch('/api/v1/ai/studies/ai-status/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ study_ids: uids }),
      });

      if (!response.ok) {
        console.warn('[horus-ai] Batch status fetch failed:', response.status);
        return;
      }

      const data: Record<string, string> = await response.json();
      setStatusMap(data);
    } catch (err) {
      console.warn('[horus-ai] Batch status fetch error:', err);
    }
  }, []);

  useEffect(() => {
    const uidsKey = JSON.stringify(studyUIDs);

    // Only re-fetch if UIDs actually changed
    if (uidsKey === prevUIDsRef.current) {
      return;
    }
    prevUIDsRef.current = uidsKey;

    // Debounce to avoid excessive calls during scroll
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      fetchBatchStatus(studyUIDs);
    }, 300);

    // Set up polling every 30 seconds for studies still processing
    if (pollRef.current) {
      clearInterval(pollRef.current);
    }

    pollRef.current = setInterval(() => {
      fetchBatchStatus(studyUIDs);
    }, 30_000);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      if (pollRef.current) {
        clearInterval(pollRef.current);
      }
    };
  }, [studyUIDs, fetchBatchStatus]);

  return statusMap;
}
