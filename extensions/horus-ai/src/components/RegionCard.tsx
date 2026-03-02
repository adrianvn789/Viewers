import React from 'react';
import type { Region, Structure } from '../services/aiApi';
import StructureCheckbox from './StructureCheckbox';

interface RegionCardProps {
  region: Region;
  isSelected: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  onExpand: () => void;
  structures: Structure[];
  selectedStructures: Set<string>;
  alreadySegmented: Set<string>;
  onStructureToggle: (structureId: string) => void;
  lang: string;
}

/**
 * Individual region card with expandable structure checklist.
 *
 * Shows the region name with a checkbox to select/deselect all its
 * default structures. When expanded, shows individual StructureCheckbox
 * rows for each structure in the region.
 */
function RegionCard({
  region,
  isSelected,
  isExpanded,
  onToggle,
  onExpand,
  structures,
  selectedStructures,
  alreadySegmented,
  onStructureToggle,
  lang,
}: RegionCardProps) {
  const regionName = lang === 'es' ? region.name_es : region.name_en;

  // Count selected structures in this region (excluding already segmented)
  const selectableStructures = structures.filter(s => !alreadySegmented.has(s.id));
  const selectedCount = selectableStructures.filter(s => selectedStructures.has(s.id)).length;

  return (
    <div
      className={`rounded border transition-colors ${
        isSelected
          ? 'border-yellow-500/60 bg-yellow-500/5'
          : 'border-[hsl(0,0%,15%)] bg-black/20 hover:border-gray-600'
      }`}
    >
      {/* Region header */}
      <div
        className="flex items-center gap-2 p-2 cursor-pointer select-none"
        onClick={() => {
          onToggle();
          if (!isSelected) {
            onExpand();
          }
        }}
      >
        <input
          type="checkbox"
          checked={isSelected}
          onChange={onToggle}
          onClick={e => e.stopPropagation()}
          className="accent-yellow-500 h-3.5 w-3.5 flex-shrink-0"
        />

        <span className="text-sm text-gray-200 flex-1">{regionName}</span>

        {isSelected && (
          <span className="text-[10px] text-gray-400">
            {selectedCount}/{selectableStructures.length}
          </span>
        )}

        {/* Expand/collapse chevron */}
        <button
          className="text-gray-500 hover:text-gray-300 transition-colors p-0.5"
          onClick={e => {
            e.stopPropagation();
            onExpand();
          }}
          aria-label={isExpanded ? 'Collapse' : 'Expand'}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            fill="currentColor"
            className={`h-3 w-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          >
            <path
              fillRule="evenodd"
              d="M4.22 6.22a.75.75 0 0 1 1.06 0L8 8.94l2.72-2.72a.75.75 0 1 1 1.06 1.06l-3.25 3.25a.75.75 0 0 1-1.06 0L4.22 7.28a.75.75 0 0 1 0-1.06Z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      {/* Expanded structure checklist */}
      {isExpanded && (
        <div className="border-t border-[hsl(0,0%,15%)] px-2 py-1">
          {structures.map(structure => (
            <StructureCheckbox
              key={structure.id}
              structure={structure}
              isChecked={selectedStructures.has(structure.id)}
              isAlreadySegmented={alreadySegmented.has(structure.id)}
              onToggle={() => onStructureToggle(structure.id)}
              lang={lang}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default RegionCard;
