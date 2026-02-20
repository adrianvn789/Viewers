import { id } from './id.js';
import i18n from 'i18next';

/**
 * Horus AI Analysis Extension
 *
 * Phase 2:
 *   - getToolbarModule: Registers the evaluate.horus.languageToggle function
 *     so the toolbar can resolve it during button setup (before onModeEnter).
 *
 * Phase 3 will add:
 *   - getPanelModule: AI status panel (pipeline progress, results)
 *   - getCommandsModule: AI analysis trigger commands
 *
 * When getPanelModule is added, the right side panel in the horus mode
 * will auto-enable via PanelService.EVENTS.PANELS_CHANGED -- no manual
 * wiring needed in the mode configuration.
 */
const horusAiExtension = {
  id,

  /**
   * Toolbar module — registers evaluate functions used by Horus toolbar buttons.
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
    ];
  },

  // getPanelModule will be added in Phase 3
  // getCommandsModule will be added in Phase 3
};

export default horusAiExtension;
