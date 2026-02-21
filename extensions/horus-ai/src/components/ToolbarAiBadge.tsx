import React from 'react';
import type { OverallStatus } from '../hooks/useAiStatus';

interface ToolbarAiBadgeProps {
  /** Overall pipeline status */
  status: OverallStatus;
}

/**
 * Compact toolbar badge showing AI processing status with traffic-light colors.
 *
 * Color scheme:
 * - 'none': gray (no AI data)
 * - 'queued': gray with pulse animation
 * - 'processing': yellow with spin animation
 * - 'complete': green
 * - 'failed': red
 */
function ToolbarAiBadge({ status }: ToolbarAiBadgeProps) {
  const dotClass = getDotClass(status);

  return (
    <div className="flex items-center gap-1.5 px-1.5 py-0.5">
      <span className={`inline-block h-2.5 w-2.5 rounded-full ${dotClass}`} />
      <span className="text-xs font-medium text-gray-300">AI</span>
    </div>
  );
}

function getDotClass(status: OverallStatus): string {
  switch (status) {
    case 'none':
      return 'bg-gray-500';
    case 'queued':
      return 'bg-gray-400 ai-pulse';
    case 'processing':
      return 'bg-yellow-400 ai-spin-dot';
    case 'complete':
      return 'bg-green-500';
    case 'failed':
      return 'bg-red-500';
    default:
      return 'bg-gray-500';
  }
}

export default ToolbarAiBadge;
