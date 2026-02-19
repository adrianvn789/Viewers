import { id } from './id.js';

/**
 * Horus Report Generation Extension
 *
 * Phase 2: Stub only -- no modules registered.
 * Phase 6 will add:
 *   - getPanelModule: Report editor panel (structured pre-report, editing)
 *   - getCommandsModule: Report generation and export commands
 *
 * When getPanelModule is added, it will register in the right side panel
 * alongside the AI panel. PanelService handles panel tab management.
 */
const horusReportExtension = {
  id,
  // No modules in Phase 2
  // getPanelModule will be added in Phase 6
  // getCommandsModule will be added in Phase 6
};

export default horusReportExtension;
