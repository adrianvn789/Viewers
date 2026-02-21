import StudyListAiStatusIcon from './components/StudyListAiStatusIcon';

/**
 * Customization Module for the horus-ai extension.
 *
 * Adds AI status customizations that can be consumed by the OHIF study list
 * and other customization-aware components.
 *
 * The primary customization provides the StudyListAiStatusIcon component
 * for rendering a small colored dot per study row indicating AI processing
 * status (gray/yellow/green/red).
 *
 * Integration approach: The study list AI status is provided as a named
 * customization. The horus mode's onModeEnter can use this to inject
 * the AI status column. OHIF's CustomizationService makes the component
 * available to any consumer that looks up 'horus-ai.studyListAiStatusIcon'.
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
  ];
}
