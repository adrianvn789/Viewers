import { id } from './id.js';
import {
  initToolGroups,
  toolbarButtons,
  cornerstone,
  ohif,
  basicLayout,
  basicRoute,
  extensionDependencies as basicDependencies,
  mode as basicMode,
  modeInstance as basicModeInstance,
} from '@ohif/mode-basic';

export const extensionDependencies = {
  ...basicDependencies,
};

export const horusLayout = {
  ...basicLayout,
  id: ohif.layout,
  props: {
    ...basicLayout.props,
    leftPanels: [ohif.thumbnailList],
    leftPanelResizable: true,
    rightPanels: [],
    rightPanelClosed: true,
    rightPanelResizable: true,
  },
};

export const horusRoute = {
  ...basicRoute,
  path: 'horus',
  layoutInstance: horusLayout,
};

export const modeInstance = {
  ...basicModeInstance,
  id,
  routeName: 'viewer',
  displayName: 'Horus',
  hide: false,
  routes: [horusRoute],
  extensions: extensionDependencies,
  hangingProtocol: 'default',
  sopClassHandlers: basicModeInstance.sopClassHandlers,
  toolbarButtons,
  toolbarSections: basicModeInstance.toolbarSections,
};

const mode = {
  ...basicMode,
  id,
  modeInstance,
  extensionDependencies,
};

export default mode;
export { initToolGroups, toolbarButtons };
