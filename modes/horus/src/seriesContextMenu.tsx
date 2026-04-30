/**
 * Series Context Menu for Horus Viewer
 *
 * Right-click (without drag) on any viewport opens a text-only context menu
 * listing all imaging series in the current study. Clicking a series replaces
 * the right-clicked viewport with that series. Already-displayed series show
 * a gold checkmark indicator. SR, SEG, RTSTRUCT, KO, PR modalities are filtered out.
 *
 * Right-click+drag triggers Cornerstone3D Zoom (per Phase 04.4 D-05) — the menu
 * is deferred to mouseup and only shown when mousemove between mousedown and
 * mouseup stayed below MOVEMENT_THRESHOLD (3px). The browser fires `contextmenu`
 * synchronously at mousedown in most environments (verified via Playwright probe
 * — mousedown -> contextmenu fires within ~10ms BEFORE any pointermove events),
 * so the original "decide at contextmenu" logic could never observe drag movement.
 * Mitigates threat T-04.4-02 (right-button drag must NOT open the series menu).
 */

import React from 'react';

const MOVEMENT_THRESHOLD = 3; // pixels -- below this, it's a click, not a drag
const TIME_THRESHOLD = 200; // ms -- if held longer than this, treat as drag intent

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
// WR-05 (review fix 04.4) — keyboard accessibility for the series context
// menu. The right-click trigger is intentionally pointer-driven; once the
// menu opens, however, keyboard users must be able to choose a series.
// Add role="menu" + role="menuitem" + Up/Down/Enter/Esc handling so the
// menu has a full a11y path. The first non-disabled item receives focus
// on mount so screen readers announce the menu opening.
const SeriesContextMenu = ({
  items,
  onClose,
}: {
  items: SeriesMenuItem[];
  onClose: () => void;
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const firstEnabled = containerRef.current?.querySelector<HTMLElement>(
      '[role="menuitem"]:not([aria-disabled="true"])'
    );
    firstEnabled?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const focusables = Array.from(
      containerRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])'
      ) || []
    );
    if (focusables.length === 0) return;
    const currentIndex = focusables.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusables[(currentIndex + 1 + focusables.length) % focusables.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusables[(currentIndex - 1 + focusables.length) % focusables.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusables[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      focusables[focusables.length - 1]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      ref={containerRef}
      data-cy="series-context-menu"
      role="menu"
      aria-label="Series"
      className="z-50 w-[280px] max-h-[320px] overflow-y-auto rounded-[6px] border border-[hsl(0,0%,15%)] bg-[hsl(0,0%,10%)]"
      style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}
      onContextMenu={e => e.preventDefault()}
      onKeyDown={handleKeyDown}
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
          role="menuitem"
          aria-disabled={item.disabled || undefined}
          tabIndex={item.disabled ? -1 : 0}
          onClick={() => !item.disabled && item.action()}
          onKeyDown={e => {
            if (!item.disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              item.action();
            }
          }}
          className={`flex items-center h-[36px] px-2 text-[13px] transition-colors duration-100 ${
            item.disabled
              ? 'text-[hsl(0,0%,54%)] pointer-events-none'
              : 'text-[hsl(0,0%,91%)] cursor-pointer hover:bg-[hsl(0,0%,15%)] focus:bg-[hsl(0,0%,15%)] focus:outline-none focus:ring-1 focus:ring-[hsl(43,74%,49%)]'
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
 * Click-vs-drag discrimination (Phase 04.4 D-05 / T-04.4-02):
 *   The browser fires `contextmenu` synchronously at mousedown — BEFORE any
 *   pointermove events accumulate — so we cannot decide click-vs-drag at
 *   contextmenu time. Instead we:
 *     1. Always preventDefault on viewport `contextmenu` (suppresses native menu).
 *     2. Cache the click position + viewport context in `pendingClick`.
 *     3. Track movement via `pointermove` — if it crosses MOVEMENT_THRESHOLD,
 *        flag mouseMoved=true (drag intent).
 *     4. On `mouseup`, if mouseMoved is false (and held < TIME_THRESHOLD),
 *        show the series menu using the cached pending click. Otherwise,
 *        Cornerstone3D's Zoom tool keeps the drag and no menu opens.
 *
 * Returns a cleanup function that removes all listeners.
 */
export function registerSeriesContextMenu(
  servicesManager: AppTypes.ServicesManager,
  commandsManager: AppTypes.CommandsManager
): () => void {
  const { uiDialogService, viewportGridService, displaySetService } =
    servicesManager.services;

  let mouseDownState: { x: number; y: number; time: number } | null = null;
  let mouseMoved = false;
  // Pending right-click context captured at contextmenu time.
  // If the right-button release confirms it was a click (no drag, short hold),
  // we open the menu using this cache.
  let pendingClick: {
    clientX: number;
    clientY: number;
    viewportId: string;
    studyInstanceUID: string;
  } | null = null;

  const resetState = () => {
    mouseDownState = null;
    mouseMoved = false;
    pendingClick = null;
  };

  const onMouseDown = (e: MouseEvent) => {
    if (e.button === 2) {
      mouseDownState = { x: e.clientX, y: e.clientY, time: Date.now() };
      mouseMoved = false;
      pendingClick = null;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!mouseDownState || mouseMoved) {
      return;
    }
    const dx = Math.abs(e.clientX - mouseDownState.x);
    const dy = Math.abs(e.clientY - mouseDownState.y);
    if (Math.sqrt(dx * dx + dy * dy) >= MOVEMENT_THRESHOLD) {
      mouseMoved = true;
    }
  };

  const onContextMenu = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    const viewportElement = target.closest('.cornerstone-viewport-element');
    if (!viewportElement) {
      return;
    }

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

    // Always suppress the native browser menu inside a viewport — even on a drag,
    // we don't want the OS-level context menu intruding mid-Zoom.
    e.preventDefault();
    e.stopPropagation();

    // Cache the click context. Menu visibility is decided in onMouseUp once
    // we know whether the gesture was a pure click or a drag.
    pendingClick = {
      clientX: e.clientX,
      clientY: e.clientY,
      viewportId,
      studyInstanceUID: currentDisplaySet.StudyInstanceUID,
    };
  };

  const onMouseUp = (e: MouseEvent) => {
    if (e.button !== 2) {
      return;
    }
    // Only proceed if a viewport contextmenu actually queued a pending click.
    if (!pendingClick) {
      resetState();
      return;
    }

    const heldTooLong =
      mouseDownState && Date.now() - mouseDownState.time >= TIME_THRESHOLD;
    if (mouseMoved || heldTooLong) {
      // Drag intent (Zoom) — do NOT show the menu.
      resetState();
      return;
    }

    const { clientX, clientY, viewportId, studyInstanceUID } = pendingClick;
    resetState();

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
      defaultPosition: { x: clientX, y: clientY },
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
  document.addEventListener('pointermove', onPointerMove, true);
  document.addEventListener('contextmenu', onContextMenu, true);
  document.addEventListener('mouseup', onMouseUp, true);

  return () => {
    document.removeEventListener('mousedown', onMouseDown, true);
    document.removeEventListener('pointermove', onPointerMove, true);
    document.removeEventListener('contextmenu', onContextMenu, true);
    document.removeEventListener('mouseup', onMouseUp, true);
  };
}
