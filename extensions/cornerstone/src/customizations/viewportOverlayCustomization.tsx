import React from 'react';

export default {
  'viewportOverlay.topLeft': [
    {
      id: 'StudyDateTime',
      inheritsFrom: 'ohif.overlayItem',
      label: '',
      title: 'Study date and time',
      condition: ({ referenceInstance }) => referenceInstance?.StudyDate,
      contentF: ({ referenceInstance, formatters: { formatDate, formatTime } }) => {
        const date = formatDate(referenceInstance.StudyDate);
        const time = referenceInstance.StudyTime
          ? formatTime(referenceInstance.StudyTime, 'HH:mm')
          : '';
        return time ? `${date} ${time}` : date;
      },
    },
    {
      id: 'SeriesDescriptionWithNumber',
      inheritsFrom: 'ohif.overlayItem',
      label: '',
      title: 'Series description with number',
      condition: ({ referenceInstance }) => referenceInstance?.SeriesDescription,
      contentF: ({ referenceInstance }) => {
        const num = referenceInstance.SeriesNumber;
        const desc = referenceInstance.SeriesDescription;
        return num != null ? `S: ${num} ${desc}` : desc;
      },
    },
  ],
  'viewportOverlay.topRight': [
    {
      id: 'MriParameters',
      inheritsFrom: 'ohif.overlayItem',
      label: '',
      title: 'MRI acquisition parameters',
      condition: ({ referenceInstance }) =>
        referenceInstance?.Modality === 'MR' &&
        (referenceInstance?.RepetitionTime != null || referenceInstance?.EchoTime != null),
      contentF: ({ referenceInstance }) => {
        const parts = [];
        if (referenceInstance.RepetitionTime != null) {
          parts.push(
            <span key="tr">
              <span className="opacity-[0.70]">TR:</span>{' '}
              {Math.round(Number(referenceInstance.RepetitionTime))} ms
            </span>
          );
        }
        if (referenceInstance.EchoTime != null) {
          parts.push(
            <span key="te">
              <span className="opacity-[0.70]">TE:</span>{' '}
              {Number(referenceInstance.EchoTime).toFixed(1)} ms
            </span>
          );
        }

        // Fat suppression: derived from multiple DICOM tags (no single FS tag exists)
        const scanSeq = String(referenceInstance.ScanningSequence || '');
        const seqVar = String(referenceInstance.SequenceVariant || '');
        const scanOpts = String(referenceInstance.ScanOptions || '');
        const hasFS =
          scanSeq.includes('IR') ||
          seqVar.includes('FS') ||
          scanOpts.includes('FS') ||
          scanOpts.includes('FC');
        parts.push(
          <span key="fs">
            <span className="opacity-[0.70]">FS:</span> {hasFS ? 'Yes' : 'No'}
          </span>
        );

        return (
          <div className="flex flex-row">
            {parts.map((part, i) => (
              <span key={i}>
                {i > 0 && <span className="opacity-[0.70]"> | </span>}
                {part}
              </span>
            ))}
          </div>
        );
      },
    },
  ],
  'viewportOverlay.bottomLeft': [
    {
      id: 'WindowLevel',
      inheritsFrom: 'ohif.overlayItem.windowLevel',
    },
    {
      id: 'ZoomLevel',
      inheritsFrom: 'ohif.overlayItem.zoomLevel',
      condition: props => {
        const activeToolName = props.toolGroupService.getActiveToolForViewport(props.viewportId);
        return activeToolName === 'Zoom';
      },
    },
  ],
  'viewportOverlay.bottomRight': [
    {
      id: 'InstanceNumber',
      inheritsFrom: 'ohif.overlayItem.instanceNumber',
    },
  ],
};
