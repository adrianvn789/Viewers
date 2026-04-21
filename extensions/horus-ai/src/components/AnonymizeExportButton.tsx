/**
 * AnonymizeExportButton
 *
 * Toolbar/menu action that POSTs to /api/v1/anonymize/export and downloads
 * the returned ZIP. When the response header X-Burnt-In-Annotation is
 * "true", a blocking modal dialog forces the user to acknowledge that
 * pixel-burnt PHI is NOT removed before the download proceeds.
 *
 * Phase 04.3 Plan 04 wires this into the actual toolbar surface.
 */

import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  anonymizeAndExportStudy,
  triggerDownload,
  AnonymizeExportResult,
} from '../services/anonymizeApi';

interface Props {
  studyInstanceUID: string;
  onError?: (msg: string) => void;
}

export const AnonymizeExportButton: React.FC<Props> = ({
  studyInstanceUID,
  onError,
}) => {
  const { t } = useTranslation('Horus');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<AnonymizeExportResult | null>(null);
  const [acked, setAcked] = useState(false);

  const startExport = useCallback(async () => {
    setBusy(true);
    try {
      const result = await anonymizeAndExportStudy(studyInstanceUID);
      if (result.burntInAnnotation === 'true') {
        setPending(result); // modal will open — user must ack
      } else {
        triggerDownload(result.blob, result.filename);
      }
    } catch (err: any) {
      const msg = String(err?.message || err);
      const code = msg.match(/(\d{3})/)?.[1] || 'unknown';
      const translated = t(`anonymize.error.${code}`, { defaultValue: msg });
      if (onError) {
        onError(translated);
      } else {
        // eslint-disable-next-line no-alert
        window.alert(translated);
      }
    } finally {
      setBusy(false);
    }
  }, [studyInstanceUID, t, onError]);

  const confirmDownload = useCallback(() => {
    if (!pending) return;
    triggerDownload(pending.blob, pending.filename);
    setPending(null);
    setAcked(false);
  }, [pending]);

  const cancelDialog = useCallback(() => {
    setPending(null);
    setAcked(false);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={startExport}
        disabled={busy}
        title={t('anonymize.exportButton.tooltip')}
        data-testid="anonymize-export-button"
        aria-label={t('anonymize.exportButton.tooltip')}
      >
        {busy
          ? t('anonymize.exportButton.busy')
          : t('anonymize.exportButton.label')}
      </button>
      {pending && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="anonymize-burnt-in-dialog"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.6)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              background: '#1a1a1a',
              color: '#fff',
              padding: 24,
              borderRadius: 8,
              maxWidth: 480,
            }}
          >
            <h2>{t('anonymize.burntInWarning.title')}</h2>
            <p>{t('anonymize.burntInWarning.body')}</p>
            <label>
              <input
                type="checkbox"
                checked={acked}
                onChange={e => setAcked(e.target.checked)}
              />{' '}
              {t('anonymize.burntInWarning.acknowledge')}
            </label>
            <div
              style={{
                marginTop: 16,
                display: 'flex',
                gap: 8,
                justifyContent: 'flex-end',
              }}
            >
              <button onClick={cancelDialog} type="button">
                {t('anonymize.burntInWarning.cancel')}
              </button>
              <button
                disabled={!acked}
                onClick={confirmDownload}
                type="button"
                data-testid="anonymize-confirm-download"
              >
                {t('anonymize.burntInWarning.continue')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AnonymizeExportButton;
