import React from 'react';
import { useTranslation } from 'react-i18next';

interface MouseButtonGlyphProps {
  /** Which mouse button this glyph represents. UI label is locale-invariant L/M/R; only aria-label localizes. */
  button: 'L' | 'M' | 'R';
  /** Whether this glyph's button currently activates the parent tool. */
  active: boolean;
  /** Optional override for cy attribute. */
  dataCy?: string;
}

/**
 * Phase 04.4 D-06 — small L/M/R glyph rendered adjacent to a toolbar primary button.
 * Anchored bottom-right of the parent icon wrapper (parent must be `relative`).
 *
 * Visual contract (UI-SPEC §Surface A):
 *   - 12x12 rounded badge (h-3 w-3) with 1px border, 9px font (text-[9px]).
 *   - Idle  → bg-card / text-muted-foreground / border-border
 *   - Active → bg-highlight (gold) / text-primary-foreground / border-highlight
 *   - aria-label localizes to EN/ES via Horus.json mouseGlyph.{activeAria,idleAria}.
 *
 * Selectors (Playwright contract — D-10):
 *   - data-cy        → `${primary.id}-mouse-glyph`
 *   - data-mouse-button → 'L' | 'M' | 'R'
 *   - data-active    → mirrors primary.isActive (true|false)
 */
function MouseButtonGlyph({ button, active, dataCy }: MouseButtonGlyphProps) {
  const { t } = useTranslation('Horus');
  const ariaKey = active ? 'mouseGlyph.activeAria' : 'mouseGlyph.idleAria';
  const stateClass = active
    ? 'bg-highlight text-primary-foreground border-highlight'
    : 'bg-card text-muted-foreground border-border';
  return (
    <span
      data-cy={dataCy}
      data-mouse-button={button}
      data-active={active}
      aria-label={t(ariaKey, {
        defaultValue: `Mouse button binding: ${button}`,
        button,
      })}
      className={[
        'absolute bottom-0 right-0 -mb-0.5 -mr-0.5',
        'flex h-3 w-3 items-center justify-center rounded-sm border',
        'text-[9px] font-semibold leading-none',
        'pointer-events-none select-none',
        stateClass,
      ].join(' ')}
    >
      {button}
    </span>
  );
}

export default MouseButtonGlyph;
