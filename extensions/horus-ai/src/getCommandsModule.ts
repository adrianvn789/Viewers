/**
 * Commands Module for the horus-ai extension.
 *
 * Provides commands for retrying failed AI analysis and triggering on-demand
 * analysis. These commands are invoked from the AI status panel's Retry button
 * and the "Analyze further" action.
 */
import React from 'react';
import i18n from 'i18next';
import WindowLevelPresetsMenu from './components/WindowLevelPresetsMenu';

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

  // ── Phase 04.4-05 OBS-07 — W/L preset menu opener ──────────────────
  // Discoverability surface for the 0-9 W/L hotkeys (UI-SPEC §Surface C.3).
  // Lists the 10 CT preset rows with hotkey badges; clicking a row dispatches
  // setWindowLevelPreset with the canonical presetName. Dialog shape mirrors
  // the existing seriesContextMenu pattern (uiDialogService.show with a custom
  // React component).
  //
  // WR-08 (review fix 04.4): track the opener `setTimeout` ID so a rapid
  // re-trigger (chevron click → menu opens → click again before 50ms
  // settles) does not stack timers and re-show twice. The timer is also
  // cleared when the mode exits via the cleanup hook the command exposes.
  let pendingOpenTimer: number | null = null;
  Object.assign(actions, {
    showWindowLevelPresetsMenu: () => {
      const { uiDialogService } = servicesManager.services;
      if (!uiDialogService) {
        console.warn('[horus-ai] uiDialogService unavailable for W/L preset menu');
        return;
      }
      // ROWS: each entry is rendered with hotkey badge + label.
      // Source of truth: CONTEXT D-07 / UI-SPEC §Surface C.3.
      const ROWS = [
        { key: '0', slug: 'ct-soft-tissue', i18n: 'wlPreset.softTissue', label: 'Soft tissue (reset)', presetIndex: 0 },
        { key: '1', slug: 'ct-soft-tissue', i18n: 'wlPreset.softTissue', label: 'Soft tissue', presetIndex: 0 },
        { key: '2', slug: 'ct-lung',        i18n: 'wlPreset.lung',       label: 'Lung', presetIndex: 1 },
        { key: '3', slug: 'ct-bone',        i18n: 'wlPreset.bone',       label: 'Bone', presetIndex: 2 },
        { key: '4', slug: 'ct-brain',       i18n: 'wlPreset.brain',      label: 'Brain', presetIndex: 3 },
        { key: '5', slug: 'ct-abdomen',     i18n: 'wlPreset.abdomen',    label: 'Abdomen', presetIndex: 4 },
        { key: '6', slug: 'ct-mediastinum', i18n: 'wlPreset.mediastinum', label: 'Mediastinum', presetIndex: 5 },
        { key: '7', slug: 'ct-liver',       i18n: 'wlPreset.liver',      label: 'Liver', presetIndex: 6 },
        { key: '8', slug: 'ct-spine',       i18n: 'wlPreset.spine',      label: 'Spine', presetIndex: 7 },
        { key: '9', slug: 'ct-angio',       i18n: 'wlPreset.angio',      label: 'Angio', presetIndex: 8 },
      ];
      const items = ROWS.map(r => ({
        key: r.key,
        slug: r.slug,
        // Resolve i18n at click time (toolbar locale toggle reactivity).
        label: i18n.t(`Horus:${r.i18n}`, { defaultValue: r.label }),
        onClick: () => {
          commandsManager.run('setWindowLevelPreset', {
            presetName: r.slug,
            presetIndex: r.presetIndex,
          });
        },
      }));
      const onClose = () => uiDialogService.hide('wl-preset-menu');
      // Defer show to next macrotask so an in-flight Radix dropdown auto-close
      // (triggered when this command is dispatched from a chevron picker item)
      // does NOT swallow our newly-opened dialog. Without the defer, the
      // dropdown's outside-click fires synchronously after onSelect and hides
      // the dialog before the user can see it.
      uiDialogService.hide('wl-preset-menu');
      if (pendingOpenTimer !== null) {
        window.clearTimeout(pendingOpenTimer);
      }
      pendingOpenTimer = window.setTimeout(() => {
        pendingOpenTimer = null;
        uiDialogService.show({
          id: 'wl-preset-menu',
          showOverlay: false,
          defaultPosition: { x: 100, y: 80 },
          content: WindowLevelPresetsMenu,
          shouldCloseOnEsc: true,
          shouldCloseOnOverlayClick: true,
          unstyled: true,
          contentProps: {
            items,
            headerLabel: i18n.t('Horus:wlPreset.menuLabel', {
              defaultValue: 'Window/Level presets (0-9)',
            }),
            onClose,
          },
        });
      }, 50);
    },
    // WR-08 (review fix 04.4): allow callers (e.g. the mode's onModeExit
    // hook) to cancel any pending opener timer before the dialog fires
    // against a dismounted service tree.
    cancelWindowLevelPresetsMenu: () => {
      if (pendingOpenTimer !== null) {
        window.clearTimeout(pendingOpenTimer);
        pendingOpenTimer = null;
      }
      const { uiDialogService } = servicesManager.services;
      uiDialogService?.hide?.('wl-preset-menu');
    },
  });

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
    showWindowLevelPresetsMenu: {
      commandFn: (actions as any).showWindowLevelPresetsMenu,
      storeContexts: [],
      options: {},
    },
    cancelWindowLevelPresetsMenu: {
      commandFn: (actions as any).cancelWindowLevelPresetsMenu,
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
