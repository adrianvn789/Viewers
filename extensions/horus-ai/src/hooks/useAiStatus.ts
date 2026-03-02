import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Overall pipeline status.
 * Phase 4 adds 'awaiting_input' for studies waiting on region selection.
 */
export type OverallStatus = 'none' | 'queued' | 'processing' | 'awaiting_input' | 'complete' | 'failed';

/**
 * Individual step state.
 * Phase 4 adds 'awaiting_input' for the segmentation step when regions need selection.
 */
export type StepState = 'pending' | 'running' | 'awaiting_input' | 'complete' | 'failed' | 'skipped';

/**
 * Full pipeline status returned by the SSE endpoint.
 */
export interface PipelineStatus {
  overall: OverallStatus;
  classification: StepState;
  segmentation: StepState;
  volumetry: StepState;
  report: StepState;
  detected_modality?: string;
  error?: string;
  /** Progress string during active segmentation, e.g. "5/12" */
  seg_progress?: string;
  /** Structure IDs that completed segmentation */
  segmented_structures?: string[];
  /** Structure IDs that failed during segmentation */
  failed_structures?: string[];
}

const DEFAULT_STATUS: PipelineStatus = {
  overall: 'none',
  classification: 'pending',
  segmentation: 'pending',
  volumetry: 'pending',
  report: 'pending',
};

/**
 * React hook that connects to the AI service SSE endpoint for real-time
 * pipeline status updates for a given study.
 *
 * Creates an EventSource connection to `/api/v1/ai/studies/{uid}/ai-status/stream`.
 * The server sends the current state first, then streams incremental updates
 * via Redis Pub/Sub.
 *
 * EventSource auto-reconnects on error (browser-native behavior).
 */
export function useAiStatus(studyInstanceUID: string): PipelineStatus {
  const [status, setStatus] = useState<PipelineStatus>(DEFAULT_STATUS);
  const eventSourceRef = useRef<EventSource | null>(null);

  const connect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    if (!studyInstanceUID) {
      setStatus(DEFAULT_STATUS);
      return;
    }

    const url = `/api/v1/ai/studies/${studyInstanceUID}/ai-status/stream`;
    const es = new EventSource(url);

    es.addEventListener('status', (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        setStatus(prev => ({
          overall: data.overall || prev.overall,
          classification: data.classification || prev.classification,
          segmentation: data.segmentation || prev.segmentation,
          volumetry: data.volumetry || prev.volumetry,
          report: data.report || prev.report,
          detected_modality: data.detected_modality || prev.detected_modality,
          error: data.error || undefined,
          seg_progress: data.seg_progress || undefined,
          segmented_structures: data.segmented_structures || prev.segmented_structures,
          failed_structures: data.failed_structures || prev.failed_structures,
        }));
      } catch (e) {
        console.warn('[horus-ai] Failed to parse AI status event:', e);
      }
    });

    es.onerror = () => {
      // EventSource auto-reconnects; browser handles backoff natively
      console.warn('[horus-ai] SSE connection error, will auto-reconnect');
    };

    eventSourceRef.current = es;
  }, [studyInstanceUID]);

  useEffect(() => {
    connect();
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [connect]);

  return status;
}
