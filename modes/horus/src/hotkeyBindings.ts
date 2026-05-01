/**
 * Horus RadiAnt-parity keyboard shortcut bindings.
 *
 * This FULLY REPLACES the default OHIF hotkey bindings. All keys follow
 * RadiAnt DICOM Viewer conventions for radiologist muscle-memory parity.
 * Uses Mousetrap syntax for key definitions.
 *
 * Reference: RadiAnt keyboard_shortcuts.html + OHIF hotkeyBindings.ts format
 */

const horusHotkeyBindings = [
  // ── Group 1: Navigation ──────────────────────────────────────────
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'WindowLevel' },
    label: 'Window/Level',
    keys: ['w'],
    isEditable: true,
  },
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'Pan' },
    label: 'Pan',
    keys: ['m'],
    isEditable: true,
  },
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'Zoom' },
    label: 'Zoom',
    keys: ['z'],
    isEditable: true,
  },
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'StackScroll' },
    label: 'Browse / Stack Scroll',
    keys: ['b'],
    isEditable: true,
  },

  // ── Group 2: Measurements ────────────────────────────────────────
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'Length' },
    label: 'Length',
    keys: ['l'],
    isEditable: true,
  },
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'Angle' },
    label: 'Angle',
    keys: ['a'],
    isEditable: true,
  },
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'CobbAngle' },
    label: 'Cobb Angle',
    keys: ['c'],
    isEditable: true,
  },
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'EllipticalROI' },
    label: 'Ellipse',
    keys: ['e'],
    isEditable: true,
  },
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'Bidirectional' },
    label: 'Bidirectional',
    keys: ['d'],
    isEditable: true,
  },

  // ── Group 3: Annotations ─────────────────────────────────────────
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'ArrowAnnotate' },
    label: 'Arrow',
    keys: ['y'],
    isEditable: true,
  },
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'PlanarFreehandROI' },
    label: 'Freehand ROI',
    keys: ['g'],
    isEditable: true,
  },
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'SplineROI' },
    label: 'Spline ROI',
    keys: ['o'],
    isEditable: true,
  },

  // ── Group 4: Viewport ────────────────────────────────────────────
  {
    commandName: 'rotateViewportCW',
    label: 'Rotate Right',
    keys: ['r'],
    isEditable: true,
  },
  {
    commandName: 'invertViewport',
    label: 'Invert',
    keys: ['f11'],
    isEditable: true,
  },
  {
    commandName: 'toggleCine',
    label: 'Cine',
    keys: ['space'],
  },
  {
    commandName: 'toggleFullScreen',
    label: 'Full Screen',
    keys: ['f'],
    isEditable: true,
  },

  // ── Group 5: Layout & Display ────────────────────────────────────
  {
    commandName: 'toggleSynchronizer',
    label: 'Stack Sync',
    keys: ['f5'],
    isEditable: true,
  },
  {
    commandName: 'toggleAnnotations',
    label: 'Toggle Annotations',
    keys: ['f12'],
    isEditable: true,
  },
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'ReferenceLines' },
    label: 'Reference Lines',
    keys: ['n'],
    isEditable: true,
  },
  {
    commandName: 'setToolActive',
    commandOptions: { toolName: 'Crosshairs' },
    label: 'Crosshairs',
    keys: ['k'],
    isEditable: true,
  },

  // ── System ───────────────────────────────────────────────────────
  {
    commandName: 'setToolActiveToolbar',
    commandOptions: { toolName: 'WindowLevel' },
    label: 'Cancel / Deselect',
    keys: ['esc'],
  },
  {
    commandName: 'deleteActiveAnnotation',
    label: 'Delete Annotation (Backspace)',
    keys: ['backspace'],
  },
  {
    commandName: 'deleteActiveAnnotation',
    label: 'Delete Annotation (Del)',
    keys: ['del'],
  },
  {
    commandName: 'showShortcutOverlay',
    label: 'Shortcut Reference',
    keys: ['?'],
  },
  {
    commandName: 'showDownloadViewportModal',
    label: 'Export / Capture',
    keys: ['ctrl+e'],
    isEditable: true,
  },

  // ── Image Navigation ─────────────────────────────────────────────
  {
    commandName: 'nextImage',
    label: 'Next Image',
    keys: ['down'],
    isEditable: true,
  },
  {
    commandName: 'previousImage',
    label: 'Previous Image',
    keys: ['up'],
    isEditable: true,
  },
  {
    commandName: 'firstImage',
    label: 'First Image',
    keys: ['home'],
    isEditable: true,
  },
  {
    commandName: 'lastImage',
    label: 'Last Image',
    keys: ['end'],
    isEditable: true,
  },
  {
    commandName: 'updateViewportDisplaySet',
    commandOptions: { direction: -1 },
    label: 'Previous Series',
    keys: ['pageup'],
    isEditable: true,
  },
  {
    commandName: 'updateViewportDisplaySet',
    commandOptions: { direction: 1 },
    label: 'Next Series',
    keys: ['pagedown'],
    isEditable: true,
  },

  // ── Viewport Manipulation ────────────────────────────────────────
  {
    commandName: 'rotateViewportCCW',
    label: 'Rotate Left',
    keys: ['ctrl+['],
    isEditable: true,
  },
  {
    commandName: 'rotateViewportCW',
    label: 'Rotate Right (Ctrl)',
    keys: ['ctrl+]'],
    isEditable: true,
  },
  {
    commandName: 'fitViewportToWindow',
    label: 'Zoom to Fit',
    keys: ['ctrl+0'],
    isEditable: true,
  },
  {
    commandName: 'flipViewportHorizontal',
    label: 'Flip Horizontally',
    keys: ['h'],
    isEditable: true,
  },
  {
    commandName: 'flipViewportVertical',
    label: 'Flip Vertically',
    keys: ['v'],
    isEditable: true,
  },

  // ── Viewport Navigation ──────────────────────────────────────────
  {
    commandName: 'incrementActiveViewport',
    label: 'Next Viewport',
    keys: ['right'],
    isEditable: true,
  },
  {
    commandName: 'decrementActiveViewport',
    label: 'Previous Viewport',
    keys: ['left'],
    isEditable: true,
  },

  // ── Undo/Redo ────────────────────────────────────────────────────
  {
    commandName: 'undo',
    label: 'Undo',
    keys: ['ctrl+z'],
    isEditable: true,
  },
  {
    commandName: 'redo',
    label: 'Redo',
    keys: ['ctrl+y'],
    isEditable: true,
  },

  // ── Zoom Controls ────────────────────────────────────────────────
  {
    commandName: 'scaleUpViewport',
    label: 'Zoom In',
    keys: ['+'],
    isEditable: true,
  },
  {
    commandName: 'scaleDownViewport',
    label: 'Zoom Out',
    keys: ['-'],
    isEditable: true,
  },

  // ── W/L Presets (0-9) ────────────────────────────────────────────
  // Key 0 carries `isReset: true` so its commandOptions hash differs from key 1.
  // OHIF HotkeysManager hashes by { commandName, commandOptions } and silently
  // unregisters duplicate-hash bindings; without the marker, key '0' loses to
  // key '1' (both target ct-soft-tissue with the same options) and never fires.
  // setWindowLevelPreset destructures only presetName/presetIndex, so the extra
  // marker is ignored at runtime.
  {
    commandName: 'setWindowLevelPreset',
    commandOptions: { presetName: 'ct-soft-tissue', presetIndex: 0, isReset: true },
    label: 'W/L Default',
    keys: ['0'],
  },
  {
    commandName: 'setWindowLevelPreset',
    commandOptions: { presetName: 'ct-soft-tissue', presetIndex: 0 },
    label: 'W/L Soft Tissue',
    keys: ['1'],
  },
  {
    commandName: 'setWindowLevelPreset',
    commandOptions: { presetName: 'ct-lung', presetIndex: 1 },
    label: 'W/L Lung',
    keys: ['2'],
  },
  {
    commandName: 'setWindowLevelPreset',
    commandOptions: { presetName: 'ct-bone', presetIndex: 2 },
    label: 'W/L Bone',
    keys: ['3'],
  },
  {
    commandName: 'setWindowLevelPreset',
    commandOptions: { presetName: 'ct-brain', presetIndex: 3 },
    label: 'W/L Brain',
    keys: ['4'],
  },
  // D-07 — Phase 04.4 OBS-07: keys 5-9 now pass presetName matching the CT
  // customization slugs registered in horusOnModeEnter (index.tsx). presetIndex
  // is retained as a fallback per commandsModule.ts:942-943 (presetName resolves
  // first, presetIndex second). Pitfall 2 mitigation.
  {
    commandName: 'setWindowLevelPreset',
    commandOptions: { presetName: 'ct-abdomen', presetIndex: 4 },
    label: 'W/L Abdomen',
    keys: ['5'],
  },
  {
    commandName: 'setWindowLevelPreset',
    commandOptions: { presetName: 'ct-mediastinum', presetIndex: 5 },
    label: 'W/L Mediastinum',
    keys: ['6'],
  },
  {
    commandName: 'setWindowLevelPreset',
    commandOptions: { presetName: 'ct-liver', presetIndex: 6 },
    label: 'W/L Liver',
    keys: ['7'],
  },
  {
    commandName: 'setWindowLevelPreset',
    commandOptions: { presetName: 'ct-spine', presetIndex: 7 },
    label: 'W/L Spine',
    keys: ['8'],
  },
  {
    commandName: 'setWindowLevelPreset',
    commandOptions: { presetName: 'ct-angio', presetIndex: 8 },
    label: 'W/L Angio',
    keys: ['9'],
  },
];

export { horusHotkeyBindings };
export default horusHotkeyBindings;
