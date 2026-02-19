import { id } from './id.js';
import { ToolbarService } from '@ohif/core';
import i18n from 'i18next';
import {
  initToolGroups,
  toolbarButtons,
  toolbarSections as basicToolbarSections,
  onModeEnter as basicOnModeEnter,
  cornerstone,
  ohif,
  basicLayout,
  basicRoute,
  extensionDependencies as basicDependencies,
  mode as basicMode,
  modeInstance as basicModeInstance,
} from '@ohif/mode-basic';

const { TOOLBAR_SECTIONS } = ToolbarService;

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

// Language toggle toolbar button definition
const languageToggleButton = {
  id: 'LanguageToggle',
  uiType: 'ohif.toolButton',
  props: {
    icon: 'tool-more-menu',
    label: 'ES',
    tooltip: 'Cambiar idioma',
    commands: 'toggleLanguage',
    evaluate: 'evaluate.horus.languageToggle',
  },
};

// Extend toolbarButtons with language toggle
const horusToolbarButtons = [...toolbarButtons, languageToggleButton];

// Extend toolbarSections with LanguageToggle in primary toolbar (right end)
const horusToolbarSections = {
  ...basicToolbarSections,
  [TOOLBAR_SECTIONS.primary]: [
    ...basicToolbarSections[TOOLBAR_SECTIONS.primary],
    'LanguageToggle',
  ],
};

// Override onModeEnter to register language toggle command and evaluate function
function horusOnModeEnter({
  servicesManager,
  extensionManager,
  commandsManager,
  panelService,
  segmentationService,
}: withAppTypes) {
  // Call basic mode's onModeEnter first (registers toolbarButtons, toolGroups, etc.)
  basicOnModeEnter.call(this, {
    servicesManager,
    extensionManager,
    commandsManager,
    panelService,
    segmentationService,
  });

  const { toolbarService } = servicesManager.services;

  // Set Spanish as default language if no preference stored
  if (!localStorage.getItem('i18nextLng')) {
    i18n.changeLanguage('es');
    localStorage.setItem('i18nextLng', 'es');
  }

  // Register language toggle command
  commandsManager.registerCommand('DEFAULT', 'toggleLanguage', {
    commandFn: () => {
      const current = i18n.language;
      const next = current === 'es' ? 'en-US' : 'es';
      i18n.changeLanguage(next);
      localStorage.setItem('i18nextLng', next);
      // No page reload -- react-i18next re-renders all components reactively.
      // The toolbar label updates via the evaluate function below.
      toolbarService.refreshToolbarState();
    },
  });

  // Register custom evaluate function for reactive toolbar label updates.
  // This runs on every toolbar re-render cycle, returning the current label/tooltip
  // dynamically based on the active language.
  toolbarService.registerEvaluateFunction(
    'evaluate.horus.languageToggle',
    ({ button }) => {
      const currentLang = i18n.language;
      return {
        label: currentLang === 'es' ? 'EN' : 'ES',
        tooltip:
          currentLang === 'es'
            ? i18n.t('Horus:Switch to English')
            : i18n.t('Horus:Switch to Spanish'),
      };
    }
  );
}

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
  toolbarButtons: horusToolbarButtons,
  toolbarSections: horusToolbarSections,
  onModeEnter: horusOnModeEnter,
};

const mode = {
  ...basicMode,
  id,
  modeInstance,
  extensionDependencies,
};

export default mode;
export { initToolGroups, horusToolbarButtons as toolbarButtons };
