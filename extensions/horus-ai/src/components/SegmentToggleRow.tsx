import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Structure } from '../services/aiApi';

interface SegmentToggleRowProps {
  structure: Structure;
  segmentIndex: number;
  isVisible: boolean;
  isSelected: boolean;
  isFailed: boolean;
  onToggleVisibility: () => void;
  onClick: (e: React.MouseEvent) => void;
  onRetry?: () => void;
  lang: string;
}

/**
 * Individual segment row with visibility toggle and color dot.
 *
 * Renders:
 * - Color dot matching structures.json color_rgb
 * - Structure name in current language
 * - Eye icon for visibility toggle (or error icon if failed)
 * - Highlighted background when selected (for multi-select opacity)
 * - Pathology badge for pathology structures
 */
function SegmentToggleRow({
  structure,
  segmentIndex,
  isVisible,
  isSelected,
  isFailed,
  onToggleVisibility,
  onClick,
  onRetry,
  lang,
}: SegmentToggleRowProps) {
  const { t } = useTranslation('Horus');
  const name = lang === 'es' ? structure.name_es : structure.name_en;

  return (
    <div
      className={`flex items-center gap-2 py-1 px-1.5 rounded cursor-pointer select-none transition-colors ${
        isSelected ? 'bg-yellow-500/10 ring-1 ring-yellow-500/30' : 'hover:bg-white/5'
      }`}
      onClick={onClick}
    >
      {/* Color dot */}
      <span
        className="inline-block h-2.5 w-2.5 rounded-full flex-shrink-0"
        style={{
          backgroundColor: `rgb(${structure.color_rgb[0]}, ${structure.color_rgb[1]}, ${structure.color_rgb[2]})`,
        }}
      />

      {/* Structure name */}
      <span className="text-xs text-gray-200 flex-1 min-w-0 truncate">{name}</span>

      {/* Pathology badge */}
      {structure.type === 'pathology' && (
        <span className="text-[10px] px-1 py-0.5 rounded bg-amber-900/40 text-amber-300 flex-shrink-0">
          {t('pathology')}
        </span>
      )}

      {/* Visibility toggle or error icon */}
      {isFailed ? (
        <div className="flex items-center gap-1">
          {/* Error icon */}
          <span className="text-red-400" title={t('Failed')}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 16 16"
              fill="currentColor"
              className="h-3.5 w-3.5"
            >
              <path
                fillRule="evenodd"
                d="M6.701 2.25c.577-1 2.02-1 2.598 0l5.196 9a1.5 1.5 0 0 1-1.299 2.25H2.804a1.5 1.5 0 0 1-1.3-2.25l5.197-9ZM8 5a.75.75 0 0 1 .75.75v2.5a.75.75 0 0 1-1.5 0v-2.5A.75.75 0 0 1 8 5Zm0 6.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          {/* Retry button */}
          {onRetry && (
            <button
              className="text-[10px] text-red-400 underline hover:text-red-300"
              onClick={e => {
                e.stopPropagation();
                onRetry();
              }}
            >
              {t('retryFailed')}
            </button>
          )}
        </div>
      ) : (
        <button
          className={`p-0.5 transition-colors flex-shrink-0 ${
            isVisible ? 'text-yellow-400 hover:text-yellow-300' : 'text-gray-600 hover:text-gray-400'
          }`}
          onClick={e => {
            e.stopPropagation();
            onToggleVisibility();
          }}
          title={isVisible ? t('hideOverlay') : t('showOverlay')}
        >
          {/* Eye icon */}
          {isVisible ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 16 16"
              fill="currentColor"
              className="h-3.5 w-3.5"
            >
              <path d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />
              <path
                fillRule="evenodd"
                d="M1.38 8.28a.87.87 0 0 1 0-.566 7.003 7.003 0 0 1 13.238.006.87.87 0 0 1 0 .566A7.003 7.003 0 0 1 1.379 8.28ZM11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                clipRule="evenodd"
              />
            </svg>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 16 16"
              fill="currentColor"
              className="h-3.5 w-3.5"
            >
              <path
                fillRule="evenodd"
                d="M3.28 2.22a.75.75 0 0 0-1.06 1.06l10.5 10.5a.75.75 0 1 0 1.06-1.06l-1.527-1.527A7.025 7.025 0 0 0 14.62 8.28a.87.87 0 0 0 0-.566A7.003 7.003 0 0 0 4.844 3.78L3.28 2.22Zm2.66 2.66 1.349 1.349a1.5 1.5 0 0 1 2.48 2.48l1.35 1.35a3 3 0 0 0-4.245-4.245l-.934-.934ZM1.379 8.28a.87.87 0 0 1 0-.566 7.027 7.027 0 0 1 2.122-2.87l1.073 1.073a5.502 5.502 0 0 0-1.838 2.366 5.503 5.503 0 0 0 6.483 3.27l1.19 1.19A7.003 7.003 0 0 1 1.379 8.28Z"
                clipRule="evenodd"
              />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}

export default SegmentToggleRow;
