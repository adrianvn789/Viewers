/**
 * Commands Module for the horus-ai extension.
 *
 * Provides commands for retrying failed AI analysis and triggering on-demand
 * analysis. These commands are invoked from the AI status panel's Retry button
 * and the "Analyze further" action.
 */
const commandsModule = ({ commandsManager, servicesManager }: withAppTypes) => {
  const actions = {
    /**
     * Retry a failed AI analysis by POST-ing to the analyze endpoint.
     * This re-triggers the full pipeline for the current study.
     */
    retryAiAnalysis: () => {
      const studyUID = getActiveStudyUID(servicesManager);
      if (!studyUID) {
        console.warn('[horus-ai] No active study to retry analysis');
        return;
      }

      fetch(`/api/v1/ai/studies/${studyUID}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
        .then(response => {
          if (!response.ok) {
            throw new Error(`Retry failed with status ${response.status}`);
          }
          console.info('[horus-ai] AI analysis retry triggered for', studyUID);
        })
        .catch(err => {
          console.error('[horus-ai] Failed to retry AI analysis:', err);
          try {
            const { uiNotificationService } = servicesManager.services;
            if (uiNotificationService) {
              uiNotificationService.show({
                title: 'Retry failed',
                message: err.message,
                type: 'error',
                duration: 5000,
              });
            }
          } catch {
            // notification service may not be available
          }
        });
    },

    /**
     * Trigger on-demand AI analysis for the current study.
     * In Phase 3 this is identical to retry (same endpoint).
     * Phase 4 will extend this to accept specific structure selections.
     */
    triggerOnDemandAnalysis: () => {
      const studyUID = getActiveStudyUID(servicesManager);
      if (!studyUID) {
        console.warn('[horus-ai] No active study for on-demand analysis');
        return;
      }

      fetch(`/api/v1/ai/studies/${studyUID}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
        .then(response => {
          if (!response.ok) {
            throw new Error(`Trigger failed with status ${response.status}`);
          }
          console.info('[horus-ai] On-demand analysis triggered for', studyUID);
        })
        .catch(err => {
          console.error('[horus-ai] Failed to trigger on-demand analysis:', err);
        });
    },

    /**
     * Export the active viewport's cine loop as a video file.
     *
     * Uses canvas.captureStream() + MediaRecorder API to record the
     * viewport canvas during cine playback. Records for the specified
     * duration (default: 5 seconds) then triggers a download.
     *
     * @param options.duration - Recording duration in ms (default 5000)
     */
    exportCineAsVideo: ({ duration = 5000 }: { duration?: number } = {}) => {
      try {
        const { cornerstoneViewportService, viewportGridService } =
          servicesManager.services;
        const activeViewportId = viewportGridService.getActiveViewportId();

        if (!activeViewportId) {
          console.warn('[horus-ai] No active viewport for cine export');
          return;
        }

        const viewport =
          cornerstoneViewportService.getCornerstoneViewport(activeViewportId);
        if (!viewport) {
          return;
        }

        const canvas = viewport.canvas || viewport.getCanvas?.();
        if (!canvas || !canvas.captureStream || !window.MediaRecorder) {
          console.warn('[horus-ai] MediaRecorder or captureStream not supported');
          return;
        }

        const stream = canvas.captureStream(30);
        const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
          .find(mt => MediaRecorder.isTypeSupported(mt)) || 'video/webm';

        const chunks: Blob[] = [];
        const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5_000_000 });

        recorder.ondataavailable = (e: BlobEvent) => {
          if (e.data?.size > 0) {
            chunks.push(e.data);
          }
        };

        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: mimeType });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `horus-cine-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.webm`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        };

        recorder.start(100);

        // Auto-stop after duration
        setTimeout(() => {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        }, duration);

        console.info('[horus-ai] Cine recording started, will stop after', duration, 'ms');
      } catch (err) {
        console.error('[horus-ai] Failed to export cine as video:', err);
      }
    },
  };

  const definitions = {
    retryAiAnalysis: {
      commandFn: actions.retryAiAnalysis,
      storeContexts: [],
      options: {},
    },
    triggerOnDemandAnalysis: {
      commandFn: actions.triggerOnDemandAnalysis,
      storeContexts: [],
      options: {},
    },
    exportCineAsVideo: {
      commandFn: actions.exportCineAsVideo,
      storeContexts: [],
      options: {},
    },
  };

  return {
    actions,
    definitions,
    defaultContext: 'horus-ai',
  };
};

/**
 * Get the StudyInstanceUID from the currently active viewport display set.
 */
function getActiveStudyUID(servicesManager: AppTypes.ServicesManager): string {
  try {
    const { displaySetService, viewportGridService } = servicesManager.services;
    const activeViewportId = viewportGridService.getActiveViewportId();

    if (!activeViewportId) {
      return '';
    }

    const viewportInfo = viewportGridService.getViewportGridState?.()?.viewports?.get(activeViewportId);
    const displaySetUIDs = viewportInfo?.displaySetInstanceUIDs;

    if (!displaySetUIDs?.length) {
      return '';
    }

    const displaySet = displaySetService.getDisplaySetByUID(displaySetUIDs[0]);
    return displaySet?.StudyInstanceUID || '';
  } catch {
    return '';
  }
}

export default commandsModule;
