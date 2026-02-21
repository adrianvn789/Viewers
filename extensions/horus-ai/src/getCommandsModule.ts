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
