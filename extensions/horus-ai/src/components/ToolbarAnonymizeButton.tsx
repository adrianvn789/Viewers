/**
 * ToolbarAnonymizeButton
 *
 * Toolbar wrapper around AnonymizeExportButton. Reads the active
 * StudyInstanceUID from the OHIF servicesManager (viewportGridService +
 * displaySetService) at click time and forwards it to the core button
 * component, which performs the /api/v1/anonymize/export request and
 * burnt-in acknowledgement dialog.
 *
 * Registered as uiType `ohif.horusAnonymize` via getToolbarModule so the
 * horus mode toolbarButtons array can reference it alongside other
 * OHIF tool buttons (Plan 04.3-04 wiring).
 */

import React from 'react';
import AnonymizeExportButton from './AnonymizeExportButton';

interface Props {
  servicesManager: AppTypes.ServicesManager;
}

function getActiveStudyUID(servicesManager: AppTypes.ServicesManager): string {
  try {
    const { displaySetService, viewportGridService } = servicesManager.services;
    const activeViewportId = viewportGridService.getActiveViewportId();
    if (!activeViewportId) {
      // Fallback: StudyInstanceUIDs URL param (set by OHIF router)
      return (
        new URLSearchParams(window.location.search)
          .get('StudyInstanceUIDs')
          ?.split(',')[0] || ''
      );
    }
    const viewportInfo = viewportGridService
      .getViewportGridState?.()
      ?.viewports?.get(activeViewportId);
    const displaySetUIDs = viewportInfo?.displaySetInstanceUIDs;
    if (!displaySetUIDs?.length) {
      return (
        new URLSearchParams(window.location.search)
          .get('StudyInstanceUIDs')
          ?.split(',')[0] || ''
      );
    }
    const ds = displaySetService.getDisplaySetByUID(displaySetUIDs[0]);
    return ds?.StudyInstanceUID || '';
  } catch {
    // eslint-disable-next-line no-console
    console.warn('[horus-ai] getActiveStudyUID failed, falling back to URL');
    return (
      new URLSearchParams(window.location.search)
        .get('StudyInstanceUIDs')
        ?.split(',')[0] || ''
    );
  }
}

export default function ToolbarAnonymizeButton({ servicesManager }: Props) {
  const studyInstanceUID = getActiveStudyUID(servicesManager);

  // Still render the button even without a UID — AnonymizeExportButton
  // will surface a sensible error rather than crashing the toolbar.
  return (
    <AnonymizeExportButton
      studyInstanceUID={studyInstanceUID}
      onError={msg => {
        try {
          const { uiNotificationService } = servicesManager.services;
          uiNotificationService?.show({
            title: 'Anonymize',
            message: msg,
            type: 'error',
            duration: 6000,
          });
        } catch {
          // eslint-disable-next-line no-alert
          window.alert(msg);
        }
      }}
    />
  );
}
