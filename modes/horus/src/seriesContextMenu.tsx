/**
 * Series Context Menu for Horus Viewer
 *
 * Right-click (without drag) on any viewport opens a text-only context menu
 * listing all imaging series in the current study. Clicking a series replaces
 * the right-clicked viewport with that series. Already-displayed series show
 * a gold checkmark indicator. SR, SEG, RTSTRUCT, KO, PR modalities are filtered out.
 *
 * Right-click+drag still activates Window/Level (RadiAnt behavior) because the
 * menu only appears when mouse movement between mousedown and contextmenu is < 5px.
 */

import React from 'react';

const MOVEMENT_THRESHOLD = 5; // pixels -- below this, it's a click, not a drag

const excludedModalities = new Set(['SR', 'SEG', 'RTSTRUCT', 'KO', 'PR']);

interface SeriesMenuItem {
  label: string;
  isDisplayed: boolean;
  disabled?: boolean;
  action: () => void;
}

/**
 * Build an array of context menu items from all imaging displaySets in the study.
 */
export function buildSeriesMenuItems(
  servicesManager: AppTypes.ServicesManager,
  commandsManager: AppTypes.CommandsManager,
  targetViewportId: string,
  studyInstanceUID: string,
  onClose: () => void
): SeriesMenuItem[] {
  const { displaySetService, viewportGridService } = servicesManager.services;

  const allDisplaySets = displaySetService.activeDisplaySets
    .filter(ds => ds.StudyInstanceUID === studyInstanceUID)
    .filter(ds => !excludedModalities.has(ds.Modality));

  const state = viewportGridService.getState();
  const displayedUIDs = new Set<string>();
  state.viewports.forEach(vp => {
    vp.displaySetInstanceUIDs?.forEach(uid => displayedUIDs.add(uid));
  });

  if (allDisplaySets.length === 0) {
    return [
      {
        label: 'No imaging series available',
        isDisplayed: false,
        disabled: true,
        action: onClose,
      },
    ];
  }

  return allDisplaySets.map(ds => {
    const isDisplayed = displayedUIDs.has(ds.displaySetInstanceUID);
    const description = ds.SeriesDescription || `Series ${ds.SeriesNumber || '?'}`;

    return {
      label: description,
      isDisplayed,
      action: () => {
        onClose();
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
 * Custom Series Context Menu component matching UI-SPEC:
 * - "Series" header with separator
 * - 280px width, max-height 320px with scroll
 * - Gold checkmark for active series
 * - Proper spacing and shadow
 */
const SeriesContextMenu = ({
  items,
  onClose,
}: {
  items: SeriesMenuItem[];
  onClose: () => void;
}) => {
  return (
    <div
      data-cy="series-context-menu"
      className="z-50 w-[280px] max-h-[320px] overflow-y-auto rounded-[6px] border border-[hsl(0,0%,15%)] bg-[hsl(0,0%,10%)]"
      style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}
      onContextMenu={e => e.preventDefault()}
    >
      {/* Header */}
      <div className="px-2 py-2 text-[13px] font-semibold text-[hsl(0,0%,54%)] border-b border-[hsl(0,0%,15%)]">
        Series
      </div>
      {/* Items */}
      {items.map((item, index) => (
        <div
          key={index}
          data-cy="series-context-menu-item"
          onClick={() => !item.disabled && item.action()}
          className={`flex items-center h-[36px] px-2 text-[13px] transition-colors duration-100 ${
            item.disabled
              ? 'text-[hsl(0,0%,54%)] pointer-events-none'
              : 'text-[hsl(0,0%,91%)] cursor-pointer hover:bg-[hsl(0,0%,15%)]'
          }`}
        >
          {/* Checkmark column: 16px wide */}
          <span className="w-4 shrink-0 text-center">
            {item.isDisplayed && (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M3 8.5L6.5 12L13 4"
                  stroke="hsl(43,76%,52%)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </span>
          <span className="ml-1.5 truncate">{item.label}</span>
        </div>
      ))}
    </div>
  );
};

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
  const { uiDialogService, viewportGridService, displaySetService } =
    servicesManager.services;

  let mouseDownPos: { x: number; y: number } | null = null;

  const onMouseDown = (e: MouseEvent) => {
    if (e.button === 2) {
      mouseDownPos = { x: e.clientX, y: e.clientY };
    }
  };

  const onContextMenu = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    const viewportElement = target.closest('.cornerstone-viewport-element');
    if (!viewportElement) {
      return;
    }

    if (mouseDownPos) {
      const dx = Math.abs(e.clientX - mouseDownPos.x);
      const dy = Math.abs(e.clientY - mouseDownPos.y);
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance >= MOVEMENT_THRESHOLD) {
        mouseDownPos = null;
        return;
      }
    }
    mouseDownPos = null;

    e.preventDefault();
    e.stopPropagation();

    const viewportId = viewportElement.getAttribute('data-viewportid');
    if (!viewportId) {
      return;
    }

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

    const onClose = () => {
      uiDialogService.hide('context-menu');
    };

    const items = buildSeriesMenuItems(
      servicesManager,
      commandsManager,
      viewportId,
      studyInstanceUID,
      onClose
    );

    uiDialogService.hide('context-menu');
    uiDialogService.show({
      id: 'context-menu',
      showOverlay: false,
      defaultPosition: {
        x: e.clientX,
        y: e.clientY,
      },
      content: SeriesContextMenu,
      shouldCloseOnEsc: true,
      shouldCloseOnOverlayClick: true,
      unstyled: true,
      contentProps: {
        items,
        onClose,
      },
    });
  };

  document.addEventListener('mousedown', onMouseDown, true);
  document.addEventListener('contextmenu', onContextMenu, true);

  return () => {
    document.removeEventListener('mousedown', onMouseDown, true);
    document.removeEventListener('contextmenu', onContextMenu, true);
  };
}
