/**
 * Layout persistence: auto-save viewport grid to server, restore on study open.
 *
 * NOT a React hook -- called imperatively from onModeEnter/onModeExit.
 */

const DEBOUNCE_MS = 3000;
const API_BASE = '/api/v1/layouts';

interface LayoutPersistence {
  restore: () => Promise<void>;
  saveNow: () => Promise<void>;
  destroy: () => void;
}

/**
 * Get the JWT token from the current page context.
 * In dev mode (DEV_TOKEN_ENABLED), fetch a dev token from the gateway.
 */
async function getAuthHeaders(): Promise<Record<string, string>> {
  // Try localStorage first (OHIF stores token here)
  const token = localStorage.getItem('ohif-token');
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  // Fallback: fetch dev token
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

/**
 * Extract current grid state as LayoutData for the API.
 */
function extractLayoutData(viewportGridService: any, displaySetService: any) {
  const state = viewportGridService.getState();
  const viewports: Array<{ position: any; seriesInstanceUID: string }> = [];

  state.viewports.forEach((vp: any) => {
    const dsUID = vp.displaySetInstanceUIDs?.[0];
    if (!dsUID) return;

    // Resolve SeriesInstanceUID from displaySetInstanceUID
    const ds = displaySetService.getDisplaySetByUID(dsUID);
    const seriesUID = ds?.SeriesInstanceUID || '';

    viewports.push({
      position: {
        x: vp.x ?? 0,
        y: vp.y ?? 0,
        width: vp.width ?? 1,
        height: vp.height ?? 1,
      },
      seriesInstanceUID: seriesUID,
    });
  });

  return {
    numRows: state.numRows || 1,
    numCols: state.numCols || 1,
    viewports,
  };
}

export function initLayoutPersistence(
  servicesManager: any,
  studyInstanceUID: string
): LayoutPersistence {
  const { viewportGridService, displaySetService } = servicesManager.services;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let unsubscribe: (() => void) | null = null;

  async function saveLayout() {
    try {
      const headers = await getAuthHeaders();
      const data = extractLayoutData(viewportGridService, displaySetService);
      await fetch(`${API_BASE}/${encodeURIComponent(studyInstanceUID)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(data),
      });
    } catch (err) {
      console.warn('[Horus] Layout save failed:', err);
    }
  }

  function debouncedSave() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(saveLayout, DEBOUNCE_MS);
  }

  async function restore() {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `${API_BASE}/${encodeURIComponent(studyInstanceUID)}`,
        { headers }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.numRows) return;

      // Map saved seriesInstanceUIDs back to current displaySetInstanceUIDs
      const allDisplaySets = displaySetService.activeDisplaySets;

      const viewportsToSet = data.viewports
        .map((vp: any) => {
          const ds = allDisplaySets.find(
            (d: any) => d.SeriesInstanceUID === vp.seriesInstanceUID
          );
          if (!ds) return null;
          return {
            displaySetInstanceUIDs: [ds.displaySetInstanceUID],
          };
        })
        .filter(Boolean);

      if (viewportsToSet.length > 0) {
        // Set layout grid dimensions first
        viewportGridService.setLayout({
          numRows: data.numRows,
          numCols: data.numCols,
        });

        // Then assign displaySets to viewports after grid resize completes
        setTimeout(() => {
          const state = viewportGridService.getState();
          const viewportIds = Array.from(state.viewports.keys());
          viewportsToSet.forEach((vp: any, i: number) => {
            if (i < viewportIds.length && vp) {
              viewportGridService.setDisplaySetsForViewport({
                viewportId: viewportIds[i],
                displaySetInstanceUIDs: vp.displaySetInstanceUIDs,
              });
            }
          });
        }, 500);
      }
    } catch (err) {
      console.warn('[Horus] Layout restore failed for study', studyInstanceUID, err);
    }
  }

  // Subscribe to grid changes for auto-save
  unsubscribe = viewportGridService.subscribe(
    viewportGridService.EVENTS.GRID_STATE_CHANGED,
    debouncedSave
  );

  return {
    restore,
    saveNow: saveLayout,
    destroy() {
      if (debounceTimer) clearTimeout(debounceTimer);
      if (unsubscribe) unsubscribe();
    },
  };
}
