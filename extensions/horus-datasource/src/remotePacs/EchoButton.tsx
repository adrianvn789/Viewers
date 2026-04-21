/**
 * C-ECHO trigger button shown per-row in the Remote PACS tab.
 *
 * RESOLVED Q5 thresholds: <150ms green, 150-500ms yellow, >500ms or error red.
 * Format: `{N}ms` on success, `Error: {msg}` on failure.
 */

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { echoPacs } from './api';

type LatencyTone = 'green' | 'yellow' | 'red' | 'idle';

const toneFor = (latencyMs: number | null, hadError: boolean): LatencyTone => {
  if (hadError || latencyMs === null) return 'red';
  if (latencyMs < 150) return 'green';
  if (latencyMs <= 500) return 'yellow';
  return 'red';
};

const COLORS: Record<LatencyTone, string> = {
  green: '#3a8f3a',
  yellow: '#d4a017',
  red: '#c0392b',
  idle: 'inherit',
};

export const EchoButton: React.FC<{ pacsId: string }> = ({ pacsId }) => {
  const { t } = useTranslation('Horus');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string>('');
  const [tone, setTone] = useState<LatencyTone>('idle');

  const onClick = async () => {
    setBusy(true);
    setResult('');
    setTone('idle');
    try {
      const r = await echoPacs(pacsId);
      if (r.ok) {
        const ms = Math.round(r.latency_ms ?? 0);
        setResult(`${ms}ms`);
        setTone(toneFor(ms, false));
      } else {
        setResult(`Error: ${r.error ?? t('remotePacs.echo.failed')}`);
        setTone('red');
      }
    } catch (e: any) {
      setResult(`Error: ${e?.message ?? t('remotePacs.echo.failed')}`);
      setTone('red');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={onClick}
      disabled={busy}
      data-testid={`echo-btn-${pacsId}`}
    >
      {busy ? t('remotePacs.echo.busy') : t('remotePacs.echo.label')}
      {result && (
        <span style={{ color: COLORS[tone], marginLeft: 6 }}>· {result}</span>
      )}
    </button>
  );
};

export default EchoButton;
