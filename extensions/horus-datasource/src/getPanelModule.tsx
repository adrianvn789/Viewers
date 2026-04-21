import React from 'react';
import i18n from 'i18next';
import RemotePacsTab from './remotePacs/RemotePacsTab';

/**
 * Panel module for the horus-datasource extension.
 *
 * Registers the Remote PACS worklist tab (DESC-09 / D-06..D-10).
 * Plan 04.3-04 wires the panel placement in the Horus mode's WorkList layout.
 */
function getPanelModule(_deps: any) {
  return [
    {
      name: 'horus-remote-pacs-tab',
      iconName: 'tab-database',
      iconLabel: i18n.t('Horus:remotePacs.title'),
      label: i18n.t('Horus:remotePacs.title'),
      component: () => <RemotePacsTab />,
    },
  ];
}

export default getPanelModule;
