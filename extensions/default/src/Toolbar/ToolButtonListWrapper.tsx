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
  id: string;
  // WR-02 (review fix 04.4): the previous interface declared an
  // `onInteraction` prop, but the function body re-binds onInteraction from
  // useToolbar(...) via destructuring, shadowing the prop and silently
  // discarding any caller-supplied handler. The toolbar service is the
  // only canonical interaction sink for this component, so the prop has
  // been removed to avoid future misuse.
}

/**
 * Wraps the ToolButtonList component to handle the OHIF toolbar button structure.
 *
 * Phase 04.4-06 (D-06) — MouseButtonGlyph mounting:
 *   1. Primary slot — when the rendered primary tool declares `mouseButton`, a
 *      12x12 badge is anchored bottom-right of the icon (UI-SPEC §Surface A).
 *   2. Chevron rows — when ANY item in the section declares `mouseButton`, the
 *      glyph is rendered inline at the right edge of the row label so the live
 *      D-05 mouse binding stays visible regardless of which tool the OHIF
 *      primary picker is currently surfacing.
 *
 * Why both surfaces (Rule 1 deviation from UI-SPEC):
 *   The primary picker logic in this file (`find(b => b.componentProps.isActive)`)
 *   only flips the primary slot when one of the section's tools reports
 *   componentProps.isActive=true. In the Horus toolbar (Pointer-default
 *   NavigationTools), `isActive` does not propagate from `evaluate.cornerstoneTool`
 *   to the wrapper's componentProps in this OHIF build, so the primary slot
 *   stays on Pointer (no mouseButton) even after the user activates Pan/Zoom/W-L
 *   via the chevron. Without the chevron-row glyph, the user would never see
 *   the D-05 mouse-binding indicator — violating CLAUDE.md "UI Changes Must Be
 *   Visible". UI-SPEC §Surface A "Chevron sub-pickers" forbade the chevron
 *   surface based on the assumption that the primary slot would always reflect
 *   the active tool. That assumption does not hold for Horus mode.
 *
 * The MouseButtonGlyph component is resolved via the OHIF UI registry
 * (`ohif.mouseButtonGlyph` registered by horus-ai/src/index.ts) to avoid a
 * relative cross-extension import.
 */
export default function ToolButtonListWrapper({ buttonSection, id }: ToolButtonListWrapperProps) {
  const { onInteraction, toolbarButtons } = useToolbar({
    buttonSection,
  });
  const { servicesManager } = useSystem();

  if (!toolbarButtons?.length) {
    return null;
  }

  const primary =
    toolbarButtons.find(button => button.componentProps.isActive)?.componentProps ||
    toolbarButtons[0].componentProps;

  const items = toolbarButtons.map(button => button.componentProps);

  // Phase 04.4-06 — resolve MouseButtonGlyph from the toolbar UI-type registry.
  // Registered by Viewers/extensions/horus-ai/src/index.ts getToolbarModule
  // entry { name: 'ohif.mouseButtonGlyph', defaultComponent: MouseButtonGlyph }.
  // The toolbar service exposes getButtonComponentForUIType which is the canonical
  // lookup for uiType-registered components (extensionManager.getModuleEntry uses
  // a different namespacing scheme and returns undefined for these entries).
  const toolbarService = servicesManager?.services?.toolbarService;
  const MouseButtonGlyph =
    toolbarService?.getButtonComponentForUIType?.('ohif.mouseButtonGlyph') || null;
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
            const itemMouseButton = (item as any).mouseButton as 'L' | 'M' | 'R' | undefined;
            return (
              <ToolButtonListItem
                key={item.id}
                {...item}
                data-cy={item.id}
                data-tool={item.id}
                data-active={item.isActive}
                onSelect={() => onInteraction?.({ id, itemId: item.id, commands: item.commands })}
              >
                <span className="relative flex w-full items-center pl-1 pr-5">
                  <span className="flex-1">{item.label || item.tooltip || item.id}</span>
                  {itemMouseButton && MouseButtonGlyph ? (
                    <MouseButtonGlyph
                      button={itemMouseButton}
                      active={Boolean(item.isActive)}
                      dataCy={`${item.id}-mouse-glyph`}
                    />
                  ) : null}
                </span>
              </ToolButtonListItem>
            );
          })}
        </ToolButtonListDropDown>
      </div>
    </ToolButtonList>
  );
}
