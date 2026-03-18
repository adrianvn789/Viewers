/**
 * Series Context Menu for Horus Viewer
 *
 * Right-click (without drag) on any viewport opens a text-only context menu
 * listing all imaging series in the current study. Clicking a series replaces
 * the right-clicked viewport with that series. Already-displayed series show
 * a checkmark indicator. SR, SEG, RTSTRUCT, KO, PR modalities are filtered out.
 *
 * Right-click+drag still activates Window/Level (RadiAnt behavior) because the
 * menu only appears when mouse movement between mousedown and contextmenu is < 5px.
 */

const MOVEMENT_THRESHOLD = 5; // pixels -- below this, it's a click, not a drag

const excludedModalities = new Set(['SR', 'SEG', 'RTSTRUCT', 'KO', 'PR']);

/**
 * Build an array of context menu items from all imaging displaySets in the study.
 * Each item, when clicked, replaces the target viewport with that series.
 * Already-displayed series get a unicode checkmark prefix in their label.
 */
export function buildSeriesMenuItems(
  servicesManager: AppTypes.ServicesManager,
  commandsManager: AppTypes.CommandsManager,
  targetViewportId: string,
  studyInstanceUID: string
): Array<{ label: string; iconRight?: string; action: (item: any, props: any) => void }> {
  const { displaySetService, viewportGridService } = servicesManager.services;

  // Get all imaging displaySets for this study, excluding non-imaging modalities
  const allDisplaySets = displaySetService.activeDisplaySets
    .filter(ds => ds.StudyInstanceUID === studyInstanceUID)
    .filter(ds => !excludedModalities.has(ds.Modality));

  // Find which displaySets are currently shown in any viewport
  const state = viewportGridService.getState();
  const displayedUIDs = new Set<string>();
  state.viewports.forEach(vp => {
    vp.displaySetInstanceUIDs?.forEach(uid => displayedUIDs.add(uid));
  });

  if (allDisplaySets.length === 0) {
    return [
      {
        label: 'No imaging series available',
        action: (_item, props) => {
          props.onClose();
        },
      },
    ];
  }

  return allDisplaySets.map(ds => {
    const isDisplayed = displayedUIDs.has(ds.displaySetInstanceUID);
    const description = ds.SeriesDescription || `Series ${ds.SeriesNumber || '?'}`;
    const label = isDisplayed ? `\u2714 ${description}` : description;

    return {
      label,
      iconRight: undefined,
      action: (_item: any, props: any) => {
        props.onClose();
        commandsManager.run('setDisplaySetsForViewports', {
          viewportsToUpdate: [
            {
              viewportId: targetViewportId,
              displaySetInstanceUIDs: [ds.displaySetInstanceUID],
            },
          ],
        });
      },
    };
  });
}

/**
 * Register right-click context menu handlers on all viewport elements.
 *
 * Strategy: Attach a single event-delegated `contextmenu` listener on
 * document.body that checks if the target is inside a viewport wrapper.
 * This avoids timing issues with viewport DOM elements not existing yet.
 *
 * Mouse movement tracking: On right-button mousedown, record position.
 * On contextmenu event, check if movement was < 5px (click vs drag).
 * If it was a click, show the series menu. If drag, let W/L proceed.
 *
 * Returns a cleanup function that removes all listeners.
 */
export function registerSeriesContextMenu(
  servicesManager: AppTypes.ServicesManager,
  commandsManager: AppTypes.CommandsManager
): () => void {
  const { uiDialogService, customizationService, viewportGridService, displaySetService } =
    servicesManager.services;

  let mouseDownPos: { x: number; y: number } | null = null;

  // Track right-click mousedown position for click-vs-drag detection
  const onMouseDown = (e: MouseEvent) => {
    if (e.button === 2) {
      mouseDownPos = { x: e.clientX, y: e.clientY };
    }
  };

  // Handle contextmenu event (fires on right-click release)
  const onContextMenu = (e: MouseEvent) => {
    // Only process if the click is inside a viewport wrapper
    const target = e.target as HTMLElement;
    const viewportElement = target.closest('.cornerstone-viewport-element');
    if (!viewportElement) {
      return;
    }

    // Check mouse movement -- only show menu on click (< threshold), not drag
    if (mouseDownPos) {
      const dx = Math.abs(e.clientX - mouseDownPos.x);
      const dy = Math.abs(e.clientY - mouseDownPos.y);
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance >= MOVEMENT_THRESHOLD) {
        // This was a drag (W/L), not a click -- do not show menu
        mouseDownPos = null;
        return;
      }
    }
    mouseDownPos = null;

    // Prevent browser context menu
    e.preventDefault();
    e.stopPropagation();

    // Find the viewportId from the DOM element
    const viewportId = viewportElement.getAttribute('data-viewportid');
    if (!viewportId) {
      return;
    }

    // Find the studyInstanceUID from the viewport's current displaySet
    const state = viewportGridService.getState();
    const viewport = state.viewports.get(viewportId);
    if (!viewport || !viewport.displaySetInstanceUIDs?.length) {
      return;
    }

    const currentDisplaySetUID = viewport.displaySetInstanceUIDs[0];
    const currentDisplaySet = displaySetService.activeDisplaySets.find(
      ds => ds.displaySetInstanceUID === currentDisplaySetUID
    );
    if (!currentDisplaySet) {
      return;
    }

    const studyInstanceUID = currentDisplaySet.StudyInstanceUID;

    // Build menu items
    const items = buildSeriesMenuItems(
      servicesManager,
      commandsManager,
      viewportId,
      studyInstanceUID
    );

    // Get the ContextMenu UI component from customization service
    const ContextMenu = customizationService.getCustomization('ui.contextMenu');

    // Hide any existing context menu, then show the series menu
    uiDialogService.hide('context-menu');
    uiDialogService.show({
      id: 'context-menu',
      showOverlay: false,
      defaultPosition: {
        x: e.clientX,
        y: e.clientY,
      },
      content: ContextMenu,
      shouldCloseOnEsc: true,
      shouldCloseOnOverlayClick: true,
      unstyled: true,
      contentProps: {
        items,
        onClose: () => {
          uiDialogService.hide('context-menu');
        },
      },
    });
  };

  // Use capture phase for mousedown to track position before anything else
  document.addEventListener('mousedown', onMouseDown, true);
  document.addEventListener('contextmenu', onContextMenu, true);

  // Return cleanup function
  return () => {
    document.removeEventListener('mousedown', onMouseDown, true);
    document.removeEventListener('contextmenu', onContextMenu, true);
  };
}
