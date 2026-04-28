/**
 * WindowLevelPresetsMenu
 *
 * Phase 04.4-05 OBS-07 — discoverability surface for the 0-9 W/L hotkeys.
 * Lists the 10 CT preset rows with hotkey badges (UI-SPEC §Surface C.3).
 * Clicking a row dispatches `setWindowLevelPreset` for the canonical slug.
 *
 * Selector contract (locked by tests/e2e/phase04.4-obs7-wl-presets.spec.js):
 *   - Each row carries `data-cy="wl-preset-row-{key}"` (key = '0'..'9').
 *   - Each hotkey badge carries `data-cy="wl-preset-hotkey-{key}"`.
 *
 * Visual style mirrors `Viewers/modes/horus/src/seriesContextMenu.tsx`
 * SeriesContextMenu: 280px width, 6px rounded, dark surface, hover row.
 */

import React from 'react';

interface PresetItem {
  key: string;
  slug: string;
  label: string;
  onClick: () => void;
}

interface Props {
  items: PresetItem[];
  headerLabel: string;
  onClose: () => void;
}

const WindowLevelPresetsMenu: React.FC<Props> = ({ items, headerLabel, onClose }) => {
  return (
    <div
      data-cy="wl-preset-menu"
      className="z-50 w-[280px] max-h-[420px] overflow-y-auto rounded-[6px] border border-[hsl(0,0%,15%)] bg-[hsl(0,0%,10%)]"
      style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}
      onContextMenu={e => e.preventDefault()}
    >
      {/* Header */}
      <div className="px-2 py-2 text-[13px] font-semibold text-[hsl(0,0%,54%)] border-b border-[hsl(0,0%,15%)]">
        {headerLabel}
      </div>
      {/* Rows */}
      {items.map(item => (
        <div
          key={item.key}
          data-cy={`wl-preset-row-${item.key}`}
          onClick={() => {
            item.onClick();
            onClose();
          }}
          className="flex items-center justify-between h-[36px] px-2 text-[13px] text-[hsl(0,0%,91%)] cursor-pointer transition-colors duration-100 hover:bg-[hsl(0,0%,15%)]"
        >
          <span className="truncate">{item.label}</span>
          <span
            data-cy={`wl-preset-hotkey-${item.key}`}
            className="ml-2 flex-shrink-0 px-1.5 py-0.5 text-[11px] font-normal rounded border border-[hsl(0,0%,15%)] bg-[hsl(0,0%,5%)] text-[hsl(0,0%,54%)]"
          >
            {item.key}
          </span>
        </div>
      ))}
    </div>
  );
};

export default WindowLevelPresetsMenu;
