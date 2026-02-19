import { id } from './id.js';

/**
 * Horus DataSource Extension
 *
 * Phase 2: Stub only -- no datasource module registered.
 * The DICOMweb datasource for Phase 2 is configured via horus.js app-config
 * using @ohif/extension-default's built-in dataSourcesModule.dicomweb.
 *
 * Future phases will add:
 *   - getDataSourcesModule: Custom datasource wrapping DICOMweb + Horus REST API
 *   - JWT Authorization header injection via UserAuthenticationService
 *   - Horus-specific API calls (AI status, report data, etc.)
 */
const horusDatasourceExtension = {
  id,
  // No modules in Phase 2
  // getDataSourcesModule will be added in a future phase
};

export default horusDatasourceExtension;
