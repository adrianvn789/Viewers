import { id } from './id.js';
import i18n from 'i18next';
import { ToolbarService } from '@ohif/core';
import {
  initToolGroups,
  onModeEnter as basicOnModeEnter,
  cornerstone,
  ohif,
  basicLayout,
  basicRoute,
  extensionDependencies as basicDependencies,
  mode as basicMode,
  modeInstance as basicModeInstance,
} from '@ohif/mode-basic';
import horusToolbarButtons from './toolbarButtons';
import { horusHotkeyBindings } from './hotkeyBindings';
import horusInitToolGroups from './initToolGroups';
import { registerSeriesContextMenu } from './seriesContextMenu';
import { initLayoutPersistence } from './useLayoutPersistence';
import { applyProtocol } from '../../../extensions/horus-datasource/src/hangingProtocol';

export const extensionDependencies = {
  ...basicDependencies,
  '@ohif/extension-horus-ai': '@ohif/extension-horus-ai',
  // Phase 04.3-04: declare horus-datasource so getPanelModule
  // (horus-remote-pacs-tab) is registered for this mode.
  '@ohif/extension-horus-datasource': '@ohif/extension-horus-datasource',
};

export const horusLayout = {
  ...basicLayout,
  id: ohif.layout,
  props: {
    ...basicLayout.props,
    // Phase 04.3-04: Remote PACS tab joins the thumbnail list in the
    // left side panel so operators can trigger C-ECHO / C-FIND / C-MOVE
    // against external legacy PACS without leaving the viewer. The
    // Anonymize-Export flow remains toolbar-driven (see toolbarButtons).
    leftPanels: [
      ohif.thumbnailList,
      '@ohif/extension-horus-datasource.panelModule.horus-remote-pacs-tab',
    ],
    leftPanelResizable: true,
    rightPanels: ['@ohif/extension-horus-ai.panelModule.aiStatus'],
    rightPanelClosed: true,
    rightPanelResizable: true,
  },
};

export const horusRoute = {
  ...basicRoute,
  path: 'horus',
  layoutInstance: horusLayout,
};

// Grouped toolbar layout: 6 dropdown groups, each showing representative tool.
// First tool in each subsection becomes the visible "primary" button; the rest
// appear in the dropdown when the chevron is clicked.
// Language toggle has moved from the toolbar to the header (globe icon next to gear).
const { TOOLBAR_SECTIONS } = ToolbarService;
const horusToolbarSections = {
  [TOOLBAR_SECTIONS.primary]: [
    'NavigationTools',
    'MeasurementTools',
    'AnnotationTools',
    'ViewportTools',
    'LayoutDisplayTools',
    'ThreeDExportTools',
    'Layout',
  ],

  // Group 1: Navigation -- Pointer is the representative (default state)
  // Phase 04.4-05 OBS-07: WindowLevelPresetsMenu joins as the discoverability
  // surface for the 0-9 W/L hotkeys (UI-SPEC §Surface C.3).
  NavigationTools: [
    'Pointer', 'WindowLevel', 'StackScroll', 'Pan', 'Zoom', 'WindowLevelPresetsMenu',
  ],

  // Group 2: Measurements -- Length is the representative (most common)
  MeasurementTools: [
    'Length', 'Angle', 'CobbAngle', 'Bidirectional', 'CalibrationLine',
  ],

  // Group 3: Annotations -- ArrowAnnotate is the representative
  AnnotationTools: [
    'ArrowAnnotate', 'TextAnnotation', 'EllipticalROI', 'RectangleROI',
    'CircleROI', 'PlanarFreehandROI', 'SplineROI', 'SpineLabel',
  ],

  // Group 4: Viewport -- Reset is the representative (most used)
  ViewportTools: [
    'Reset', 'rotate-right', 'flipHorizontal', 'invert', 'Magnify', 'Probe',
  ],

  // Group 5: Layout & Display -- Cine is the representative
  // (Layout lives in the primary section because its popover can't nest inside a dropdown)
  LayoutDisplayTools: [
    'Cine', 'Crosshairs', 'ReferenceLines', 'ImageOverlayViewer', 'ImageSliceSync',
  ],

  // Group 6: 3D + Export -- MPR is the representative
  // AnonymizeExport (Phase 04.3-04) joins the export family so operators
  // can trigger a PS3.15 anonymized ZIP from the same dropdown.
  ThreeDExportTools: [
    'MPRLayout', 'VolumeRendering', 'MIPView', 'Capture', 'AnonymizeExport',
  ],

  // Viewport action menus (unchanged)
  [TOOLBAR_SECTIONS.viewportActionMenu.topLeft]: ['orientationMenu', 'dataOverlayMenu'],
  [TOOLBAR_SECTIONS.viewportActionMenu.bottomMiddle]: ['AdvancedRenderingControls'],
  AdvancedRenderingControls: [
    'windowLevelMenuEmbedded', 'voiManualControlMenu', 'Colorbar', 'opacityMenu', 'thresholdMenu',
  ],
  [TOOLBAR_SECTIONS.viewportActionMenu.topRight]: [
    'modalityLoadBadge', 'trackingStatus', 'navigationComponent',
  ],
  [TOOLBAR_SECTIONS.viewportActionMenu.bottomLeft]: ['windowLevelMenu'],
};

// Override onModeEnter to register language toggle command and set Spanish default.
//
// NOTE: The evaluate function (evaluate.horus.languageToggle) is registered via
// getToolbarModule in @ohif/extension-horus-ai, NOT here. The OHIF toolbar
// resolves evaluate functions during toolbarService.register() which runs inside
// basicOnModeEnter. Evaluate functions must be registered before that point,
// and getToolbarModule runs during extension init (before any mode enters).
function horusOnModeEnter({
  servicesManager,
  extensionManager,
  commandsManager,
  panelService,
  segmentationService,
}: withAppTypes) {
  // Call basic mode's onModeEnter first (registers toolbarButtons, toolGroups, etc.)
  basicOnModeEnter.call(this, {
    servicesManager,
    extensionManager,
    commandsManager,
    panelService,
    segmentationService,
  });

  const { toolbarService, customizationService, toolGroupService } =
    servicesManager.services;

  // ── RadiAnt-parity keyboard shortcuts ──────────────────────────────
  // Override OHIF default hotkey bindings via CustomizationService.
  // Mode.tsx reads 'ohif.hotkeyBindings' AFTER onModeEnter and applies
  // them via hotkeysManager.setDefaultHotKeys(). By setting the
  // customization here, our RadiAnt bindings take effect automatically.
  // ── D-07 — Phase 04.4 OBS-07: 9-row CT W/L preset list ────────────
  // Extends cornerstone.windowLevelPresets with the full RadiAnt-parity CT
  // preset table so hotkeys 5-9 actually resolve (commandsModule.ts:920-950
  // reads modality-nested presets and matches presetName first, then falls
  // back to Object.values(...)[presetIndex]). Default Cornerstone shipped only
  // 5 CT entries — keys 5-9 silently no-op'd against that list.
  //
  // CR-01 (review fix 04.4): MUST merge against the existing customization
  // (which already contains PT/MR/etc. defaults from
  // cornerstone/.../defaultWindowLevelPresets.ts) instead of replacing it.
  // CustomizationService._update only deep-merges when the new value uses
  // immutability-helper $-keys; otherwise it returns newValue verbatim,
  // wiping the modality keys we DON'T mention. Spreading the existing object
  // preserves PT/MR/etc. so non-CT W/L preset lookups keep working.
  const existingWindowLevelPresets =
    (customizationService.getCustomization('cornerstone.windowLevelPresets') as
      | Record<string, unknown>
      | undefined) || {};
  customizationService.setCustomizations({
    'ohif.hotkeyBindings': horusHotkeyBindings,
    'cornerstone.windowLevelPresets': {
      ...existingWindowLevelPresets,
      CT: [
        { id: 'ct-soft-tissue', description: 'Soft tissue', window: '400',  level: '40'  },
        { id: 'ct-lung',        description: 'Lung',        window: '1500', level: '-600' },
        { id: 'ct-bone',        description: 'Bone',        window: '1800', level: '400' },
        { id: 'ct-brain',       description: 'Brain',       window: '80',   level: '40'  },
        { id: 'ct-abdomen',     description: 'Abdomen',     window: '400',  level: '40'  },
        { id: 'ct-mediastinum', description: 'Mediastinum', window: '350',  level: '50'  },
        { id: 'ct-liver',       description: 'Liver',       window: '150',  level: '30'  },
        { id: 'ct-spine',       description: 'Spine',       window: '250',  level: '50'  },
        { id: 'ct-angio',       description: 'Angio',       window: '600',  level: '160' },
      ],
    },
  });

  // ── RadiAnt-parity mouse bindings (D-05, plan 04.4-04) ────────────
  // Re-create tool groups with RadiAnt-parity bindings:
  //   left-click  = Pan
  //   right-click = Zoom
  //   middle-click = Window/Level
  //   scroll      = stack scroll
  // Volume3D exception: left = TrackballRotate (3D needs rotate),
  //   right = Zoom, middle = Pan (no W/L on volume rendering).
  // basicOnModeEnter already called initToolGroups, but we override
  // all groups here for consistent RadiAnt behavior.
  horusInitToolGroups(extensionManager, toolGroupService, commandsManager);

  // ── Register Horus-specific commands ───────────────────────────────
  // showShortcutOverlay: triggered by ? key (implementation in Task 2)
  if (!commandsManager.getCommand('showShortcutOverlay', 'DEFAULT')) {
    commandsManager.registerCommand('DEFAULT', 'showShortcutOverlay', {
      commandFn: () => {
        // Dispatches a custom DOM event; ShortcutOverlay listens for it.
        window.dispatchEvent(new CustomEvent('horus:showShortcutOverlay'));
      },
    });
  }

  // ── CR-02 (review fix 04.4): toggleFullScreen + toggleAnnotations ──
  // Both commands are advertised by hotkeyBindings.ts (keys `f` and `f12`)
  // and the ShortcutOverlay, but neither is registered in any extension
  // loaded by Horus mode (`toggleAnnotations` only exists in the
  // dicom-microscopy extension, which Horus does NOT depend on; and
  // `toggleFullScreen` is not registered anywhere at all). Without these
  // registrations the hotkeys silently no-op — which violates the global
  // "UI Changes Must Be Visible" rule (a hotkey that does nothing IS broken
  // UI).
  if (!commandsManager.getCommand('toggleFullScreen', 'DEFAULT')) {
    commandsManager.registerCommand('DEFAULT', 'toggleFullScreen', {
      commandFn: () => {
        const doc = document as Document & {
          webkitFullscreenElement?: Element | null;
          webkitExitFullscreen?: () => Promise<void>;
        };
        const docEl = document.documentElement as HTMLElement & {
          webkitRequestFullscreen?: () => Promise<void>;
        };
        const inFullscreen = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
        try {
          if (!inFullscreen) {
            (docEl.requestFullscreen?.() ||
              docEl.webkitRequestFullscreen?.())?.catch?.(() => {
              /* user gesture missing or vendor block — silent */
            });
          } else {
            (doc.exitFullscreen?.() ||
              doc.webkitExitFullscreen?.())?.catch?.(() => {
              /* silent */
            });
          }
        } catch {
          // Older browsers throw synchronously when fullscreen API is unavailable.
        }
      },
    });
  }

  if (!commandsManager.getCommand('toggleAnnotations', 'DEFAULT')) {
    // Tracks the current visibility so each press flips the state.
    const toggleState = { hidden: false };
    commandsManager.registerCommand('DEFAULT', 'toggleAnnotations', {
      commandFn: () => {
        toggleState.hidden = !toggleState.hidden;
        // Toggle visibility of all annotation overlays via the Cornerstone
        // tools annotation manager. The annotation module exposes
        // setAnnotationVisibility(annotationUID, visible); iterating across
        // all annotations is handled by the helper below. We resolve the
        // import lazily to avoid pulling cornerstone-tools into the mode's
        // synchronous import graph.
        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const tools = require('@cornerstonejs/tools');
          const annotationModule = tools?.annotation;
          const stateMgr = annotationModule?.state;
          const visibility = annotationModule?.visibility;
          if (!stateMgr || !visibility) {
            return;
          }
          const all = stateMgr.getAllAnnotations?.() || [];
          all.forEach((a: { annotationUID?: string }) => {
            if (a?.annotationUID) {
              visibility.setAnnotationVisibility(a.annotationUID, !toggleState.hidden);
            }
          });
          // Trigger a render across all viewports so the change is visible.
          const renderingEngines = tools?.utilities?.getRenderingEngines?.() || [];
          renderingEngines.forEach((re: { render?: () => void }) => re.render?.());
        } catch (err) {
          // eslint-disable-next-line no-console
          console.warn('[horus] toggleAnnotations: cornerstone-tools unavailable', err);
        }
      },
    });
  }

  // ── D-04 — Phase 04.4 OBS-06: openMPRWindow command (RadiAnt-style) ──
  // Opens MPR in a NEW browser window/tab so the original viewer layout
  // stays intact. Reuses the existing /horus route + OHIF Mode URL-param
  // resolution (Mode.tsx:72-73, 226-237 — lowercase `hangingprotocolid` +
  // `stageid`). RESEARCH Pattern 3 + Pitfall 1.
  //
  // Threat mitigations:
  //  • T-04.4-06 (Tabnabbing): window.open uses verbatim
  //    '_blank','noopener,noreferrer' to break the opener reference (ASVS V3.4).
  //  • T-04.4-06b (URL param injection): StudyInstanceUIDs validated against
  //    a strict DICOM UID regex BEFORE being placed in the URL. The
  //    hangingprotocolid is hard-coded to a one-element allowlist
  //    (mprAnd3DVolumeViewport) — never sourced from user input.
  if (!commandsManager.getCommand('openMPRWindow', 'DEFAULT')) {
    commandsManager.registerCommand('DEFAULT', 'openMPRWindow', {
      commandFn: () => {
        const params = new URLSearchParams(window.location.search);
        const studyUIDsRaw = params.get('StudyInstanceUIDs') || '';

        // T-04.4-06b — UID validation. OHIF UID regex: digits separated by
        // dots, up to 64 chars per UID, comma-separated for multi-study
        // deep links.
        const UID_RE = /^[0-9.]{1,64}(,[0-9.]{1,64})*$/;
        if (!UID_RE.test(studyUIDsRaw)) {
          const { uiNotificationService } = servicesManager.services;
          uiNotificationService?.show({
            title: i18n.t('Horus:mpr.popupBlocked.title'),
            message: i18n.t('Horus:mpr.error.noStudy'),
            type: 'error',
            duration: 5000,
          });
          return;
        }

        // T-04.4-06b — hangingprotocolid allowlist (only mprAnd3DVolumeViewport
        // accepted). Hard-coded constants — never threaded from user input.
        const HANGING_PROTOCOL_ID = 'mprAnd3DVolumeViewport';
        const STAGE_ID = 'mpr3Stage';
        const lng = (i18n.language || 'en').startsWith('es') ? 'es' : 'en';

        // RESEARCH Pitfall 1 — URL params MUST be lowercase
        // (Mode.tsx reads lowerCaseSearchParams).
        //
        // Rule 1 deviation from plan must_haves (plan literal cited
        // `${origin}/horus`): the OHIF Mode `routeName` is 'viewer' (see
        // baseModeConfig.routeName below; horusRoute.path='horus' is the
        // SUB-route inside the layout, not the top-level URL). The live
        // top-level URL is `/viewer?StudyInstanceUIDs=…` (verified via
        // tests/e2e/phase04.4-fixtures.js comments and buildModeRoutes.tsx
        // which builds `${mode.routeName}` for the path). Hard-coding
        // /horus here would 404 in the new window.
        //
        // WR-07 (review fix 04.4): clamp the pathname to the known viewer
        // suffix. Reusing `window.location.pathname` raw means a
        // deeper-nested deployment (e.g. /app/viewer/foo) or a stale URL
        // segment would 404 in the popup; the previous fallback
        // `|| '/viewer'` only triggered for empty strings. Use the suffix
        // match against `baseModeConfig.routeName` (`/viewer`) as the
        // anchor, falling back to `/viewer` when the current path does
        // not contain the viewer route.
        const VIEWER_PATH = `/${baseModeConfig.routeName}`; // '/viewer'
        const currentPath = window.location.pathname || '';
        const routePath = currentPath.endsWith(VIEWER_PATH)
          ? currentPath
          : currentPath.includes(`${VIEWER_PATH}/`)
            ? currentPath.slice(0, currentPath.indexOf(`${VIEWER_PATH}/`) + VIEWER_PATH.length)
            : VIEWER_PATH;
        const url =
          `${window.location.origin}${routePath}` +
          `?StudyInstanceUIDs=${encodeURIComponent(studyUIDsRaw)}` +
          `&hangingprotocolid=${HANGING_PROTOCOL_ID}` +
          `&stageid=${STAGE_ID}` +
          `&lng=${lng}`;

        // T-04.4-06 — tabnabbing mitigation. Verbatim flag string required
        // (browsers parse '_blank','noopener,noreferrer' as the trigger to
        // null out window.opener in the new window).
        const popup = window.open(url, '_blank', 'noopener,noreferrer');

        if (!popup || popup.closed) {
          const { uiNotificationService } = servicesManager.services;
          uiNotificationService?.show({
            title: i18n.t('Horus:mpr.popupBlocked.title'),
            message: i18n.t('Horus:mpr.popupBlocked.body'),
            type: 'warning',
            duration: 8000,
          });
        }
      },
    });
  }

  // Set Spanish as default language on first visit.
  //
  // Why a separate key ('horus_lang_set')?
  // i18next's LanguageDetector runs at module-init time (before onModeEnter) and
  // stores the browser language (e.g. "en-US") in localStorage under 'i18nextLng'.
  // Checking `!localStorage.getItem('i18nextLng')` would always find a value and
  // never apply the Spanish default. Instead we use a Horus-specific flag that is
  // only set AFTER the user has explicitly interacted with the language toggle.
  if (!localStorage.getItem('horus_lang_set')) {
    i18n.changeLanguage('es');
    localStorage.setItem('i18nextLng', 'es');
  }

  // ── Series context menu (right-click on viewport) ──────────────
  // Registers contextmenu event listeners on viewport elements.
  // Returns a cleanup function stored on the mode instance for onModeExit.
  (this as any)._cleanupSeriesContextMenu = registerSeriesContextMenu(
    servicesManager,
    commandsManager,
  );

  // ── Layout persistence (auto-save + restore) ────────────────────
  // Extract studyInstanceUID from the current route URL params.
  // OHIF passes study UIDs via URL: /viewer?StudyInstanceUIDs=1.2.3...
  const urlParams = new URLSearchParams(window.location.search);
  const studyUIDs = urlParams.get('StudyInstanceUIDs');
  const primaryStudyUID = studyUIDs?.split(',')[0] || '';

  // WR-08 (review fix 04.4) — capture timer IDs so onModeExit can clear
  // them. Without cleanup, the deferred work below fires after the user
  // has already left the mode (`_layoutPersistence` is null at that point;
  // `applyProtocol` runs against a dismounted service tree).
  const horusTimers: number[] = [];
  (this as any)._horusTimers = horusTimers;

  if (primaryStudyUID) {
    const layoutPersistence = initLayoutPersistence(servicesManager, primaryStudyUID);
    (this as any)._layoutPersistence = layoutPersistence;

    // Restore saved layout after a short delay to ensure displaySets are loaded
    horusTimers.push(
      window.setTimeout(() => layoutPersistence.restore(), 1000)
    );

    // ── Anatomy-aware hanging protocol apply (Phase 04.3-03 / W5, W6) ──
    // Saved layout wins (useLayoutPersistence.restore above). When no saved
    // layout exists, applyProtocol asks the gateway for an anatomy-specific
    // OHIF v3 protocol (chest-ct, brain-mri, knee-mri, ...). Fire-and-forget
    // so first paint is never blocked; protocol re-arranges within ~500ms.
    horusTimers.push(
      window.setTimeout(() => {
        applyProtocol(servicesManager, primaryStudyUID).catch(err =>
          // eslint-disable-next-line no-console
          console.error('[mode] applyProtocol failed', err),
        );
      }, 1500)
    );
  }

  // Register language toggle command
  commandsManager.registerCommand('DEFAULT', 'toggleLanguage', {
    commandFn: () => {
      const current = i18n.language;
      const next = current === 'es' ? 'en-US' : 'es';
      i18n.changeLanguage(next);
      localStorage.setItem('i18nextLng', next);
      // Mark that the user has explicitly chosen a language so future
      // mode entries respect the preference instead of forcing Spanish.
      localStorage.setItem('horus_lang_set', 'true');
      // No page reload -- react-i18next re-renders all components reactively.
      // The toolbar label updates via the evaluate function in horus-ai extension.
      toolbarService.refreshToolbarState();
    },
  });
}

// Shared base config for all 3 Horus mode variants.
// NOT exported as a mode itself -- each variant extends this with its own
// id, displayName, and isValidMode.
const baseModeConfig = {
  ...basicModeInstance,
  routeName: 'viewer',
  hide: false,
  routes: [horusRoute],
  extensions: extensionDependencies,
  hangingProtocol: ['@ohif/mnGrid'],
  sopClassHandlers: basicModeInstance.sopClassHandlers,
  toolbarButtons: horusToolbarButtons,
  toolbarSections: horusToolbarSections,
  onModeEnter: horusOnModeEnter,
  onModeExit: function ({ servicesManager, extensionManager, commandsManager }: withAppTypes) {
    // WR-08 (review fix 04.4): clear deferred timers (layout restore +
    // applyProtocol) before they fire against a dismounted service tree.
    const horusTimers = (this as any)._horusTimers as number[] | undefined;
    if (Array.isArray(horusTimers)) {
      horusTimers.forEach(id => window.clearTimeout(id));
      (this as any)._horusTimers = null;
    }
    // WR-08 — also cancel the W/L preset menu opener timer (50ms defer)
    // and hide the dialog if it had already opened.
    try {
      commandsManager?.run?.('cancelWindowLevelPresetsMenu');
    } catch {
      // command may not be registered yet (mode never fully entered);
      // safe to ignore on exit.
    }
    // Save layout before exiting (best-effort, don't await in exit)
    if ((this as any)._layoutPersistence) {
      (this as any)._layoutPersistence.saveNow();
      (this as any)._layoutPersistence.destroy();
      (this as any)._layoutPersistence = null;
    }
    // Clean up series context menu listeners
    if ((this as any)._cleanupSeriesContextMenu) {
      (this as any)._cleanupSeriesContextMenu();
      (this as any)._cleanupSeriesContextMenu = null;
    }
    // Call basic mode's onModeExit
    basicModeInstance.onModeExit.call(this, { servicesManager, extensionManager });
  },
  validationTags: { study: [], series: [] },
  enableSegmentationEdit: false,
};

// --- Horus CT ---
const horusCtInstance = {
  ...baseModeConfig,
  id: '@ohif/mode-horus-ct',
  displayName: 'Horus CT',
  isValidMode: function ({ modalities }) {
    const list = modalities.split('\\');
    return {
      valid: list.includes('CT'),
      description: 'Horus CT mode for computed tomography studies',
    };
  },
};

// --- Horus MR ---
const horusMrInstance = {
  ...baseModeConfig,
  id: '@ohif/mode-horus-mr',
  displayName: 'Horus MR',
  isValidMode: function ({ modalities }) {
    const list = modalities.split('\\');
    return {
      valid: list.includes('MR'),
      description: 'Horus MR mode for magnetic resonance studies',
    };
  },
};

// --- Horus XR ---
// XR covers CR (Computed Radiography) + DX (Digital Radiography) + XA (X-Ray Angiography)
// + RF (Radiofluoroscopy) + MG (Mammography) + IO (Intra-Oral) + PX (Panoramic X-Ray)
const horusXrInstance = {
  ...baseModeConfig,
  id: '@ohif/mode-horus-xr',
  displayName: 'Horus XR',
  isValidMode: function ({ modalities }) {
    const list = modalities.split('\\');
    const xrModalities = ['CR', 'DX', 'XA', 'RF', 'MG', 'IO', 'PX'];
    return {
      valid: list.some(m => xrModalities.includes(m)),
      description: 'Horus XR mode for radiography and X-ray studies',
    };
  },
};

// modeFactory returns array of all 3 Horus modes.
// appInit.js flattens array returns and registers each mode individually.
function modeFactory({ modeConfiguration }) {
  return [horusCtInstance, horusMrInstance, horusXrInstance];
}

// Keep backward-compatible exports: the CT mode as primary modeInstance
export const modeInstance = horusCtInstance;

const mode = {
  id, // package id from id.js -- used for initial module loading only
  modeFactory,
  modeInstance: horusCtInstance,
  extensionDependencies,
};

export default mode;
export { initToolGroups };
export { horusInitToolGroups };
export { horusHotkeyBindings };
export { default as toolbarButtons } from './toolbarButtons';
export { buildSeriesMenuItems, registerSeriesContextMenu } from './seriesContextMenu';
export { initLayoutPersistence } from './useLayoutPersistence';
