import React, { useEffect, useState, useCallback, useRef } from 'react';
import ReactDOM from 'react-dom';
import { useTranslation } from 'react-i18next';

/**
 * Full-screen keyboard shortcut reference overlay.
 *
 * Displays all Horus RadiAnt-parity keyboard shortcuts grouped by category.
 * Activated via the ? key (showShortcutOverlay command). Dismissed on
 * Escape key press or click outside the content area.
 *
 * Renders via React portal to document.body for proper z-index stacking
 * above the OHIF UI.
 */

interface ShortcutEntry {
  key: string;
  labelKey: string;
}

interface ShortcutGroup {
  titleKey: string;
  shortcuts: ShortcutEntry[];
}

const shortcutGroups: ShortcutGroup[] = [
  {
    titleKey: 'Navigation',
    shortcuts: [
      { key: 'W', labelKey: 'shortcut.windowLevel' },
      { key: 'M', labelKey: 'shortcut.pan' },
      { key: 'Z', labelKey: 'shortcut.zoom' },
      { key: 'B', labelKey: 'shortcut.stackScroll' },
      { key: 'Up/Down', labelKey: 'shortcut.prevNextImage' },
      { key: 'PgUp/PgDn', labelKey: 'shortcut.prevNextSeries' },
      { key: 'Home/End', labelKey: 'shortcut.firstLastImage' },
      { key: 'Left/Right', labelKey: 'shortcut.prevNextViewport' },
      { key: 'Scroll', labelKey: 'shortcut.browseSlices' },
    ],
  },
  {
    titleKey: 'Measurements',
    shortcuts: [
      { key: 'L', labelKey: 'shortcut.length' },
      { key: 'A', labelKey: 'shortcut.angle' },
      { key: 'C', labelKey: 'shortcut.cobbAngle' },
      { key: 'E', labelKey: 'shortcut.ellipse' },
      { key: 'D', labelKey: 'shortcut.bidirectional' },
    ],
  },
  {
    titleKey: 'Annotations',
    shortcuts: [
      { key: 'Y', labelKey: 'shortcut.arrow' },
      { key: 'G', labelKey: 'shortcut.freehandROI' },
      { key: 'O', labelKey: 'shortcut.splineROI' },
    ],
  },
  {
    titleKey: 'Viewport',
    shortcuts: [
      { key: 'R', labelKey: 'shortcut.rotateRight' },
      { key: 'H', labelKey: 'shortcut.flipHorizontal' },
      { key: 'V', labelKey: 'shortcut.flipVertical' },
      { key: 'F11', labelKey: 'shortcut.invert' },
      { key: 'Space', labelKey: 'shortcut.cine' },
      { key: 'F', labelKey: 'shortcut.fullScreen' },
      { key: 'Del', labelKey: 'shortcut.deleteAnnotation' },
      { key: 'Esc', labelKey: 'shortcut.deselect' },
    ],
  },
  {
    titleKey: 'Layout & Display',
    shortcuts: [
      { key: 'F5', labelKey: 'shortcut.stackSync' },
      { key: 'F12', labelKey: 'shortcut.toggleAnnotations' },
      { key: 'N', labelKey: 'shortcut.referenceLines' },
      { key: 'K', labelKey: 'shortcut.crosshairs' },
    ],
  },
  {
    titleKey: '3D & Export',
    shortcuts: [
      { key: 'Ctrl+E', labelKey: 'shortcut.capture' },
      { key: 'Ctrl+0', labelKey: 'shortcut.zoomToFit' },
      { key: 'Ctrl+Z', labelKey: 'shortcut.undo' },
      { key: 'Ctrl+Y', labelKey: 'shortcut.redo' },
    ],
  },
  // Phase 04.4-05 OBS-07 stitch — enumerate the 10 CT W/L preset hotkeys
  // so the ?-overlay reflects the same 0-9 contract surfaced by the
  // NavigationTools chevron WindowLevelPresetsMenu. Reuses the wlPreset.*
  // i18n keys shipped by 04.4-05 — single source of truth for preset names.
  {
    titleKey: 'W/L Presets',
    shortcuts: [
      // WR-03 (review fix 04.4): differentiate the duplicate row that read as
      // a typo. Key 0 is the "reset" alias for soft-tissue (UI-SPEC §C.3
      // labels it "Soft tissue (reset)"); key 1 is the canonical soft-tissue
      // preset. The new wlPreset.softTissueReset key matches the
      // `getCommandsModule.ts` ROWS label so both surfaces stay in sync.
      { key: '0', labelKey: 'wlPreset.softTissueReset' },
      { key: '1', labelKey: 'wlPreset.softTissue' },
      { key: '2', labelKey: 'wlPreset.lung' },
      { key: '3', labelKey: 'wlPreset.bone' },
      { key: '4', labelKey: 'wlPreset.brain' },
      { key: '5', labelKey: 'wlPreset.abdomen' },
      { key: '6', labelKey: 'wlPreset.mediastinum' },
      { key: '7', labelKey: 'wlPreset.liver' },
      { key: '8', labelKey: 'wlPreset.spine' },
      { key: '9', labelKey: 'wlPreset.angio' },
    ],
  },
];

/**
 * Key badge component: renders a keyboard key with gold border styling.
 */
function KeyBadge({ keyName }: { keyName: string }) {
  return (
    <span
      style={{
        display: 'inline-block',
        fontFamily: '"SF Mono", "Fira Code", "Cascadia Code", monospace',
        fontSize: '12px',
        fontWeight: 600,
        lineHeight: '20px',
        padding: '2px 8px',
        minWidth: '28px',
        textAlign: 'center',
        color: 'hsl(43, 74%, 70%)',
        border: '1px solid hsl(43, 74%, 49%)',
        borderRadius: '4px',
        backgroundColor: 'rgba(180, 145, 50, 0.15)',
        whiteSpace: 'nowrap',
      }}
    >
      {keyName}
    </span>
  );
}

export default function ShortcutOverlay() {
  const [visible, setVisible] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // WR-04 (review fix 04.4): track the previously-focused element so focus
  // returns to it after the overlay closes (a11y "focus return" pattern).
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const { t } = useTranslation('Horus');

  const handleShow = useCallback(() => {
    setVisible(true);
  }, []);

  const handleClose = useCallback(() => {
    setVisible(false);
  }, []);

  // Listen for the custom DOM event dispatched by the showShortcutOverlay command
  useEffect(() => {
    window.addEventListener('horus:showShortcutOverlay', handleShow);
    return () => {
      window.removeEventListener('horus:showShortcutOverlay', handleShow);
    };
  }, [handleShow]);

  // Close on Escape key
  useEffect(() => {
    if (!visible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
      }
    };

    // Use capture phase to intercept before Mousetrap
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [visible, handleClose]);

  // WR-04 (review fix 04.4) — focus management.
  // On open: remember the previously-focused element, then move focus into
  // the dialog so screen readers announce the modal and Tab cycles inside.
  // On close: restore focus to the original element so keyboard users land
  // back where they started (e.g. the toolbar button or `?` trigger source).
  useEffect(() => {
    if (!visible) return;
    previouslyFocusedRef.current = (document.activeElement as HTMLElement) || null;
    // Defer to next paint so the dialog is mounted before we focus it.
    const focusId = window.setTimeout(() => {
      dialogRef.current?.focus();
    }, 0);
    return () => {
      window.clearTimeout(focusId);
      previouslyFocusedRef.current?.focus?.();
    };
  }, [visible]);

  // WR-04 (review fix 04.4) — focus trap.
  // Cycle Tab / Shift+Tab between the first and last focusable elements
  // inside the dialog so keyboard users cannot escape the modal until they
  // dismiss it (Esc / backdrop click).
  useEffect(() => {
    if (!visible) return;
    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) {
        // Keep focus on the dialog itself.
        e.preventDefault();
        dialogRef.current.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey && (active === first || active === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleTab, true);
    return () => {
      window.removeEventListener('keydown', handleTab, true);
    };
  }, [visible]);

  // Close on click outside
  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === overlayRef.current) {
        handleClose();
      }
    },
    [handleClose]
  );

  if (!visible) return null;

  const overlay = (
    <div
      ref={overlayRef}
      role="presentation"
      onClick={handleBackdropClick}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.88)',
        backdropFilter: 'blur(4px)',
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="horus-shortcut-overlay-title"
        tabIndex={-1}
        style={{
          maxWidth: '900px',
          width: '95%',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '32px',
          borderRadius: '12px',
          backgroundColor: 'hsl(0, 0%, 10%)',
          border: '1px solid hsl(43, 74%, 49%)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
          outline: 'none',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px',
            borderBottom: '1px solid hsl(0, 0%, 20%)',
            paddingBottom: '16px',
          }}
        >
          <h2
            id="horus-shortcut-overlay-title"
            style={{
              margin: 0,
              fontSize: '20px',
              fontWeight: 700,
              color: 'hsl(43, 74%, 70%)',
              letterSpacing: '0.02em',
            }}
          >
            {t('Keyboard Shortcuts')}
          </h2>
          <span
            style={{
              fontSize: '13px',
              color: 'hsl(0, 0%, 50%)',
            }}
          >
            {t('Press Escape to close')}
          </span>
        </div>

        {/* Shortcut groups in 3x2 grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '24px',
          }}
        >
          {shortcutGroups.map(group => (
            <div key={group.titleKey}>
              <h3
                style={{
                  margin: '0 0 12px 0',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'hsl(43, 74%, 60%)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                }}
              >
                {t(group.titleKey)}
              </h3>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                {group.shortcuts.map(shortcut => (
                  <div
                    key={shortcut.labelKey}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <KeyBadge keyName={shortcut.key} />
                    <span
                      style={{
                        fontSize: '13px',
                        color: 'hsl(0, 0%, 75%)',
                      }}
                    >
                      {t(shortcut.labelKey)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          style={{
            marginTop: '24px',
            paddingTop: '16px',
            borderTop: '1px solid hsl(0, 0%, 20%)',
            textAlign: 'center',
            fontSize: '12px',
            color: 'hsl(0, 0%, 45%)',
          }}
        >
          {t('Press ? to show this overlay')}
          {' | '}
          {t('shortcut.mouseLeft')}: Pan
          {' | '}
          {t('shortcut.mouseRight')}: Zoom
          {' | '}
          {t('shortcut.mouseMiddle')}: Window/Level
          {' | '}
          {t('shortcut.mouseScroll')}: Browse
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(overlay, document.body);
}
