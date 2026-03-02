import React, { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useStructureCatalog } from '../hooks/useStructureCatalog';
import { useSegmentationDisplay } from '../hooks/useSegmentationDisplay';
import SegmentToggleRow from './SegmentToggleRow';
import OpacitySlider from './OpacitySlider';

interface SegmentationControlsProps {
  studyId: string;
  segmentedStructures: string[];
  failedStructures: string[];
  servicesManager: any;
  onAnalyzeMore: () => void;
}

/**
 * Post-segmentation overlay controls component.
 *
 * Shows a list of segmented structures with:
 * - Individual visibility toggles (eye icon)
 * - Color dots matching structures.json colors
 * - Click/Ctrl+click multi-select for batch opacity
 * - Shared opacity slider for selected segments
 * - "Analyze more" button to add more structures
 */
function SegmentationControls({
  studyId,
  segmentedStructures,
  failedStructures,
  servicesManager,
  onAnalyzeMore,
}: SegmentationControlsProps) {
  const { t } = useTranslation('Horus');
  const { structureMap, lang } = useStructureCatalog();
  const {
    segmentations,
    selectedSegments,
    toggleSegment,
    setOpacity,
    toggleSelected,
  } = useSegmentationDisplay(servicesManager);

  // Track visibility state locally for each segment
  const [visibilityMap, setVisibilityMap] = useState<Map<string, boolean>>(new Map());
  // Track opacity per segment (0-100)
  const [opacityMap, setOpacityMap] = useState<Map<string, number>>(new Map());

  // Get the active viewport ID
  const getViewportId = useCallback(() => {
    try {
      const { viewportGridService } = servicesManager.services;
      return viewportGridService.getActiveViewportId() || '';
    } catch {
      return '';
    }
  }, [servicesManager]);

  // Get the first segmentation ID (for this study)
  const segmentationId = useMemo(() => {
    if (segmentations.length === 0) return '';
    return segmentations[0]?.segmentationId || '';
  }, [segmentations]);

  // Build the list of structures to display
  const displayStructures = useMemo(() => {
    const items: Array<{
      structure: any;
      segmentIndex: number;
      isFailed: boolean;
    }> = [];

    const failedSet = new Set(failedStructures);

    segmentedStructures.forEach((structId, idx) => {
      const structure = structureMap.get(structId);
      if (structure) {
        items.push({
          structure,
          segmentIndex: idx + 1, // Segment indices are 1-based
          isFailed: failedSet.has(structId),
        });
      }
    });

    return items;
  }, [segmentedStructures, failedStructures, structureMap]);

  // Handle visibility toggle
  const handleToggleVisibility = useCallback(
    (structureId: string, segmentIndex: number) => {
      const viewportId = getViewportId();
      const isCurrentlyVisible = visibilityMap.get(structureId) ?? false;
      const newVisible = !isCurrentlyVisible;

      setVisibilityMap(prev => {
        const next = new Map(prev);
        next.set(structureId, newVisible);
        return next;
      });

      toggleSegment(viewportId, segmentationId, segmentIndex, newVisible);
    },
    [getViewportId, segmentationId, visibilityMap, toggleSegment]
  );

  // Handle click for multi-select
  const handleClick = useCallback(
    (structureId: string, e: React.MouseEvent) => {
      toggleSelected(structureId, e.ctrlKey || e.metaKey);
    },
    [toggleSelected]
  );

  // Compute the opacity slider value from selected segments
  const selectedOpacity = useMemo(() => {
    if (selectedSegments.size === 0) return 50;

    let minOpacity = 100;
    for (const key of selectedSegments) {
      const val = opacityMap.get(key) ?? 50;
      if (val < minOpacity) minOpacity = val;
    }
    return minOpacity;
  }, [selectedSegments, opacityMap]);

  // Handle opacity change for all selected segments
  const handleOpacityChange = useCallback(
    (newOpacity: number) => {
      const viewportId = getViewportId();
      const indices: number[] = [];

      setOpacityMap(prev => {
        const next = new Map(prev);
        for (const key of selectedSegments) {
          next.set(key, newOpacity);
          // Find the segment index for this structure
          const item = displayStructures.find(d => d.structure.id === key);
          if (item) {
            indices.push(item.segmentIndex);
          }
        }
        return next;
      });

      // Convert 0-100 to 0-255 for the OHIF API
      const alpha = Math.round((newOpacity / 100) * 255);
      setOpacity(viewportId, segmentationId, indices, alpha);
    },
    [
      getViewportId,
      segmentationId,
      selectedSegments,
      displayStructures,
      setOpacity,
    ]
  );

  return (
    <div className="flex flex-col gap-3">
      {/* Section header */}
      <h3 className="text-sm font-semibold text-gray-200">{t('Segmentation')}</h3>

      {/* All overlays off notice */}
      {displayStructures.length > 0 &&
        ![...visibilityMap.values()].some(v => v) && (
          <div className="text-xs text-gray-500 italic">{t('allOff')}</div>
        )}

      {/* Segment list */}
      <div className="flex flex-col gap-0.5 max-h-64 overflow-y-auto rounded bg-black/20 p-1.5">
        {displayStructures.map(({ structure, segmentIndex, isFailed }) => (
          <SegmentToggleRow
            key={structure.id}
            structure={structure}
            segmentIndex={segmentIndex}
            isVisible={visibilityMap.get(structure.id) ?? false}
            isSelected={selectedSegments.has(structure.id)}
            isFailed={isFailed}
            onToggleVisibility={() =>
              handleToggleVisibility(structure.id, segmentIndex)
            }
            onClick={e => handleClick(structure.id, e)}
            lang={lang}
          />
        ))}
      </div>

      {/* Opacity slider (when segments are selected) */}
      {selectedSegments.size > 0 && (
        <OpacitySlider value={selectedOpacity} onChange={handleOpacityChange} />
      )}

      {/* Analyze more button */}
      <button
        className="rounded border border-yellow-500/40 bg-transparent px-3 py-1.5 text-sm text-yellow-400 hover:bg-yellow-500/10 transition-colors"
        onClick={onAnalyzeMore}
      >
        {t('analyzeMore')}
      </button>
    </div>
  );
}

export default SegmentationControls;
