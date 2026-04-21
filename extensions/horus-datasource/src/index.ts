import { id } from './id.js';
import getPanelModule from './getPanelModule';

/**
 * Horus DataSource Extension
 *
 * Phase 04.3-02 wiring: adds the Remote PACS worklist panel module.
 * Plan 04.3-03 will augment with hanging protocol apply logic.
 */
const horusDatasourceExtension = {
  id,
  getPanelModule,
};

export default horusDatasourceExtension;
