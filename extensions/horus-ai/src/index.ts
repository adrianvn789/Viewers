import { id } from './id.js';
import i18n from 'i18next';
import getPanelModule from './getPanelModule';
import getCommandsModule from './getCommandsModule';
import getCustomizationModule from './getCustomizationModule';
import ToolbarDivider from './components/ToolbarDivider';
import ToolbarOverflowChevron from './components/ToolbarOverflowChevron';

/**
 * Horus AI Analysis Extension
 *
 * Provides:
 *   - getToolbarModule: Registers the evaluate.horus.languageToggle function
 *     so the toolbar can resolve it during button setup (before onModeEnter).
 *   - getPanelModule: AI status panel showing pipeline progress, modality,
 *     error handling, and retry capabilities. Panel ID: aiStatus.
 *   - getCommandsModule: Commands for retrying/triggering AI analysis.
 *   - getCustomizationModule: Study list AI status icon customization.
 */
const horusAiExtension = {
  id,

  /**
   * Toolbar module -- registers evaluate functions used by Horus toolbar buttons.
   *
   * The OHIF ExtensionManager calls getToolbarModule during extension init
   * (before any mode enters) and auto-registers items that have an `evaluate`
   * property via toolbarService.registerEvaluateFunction(). This ensures
   * evaluate functions are available when the toolbar processes button
   * definitions in onModeEnter -> toolbarService.register(toolbarButtons).
   */
  getToolbarModule() {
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
    ];
  },

  getPanelModule,
  getCommandsModule,
  getCustomizationModule,
};

export default horusAiExtension;
