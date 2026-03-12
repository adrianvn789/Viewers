import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';

/**
 * Overflow chevron for the Horus toolbar.
 *
 * When the primary toolbar row overflows (screens < 1440px with 30+ tools),
 * this component renders a ">>" button at the right edge. Clicking it opens
 * a dropdown popover showing the clipped toolbar items.
 *
 * Implementation approach:
 * - Uses ResizeObserver on the toolbar container to detect overflow
 * - Identifies which children are clipped by comparing their offsetLeft + offsetWidth
 *   against the container's clientWidth
 * - Renders clipped items in a portal dropdown
 */
export default function ToolbarOverflowChevron() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [clippedIds, setClippedIds] = useState<string[]>([]);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const checkOverflow = useCallback(() => {
    // Find the toolbar primary section container (parent of our button)
    const btn = buttonRef.current;
    if (!btn) return;

    const toolbar = btn.closest('[data-toolbar-primary]') as HTMLElement;
    if (!toolbar) return;

    const containerWidth = toolbar.clientWidth;
    const scrollWidth = toolbar.scrollWidth;
    const isOverflowing = scrollWidth > containerWidth + 2; // 2px tolerance

    setHasOverflow(isOverflowing);

    if (isOverflowing) {
      const children = Array.from(toolbar.children) as HTMLElement[];
      const ids: string[] = [];
      for (const child of children) {
        const toolSpan = child.querySelector('[data-tool]') as HTMLElement;
        if (!toolSpan) continue;
        const toolId = toolSpan.getAttribute('data-tool');
        if (toolId && child.offsetLeft + child.offsetWidth > containerWidth - 40) {
          ids.push(toolId);
        }
      }
      setClippedIds(ids);
    } else {
      setClippedIds([]);
    }
  }, []);

  useEffect(() => {
    const btn = buttonRef.current;
    if (!btn) return;

    const toolbar = btn.closest('[data-toolbar-primary]') as HTMLElement;
    if (!toolbar) return;

    const observer = new ResizeObserver(checkOverflow);
    observer.observe(toolbar);

    return () => observer.disconnect();
  }, [checkOverflow]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!isOpen) return;

    const handleClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isOpen]);

  if (!hasOverflow) {
    return <span ref={buttonRef as React.RefObject<HTMLSpanElement>} style={{ display: 'none' }} />;
  }

  const buttonRect = buttonRef.current?.getBoundingClientRect();

  return (
    <>
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'hsl(43, 74%, 49%)',
          cursor: 'pointer',
          fontSize: 16,
          fontWeight: 'bold',
          padding: '4px 6px',
          alignSelf: 'center',
          flexShrink: 0,
        }}
        title="More tools"
        aria-label="Show overflow tools"
      >
        &raquo;
      </button>
      {isOpen &&
        buttonRect &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              top: buttonRect.bottom + 4,
              right: 8,
              zIndex: 9999,
              background: 'hsl(0 0% 9%)',
              border: '1px solid hsl(0 0% 20%)',
              borderRadius: 8,
              padding: 8,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 4,
              maxWidth: 320,
              boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
            }}
          >
            {clippedIds.length === 0 && (
              <span style={{ color: 'hsl(0 0% 60%)', fontSize: 12, padding: 8 }}>
                No overflow items
              </span>
            )}
            {clippedIds.map(id => (
              <span
                key={id}
                style={{ color: 'hsl(0 0% 70%)', fontSize: 11, padding: '4px 8px' }}
              >
                {id}
              </span>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
