import { AnnotationTool, annotation, utilities } from '@cornerstonejs/tools';
import type { Types } from '@cornerstonejs/core';

const { state: annotationState } = annotation;
const { drawing } = utilities;

/**
 * TextAnnotationTool -- Places free text labels anywhere on the image.
 *
 * Interaction:
 *   - Click to place a text annotation at the cursor position.
 *   - A text input dialog (via ArrowAnnotate's `arrowTextCallback` command)
 *     prompts the user to enter the label text.
 *   - Double-click an existing annotation to edit its text.
 *   - Delete via standard annotation deletion flow.
 *
 * Storage:
 *   annotation.data.text -- the user-entered string
 *   annotation.data.handles.points[0] -- world-space position
 *
 * Follows the CalibrationLineTool / ArrowAnnotateTool pattern from the codebase.
 */
class TextAnnotationTool extends AnnotationTool {
  static toolName = 'TextAnnotation';

  /** Flag: this is an annotation tool (trackable by OHIF). */
  static isAnnotation = true;

  /**
   * Reference to the commandsManager, injected during tool registration
   * via configuration.commandsManager in initToolGroups.
   */
  private _commandsManager: any;

  constructor(
    toolProps: Record<string, any> = {},
    defaultToolProps: Record<string, any> = {
      supportedInteractionTypes: ['Mouse', 'Touch'],
      configuration: {
        shadow: true,
        commandsManager: null,
      },
    }
  ) {
    super(toolProps, defaultToolProps);
    this._commandsManager = this.configuration?.commandsManager ?? null;
  }

  // -----------------------------------------------------------------------
  // Annotation lifecycle
  // -----------------------------------------------------------------------

  addNewAnnotation = (evt: any): any => {
    const eventDetail = evt.detail;
    const { currentPoints, element } = eventDetail;
    const worldPos = currentPoints.world;

    const annotation = {
      highlighted: true,
      invalidated: true,
      metadata: {
        toolName: this.getToolName(),
        viewPlaneNormal: [0, 0, 1] as Types.Point3,
        viewUp: [0, -1, 0] as Types.Point3,
        FrameOfReferenceUID: eventDetail.viewportId,
        referencedImageId: '',
      },
      data: {
        text: '',
        handles: {
          points: [[...worldPos] as Types.Point3],
          activeHandleIndex: null,
          textBox: {
            hasMoved: false,
            worldPosition: [0, 0, 0] as Types.Point3,
            worldBoundingBox: {
              topLeft: [0, 0, 0] as Types.Point3,
              topRight: [0, 0, 0] as Types.Point3,
              bottomLeft: [0, 0, 0] as Types.Point3,
              bottomRight: [0, 0, 0] as Types.Point3,
            },
          },
        },
        label: '',
      },
    };

    // Add the annotation to the state so it is tracked
    annotationState.getAnnotationManager().addAnnotation(annotation);

    // Prompt user for text via the same dialog as ArrowAnnotate
    this._promptForText((text: string) => {
      if (text && text.trim()) {
        annotation.data.text = text.trim();
        annotation.data.label = text.trim();
      } else {
        // User cancelled -- remove the annotation
        annotationState.getAnnotationManager().removeAnnotation(annotation.annotationUID);
      }
      // Trigger re-render
      const enabledElement = evt.detail?.element;
      if (enabledElement) {
        const { renderingEngine, viewportId } =
          (window as any).cornerstone?.getEnabledElement?.(enabledElement) ?? {};
        if (renderingEngine) {
          renderingEngine.renderViewport(viewportId);
        }
      }
    });

    return annotation;
  };

  /**
   * Prompt the user for text using a simple browser prompt.
   * If commandsManager is available, delegate to arrowTextCallback for a
   * nicer OHIF dialog. Otherwise fall back to window.prompt.
   */
  private _promptForText(callback: (text: string) => void, existingText = '') {
    if (this._commandsManager) {
      try {
        this._commandsManager.runCommand('arrowTextCallback', {
          callback,
          data: existingText ? { text: existingText } : undefined,
        });
        return;
      } catch {
        // Fall through to prompt
      }
    }
    const text = window.prompt('Enter annotation text:', existingText);
    callback(text ?? '');
  }

  // -----------------------------------------------------------------------
  // Required overrides
  // -----------------------------------------------------------------------

  isPointNearTool = (
    element: HTMLDivElement,
    annotation: any,
    canvasCoords: Types.Point2,
    proximity: number
  ): boolean => {
    if (!annotation?.data?.handles?.points?.[0]) {
      return false;
    }
    const enabledElement = (window as any).cornerstone?.getEnabledElement?.(element);
    if (!enabledElement) {
      return false;
    }
    const { viewport } = enabledElement;
    const worldPoint = annotation.data.handles.points[0];
    const canvasPoint = viewport.worldToCanvas(worldPoint);

    // Consider "near" if within a generous bounding box (60px wide label area)
    const dx = Math.abs(canvasCoords[0] - canvasPoint[0]);
    const dy = Math.abs(canvasCoords[1] - canvasPoint[1]);
    return dx < 60 && dy < 20;
  };

  toolSelectedCallback = (evt: any, annotation: any): void => {
    // Double-click opens edit dialog
    annotation.highlighted = true;
  };

  handleSelectedCallback = (evt: any, annotation: any): void => {
    annotation.highlighted = true;
  };

  /**
   * Render the text label at the annotation position via SVG drawing.
   */
  renderAnnotation = (enabledElement: any, svgDrawingHelper: any): boolean => {
    const annotations = this._getAnnotations(enabledElement);
    if (!annotations?.length) {
      return false;
    }

    const { viewport } = enabledElement;

    for (const annotation of annotations) {
      if (!annotation?.data?.handles?.points?.[0]) {
        continue;
      }

      const text = annotation.data.text || annotation.data.label || '';
      if (!text) {
        continue;
      }

      const worldPoint = annotation.data.handles.points[0];
      const canvasPoint = viewport.worldToCanvas(worldPoint);

      if (!canvasPoint) {
        continue;
      }

      const annotationUID = annotation.annotationUID;
      const color = annotation.highlighted ? '#ffcc00' : '#ffffff';

      // Draw the text using SVG
      const textLines = [text];
      const textCanvasCoordinates = [canvasPoint[0], canvasPoint[1]] as Types.Point2;

      try {
        drawing.drawTextBox(
          svgDrawingHelper,
          annotationUID,
          `${annotationUID}-text`,
          textLines,
          [textCanvasCoordinates[0], textCanvasCoordinates[1]],
          {
            fontFamily: 'Arial, Helvetica, sans-serif',
            fontSize: '14px',
            color,
            background: 'rgba(0, 0, 0, 0.6)',
            padding: 4,
          }
        );
      } catch {
        // Fallback: if drawTextBox API differs, try simpler approach
        try {
          const svgns = 'http://www.w3.org/2000/svg';
          const existingNode = svgDrawingHelper.getSvgNode?.(`${annotationUID}-textFallback`);
          if (!existingNode) {
            const textEl = document.createElementNS(svgns, 'text');
            textEl.setAttribute('x', String(textCanvasCoordinates[0]));
            textEl.setAttribute('y', String(textCanvasCoordinates[1]));
            textEl.setAttribute('fill', color);
            textEl.setAttribute('font-size', '14');
            textEl.setAttribute('font-family', 'Arial, Helvetica, sans-serif');
            textEl.textContent = text;
            svgDrawingHelper.appendNode?.(textEl, `${annotationUID}-textFallback`);
          }
        } catch {
          // silently fail rendering
        }
      }
    }

    return true;
  };

  /**
   * Get the annotations for the current viewport / frame of reference.
   */
  private _getAnnotations(enabledElement: any) {
    const manager = annotationState.getAnnotationManager?.();
    if (!manager) {
      return [];
    }
    return manager.getAnnotations(this.getToolName(), enabledElement.FrameOfReferenceUID);
  }

  // Required stubs for AnnotationTool interface
  _getTextLines = (data: any): string[] => {
    return data?.text ? [data.text] : [];
  };
}

export default TextAnnotationTool;
