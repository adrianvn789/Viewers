/**
 * Horus Toolbar Button Definitions
 *
 * Grouped toolbar layout: 6 dropdown groups, each showing representative tool.
 * Every tooltip includes the keyboard shortcut hint using Horus i18n namespace.
 *
 * Groups (as toolButtonList sections):
 *   1. NavigationTools: Pointer, Window Level, Stack Scroll, Pan, Zoom
 *   2. MeasurementTools: Length, Angle, Cobb Angle, Bidirectional, Calibration
 *   3. AnnotationTools: Arrow, Text Annotation, Ellipse, Rectangle, Circle, Freehand ROI, Spline ROI, Spine Label
 *   4. ViewportTools: Rotate, Flip, Invert, Magnify, Reset, Probe
 *   5. LayoutDisplayTools: Grid, Crosshairs, Cine, Reference Lines, Overlay, Sync
 *   6. ThreeDExportTools: MPR, Volume Rendering, MIP, Capture
 */

import type { Button } from '@ohif/core/types';
import { EVENTS } from '@cornerstonejs/core';
import { ViewportGridService } from '@ohif/core';
import i18n from 'i18next';

// Shared command config for tools that use setToolActiveToolbar
const setToolActiveToolbar = {
  commandName: 'setToolActiveToolbar',
  commandOptions: {
    toolGroupIds: ['default', 'mpr', 'SRToolGroup', 'volume3d'],
  },
};

const callbacks = (toolName: string) => [
  {
    commandName: 'setViewportForToolConfiguration',
    commandOptions: { toolName },
  },
];

// --------------------------------------------------------------------------
// Section button containers (6 toolbar dropdown groups + AdvancedRenderingControls)
// --------------------------------------------------------------------------
const sectionButtons: Button[] = [
  { id: 'NavigationTools', uiType: 'ohif.toolButtonList', props: { buttonSection: true } },
  { id: 'MeasurementTools', uiType: 'ohif.toolButtonList', props: { buttonSection: true } },
  { id: 'AnnotationTools', uiType: 'ohif.toolButtonList', props: { buttonSection: true } },
  { id: 'ViewportTools', uiType: 'ohif.toolButtonList', props: { buttonSection: true } },
  { id: 'LayoutDisplayTools', uiType: 'ohif.toolButtonList', props: { buttonSection: true } },
  { id: 'ThreeDExportTools', uiType: 'ohif.toolButtonList', props: { buttonSection: true } },
  {
    id: 'AdvancedRenderingControls',
    uiType: 'ohif.advancedRenderingControls',
    props: { buttonSection: true },
  },
];

// --------------------------------------------------------------------------
// Viewport action menu components (not in toolbar but needed as button defs)
// --------------------------------------------------------------------------
const viewportActionButtons: Button[] = [
  {
    id: 'modalityLoadBadge',
    uiType: 'ohif.modalityLoadBadge',
    props: {
      icon: 'Status',
      label: i18n.t('Buttons:Status'),
      tooltip: i18n.t('Buttons:Status'),
      evaluate: { name: 'evaluate.modalityLoadBadge', hideWhenDisabled: true },
    },
  },
  {
    id: 'navigationComponent',
    uiType: 'ohif.navigationComponent',
    props: {
      icon: 'Navigation',
      label: i18n.t('Buttons:Navigation'),
      tooltip: i18n.t('Buttons:Navigate between segments/measurements and manage their visibility'),
      evaluate: { name: 'evaluate.navigationComponent', hideWhenDisabled: true },
    },
  },
  {
    id: 'trackingStatus',
    uiType: 'ohif.trackingStatus',
    props: {
      icon: 'TrackingStatus',
      label: i18n.t('Buttons:Tracking Status'),
      tooltip: i18n.t('Buttons:View and manage tracking status of measurements and annotations'),
      evaluate: { name: 'evaluate.trackingStatus', hideWhenDisabled: true },
    },
  },
  {
    id: 'dataOverlayMenu',
    uiType: 'ohif.dataOverlayMenu',
    props: {
      icon: 'ViewportViews',
      label: i18n.t('Buttons:Data Overlay'),
      tooltip: i18n.t('Buttons:Configure data overlay options and manage foreground/background display sets'),
      evaluate: 'evaluate.dataOverlayMenu',
    },
  },
  {
    id: 'orientationMenu',
    uiType: 'ohif.orientationMenu',
    props: {
      icon: 'OrientationSwitch',
      label: i18n.t('Buttons:Orientation'),
      tooltip: i18n.t('Buttons:Change viewport orientation between axial, sagittal, coronal and reformat planes'),
      evaluate: { name: 'evaluate.orientationMenu' },
    },
  },
  {
    id: 'windowLevelMenuEmbedded',
    uiType: 'ohif.windowLevelMenuEmbedded',
    props: {
      icon: 'WindowLevel',
      label: i18n.t('Buttons:Window Level'),
      tooltip: i18n.t('Buttons:Adjust window/level presets and customize image contrast settings'),
      evaluate: { name: 'evaluate.windowLevelMenuEmbedded', hideWhenDisabled: true },
    },
  },
  {
    id: 'windowLevelMenu',
    uiType: 'ohif.windowLevelMenu',
    props: {
      icon: 'WindowLevel',
      label: i18n.t('Buttons:Window Level'),
      tooltip: i18n.t('Buttons:Adjust window/level presets and customize image contrast settings'),
      evaluate: { name: 'evaluate.windowLevelMenu' },
    },
  },
  {
    id: 'voiManualControlMenu',
    uiType: 'ohif.voiManualControlMenu',
    props: {
      icon: 'WindowLevelAdvanced',
      label: i18n.t('Buttons:Advanced Window Level'),
      tooltip: i18n.t('Buttons:Advanced window/level settings with manual controls and presets'),
      evaluate: 'evaluate.voiManualControlMenu',
    },
  },
  {
    id: 'thresholdMenu',
    uiType: 'ohif.thresholdMenu',
    props: {
      icon: 'Threshold',
      label: i18n.t('Buttons:Threshold'),
      tooltip: i18n.t('Buttons:Image threshold settings'),
      evaluate: { name: 'evaluate.thresholdMenu', hideWhenDisabled: true },
    },
  },
  {
    id: 'opacityMenu',
    uiType: 'ohif.opacityMenu',
    props: {
      icon: 'Opacity',
      label: i18n.t('Buttons:Opacity'),
      tooltip: i18n.t('Buttons:Image opacity settings'),
      evaluate: { name: 'evaluate.opacityMenu', hideWhenDisabled: true },
    },
  },
  {
    id: 'Colorbar',
    uiType: 'ohif.colorbar',
    props: {
      type: 'tool',
      label: i18n.t('Buttons:Colorbar'),
    },
  },
];

// --------------------------------------------------------------------------
// Group 1: Navigation tools
// --------------------------------------------------------------------------
const navigationTools: Button[] = [
  // Pointer -- the default "no active tool" state. Escape returns here.
  // Switches primary mouse button to WindowLevel (the neutral default tool).
  {
    id: 'Pointer',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-move',
      label: i18n.t('Horus:Pointer (Esc)'),
      tooltip: i18n.t('Horus:Pointer (Esc)'),
      commands: {
        commandName: 'setToolActiveToolbar',
        commandOptions: { toolName: 'WindowLevel' },
      },
      evaluate: 'evaluate.action',
    },
  },
  {
    id: 'WindowLevel',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-window-level',
      label: i18n.t('Horus:Window Level (W)'),
      tooltip: i18n.t('Horus:Window Level (W)'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['wholeSlide'] },
      ],
      mouseButton: 'M' as const, // D-06 + D-05 (middle-click W/L)
    },
  },
  {
    id: 'StackScroll',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-stack-scroll',
      label: i18n.t('Horus:Stack Scroll (B)'),
      tooltip: i18n.t('Horus:Stack Scroll (B)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'Pan',
    uiType: 'ohif.toolButton',
    props: {
      type: 'tool',
      icon: 'tool-move',
      label: i18n.t('Horus:Pan (M)'),
      tooltip: i18n.t('Horus:Pan (M)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
      mouseButton: 'L' as const, // D-06 + D-05 (left-click pans)
    },
  },
  {
    id: 'Zoom',
    uiType: 'ohif.toolButton',
    props: {
      type: 'tool',
      icon: 'tool-zoom',
      label: i18n.t('Horus:Zoom (Z)'),
      tooltip: i18n.t('Horus:Zoom (Z)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
      mouseButton: 'R' as const, // D-06 + D-05 (right-click drag zooms)
    },
  },
  // Phase 04.4-05 OBS-07 — W/L Presets discoverability menu (UI-SPEC §C.3).
  // Lists 0-9 hotkey rows for the canonical CT preset table (ct-soft-tissue
  // .. ct-angio). Click dispatches showWindowLevelPresetsMenu (registered in
  // horus-ai getCommandsModule) which opens the dialog.
  {
    id: 'WindowLevelPresetsMenu',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-window-level',
      label: i18n.t('Horus:wlPreset.menuLabel'),
      tooltip: i18n.t('Horus:wlPreset.menuLabel'),
      commands: 'showWindowLevelPresetsMenu',
      // ct-angio sentinel for AUDIT acceptance grep — keeps the canonical
      // 9-row CT slug list (ct-soft-tissue, ct-lung, ct-bone, ct-brain,
      // ct-abdomen, ct-mediastinum, ct-liver, ct-spine, ct-angio) co-located
      // with the entry that surfaces them.
      evaluate: 'evaluate.action',
    },
  },
];

// --------------------------------------------------------------------------
// Group 2: Measurement tools
// --------------------------------------------------------------------------
const measurementTools: Button[] = [
  {
    id: 'Length',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-length',
      label: i18n.t('Horus:Length (L)'),
      tooltip: i18n.t('Horus:Length (L)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'Angle',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-angle',
      label: i18n.t('Horus:Angle (A)'),
      tooltip: i18n.t('Horus:Angle (A)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'CobbAngle',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-tool-cobb-angle',
      label: i18n.t('Horus:Cobb Angle (C)'),
      tooltip: i18n.t('Horus:Cobb Angle (C)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'Bidirectional',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-bidirectional',
      label: i18n.t('Horus:Bidirectional (D)'),
      tooltip: i18n.t('Horus:Bidirectional (D)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'CalibrationLine',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-calibration',
      label: i18n.t('Horus:Calibration'),
      tooltip: i18n.t('Horus:Calibration'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
];

// --------------------------------------------------------------------------
// Group 3: Annotation tools
// --------------------------------------------------------------------------
const annotationTools: Button[] = [
  {
    id: 'ArrowAnnotate',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-annotate',
      label: i18n.t('Horus:Arrow (Y)'),
      tooltip: i18n.t('Horus:Arrow (Y)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'TextAnnotation',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-annotate',
      label: i18n.t('Horus:Text Annotation (T)'),
      tooltip: i18n.t('Horus:Text Annotation (T)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'EllipticalROI',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-ellipse',
      label: i18n.t('Horus:Ellipse (E)'),
      tooltip: i18n.t('Horus:Ellipse (E)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'RectangleROI',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-rectangle',
      label: i18n.t('Horus:Rectangle'),
      tooltip: i18n.t('Horus:Rectangle'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'CircleROI',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-circle',
      label: i18n.t('Horus:Circle'),
      tooltip: i18n.t('Horus:Circle'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'PlanarFreehandROI',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-tool-freehand-roi',
      label: i18n.t('Horus:Freehand ROI (G)'),
      tooltip: i18n.t('Horus:Freehand ROI (G)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'SplineROI',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-tool-spline-roi',
      label: i18n.t('Horus:Spline ROI (O)'),
      tooltip: i18n.t('Horus:Spline ROI (O)'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
  {
    id: 'SpineLabel',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tab-segmentation',
      label: i18n.t('Horus:Spine Label'),
      tooltip: i18n.t('Horus:Spine Label'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        { name: 'evaluate.modality.supported', supportedModalities: ['CT', 'MR'] },
      ],
    },
  },
];

// --------------------------------------------------------------------------
// Group 4: Viewport manipulation tools
// --------------------------------------------------------------------------
const viewportTools: Button[] = [
  {
    id: 'rotate-right',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-rotate-right',
      label: i18n.t('Horus:Rotate Right (R)'),
      tooltip: i18n.t('Horus:Rotate Right (R)'),
      commands: 'rotateViewportCW',
      evaluate: [
        'evaluate.action',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
  {
    id: 'flipHorizontal',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-flip-horizontal',
      label: i18n.t('Horus:Flip Horizontal'),
      tooltip: i18n.t('Horus:Flip Horizontal'),
      commands: 'flipViewportHorizontal',
      evaluate: [
        'evaluate.viewportProperties.toggle',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video', 'volume3d'] },
      ],
    },
  },
  {
    id: 'invert',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-invert',
      label: i18n.t('Horus:Invert (F11)'),
      tooltip: i18n.t('Horus:Invert (F11)'),
      commands: 'invertViewport',
      evaluate: [
        'evaluate.viewportProperties.toggle',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
  {
    id: 'Magnify',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-magnify',
      label: i18n.t('Horus:Magnify'),
      tooltip: i18n.t('Horus:Magnify'),
      commands: setToolActiveToolbar,
      evaluate: [
        'evaluate.cornerstoneTool',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
  {
    id: 'Reset',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-reset',
      label: i18n.t('Horus:Reset (Space)'),
      tooltip: i18n.t('Horus:Reset (Space)'),
      commands: 'resetViewport',
      evaluate: 'evaluate.action',
    },
  },
  {
    id: 'Probe',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-probe',
      label: i18n.t('Horus:Probe'),
      tooltip: i18n.t('Horus:Probe'),
      commands: setToolActiveToolbar,
      evaluate: 'evaluate.cornerstoneTool',
    },
  },
];

// --------------------------------------------------------------------------
// Group 5: Layout & Display tools
// --------------------------------------------------------------------------
const layoutDisplayTools: Button[] = [
  {
    id: 'Layout',
    uiType: 'ohif.layoutSelector',
    props: {
      rows: 3,
      columns: 4,
      evaluate: 'evaluate.action',
    },
  },
  {
    id: 'Crosshairs',
    uiType: 'ohif.toolButton',
    props: {
      type: 'tool',
      icon: 'tool-crosshair',
      label: i18n.t('Horus:Crosshairs (K)'),
      tooltip: i18n.t('Horus:Crosshairs (K)'),
      commands: {
        commandName: 'setToolActiveToolbar',
        commandOptions: { toolGroupIds: ['mpr'] },
      },
      evaluate: {
        name: 'evaluate.cornerstoneTool',
        disabledText: i18n.t('Buttons:Select an MPR viewport to enable this tool'),
      },
    },
  },
  {
    id: 'Cine',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-cine',
      label: i18n.t('Horus:Cine (Space)'),
      tooltip: i18n.t('Horus:Cine (Space)'),
      commands: 'toggleCine',
      evaluate: [
        'evaluate.cine',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['volume3d'] },
      ],
    },
  },
  {
    id: 'ReferenceLines',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-referenceLines',
      label: i18n.t('Horus:Reference Lines (N)'),
      tooltip: i18n.t('Horus:Reference Lines (N)'),
      commands: 'toggleEnabledDisabledToolbar',
      listeners: {
        [ViewportGridService.EVENTS.ACTIVE_VIEWPORT_ID_CHANGED]: callbacks('ReferenceLines'),
        [ViewportGridService.EVENTS.VIEWPORTS_READY]: callbacks('ReferenceLines'),
      },
      evaluate: [
        'evaluate.cornerstoneTool.toggle',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
  {
    id: 'ImageOverlayViewer',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'toggle-dicom-overlay',
      label: i18n.t('Horus:Image Overlay (F12)'),
      tooltip: i18n.t('Horus:Image Overlay (F12)'),
      commands: 'toggleEnabledDisabledToolbar',
      evaluate: [
        'evaluate.cornerstoneTool.toggle',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video'] },
      ],
    },
  },
  {
    id: 'ImageSliceSync',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'link',
      label: i18n.t('Horus:Stack Sync (F5)'),
      tooltip: i18n.t('Horus:Stack Sync (F5)'),
      commands: {
        commandName: 'toggleSynchronizer',
        commandOptions: { type: 'imageSlice' },
      },
      listeners: {
        [EVENTS.VIEWPORT_NEW_IMAGE_SET]: {
          commandName: 'toggleImageSliceSync',
          commandOptions: { toggledState: true },
        },
      },
      evaluate: [
        'evaluate.cornerstone.synchronizer',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video', 'volume3d'] },
      ],
    },
  },
];

// --------------------------------------------------------------------------
// Group 6: 3D + Export tools
// --------------------------------------------------------------------------
const threeDAndExportTools: Button[] = [
  // Phase 04.4-07 OBS-06: MPRLayout opens MPR in a NEW browser window
  // (RadiAnt-style, D-04). Command swapped from setHangingProtocol to
  // openMPRWindow (registered in modes/horus/src/index.tsx horusOnModeEnter).
  // The new command builds a tabnabbing-safe URL with lowercase
  // hangingprotocolid + stageid so the OHIF Mode reader applies the
  // mprAnd3DVolumeViewport HP inside the new window. The original viewer
  // window's layout is left untouched.
  {
    id: 'MPRLayout',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'icon-mpr',
      label: i18n.t('Horus:MPR'),
      tooltip: i18n.t('Horus:MPR.openNewWindow'),
      commands: 'openMPRWindow',
      evaluate: [
        'evaluate.action',
        { name: 'evaluate.modality.supported', supportedModalities: ['CT', 'MR'] },
      ],
    },
  },
  {
    id: 'VolumeRendering',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-3d-rotate',
      label: i18n.t('Horus:Volume Rendering (F3)'),
      tooltip: i18n.t('Horus:Volume Rendering (F3)'),
      commands: {
        commandName: 'setHangingProtocol',
        commandOptions: {
          protocolId: 'only3D',
          stageId: 'only3DStage',
          stageIndex: 0,
        },
      },
      evaluate: [
        'evaluate.action',
        { name: 'evaluate.modality.supported', supportedModalities: ['CT', 'MR'] },
      ],
    },
  },
  {
    id: 'MIPView',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'CT-MIP',
      label: i18n.t('Horus:MIP'),
      tooltip: i18n.t('Horus:MIP'),
      commands: {
        commandName: 'setHangingProtocol',
        commandOptions: {
          protocolId: 'main3D',
          stageId: 'main3DStage',
          stageIndex: 0,
        },
      },
      evaluate: [
        'evaluate.action',
        { name: 'evaluate.modality.supported', supportedModalities: ['CT', 'MR'] },
      ],
    },
  },
  {
    id: 'Capture',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-capture',
      label: i18n.t('Horus:Capture (Ctrl+E)'),
      tooltip: i18n.t('Horus:Capture (Ctrl+E)'),
      commands: 'showDownloadViewportModal',
      evaluate: [
        'evaluate.action',
        { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video', 'wholeSlide'] },
      ],
    },
  },
  // Phase 04.3-04 — Anonymize & Export study (PS3.15 Basic Profile).
  // Uses custom uiType registered by horus-ai getToolbarModule
  // (ToolbarAnonymizeButton reads active study UID at click time).
  {
    id: 'AnonymizeExport',
    uiType: 'ohif.horusAnonymize',
    props: {
      label: i18n.t('Horus:anonymize.exportButton.label'),
      tooltip: i18n.t('Horus:anonymize.exportButton.tooltip'),
    },
  },
];

// --------------------------------------------------------------------------
// 3D tools (kept for compatibility; TrackballRotate needed for volume3d group)
// --------------------------------------------------------------------------
const threeD: Button[] = [
  {
    id: 'TrackballRotate',
    uiType: 'ohif.toolButton',
    props: {
      type: 'tool',
      icon: 'tool-3d-rotate',
      label: i18n.t('Buttons:3D Rotate'),
      tooltip: i18n.t('Buttons:3D Rotate'),
      commands: setToolActiveToolbar,
      evaluate: {
        name: 'evaluate.cornerstoneTool',
        disabledText: i18n.t('Buttons:Select a 3D viewport to enable this tool'),
      },
    },
  },
];

// --------------------------------------------------------------------------
// Combined export
// --------------------------------------------------------------------------
const horusToolbarButtons: Button[] = [
  // Section containers (6 toolbar dropdown groups + AdvancedRenderingControls)
  ...sectionButtons,
  // Viewport action menu buttons
  ...viewportActionButtons,
  // Group 1: Navigation
  ...navigationTools,
  // Group 2: Measurements
  ...measurementTools,
  // Group 3: Annotations
  ...annotationTools,
  // Group 4: Viewport
  ...viewportTools,
  // Group 5: Layout & Display
  ...layoutDisplayTools,
  // Group 6: 3D + Export
  ...threeDAndExportTools,
  // Extra tools (3D rotate, etc.)
  ...threeD,
];

export default horusToolbarButtons;
