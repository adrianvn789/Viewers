import React from 'react';
import { Types } from '@ohif/core';
import i18n from 'i18next';
import AiStatusPanel from './panels/AiStatusPanel';

/**
 * OHIF Panel Module for the horus-ai extension.
 *
 * Returns the AI status panel that shows real-time pipeline progress,
 * modality detection, error handling, and retry capabilities.
 *
 * Panel ID: @ohif/extension-horus-ai.panelModule.aiStatus
 *
 * NOTE: The shortcut overlay component was removed from this panel because the
 * panel starts closed (rightPanelClosed: true in horus mode). React does not
 * mount children of closed panels, so the overlay's event listener never
 * registered. It is now mounted globally in index.ts preRegistration() instead.
 */
function getPanelModule({
  commandsManager,
  extensionManager,
  servicesManager,
}: withAppTypes): Types.Panel[] {
  return [
    {
      name: 'aiStatus',
      iconName: 'tab-segmentation',
      iconLabel: 'AI',
      label: i18n.t('Horus:AI Analysis'),
      component: props => (
        <AiStatusPanel
          {...props}
          servicesManager={servicesManager}
          commandsManager={commandsManager}
        />
      ),
    },
  ];
}

export default getPanelModule;
