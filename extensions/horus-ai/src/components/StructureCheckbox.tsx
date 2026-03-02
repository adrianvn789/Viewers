import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Structure } from '../services/aiApi';

interface StructureCheckboxProps {
  structure: Structure;
  isChecked: boolean;
  isAlreadySegmented: boolean;
  onToggle: () => void;
  lang: string;
}

/**
 * Individual structure with checkbox and color dot.
 *
 * Renders:
 * - Color dot (using color_rgb from structures.json)
 * - Structure name in current language
 * - Checkbox
 * - Pathology badge if type === 'pathology'
 * - Grayed out if already segmented (not toggleable)
 * - Grayed out + disabled if not supported (gray circle placeholder)
 */
function StructureCheckbox({
  structure,
  isChecked,
  isAlreadySegmented,
  onToggle,
  lang,
}: StructureCheckboxProps) {
  const { t } = useTranslation('Horus');
  const name = lang === 'es' ? structure.name_es : structure.name_en;

  const isDisabled = isAlreadySegmented || !structure.supported;

  return (
    <label
      className={`flex items-center gap-2 py-1 px-1 rounded cursor-pointer select-none ${
        isDisabled ? 'opacity-50 cursor-default' : 'hover:bg-white/5'
      }`}
    >
      {/* Color dot */}
      {structure.supported ? (
        <span
          className="inline-block h-2.5 w-2.5 rounded-full flex-shrink-0"
          style={{
            backgroundColor: `rgb(${structure.color_rgb[0]}, ${structure.color_rgb[1]}, ${structure.color_rgb[2]})`,
          }}
        />
      ) : (
        <span className="inline-block h-2.5 w-2.5 rounded-full flex-shrink-0 border border-gray-500 bg-transparent" />
      )}

      {/* Checkbox */}
      <input
        type="checkbox"
        checked={isAlreadySegmented || isChecked}
        onChange={isDisabled ? undefined : onToggle}
        disabled={isDisabled}
        className="accent-yellow-500 h-3.5 w-3.5 flex-shrink-0"
      />

      {/* Structure name */}
      <span className="text-xs text-gray-200 flex-1 min-w-0 truncate">{name}</span>

      {/* Badges */}
      {structure.type === 'pathology' && (
        <span className="text-[10px] px-1 py-0.5 rounded bg-amber-900/40 text-amber-300 flex-shrink-0">
          {t('pathology')}
        </span>
      )}
      {isAlreadySegmented && (
        <span className="text-[10px] text-gray-500 flex-shrink-0">
          {t('alreadySegmented')}
        </span>
      )}
      {!structure.supported && (
        <span className="text-[10px] text-gray-500 italic flex-shrink-0">
          Not yet available
        </span>
      )}
    </label>
  );
}

export default StructureCheckbox;
