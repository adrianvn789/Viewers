import StudyListAiStatusIcon from './components/StudyListAiStatusIcon';
import HorusAboutModal from './customizations/HorusAboutModal';

/**
 * Customization Module for the horus-ai extension.
 *
 * Provides two customization sets:
 *
 * 1. 'horus-ai.studyListAiStatus' (named) — StudyListAiStatusIcon component
 *    for rendering a small colored dot per study row indicating AI processing
 *    status (gray/yellow/green/red).
 *
 * 2. 'default' — Overrides for OHIF built-in customizations:
 *    - ohif.aboutModal: Replaces the default "About OHIF Viewer" modal with
 *      Horus Medical branding (Eye of Horus logo, version, description).
 *
 * Because horus-ai is loaded AFTER the default extension (per pluginConfig.json
 * ordering), its 'default' customizations merge on top of the default extension's
 * 'default' set, effectively replacing ohif.aboutModal while keeping all other
 * default customizations intact.
 */
export default function getCustomizationModule() {
  return [
    {
      name: 'horus-ai.studyListAiStatus',
      value: {
        /**
         * The StudyListAiStatusIcon React component.
         * Consumers render this with a `status` prop from the batch status endpoint.
         */
        component: StudyListAiStatusIcon,

        /**
         * Batch status endpoint for fetching AI status for multiple studies at once.
         */
        batchEndpoint: '/api/v1/ai/studies/ai-status/batch',
      },
    },
    {
      name: 'default',
      value: {
        'ohif.aboutModal': HorusAboutModal,
      },
    },
  ];
}
