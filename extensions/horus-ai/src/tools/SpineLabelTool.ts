import { AnnotationTool, annotation, utilities } from '@cornerstonejs/tools';
import type { Types } from '@cornerstonejs/core';

const { state: annotationState } = annotation;
const { drawing } = utilities;

/**
 * Vertebra label sequence: Cervical -> Thoracic -> Lumbar -> Sacral.
 * Standard spine labeling convention used in radiology.
 */
const VERTEBRA_LABELS: { label: string; region: string }[] = [
  // Cervical (C1-C7)
  ...Array.from({ length: 7 }, (_, i) => ({ label: `C${i + 1}`, region: 'cervical' })),
  // Thoracic (T1-T12)
  ...Array.from({ length: 12 }, (_, i) => ({ label: `T${i + 1}`, region: 'thoracic' })),
  // Lumbar (L1-L5)
  ...Array.from({ length: 5 }, (_, i) => ({ label: `L${i + 1}`, region: 'lumbar' })),
  // Sacral (S1-S5)
  ...Array.from({ length: 5 }, (_, i) => ({ label: `S${i + 1}`, region: 'sacral' })),
];

/**
 * Region-specific badge colors following standard spine labeling convention.
 */
const REGION_COLORS: Record<string, string> = {
  cervical: '#4a90d9', // Blue
  thoracic: '#50b848', // Green
  lumbar: '#e6a820', // Orange
  sacral: '#d94444', // Red
};

const REGION_BG_COLORS: Record<string, string> = {
  cervical: 'rgba(74, 144, 217, 0.8)',
  thoracic: 'rgba(80, 184, 72, 0.8)',
  lumbar: 'rgba(230, 168, 32, 0.8)',
  sacral: 'rgba(217, 68, 68, 0.8)',
};

/**
 * SpineLabelTool -- Interactive vertebrae labeling on sagittal views.
 *
 * Interaction (click-to-place with cycling):
 *   - First click: places label "C1" at the click position.
 *   - Subsequent clicks: places the next vertebra in sequence.
 *   - Clicking on an existing label cycles to the next vertebra level.
 *
 * Colors by region: Cervical=blue, Thoracic=green, Lumbar=orange, Sacral=red.
 *
 * Storage:
 *   annotation.data.label  -- vertebra name (e.g. "T12")
 *   annotation.data.region -- region name (e.g. "thoracic")
 *   annotation.data.handles.points[0] -- world-space click position
 */
class SpineLabelTool extends AnnotationTool {
  static toolName = 'SpineLabel';
  static isAnnotation = true;

  /**
   * Track the index in VERTEBRA_LABELS for auto-incrementing placement.
   * Starts at 0 (C1) and increments with each new placement.
   */
  private _nextLabelIndex = 0;

  constructor(
    toolProps: Record<string, any> = {},
    defaultToolProps: Record<string, any> = {
      supportedInteractionTypes: ['Mouse', 'Touch'],
      configuration: {
        shadow: true,
      },
    }
  ) {
    super(toolProps, defaultToolProps);
  }

  // -----------------------------------------------------------------------
  // Annotation lifecycle
  // -----------------------------------------------------------------------

  addNewAnnotation = (evt: any): any => {
    const eventDetail = evt.detail;
    const { currentPoints, element } = eventDetail;
    const worldPos = currentPoints.world;

    // Check if clicking on an existing annotation to cycle its label
    const enabledElement = (window as any).cornerstone?.getEnabledElement?.(element);
    if (enabledElement) {
      const existing = this._findNearbyAnnotation(enabledElement, currentPoints.canvas);
      if (existing) {
        this._cycleLabelForward(existing);
        const { renderingEngine, viewport } = enabledElement;
        if (renderingEngine) {
          renderingEngine.renderViewport(viewport.id);
        }
        return existing;
      }
    }

    // Place a new label at the next vertebra in sequence
    const vertebra = VERTEBRA_LABELS[this._nextLabelIndex] || VERTEBRA_LABELS[0];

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
        label: vertebra.label,
        region: vertebra.region,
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
      },
    };

    annotationState.getAnnotationManager().addAnnotation(annotation);

    // Advance to next vertebra for the next click
    this._nextLabelIndex = (this._nextLabelIndex + 1) % VERTEBRA_LABELS.length;

    return annotation;
  };

  /**
   * Cycle an existing annotation's label forward through the vertebra sequence.
   */
  private _cycleLabelForward(annotation: any): void {
    const currentLabel = annotation.data.label;
    const currentIdx = VERTEBRA_LABELS.findIndex(v => v.label === currentLabel);
    const nextIdx = (currentIdx + 1) % VERTEBRA_LABELS.length;
    const next = VERTEBRA_LABELS[nextIdx];
    annotation.data.label = next.label;
    annotation.data.region = next.region;
    annotation.invalidated = true;
  }

  /**
   * Find an existing SpineLabel annotation near the given canvas coordinates.
   */
  private _findNearbyAnnotation(enabledElement: any, canvasCoords: Types.Point2): any | null {
    const annotations = this._getAnnotations(enabledElement);
    if (!annotations?.length) {
      return null;
    }

    const { viewport } = enabledElement;

    for (const annotation of annotations) {
      if (!annotation?.data?.handles?.points?.[0]) {
        continue;
      }
      const worldPoint = annotation.data.handles.points[0];
      const canvasPoint = viewport.worldToCanvas(worldPoint);
      const dx = Math.abs(canvasCoords[0] - canvasPoint[0]);
      const dy = Math.abs(canvasCoords[1] - canvasPoint[1]);

      if (dx < 30 && dy < 15) {
        return annotation;
      }
    }

    return null;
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

    const dx = Math.abs(canvasCoords[0] - canvasPoint[0]);
    const dy = Math.abs(canvasCoords[1] - canvasPoint[1]);
    return dx < 30 && dy < 15;
  };

  toolSelectedCallback = (evt: any, annotation: any): void => {
    annotation.highlighted = true;
  };

  handleSelectedCallback = (evt: any, annotation: any): void => {
    annotation.highlighted = true;
  };

  /**
   * Render colored badge labels at each annotation position.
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

      const label = annotation.data.label || '';
      const region = annotation.data.region || 'cervical';

      if (!label) {
        continue;
      }

      const worldPoint = annotation.data.handles.points[0];
      const canvasPoint = viewport.worldToCanvas(worldPoint);

      if (!canvasPoint) {
        continue;
      }

      const annotationUID = annotation.annotationUID;
      const bgColor = REGION_BG_COLORS[region] || REGION_BG_COLORS.cervical;
      const textColor = '#ffffff';

      // Draw a colored badge label
      const textLines = [label];

      try {
        drawing.drawTextBox(
          svgDrawingHelper,
          annotationUID,
          `${annotationUID}-badge`,
          textLines,
          [canvasPoint[0], canvasPoint[1]],
          {
            fontFamily: 'Arial, Helvetica, sans-serif',
            fontSize: '12px',
            fontWeight: 'bold',
            color: textColor,
            background: bgColor,
            padding: 4,
            borderRadius: 3,
          }
        );
      } catch {
        // Fallback SVG rendering
        try {
          const svgns = 'http://www.w3.org/2000/svg';
          const nodeId = `${annotationUID}-badgeFallback`;
          const existingNode = svgDrawingHelper.getSvgNode?.(nodeId);
          if (!existingNode) {
            // Background rect
            const g = document.createElementNS(svgns, 'g');
            const rect = document.createElementNS(svgns, 'rect');
            rect.setAttribute('x', String(canvasPoint[0] - 14));
            rect.setAttribute('y', String(canvasPoint[1] - 10));
            rect.setAttribute('width', '28');
            rect.setAttribute('height', '18');
            rect.setAttribute('rx', '3');
            rect.setAttribute('fill', bgColor);
            g.appendChild(rect);

            const textEl = document.createElementNS(svgns, 'text');
            textEl.setAttribute('x', String(canvasPoint[0]));
            textEl.setAttribute('y', String(canvasPoint[1] + 4));
            textEl.setAttribute('fill', textColor);
            textEl.setAttribute('font-size', '12');
            textEl.setAttribute('font-weight', 'bold');
            textEl.setAttribute('font-family', 'Arial, Helvetica, sans-serif');
            textEl.setAttribute('text-anchor', 'middle');
            textEl.textContent = label;
            g.appendChild(textEl);

            svgDrawingHelper.appendNode?.(g, nodeId);
          }
        } catch {
          // silently fail rendering
        }
      }
    }

    return true;
  };

  /**
   * Get annotations for the current viewport.
   */
  private _getAnnotations(enabledElement: any) {
    const manager = annotationState.getAnnotationManager?.();
    if (!manager) {
      return [];
    }
    return manager.getAnnotations(this.getToolName(), enabledElement.FrameOfReferenceUID);
  }

  _getTextLines = (data: any): string[] => {
    return data?.label ? [data.label] : [];
  };
}

export default SpineLabelTool;
