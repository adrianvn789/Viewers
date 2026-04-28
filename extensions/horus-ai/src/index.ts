import { id } from './id.js';
import i18n from 'i18next';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { addTool } from '@cornerstonejs/tools';
import getPanelModule from './getPanelModule';
import getCommandsModule from './getCommandsModule';
import getCustomizationModule from './getCustomizationModule';
import ToolbarDivider from './components/ToolbarDivider';
import ToolbarOverflowChevron from './components/ToolbarOverflowChevron';
import ToolbarAnonymizeButton from './components/ToolbarAnonymizeButton';
import MouseButtonGlyph from './components/MouseButtonGlyph';
import { TextAnnotationTool, SpineLabelTool } from './tools';
import ShortcutOverlay from './components/ShortcutOverlay';

/**
 * Horus AI Analysis Extension
 *
 * Provides:
 *   - preRegistration: Registers custom Cornerstone tools (TextAnnotation, SpineLabel)
 *     with cornerstoneTools.addTool() so they are available to tool groups.
 *   - getToolbarModule: Registers the evaluate.horus.languageToggle function
 *     so the toolbar can resolve it during button setup (before onModeEnter).
 *   - getPanelModule: AI status panel showing pipeline progress, modality,
 *     error handling, and retry capabilities. Panel ID: aiStatus.
 *   - getCommandsModule: Commands for retrying/triggering AI analysis,
 *     plus exportCineAsVideo for video recording.
 *   - getCustomizationModule: Study list AI status icon customization.
 */
const horusAiExtension = {
  id,

  /**
   * Register custom Cornerstone tools before any mode enters.
   * Runs after the cornerstone extension's preRegistration (which calls init()),
   * because horus-ai is listed after cornerstone in pluginConfig.json.
   */
  preRegistration() {
    try {
      addTool(TextAnnotationTool);
      addTool(SpineLabelTool);
    } catch (e) {
      // Tools may already be registered if hot-reloaded
      console.warn('[horus-ai] Tool registration:', (e as Error).message);
    }

    // Mount ShortcutOverlay globally -- it renders via portal to document.body
    // and listens for horus:showShortcutOverlay CustomEvent (? key).
    // Must be mounted outside any OHIF panel to ensure it's always available
    // regardless of panel open/closed state.
    if (!document.getElementById('horus-shortcut-overlay-root')) {
      const container = document.createElement('div');
      container.id = 'horus-shortcut-overlay-root';
      document.body.appendChild(container);
      const root = createRoot(container);
      root.render(React.createElement(ShortcutOverlay));
    }
  },

  /**
   * Toolbar module -- registers evaluate functions used by Horus toolbar buttons.
   *
   * The OHIF ExtensionManager calls getToolbarModule during extension init
   * (before any mode enters) and auto-registers items that have an `evaluate`
   * property via toolbarService.registerEvaluateFunction(). This ensures
   * evaluate functions are available when the toolbar processes button
   * definitions in onModeEnter -> toolbarService.register(toolbarButtons).
   */
  getToolbarModule({ servicesManager }) {
    return [
      {
        name: 'evaluate.horus.languageToggle',
        evaluate: ({ button }) => {
          const currentLang = i18n.language;
          return {
            label: currentLang === 'es' ? 'EN' : 'ES',
            tooltip:
              currentLang === 'es'
                ? i18n.t('Horus:Switch to English')
                : i18n.t('Horus:Switch to Spanish'),
          };
        },
      },
      // Custom uiType for toolbar group dividers (thin muted gold vertical line)
      {
        name: 'ohif.toolbarDivider',
        defaultComponent: ToolbarDivider,
      },
      // Custom uiType for toolbar overflow chevron (>> button for narrow screens)
      {
        name: 'ohif.toolbarOverflowChevron',
        defaultComponent: ToolbarOverflowChevron,
      },
      // Phase 04.3-04 — Anonymize & Export toolbar button.
      // The wrapper reads the active StudyInstanceUID at click time from
      // servicesManager (viewportGridService + displaySetService) and
      // delegates to AnonymizeExportButton which owns the POST + dialog.
      {
        name: 'ohif.horusAnonymize',
        defaultComponent: () =>
          React.createElement(ToolbarAnonymizeButton, { servicesManager }),
      },
      // Phase 04.4-06 (D-06) — MouseButtonGlyph uiType.
      // Resolved by Viewers/extensions/default/src/Toolbar/ToolButtonListWrapper.tsx
      // via toolbarService.getButtonComponentForUIType('ohif.mouseButtonGlyph')
      // — the canonical OHIF lookup for getToolbarModule-registered uiTypes
      // (extensionManager.getModuleEntry uses a different namespacing scheme
      // and returns undefined for these entries — see Plan 04.4-06 Rule 1
      // fix #2 in 04.4-06-SUMMARY.md). Stays inside the registered OHIF
      // module graph (no relative ../../horus-ai import).
      {
        name: 'ohif.mouseButtonGlyph',
        defaultComponent: MouseButtonGlyph,
      },
    ];
  },

  getPanelModule,
  getCommandsModule,
  getCustomizationModule,
};

export default horusAiExtension;
