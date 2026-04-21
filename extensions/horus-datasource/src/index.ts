import { id } from './id.js';
import getPanelModule from './getPanelModule';
import { applyProtocol, registerAllProtocols } from './hangingProtocol';

/**
 * Horus DataSource Extension
 *
 * Phase 04.3-02 wiring: Remote PACS worklist panel module.
 * Phase 04.3-03 wiring: hanging-protocol apply helpers for the mode lifecycle.
 */
const horusDatasourceExtension = {
  id,
  getPanelModule,
};

export default horusDatasourceExtension;

// Named exports consumed by Viewers/modes/horus/src/index.tsx
export { applyProtocol, registerAllProtocols };
export * as hangingProtocol from './hangingProtocol';
