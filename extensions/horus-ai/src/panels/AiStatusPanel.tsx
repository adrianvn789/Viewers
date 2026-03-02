import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAiStatus } from '../hooks/useAiStatus';
import { useSegmentationDisplay } from '../hooks/useSegmentationDisplay';
import type { OverallStatus, StepState } from '../hooks/useAiStatus';
import PipelineStepRow from '../components/PipelineStepRow';
import ToolbarAiBadge from '../components/ToolbarAiBadge';
import StructureSelector from '../components/StructureSelector';
import SegmentationControls from '../components/SegmentationControls';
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
 *
 * Phase 4 segmentation workflow:
 * - Section A: StructureSelector when segmentation === 'awaiting_input'
 * - Section B: Progress bar when segmentation === 'running'
 * - Section C: SegmentationControls when segmentation === 'complete'
 * - "Analyze more" toggles back to StructureSelector with already-segmented grayed out
 *
 * Connected to the AI service via SSE for real-time status updates.
 * Shows toast notifications on analysis and segmentation completion.
 */
function AiStatusPanel({ servicesManager, commandsManager }: AiStatusPanelProps) {
  const { t } = useTranslation('Horus');
  const [showDetails, setShowDetails] = useState(false);
  // "Analyze more" mode: show selector again after segmentation completes
  const [showAnalyzeMore, setShowAnalyzeMore] = useState(false);

  // Get the current study's StudyInstanceUID from the active display set
  const studyInstanceUID = getActiveStudyUID(servicesManager);

  // Connect to SSE for real-time status
  const status = useAiStatus(studyInstanceUID);

  // Segmentation display hook for hiding overlays on completion
  const { hideAll, segmentations } = useSegmentationDisplay(servicesManager);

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
        console.warn('[horus-ai] Could not show completion toast:', err);
      }
    }
    prevOverallRef.current = status.overall;
  }, [status.overall, servicesManager, t]);

  // Segmentation completion: toast + hide all overlays
  const prevSegRef = useRef<StepState>(status.segmentation);
  useEffect(() => {
    if (
      prevSegRef.current === 'running' &&
      status.segmentation === 'complete'
    ) {
      // Show segmentation completion toast
      try {
        const { uiNotificationService } = servicesManager.services;
        const count = status.segmented_structures?.length || 0;
        if (uiNotificationService && count > 0) {
          uiNotificationService.show({
            title: t('segmentationComplete', { count }),
            type: 'success',
            duration: 4000,
          });
        }
      } catch (err) {
        console.warn('[horus-ai] Could not show segmentation toast:', err);
      }

      // Hide all overlays by default
      try {
        const { viewportGridService } = servicesManager.services;
        const viewportId = viewportGridService.getActiveViewportId();
        if (viewportId && segmentations.length > 0) {
          const seg = segmentations[0];
          const segmentCount = status.segmented_structures?.length || 0;
          if (seg?.segmentationId && segmentCount > 0) {
            hideAll(viewportId, seg.segmentationId, segmentCount);
          }
        }
      } catch (err) {
        console.warn('[horus-ai] Could not hide overlays:', err);
      }

      // Reset analyze-more mode
      setShowAnalyzeMore(false);
    }
    prevSegRef.current = status.segmentation;
  }, [status.segmentation, status.segmented_structures, servicesManager, t, hideAll, segmentations]);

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

  // Callback when segmentation is triggered from StructureSelector
  const handleSegmentationTriggered = useCallback(() => {
    setShowAnalyzeMore(false);
  }, []);

  // Set of already-segmented structure IDs for "Analyze more" flow
  const alreadySegmented = useMemo(() => {
    return new Set(status.segmented_structures || []);
  }, [status.segmented_structures]);

  // Parse seg_progress for progress bar
  const segProgress = useMemo(() => {
    if (!status.seg_progress) return null;
    const parts = status.seg_progress.split('/');
    if (parts.length === 2) {
      return {
        completed: parseInt(parts[0], 10) || 0,
        total: parseInt(parts[1], 10) || 0,
      };
    }
    return null;
  }, [status.seg_progress]);

  // Check for X-ray or unsupported modality messages
  const isXray = status.detected_modality === 'X-ray';
  const isUnsupported =
    status.detected_modality === 'unsupported' ||
    (status.detected_modality &&
      status.detected_modality !== 'CT' &&
      status.detected_modality !== 'X-ray' &&
      status.classification === 'complete');

  // Determine which segmentation section to show
  const showSelector =
    status.segmentation === 'awaiting_input' || showAnalyzeMore;
  const showProgress = status.segmentation === 'running' && !showAnalyzeMore;
  const showControls =
    status.segmentation === 'complete' && !showAnalyzeMore;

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
              isActive={
                status[step.stateKey] === 'running' ||
                status[step.stateKey] === 'awaiting_input'
              }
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

      {/* --- Phase 4: Segmentation Workflow Sections --- */}

      {/* Section A: Region Selection (awaiting_input or "Analyze more") */}
      {showSelector && (
        <div className="border-t border-[hsl(0,0%,15%)] pt-3">
          <StructureSelector
            studyId={studyInstanceUID}
            alreadySegmented={alreadySegmented}
            onSegmentationTriggered={handleSegmentationTriggered}
          />
        </div>
      )}

      {/* Section B: Segmentation Progress (running) */}
      {showProgress && segProgress && (
        <div className="border-t border-[hsl(0,0%,15%)] pt-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="ai-spin h-3.5 w-3.5 rounded-full border-2 border-yellow-400 border-t-transparent flex-shrink-0" />
            <span className="text-sm text-gray-300">
              {t('segmentationProgress', {
                completed: segProgress.completed,
                total: segProgress.total,
              })}
            </span>
          </div>
          {/* Progress bar */}
          <div className="h-1.5 w-full rounded-full bg-[hsl(0,0%,15%)] overflow-hidden">
            <div
              className="h-full rounded-full bg-yellow-500 transition-all duration-300"
              style={{
                width: `${
                  segProgress.total > 0
                    ? (segProgress.completed / segProgress.total) * 100
                    : 0
                }%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Section C: Segmentation Controls (complete) */}
      {showControls && (
        <div className="border-t border-[hsl(0,0%,15%)] pt-3">
          <SegmentationControls
            studyId={studyInstanceUID}
            segmentedStructures={status.segmented_structures || []}
            failedStructures={status.failed_structures || []}
            servicesManager={servicesManager}
            onAnalyzeMore={() => setShowAnalyzeMore(true)}
          />
        </div>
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
  const colorClass: Record<OverallStatus, string> = {
    none: 'text-gray-400',
    queued: 'text-gray-300',
    processing: 'text-yellow-400',
    awaiting_input: 'text-amber-400',
    complete: 'text-green-400',
    failed: 'text-red-400',
  };

  const labelKey: Record<OverallStatus, string> = {
    none: 'Pending',
    queued: 'Queued',
    processing: 'Processing',
    awaiting_input: 'awaitingInput',
    complete: 'Complete',
    failed: 'Failed',
  };

  return (
    <span className={`text-sm font-medium ${colorClass[overall] || 'text-gray-400'}`}>
      {t(labelKey[overall] || 'Pending')}
    </span>
  );
}

export default AiStatusPanel;
