import React from 'react';
import { useTranslation } from 'react-i18next';

interface StudyListAiStatusIconProps {
  /** Overall AI status for this study */
  status: 'none' | 'queued' | 'processing' | 'awaiting_input' | 'complete' | 'failed';
}

/**
 * Small colored dot (8-10px) for study list rows showing AI processing status.
 *
 * Uses the same traffic-light color scheme as ToolbarAiBadge:
 * - 'none': no icon rendered
 * - 'queued': gray dot
 * - 'awaiting_input': amber/gold dot (needs radiologist action)
 * - 'processing': yellow dot with subtle pulse
 * - 'complete': green dot
 * - 'failed': red dot (per CONTEXT.md: failures must be immediately apparent)
 *
 * Tooltip on hover shows status text (e.g., "AI: Processing").
 */
function StudyListAiStatusIcon({ status }: StudyListAiStatusIconProps) {
  const { t } = useTranslation('Horus');

  // 'none' status renders nothing or a very subtle placeholder
  if (status === 'none') {
    return <span className="inline-block h-2 w-2" />;
  }

  const { dotClass, label } = getStatusStyle(status, t);

  return (
    <span className="inline-flex items-center justify-center" title={label}>
      <span className={`inline-block h-2 w-2 rounded-full ${dotClass}`} />
    </span>
  );
}

function getStatusStyle(
  status: string,
  t: (key: string) => string
): { dotClass: string; label: string } {
  switch (status) {
    case 'queued':
      return { dotClass: 'bg-gray-400', label: `AI: ${t('Queued')}` };
    case 'awaiting_input':
      return { dotClass: 'bg-amber-400', label: `AI: ${t('pendingRegionSelection')}` };
    case 'processing':
      return { dotClass: 'bg-yellow-400 ai-pulse', label: `AI: ${t('Processing')}` };
    case 'complete':
      return { dotClass: 'bg-green-500', label: `AI: ${t('Complete')}` };
    case 'failed':
      return { dotClass: 'bg-red-500', label: `AI: ${t('Failed')}` };
    default:
      return { dotClass: 'bg-gray-500', label: 'AI' };
  }
}

export default StudyListAiStatusIcon;
