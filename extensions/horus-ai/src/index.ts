import { id } from './id.js';

/**
 * Horus AI Analysis Extension
 *
 * Phase 2: Stub only -- no modules registered.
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
  // No modules in Phase 2
  // getPanelModule will be added in Phase 3
  // getCommandsModule will be added in Phase 3
};

export default horusAiExtension;
