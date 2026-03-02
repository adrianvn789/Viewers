import { useState, useCallback, useEffect } from 'react';

/**
 * Hook that wraps the OHIF segmentationService for controlling segment
 * visibility, opacity, and multi-select in the AI panel.
 *
 * Uses the actual OHIF 3.13-beta SegmentationService API:
 * - getSegmentations() -> all segmentation objects
 * - setSegmentVisibility(viewportId, segmentationId, segmentIndex, isVisible)
 * - setSegmentColor(viewportId, segmentationId, segmentIndex, [r, g, b, a])
 * - getSegmentColor(viewportId, segmentationId, segmentIndex) -> [r, g, b, a]
 * - subscribe(eventName, callback) -> { unsubscribe }
 * - EVENTS.SEGMENTATION_LOADING_COMPLETE
 */
export function useSegmentationDisplay(servicesManager: any) {
  const { segmentationService } = servicesManager.services;

  const [segmentations, setSegmentations] = useState<any[]>([]);
  const [selectedSegments, setSelectedSegments] = useState<Set<string>>(new Set());

  // Listen for segmentation events and refresh state
  useEffect(() => {
    if (!segmentationService) return;

    const updateSegmentations = () => {
      const allSegs = segmentationService.getSegmentations?.() || [];
      setSegmentations([...allSegs]);
    };

    // Subscribe to relevant events
    const subs: Array<{ unsubscribe: () => void }> = [];

    if (segmentationService.EVENTS?.SEGMENTATION_LOADING_COMPLETE) {
      subs.push(
        segmentationService.subscribe(
          segmentationService.EVENTS.SEGMENTATION_LOADING_COMPLETE,
          updateSegmentations
        )
      );
    }

    if (segmentationService.EVENTS?.SEGMENTATION_MODIFIED) {
      subs.push(
        segmentationService.subscribe(
          segmentationService.EVENTS.SEGMENTATION_MODIFIED,
          updateSegmentations
        )
      );
    }

    if (segmentationService.EVENTS?.SEGMENTATION_ADDED) {
      subs.push(
        segmentationService.subscribe(
          segmentationService.EVENTS.SEGMENTATION_ADDED,
          updateSegmentations
        )
      );
    }

    // Initial load
    updateSegmentations();

    return () => {
      for (const sub of subs) {
        sub.unsubscribe?.();
      }
    };
  }, [segmentationService]);

  // Toggle individual segment visibility
  const toggleSegment = useCallback(
    (
      viewportId: string,
      segmentationId: string,
      segmentIndex: number,
      visible: boolean
    ) => {
      segmentationService?.setSegmentVisibility?.(
        viewportId,
        segmentationId,
        segmentIndex,
        visible
      );
    },
    [segmentationService]
  );

  // Set opacity for one or more segments (uses RGBA alpha channel)
  const setOpacity = useCallback(
    (
      viewportId: string,
      segmentationId: string,
      segmentIndices: number[],
      opacity: number // 0-255
    ) => {
      for (const idx of segmentIndices) {
        try {
          const currentColor = segmentationService?.getSegmentColor?.(
            viewportId,
            segmentationId,
            idx
          );
          if (currentColor) {
            const [r, g, b] = currentColor;
            segmentationService.setSegmentColor(viewportId, segmentationId, idx, [
              r,
              g,
              b,
              opacity,
            ]);
          }
        } catch {
          // Segment may not exist or be invalid
        }
      }
    },
    [segmentationService]
  );

  // Multi-select with ctrl+click support
  const toggleSelected = useCallback(
    (segmentKey: string, isCtrlHeld: boolean) => {
      setSelectedSegments(prev => {
        const next = new Set(isCtrlHeld ? prev : []);
        if (next.has(segmentKey)) {
          next.delete(segmentKey);
        } else {
          next.add(segmentKey);
        }
        return next;
      });
    },
    []
  );

  // Turn off all segments for a segmentation (used on completion)
  const hideAll = useCallback(
    (viewportId: string, segmentationId: string, segmentCount: number) => {
      for (let i = 1; i <= segmentCount; i++) {
        segmentationService?.setSegmentVisibility?.(
          viewportId,
          segmentationId,
          i,
          false
        );
      }
    },
    [segmentationService]
  );

  return {
    segmentations,
    selectedSegments,
    toggleSegment,
    setOpacity,
    toggleSelected,
    hideAll,
  };
}
