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
        if (referenceInstance.RepetitionTime != null)
          parts.push(`TR: ${Math.round(Number(referenceInstance.RepetitionTime))} ms`);
        if (referenceInstance.EchoTime != null)
          parts.push(`TE: ${Number(referenceInstance.EchoTime).toFixed(1)} ms`);

        // Fat suppression: derived from multiple DICOM tags (no single FS tag exists)
        // ScanningSequence (0018,0020) containing 'IR' = inversion recovery
        // SequenceVariant (0018,0021) containing 'FS' = fat saturation
        // ScanOptions containing 'FS' or 'FC' = fat suppression/correction
        const scanSeq = String(referenceInstance.ScanningSequence || '');
        const seqVar = String(referenceInstance.SequenceVariant || '');
        const scanOpts = String(referenceInstance.ScanOptions || '');
        const hasFS =
          scanSeq.includes('IR') ||
          seqVar.includes('FS') ||
          scanOpts.includes('FS') ||
          scanOpts.includes('FC');
        parts.push(`FS: ${hasFS ? 'Yes' : 'No'}`);

        return parts.join(' | ');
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
