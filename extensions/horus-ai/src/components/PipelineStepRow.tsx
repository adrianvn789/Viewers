import React from 'react';
import { useTranslation } from 'react-i18next';
import type { StepState } from '../hooks/useAiStatus';

interface PipelineStepRowProps {
  /** Display name key for i18n (e.g., "Classification") */
  name: string;
  /** Current step state */
  state: StepState;
  /** Whether this step is the currently active one */
  isActive: boolean;
}

/**
 * Renders a single pipeline step row with status icon and label.
 *
 * Status icons:
 * - pending: gray circle
 * - awaiting_input: amber clock (needs user action)
 * - running: yellow spinning indicator
 * - complete: green checkmark
 * - failed: red X
 * - skipped: gray dash
 */
function PipelineStepRow({ name, state, isActive }: PipelineStepRowProps) {
  const { t } = useTranslation('Horus');

  return (
    <div
      className={`flex items-center gap-2 py-1.5 px-2 rounded ${
        isActive ? 'bg-primary-dark/20' : ''
      }`}
    >
      <StatusIcon state={state} />
      <span
        className={`text-sm ${
          state === 'complete'
            ? 'text-white'
            : state === 'running'
              ? 'text-yellow-400'
              : state === 'awaiting_input'
                ? 'text-amber-400'
                : state === 'failed'
                  ? 'text-red-400'
                  : 'text-gray-400'
        }`}
      >
        {t(name)}
      </span>
      <span className="ml-auto text-xs text-gray-500">{t(capitalizeState(state))}</span>
    </div>
  );
}

function StatusIcon({ state }: { state: StepState }) {
  switch (state) {
    case 'pending':
      return (
        <span className="flex h-4 w-4 items-center justify-center">
          <span className="h-2.5 w-2.5 rounded-full border border-gray-500" />
        </span>
      );
    case 'awaiting_input':
      return (
        <span className="flex h-4 w-4 items-center justify-center text-amber-400">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            fill="currentColor"
            className="h-3.5 w-3.5"
          >
            <path
              fillRule="evenodd"
              d="M1 8a7 7 0 1 1 14 0A7 7 0 0 1 1 8Zm7.75-4.25a.75.75 0 0 0-1.5 0V8c0 .414.336.75.75.75h3.25a.75.75 0 0 0 0-1.5h-2.5v-3.5Z"
              clipRule="evenodd"
            />
          </svg>
        </span>
      );
    case 'running':
      return (
        <span className="flex h-4 w-4 items-center justify-center">
          <span className="ai-spin h-3 w-3 rounded-full border-2 border-yellow-400 border-t-transparent" />
        </span>
      );
    case 'complete':
      return (
        <span className="flex h-4 w-4 items-center justify-center text-green-500">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            fill="currentColor"
            className="h-4 w-4"
          >
            <path
              fillRule="evenodd"
              d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z"
              clipRule="evenodd"
            />
          </svg>
        </span>
      );
    case 'failed':
      return (
        <span className="flex h-4 w-4 items-center justify-center text-red-500">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            fill="currentColor"
            className="h-4 w-4"
          >
            <path
              d="M5.28 4.22a.75.75 0 0 0-1.06 1.06L6.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L8 9.06l2.72 2.72a.75.75 0 1 0 1.06-1.06L9.06 8l2.72-2.72a.75.75 0 0 0-1.06-1.06L8 6.94 5.28 4.22Z"
            />
          </svg>
        </span>
      );
    case 'skipped':
      return (
        <span className="flex h-4 w-4 items-center justify-center text-gray-500">
          <span className="h-0.5 w-2.5 bg-gray-500 rounded" />
        </span>
      );
    default:
      return <span className="h-4 w-4" />;
  }
}

function capitalizeState(state: StepState): string {
  switch (state) {
    case 'pending':
      return 'Pending';
    case 'awaiting_input':
      return 'awaitingInput';
    case 'running':
      return 'Running';
    case 'complete':
      return 'Complete';
    case 'failed':
      return 'Failed';
    case 'skipped':
      return 'Skipped';
    default:
      return '';
  }
}

export default PipelineStepRow;
