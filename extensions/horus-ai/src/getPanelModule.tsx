import React from 'react';
import { Types } from '@ohif/core';
import i18n from 'i18next';
import AiStatusPanel from './panels/AiStatusPanel';
import ShortcutOverlay from './components/ShortcutOverlay';

/**
 * OHIF Panel Module for the horus-ai extension.
 *
 * Returns the AI status panel that shows real-time pipeline progress,
 * modality detection, error handling, and retry capabilities.
 *
 * Panel ID: @ohif/extension-horus-ai.panelModule.aiStatus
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
        <>
          <AiStatusPanel
            {...props}
            servicesManager={servicesManager}
            commandsManager={commandsManager}
          />
          {/* ShortcutOverlay renders via portal to document.body.
              Mounted here so it's always available while viewer is active.
              Visibility controlled by horus:showShortcutOverlay event (? key). */}
          <ShortcutOverlay />
        </>
      ),
    },
  ];
}

export default getPanelModule;
