import React, { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useStructureCatalog } from '../hooks/useStructureCatalog';
import { triggerSegmentation } from '../services/aiApi';
import type { Structure } from '../services/aiApi';
import RegionCard from './RegionCard';
import StructureCheckbox from './StructureCheckbox';

interface StructureSelectorProps {
  studyId: string;
  alreadySegmented: Set<string>;
  onSegmentationTriggered: () => void;
}

/**
 * Region and structure selection component for CT segmentation.
 *
 * Shown in the AI panel when segmentation state is `awaiting_input`.
 *
 * Features:
 * - Flat list of clinical regions as clickable cards
 * - Search bar that filters structures across all regions
 * - Structure checklists with all default structures pre-checked on region select
 * - "Run Segmentation" button that triggers the AI backend
 * - Handles "Analyze more" flow with already-segmented structures grayed out
 */
function StructureSelector({
  studyId,
  alreadySegmented,
  onSegmentationTriggered,
}: StructureSelectorProps) {
  const { t } = useTranslation('Horus');
  const { catalog, loading, error, searchStructures, lang } = useStructureCatalog();

  const [selectedRegions, setSelectedRegions] = useState<Set<string>>(new Set());
  const [selectedStructures, setSelectedStructures] = useState<Set<string>>(new Set());
  const [expandedRegion, setExpandedRegion] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Build a map of region ID -> structures belonging to that region
  const regionStructureMap = useMemo(() => {
    if (!catalog) return new Map<string, Structure[]>();
    const map = new Map<string, Structure[]>();
    for (const region of catalog.regions) {
      const structures = catalog.structures.filter(s => s.region === region.id);
      map.set(region.id, structures);
    }
    return map;
  }, [catalog]);

  // Search results
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchStructures(searchQuery);
  }, [searchQuery, searchStructures]);

  const isSearchActive = searchQuery.trim().length > 0;

  // Toggle region selection
  const handleRegionToggle = useCallback(
    (regionId: string) => {
      if (!catalog) return;
      const region = catalog.regions.find(r => r.id === regionId);
      if (!region) return;

      setSelectedRegions(prev => {
        const next = new Set(prev);
        if (next.has(regionId)) {
          // Deselect region: remove its default structures
          next.delete(regionId);
          setSelectedStructures(prevStructures => {
            const nextStructures = new Set(prevStructures);
            for (const sId of region.default_structures) {
              nextStructures.delete(sId);
            }
            return nextStructures;
          });
        } else {
          // Select region: add all default structures
          next.add(regionId);
          setSelectedStructures(prevStructures => {
            const nextStructures = new Set(prevStructures);
            for (const sId of region.default_structures) {
              if (!alreadySegmented.has(sId)) {
                nextStructures.add(sId);
              }
            }
            return nextStructures;
          });
          setExpandedRegion(regionId);
        }
        return next;
      });
    },
    [catalog, alreadySegmented]
  );

  // Toggle individual structure
  const handleStructureToggle = useCallback((structureId: string) => {
    setSelectedStructures(prev => {
      const next = new Set(prev);
      if (next.has(structureId)) {
        next.delete(structureId);
      } else {
        next.add(structureId);
      }
      return next;
    });
  }, []);

  // Add structure from search results
  const handleSearchResultAdd = useCallback((structureId: string) => {
    setSelectedStructures(prev => {
      const next = new Set(prev);
      if (next.has(structureId)) {
        next.delete(structureId);
      } else {
        next.add(structureId);
      }
      return next;
    });
  }, []);

  // Run segmentation
  const handleRunSegmentation = useCallback(async () => {
    // Filter out already-segmented structures
    const toSegment = [...selectedStructures].filter(id => !alreadySegmented.has(id));
    if (toSegment.length === 0) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      await triggerSegmentation(studyId, toSegment);
      onSegmentationTriggered();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setSubmitting(false);
    }
  }, [selectedStructures, alreadySegmented, studyId, onSegmentationTriggered]);

  // Count of new structures to segment (excluding already done)
  const newStructureCount = [...selectedStructures].filter(
    id => !alreadySegmented.has(id)
  ).length;

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <span className="ai-spin h-5 w-5 rounded-full border-2 border-yellow-400 border-t-transparent" />
        <span className="ml-2 text-sm text-gray-400">{t('Loading...')}</span>
      </div>
    );
  }

  // Error state
  if (error || !catalog) {
    return (
      <div className="rounded border border-red-800 bg-red-900/20 p-3 text-sm text-red-400">
        {error || 'Failed to load structure catalog'}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <h3 className="text-sm font-semibold text-gray-200">{t('selectRegions')}</h3>

      {/* Search bar */}
      <div className="relative">
        <input
          type="text"
          placeholder={t('searchStructures')}
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full rounded border border-[hsl(0,0%,15%)] bg-black/30 px-3 py-1.5 text-sm text-gray-200 placeholder:text-[hsl(0,0%,55%)] focus:border-yellow-500/50 focus:outline-none"
        />
        {searchQuery && (
          <button
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
            onClick={() => setSearchQuery('')}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 16 16"
              fill="currentColor"
              className="h-3.5 w-3.5"
            >
              <path d="M5.28 4.22a.75.75 0 0 0-1.06 1.06L6.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L8 9.06l2.72 2.72a.75.75 0 1 0 1.06-1.06L9.06 8l2.72-2.72a.75.75 0 0 0-1.06-1.06L8 6.94 5.28 4.22Z" />
            </svg>
          </button>
        )}
      </div>

      {/* Search results */}
      {isSearchActive && (
        <div className="flex flex-col gap-0.5 rounded border border-[hsl(0,0%,15%)] bg-black/20 p-2 max-h-48 overflow-y-auto">
          {searchResults.length === 0 ? (
            <span className="text-xs text-gray-500 py-1">No results</span>
          ) : (
            searchResults.map(structure => (
              <div key={structure.id} className="flex items-center gap-1">
                <StructureCheckbox
                  structure={structure}
                  isChecked={selectedStructures.has(structure.id)}
                  isAlreadySegmented={alreadySegmented.has(structure.id)}
                  onToggle={() => handleSearchResultAdd(structure.id)}
                  lang={lang}
                />
                <span className="text-[10px] text-gray-500 flex-shrink-0 ml-auto">
                  {structure.region}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Region list */}
      {!isSearchActive && (
        <div className="flex flex-col gap-1.5 max-h-64 overflow-y-auto">
          {catalog.regions.map(region => (
            <RegionCard
              key={region.id}
              region={region}
              isSelected={selectedRegions.has(region.id)}
              isExpanded={expandedRegion === region.id}
              onToggle={() => handleRegionToggle(region.id)}
              onExpand={() =>
                setExpandedRegion(prev => (prev === region.id ? null : region.id))
              }
              structures={regionStructureMap.get(region.id) || []}
              selectedStructures={selectedStructures}
              alreadySegmented={alreadySegmented}
              onStructureToggle={handleStructureToggle}
              lang={lang}
            />
          ))}
        </div>
      )}

      {/* Selection summary */}
      <div className="text-xs text-gray-400">
        {newStructureCount > 0
          ? t('structuresSelected', { count: newStructureCount })
          : t('noStructuresSelected')}
      </div>

      {/* Submit error */}
      {submitError && (
        <div className="text-xs text-red-400 rounded bg-red-900/20 p-2">{submitError}</div>
      )}

      {/* Run button */}
      <button
        className={`rounded px-3 py-2 text-sm font-medium transition-colors ${
          newStructureCount > 0 && !submitting
            ? 'bg-yellow-500 text-black hover:bg-yellow-400 cursor-pointer'
            : 'bg-gray-700 text-gray-400 cursor-not-allowed'
        }`}
        disabled={newStructureCount === 0 || submitting}
        onClick={handleRunSegmentation}
      >
        {submitting ? (
          <span className="flex items-center justify-center gap-2">
            <span className="ai-spin h-3.5 w-3.5 rounded-full border-2 border-black border-t-transparent" />
            {t('runSegmentation')}...
          </span>
        ) : (
          t('runSegmentation')
        )}
      </button>
    </div>
  );
}

export default StructureSelector;
