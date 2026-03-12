import React from 'react';

/**
 * Thin vertical line divider for separating toolbar tool groups.
 * Height matches toolbar icon size (24px). Color is muted gold
 * consistent with Horus brand (per CONTEXT.md: "muted gold acceptable").
 */
export default function ToolbarDivider() {
  return (
    <div
      style={{
        width: 1,
        height: 24,
        backgroundColor: 'hsla(43, 30%, 50%, 0.3)',
        margin: '0 4px',
        alignSelf: 'center',
      }}
    />
  );
}
