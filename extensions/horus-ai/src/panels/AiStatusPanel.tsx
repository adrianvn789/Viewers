import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAiStatus } from '../hooks/useAiStatus';
import type { OverallStatus, StepState } from '../hooks/useAiStatus';
import PipelineStepRow from '../components/PipelineStepRow';
import ToolbarAiBadge from '../components/ToolbarAiBadge';
import './AiStatusPanel.css';

interface AiStatusPanelProps {
  servicesManager: AppTypes.ServicesManager;
  commandsManager: AppTypes.CommandsManager;
}

/**
 * AI Analysis status panel for the OHIF viewer right sidebar.
 *
 * Displays:
 * - Detected modality label (e.g., "Modality: CT")
 * - Overall status with traffic-light badge
 * - Step-by-step pipeline progress (Classification, Segmentation, Volumetry, Report)
 * - X-ray / unsupported modality message
 * - Error display with retry button and expandable technical details
 * - "Analyze further" button (disabled in Phase 3)
 *
 * Connected to the AI service via SSE for real-time status updates.
 * Shows a toast notification when analysis transitions from processing to complete.
 */
function AiStatusPanel({ servicesManager, commandsManager }: AiStatusPanelProps) {
  const { t } = useTranslation('Horus');
  const [showDetails, setShowDetails] = useState(false);

  // Get the current study's StudyInstanceUID from the active display set
  const studyInstanceUID = getActiveStudyUID(servicesManager);

  // Connect to SSE for real-time status
  const status = useAiStatus(studyInstanceUID);

  // Toast notification on processing -> complete transition
  const prevOverallRef = useRef<OverallStatus>(status.overall);
  useEffect(() => {
    if (
      prevOverallRef.current === 'processing' &&
      status.overall === 'complete'
    ) {
      try {
        const { uiNotificationService } = servicesManager.services;
        if (uiNotificationService) {
          uiNotificationService.show({
            title: t('AI analysis complete'),
            type: 'success',
            duration: 3000,
          });
        }
      } catch (err) {
        // Notification service may not be available in all contexts
        console.warn('[horus-ai] Could not show completion toast:', err);
      }
    }
    prevOverallRef.current = status.overall;
  }, [status.overall, servicesManager, t]);

  // Pipeline steps configuration
  const steps: Array<{ name: string; stateKey: keyof typeof status }> = [
    { name: 'Classification', stateKey: 'classification' },
    { name: 'Segmentation', stateKey: 'segmentation' },
    { name: 'Volumetry', stateKey: 'volumetry' },
    { name: 'Report', stateKey: 'report' },
  ];

  const handleRetry = () => {
    commandsManager.runCommand('retryAiAnalysis');
  };

  // Check for X-ray or unsupported modality messages
  const isXray = status.detected_modality === 'X-ray';
  const isUnsupported =
    status.detected_modality === 'unsupported' ||
    (status.detected_modality &&
      status.detected_modality !== 'CT' &&
      status.detected_modality !== 'X-ray' &&
      status.classification === 'complete');

  return (
    <div className="flex flex-col gap-3 p-3 text-white">
      {/* Header with badge */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">{t('AI Analysis')}</h2>
        <ToolbarAiBadge status={status.overall} />
      </div>

      {/* Modality label */}
      <div className="text-sm text-gray-300">
        {t('Modality')}:{' '}
        <span className="font-medium text-white">
          {status.detected_modality || t('Detecting...')}
        </span>
      </div>

      {/* Overall status */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-400 uppercase tracking-wide">
          {t('Status')}:
        </span>
        <OverallStatusLabel overall={status.overall} t={t} />
      </div>

      {/* X-ray message */}
      {isXray && (
        <div className="rounded bg-gray-800 p-3 text-sm text-gray-300">
          {t('No AI analysis available yet.')}
        </div>
      )}

      {/* Unsupported modality message */}
      {isUnsupported && !isXray && (
        <div className="rounded bg-gray-800 p-3 text-sm text-gray-300">
          {t('AI analysis not available for {{modality}} yet. Coming soon.', {
            modality: status.detected_modality,
          })}
        </div>
      )}

      {/* Step progress (show for CT or when processing) */}
      {!isXray && !isUnsupported && (
        <div className="flex flex-col gap-0.5 rounded bg-black/20 p-2">
          {steps.map(step => (
            <PipelineStepRow
              key={step.name}
              name={step.name}
              state={status[step.stateKey] as StepState}
              isActive={status[step.stateKey] === 'running'}
            />
          ))}
        </div>
      )}

      {/* Error display */}
      {status.overall === 'failed' && (
        <div className="flex flex-col gap-2 rounded border border-red-800 bg-red-900/20 p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-red-400">
              {t('Analysis failed')}
            </span>
            <button
              className="rounded bg-red-700 px-3 py-1 text-xs font-medium text-white hover:bg-red-600 transition-colors"
              onClick={handleRetry}
            >
              {t('Retry')}
            </button>
          </div>

          {status.error && (
            <>
              <button
                className="text-left text-xs text-gray-400 underline hover:text-gray-300"
                onClick={() => setShowDetails(!showDetails)}
              >
                {t('Details')} {showDetails ? '-' : '+'}
              </button>
              {showDetails && (
                <pre className="max-h-32 overflow-auto rounded bg-black/40 p-2 text-xs text-gray-400 whitespace-pre-wrap">
                  {status.error}
                </pre>
              )}
            </>
          )}
        </div>
      )}

      {/* Analyze further button (disabled in Phase 3) */}
      {status.overall === 'complete' && (
        <button
          className="mt-2 rounded bg-blue-700/50 px-3 py-2 text-sm font-medium text-gray-400 cursor-not-allowed"
          disabled
          title={t('Structure selection available in next update')}
        >
          {t('Analyze further')}
        </button>
      )}
    </div>
  );
}

/**
 * Get the StudyInstanceUID from the currently active display set.
 */
function getActiveStudyUID(servicesManager: AppTypes.ServicesManager): string {
  try {
    const { displaySetService, viewportGridService } = servicesManager.services;
    const activeViewportId = viewportGridService.getActiveViewportId();

    if (!activeViewportId) {
      return '';
    }

    const viewportInfo = viewportGridService.getViewportGridState?.()?.viewports?.get(activeViewportId);
    const displaySetUIDs = viewportInfo?.displaySetInstanceUIDs;

    if (!displaySetUIDs?.length) {
      return '';
    }

    const displaySet = displaySetService.getDisplaySetByUID(displaySetUIDs[0]);
    return displaySet?.StudyInstanceUID || '';
  } catch {
    return '';
  }
}

/**
 * Renders the overall status with appropriate color.
 */
function OverallStatusLabel({
  overall,
  t,
}: {
  overall: OverallStatus;
  t: (key: string) => string;
}) {
  const colorClass = {
    none: 'text-gray-400',
    queued: 'text-gray-300',
    processing: 'text-yellow-400',
    complete: 'text-green-400',
    failed: 'text-red-400',
  }[overall];

  const labelKey = {
    none: 'Pending',
    queued: 'Queued',
    processing: 'Processing',
    complete: 'Complete',
    failed: 'Failed',
  }[overall];

  return <span className={`text-sm font-medium ${colorClass}`}>{t(labelKey)}</span>;
}

export default AiStatusPanel;
