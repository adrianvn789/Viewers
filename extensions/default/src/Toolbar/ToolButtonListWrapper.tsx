import React from 'react';
import {
  ToolButtonList,
  ToolButton,
  ToolButtonListDefault,
  ToolButtonListDropDown,
  ToolButtonListItem,
  ToolButtonListDivider,
} from '@ohif/ui-next';
import { useToolbar } from '@ohif/core/src';
import { useSystem } from '@ohif/core';

interface ToolButtonListWrapperProps {
  buttonSection: string;
  onInteraction?: (details: { itemId: string; commands?: Record<string, unknown> }) => void;
  id: string;
}

/**
 * Wraps the ToolButtonList component to handle the OHIF toolbar button structure.
 *
 * Phase 04.4-06 (D-06): when the primary tool declares `mouseButton: 'L'|'M'|'R'`,
 * a 12x12 MouseButtonGlyph badge is rendered absolute-positioned bottom-right of
 * the icon (UI-SPEC §Surface A). The glyph component is resolved via the OHIF UI
 * registry (`ohif.mouseButtonGlyph` uiType registered by horus-ai/src/index.ts)
 * to avoid a relative cross-extension import. Glyphs are NOT rendered on
 * ToolButtonListDropDown rows — UI-SPEC §Surface A "Chevron sub-pickers".
 */
export default function ToolButtonListWrapper({ buttonSection, id }: ToolButtonListWrapperProps) {
  const { onInteraction, toolbarButtons } = useToolbar({
    buttonSection,
  });
  const { extensionManager } = useSystem();

  if (!toolbarButtons?.length) {
    return null;
  }

  const primary =
    toolbarButtons.find(button => button.componentProps.isActive)?.componentProps ||
    toolbarButtons[0].componentProps;

  const items = toolbarButtons.map(button => button.componentProps);

  // Phase 04.4-06 — resolve MouseButtonGlyph from the OHIF UI registry.
  // Registered by Viewers/extensions/horus-ai/src/index.ts getToolbarModule
  // entry { name: 'ohif.mouseButtonGlyph', defaultComponent: MouseButtonGlyph }.
  const MouseButtonGlyph =
    extensionManager?.getModuleEntry?.('ohif.mouseButtonGlyph')?.defaultComponent;
  // primary.mouseButton is an extra field declared on Pan/Zoom/WindowLevel
  // toolbar buttons in Viewers/modes/horus/src/toolbarButtons.ts; the OHIF
  // Button type does not whitelist it, so cast to any for the local read.
  const primaryMouseButton = (primary as any).mouseButton as 'L' | 'M' | 'R' | undefined;

  return (
    <ToolButtonList>
      <ToolButtonListDefault>
        <div
          className="relative"
          data-cy={`${id}-split-button-primary`}
          data-tool={primary.id}
          data-active={primary.isActive}
        >
          <ToolButton
            {...primary}
            onInteraction={({ itemId }) =>
              onInteraction?.({ id, itemId, commands: primary.commands })
            }
            className={primary.className}
          />
          {primaryMouseButton && MouseButtonGlyph ? (
            <MouseButtonGlyph
              button={primaryMouseButton}
              active={Boolean(primary.isActive)}
              dataCy={`${primary.id}-mouse-glyph`}
            />
          ) : null}
        </div>
      </ToolButtonListDefault>
      <ToolButtonListDivider className={primary.isActive ? 'opacity-0' : 'opacity-100'} />
      <div data-cy={`${id}-split-button-secondary`}>
        <ToolButtonListDropDown>
          {items.map(item => {
            return (
              <ToolButtonListItem
                key={item.id}
                {...item}
                data-cy={item.id}
                data-tool={item.id}
                data-active={item.isActive}
                onSelect={() => onInteraction?.({ id, itemId: item.id, commands: item.commands })}
              >
                <span className="pl-1">{item.label || item.tooltip || item.id}</span>
              </ToolButtonListItem>
            );
          })}
        </ToolButtonListDropDown>
      </div>
    </ToolButtonList>
  );
}
