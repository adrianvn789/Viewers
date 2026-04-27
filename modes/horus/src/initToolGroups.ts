/**
 * Phase 04.4 D-05: RadiAnt-style mouse bindings.
 * Default / MPR / SR tool groups: Left=Pan, Right=Zoom, Middle=W/L, Wheel=StackScroll.
 * Volume3D exception: Left=TrackballRotate, Right=Zoom, Middle=Pan.
 * Supersedes Phase 04.1's right-click=W/L lock (see ROADMAP Evolution log).
 */

const colours = {
  'viewport-0': 'rgb(200, 0, 0)',
  'viewport-1': 'rgb(200, 200, 0)',
  'viewport-2': 'rgb(0, 200, 0)',
};

const colorsByOrientation = {
  axial: 'rgb(200, 0, 0)',
  sagittal: 'rgb(200, 200, 0)',
  coronal: 'rgb(0, 200, 0)',
};

function initDefaultToolGroup(
  extensionManager,
  toolGroupService,
  commandsManager,
  toolGroupId: string
) {
  const utilityModule = extensionManager.getModuleEntry(
    '@ohif/extension-cornerstone.utilityModule.tools'
  );

  const { toolNames, Enums } = utilityModule.exports;

  const tools = {
    active: [
      // D-05: Left = Pan
      { toolName: toolNames.Pan,         bindings: [{ mouseButton: Enums.MouseBindings.Primary }] },
      // D-05: Right-click drag = Zoom (right-click pure click still opens series context menu;
      //       seriesContextMenu.tsx uses MOVEMENT_THRESHOLD = 3 to discriminate.)
      { toolName: toolNames.Zoom,        bindings: [{ mouseButton: Enums.MouseBindings.Secondary }, { numTouchPoints: 2 }] },
      // D-05: Middle / wheel-click = Window/Level
      { toolName: toolNames.WindowLevel, bindings: [{ mouseButton: Enums.MouseBindings.Auxiliary }] },
      // Wheel scroll = stack scroll (unchanged)
      { toolName: toolNames.StackScroll, bindings: [{ mouseButton: Enums.MouseBindings.Wheel }, { numTouchPoints: 3 }] },
    ],
    passive: [
      { toolName: toolNames.Length },
      {
        toolName: toolNames.ArrowAnnotate,
        configuration: {
          getTextCallback: (callback, eventDetails) => {
            commandsManager.runCommand('arrowTextCallback', {
              callback,
              eventDetails,
            });
          },
          changeTextCallback: (data, eventDetails, callback) => {
            commandsManager.runCommand('arrowTextCallback', {
              callback,
              data,
              eventDetails,
            });
          },
        },
      },
      { toolName: toolNames.SegmentBidirectional },
      { toolName: toolNames.Bidirectional },
      { toolName: toolNames.DragProbe },
      { toolName: toolNames.Probe },
      { toolName: toolNames.EllipticalROI },
      { toolName: toolNames.CircleROI },
      { toolName: toolNames.RectangleROI },
      { toolName: toolNames.StackScroll },
      { toolName: toolNames.Angle },
      { toolName: toolNames.CobbAngle },
      { toolName: toolNames.Magnify },
      { toolName: toolNames.CalibrationLine },
      {
        toolName: toolNames.PlanarFreehandContourSegmentation,
        configuration: {
          displayOnePointAsCrosshairs: true,
        },
      },
      { toolName: toolNames.UltrasoundDirectional },
      { toolName: toolNames.PlanarFreehandROI },
      { toolName: toolNames.SplineROI },
      { toolName: toolNames.LivewireContour },
      { toolName: toolNames.WindowLevelRegion },
      // Custom Horus tools (registered via horus-ai extension preRegistration)
      {
        toolName: 'TextAnnotation',
        configuration: {
          commandsManager,
        },
      },
      { toolName: 'SpineLabel' },
    ],
    enabled: [
      { toolName: toolNames.ImageOverlayViewer },
      { toolName: toolNames.ReferenceLines },
    ],
    disabled: [
      { toolName: toolNames.AdvancedMagnify },
    ],
  };

  const updatedTools = commandsManager.run('initializeSegmentLabelTool', { tools });

  toolGroupService.createToolGroupAndAddTools(toolGroupId, updatedTools);
}

function initSRToolGroup(extensionManager, toolGroupService) {
  const SRUtilityModule = extensionManager.getModuleEntry(
    '@ohif/extension-cornerstone-dicom-sr.utilityModule.tools'
  );

  if (!SRUtilityModule) {
    return;
  }

  const CS3DUtilityModule = extensionManager.getModuleEntry(
    '@ohif/extension-cornerstone.utilityModule.tools'
  );

  const { toolNames: SRToolNames } = SRUtilityModule.exports;
  const { toolNames, Enums } = CS3DUtilityModule.exports;

  const tools = {
    active: [
      // D-05: Left = Pan
      { toolName: toolNames.Pan,         bindings: [{ mouseButton: Enums.MouseBindings.Primary }] },
      // D-05: Right-click drag = Zoom (right-click pure click still opens series context menu;
      //       seriesContextMenu.tsx uses MOVEMENT_THRESHOLD = 3 to discriminate.)
      { toolName: toolNames.Zoom,        bindings: [{ mouseButton: Enums.MouseBindings.Secondary }, { numTouchPoints: 2 }] },
      // D-05: Middle / wheel-click = Window/Level
      { toolName: toolNames.WindowLevel, bindings: [{ mouseButton: Enums.MouseBindings.Auxiliary }] },
      // Wheel scroll = stack scroll (unchanged)
      { toolName: toolNames.StackScroll, bindings: [{ mouseButton: Enums.MouseBindings.Wheel }, { numTouchPoints: 3 }] },
    ],
    passive: [
      { toolName: SRToolNames.SRLength },
      { toolName: SRToolNames.SRArrowAnnotate },
      { toolName: SRToolNames.SRBidirectional },
      { toolName: SRToolNames.SREllipticalROI },
      { toolName: SRToolNames.SRCircleROI },
      { toolName: SRToolNames.SRPlanarFreehandROI },
      { toolName: SRToolNames.SRRectangleROI },
      { toolName: toolNames.WindowLevelRegion },
    ],
    enabled: [
      { toolName: SRToolNames.DICOMSRDisplay },
    ],
  };

  toolGroupService.createToolGroupAndAddTools('SRToolGroup', tools);
}

function initMPRToolGroup(extensionManager, toolGroupService, commandsManager) {
  const utilityModule = extensionManager.getModuleEntry(
    '@ohif/extension-cornerstone.utilityModule.tools'
  );

  const serviceManager = extensionManager._servicesManager;
  const { cornerstoneViewportService } = serviceManager.services;

  const { toolNames, Enums } = utilityModule.exports;

  const tools = {
    active: [
      // D-05: Left = Pan
      { toolName: toolNames.Pan,         bindings: [{ mouseButton: Enums.MouseBindings.Primary }] },
      // D-05: Right-click drag = Zoom (right-click pure click still opens series context menu;
      //       seriesContextMenu.tsx uses MOVEMENT_THRESHOLD = 3 to discriminate.)
      { toolName: toolNames.Zoom,        bindings: [{ mouseButton: Enums.MouseBindings.Secondary }, { numTouchPoints: 2 }] },
      // D-05: Middle / wheel-click = Window/Level
      { toolName: toolNames.WindowLevel, bindings: [{ mouseButton: Enums.MouseBindings.Auxiliary }] },
      // Wheel scroll = stack scroll (unchanged)
      { toolName: toolNames.StackScroll, bindings: [{ mouseButton: Enums.MouseBindings.Wheel }, { numTouchPoints: 3 }] },
    ],
    passive: [
      { toolName: toolNames.Length },
      {
        toolName: toolNames.ArrowAnnotate,
        configuration: {
          getTextCallback: (callback, eventDetails) => {
            commandsManager.runCommand('arrowTextCallback', {
              callback,
              eventDetails,
            });
          },
          changeTextCallback: (data, eventDetails, callback) => {
            commandsManager.runCommand('arrowTextCallback', {
              callback,
              data,
              eventDetails,
            });
          },
        },
      },
      { toolName: toolNames.Bidirectional },
      { toolName: toolNames.DragProbe },
      { toolName: toolNames.Probe },
      { toolName: toolNames.EllipticalROI },
      { toolName: toolNames.CircleROI },
      { toolName: toolNames.RectangleROI },
      { toolName: toolNames.StackScroll },
      { toolName: toolNames.Angle },
      { toolName: toolNames.CobbAngle },
      { toolName: toolNames.PlanarFreehandROI },
      { toolName: toolNames.SplineROI },
      { toolName: toolNames.LivewireContour },
      { toolName: toolNames.WindowLevelRegion },
      {
        toolName: toolNames.PlanarFreehandContourSegmentation,
        configuration: {
          displayOnePointAsCrosshairs: true,
        },
      },
      // Custom Horus tools
      {
        toolName: 'TextAnnotation',
        configuration: {
          commandsManager,
        },
      },
      { toolName: 'SpineLabel' },
    ],
    disabled: [
      {
        toolName: toolNames.Crosshairs,
        configuration: {
          viewportIndicators: true,
          viewportIndicatorsConfig: {
            circleRadius: 5,
            xOffset: 0.95,
            yOffset: 0.05,
          },
          disableOnPassive: true,
          autoPan: {
            enabled: false,
            panSize: 10,
          },
          getReferenceLineColor: viewportId => {
            const viewportInfo = cornerstoneViewportService.getViewportInfo(viewportId);
            const viewportOptions = viewportInfo?.viewportOptions;
            if (viewportOptions) {
              return (
                colours[viewportOptions.id] ||
                colorsByOrientation[viewportOptions.orientation] ||
                '#0c0'
              );
            } else {
              console.warn('missing viewport?', viewportId);
              return '#0c0';
            }
          },
        },
      },
      { toolName: toolNames.AdvancedMagnify },
      { toolName: toolNames.ReferenceLines },
    ],
  };

  toolGroupService.createToolGroupAndAddTools('mpr', tools);
}

function initVolume3DToolGroup(extensionManager, toolGroupService) {
  const utilityModule = extensionManager.getModuleEntry(
    '@ohif/extension-cornerstone.utilityModule.tools'
  );

  const { toolNames, Enums } = utilityModule.exports;

  const tools = {
    active: [
      // 3D rotate stays on left (TrackballRotateTool requires Primary)
      { toolName: toolNames.TrackballRotateTool, bindings: [{ mouseButton: Enums.MouseBindings.Primary }] },
      // D-05: Right = Zoom
      { toolName: toolNames.Zoom, bindings: [{ mouseButton: Enums.MouseBindings.Secondary }, { numTouchPoints: 2 }] },
      // D-05: Middle = Pan (volume3d does not bind WindowLevel — VR has no W/L)
      { toolName: toolNames.Pan,  bindings: [{ mouseButton: Enums.MouseBindings.Auxiliary }, { numTouchPoints: 3 }] },
    ],
  };

  toolGroupService.createToolGroupAndAddTools('volume3d', tools);
}

/**
 * Initialize all Horus tool groups with RadiAnt-parity mouse bindings.
 *
 * Called AFTER basicOnModeEnter to re-create tool groups with swapped
 * mouse bindings (D-05: L=Pan, R=Zoom, M=W/L).
 *
 * basicOnModeEnter already creates these tool groups via initToolGroups,
 * so we must destroy existing ones before re-creating with Horus bindings.
 */
export default function horusInitToolGroups(
  extensionManager,
  toolGroupService,
  commandsManager
) {
  // Destroy tool groups created by basicOnModeEnter so we can re-create
  // them with RadiAnt-parity mouse bindings. Silently skip any that
  // don't exist yet (e.g. SRToolGroup is only created if the SR
  // extension is loaded).
  const toolGroupIds = ['default', 'SRToolGroup', 'mpr', 'volume3d'];
  for (const id of toolGroupIds) {
    try {
      if (toolGroupService.getToolGroup(id)) {
        toolGroupService.destroyToolGroup(id);
      }
    } catch {
      // Tool group doesn't exist yet -- safe to ignore
    }
  }

  initDefaultToolGroup(extensionManager, toolGroupService, commandsManager, 'default');
  initSRToolGroup(extensionManager, toolGroupService);
  initMPRToolGroup(extensionManager, toolGroupService, commandsManager);
  initVolume3DToolGroup(extensionManager, toolGroupService);
}
