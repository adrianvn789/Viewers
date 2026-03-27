import React, { useCallback, useRef, useState } from 'react';
import { ReactElement } from 'react';
import Dropzone from 'react-dropzone';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Button } from '@ohif/ui-next';

type DicomUploadProps = {
  dataSource;
  onComplete: () => void;
  onStarted: () => void;
};

/**
 * Upload status for a single file batch.
 */
type UploadState = {
  uploading: boolean;
  statusText: string;
  totalFiles: number;
  completedFiles: number;
  failedFiles: number;
};

const INITIAL_STATE: UploadState = {
  uploading: false,
  statusText: '',
  totalFiles: 0,
  completedFiles: 0,
  failedFiles: 0,
};

/**
 * DICOM Upload component.
 *
 * All files (DICOM, ZIP) are uploaded via the gateway's multipart/form-data
 * endpoint (POST /dicom-web/studies) which handles extraction, validation,
 * tenant labeling and AI processing server-side.
 *
 * This replaces the previous STOW-RS/XMLHttpRequest path that had a
 * client-side bug preventing POST requests from being sent.
 */
function DicomUpload({ dataSource, onComplete, onStarted }: DicomUploadProps): ReactElement {
  console.info('[DicomUpload] Component rendered');

  const baseClassNames =
    'min-h-[375px] flex flex-col bg-background select-none rounded-lg overflow-hidden';

  const [uploadState, setUploadState] = useState<UploadState>(INITIAL_STATE);

  // Use refs so the async onDrop always has the latest callbacks
  const onCompleteRef = useRef(onComplete);
  const onStartedRef = useRef(onStarted);
  onCompleteRef.current = onComplete;
  onStartedRef.current = onStarted;

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    console.info('[DicomUpload] onDrop called, files:', acceptedFiles.length);
    if (!acceptedFiles.length) {
      console.warn('[DicomUpload] No files received from dropzone');
      return;
    }

    onStartedRef.current();

    const total = acceptedFiles.length;
    let completed = 0;
    let failed = 0;

    setUploadState({
      uploading: true,
      statusText: `Uploading ${total} file(s)...`,
      totalFiles: total,
      completedFiles: 0,
      failedFiles: 0,
    });

    // Upload files in small batches to avoid overwhelming the server
    // but still get some parallelism.
    const BATCH_SIZE = 5;
    for (let i = 0; i < acceptedFiles.length; i += BATCH_SIZE) {
      const batch = acceptedFiles.slice(i, i + BATCH_SIZE);

      const batchPromises = batch.map(async file => {
        try {
          const formData = new FormData();
          formData.append('files', file, file.name);

          console.info(`[DicomUpload] POST /dicom-web/studies for ${file.name} (${file.size} bytes)`);
          const resp = await fetch('/dicom-web/studies', {
            method: 'POST',
            body: formData,
          });

          if (!resp.ok) {
            const detail = await resp.text().catch(() => '');
            console.warn(`[DicomUpload] Failed to upload ${file.name}: ${resp.status} ${detail}`);
            failed++;
          } else {
            const body = await resp.json().catch(() => null);
            console.info(`[DicomUpload] Uploaded ${file.name} OK:`, body);
            completed++;
          }
        } catch (err) {
          console.error(`[DicomUpload] Error uploading ${file.name}:`, err);
          failed++;
        }
      });

      await Promise.all(batchPromises);

      setUploadState(prev => ({
        ...prev,
        completedFiles: completed,
        failedFiles: failed,
        statusText: `Uploaded ${completed + failed} of ${total} file(s)...`,
      }));
    }

    // Final state
    const finalStatus =
      failed === 0
        ? `Upload complete! ${completed} file(s) uploaded.`
        : `Completed with ${failed} error(s). ${completed} file(s) uploaded.`;

    setUploadState({
      uploading: false,
      statusText: finalStatus,
      totalFiles: total,
      completedFiles: completed,
      failedFiles: failed,
    });

    // Auto-close after a short delay on success
    if (failed === 0) {
      setTimeout(() => onCompleteRef.current(), 1500);
    }
  }, []);

  const getProgressPercent = (): number => {
    if (uploadState.totalFiles === 0) {
      return 0;
    }
    return Math.round(
      ((uploadState.completedFiles + uploadState.failedFiles) / uploadState.totalFiles) * 100
    );
  };

  const getDropZoneComponent = (): ReactElement => {
    return (
      <Dropzone
        onDrop={acceptedFiles => {
          onDrop(acceptedFiles);
        }}
        noClick
      >
        {({ getRootProps }) => (
          <div
            {...getRootProps()}
            className="m-5 flex h-full flex-col items-center justify-center rounded-2xl border"
            style={{ borderColor: 'hsl(var(--muted-foreground) / 0.25)' }}
          >
            <div className="flex gap-2">
              <Dropzone
                onDrop={onDrop}
                noDrag
              >
                {({ getRootProps, getInputProps }) => (
                  <div {...getRootProps()}>
                    <Button
                      variant="default"
                      size="lg"
                      disabled={false}
                      onClick={() => {}}
                    >
                      {'Add files'}
                      <input
                        {...getInputProps()}
                        style={{ display: 'none' }}
                      />
                    </Button>
                  </div>
                )}
              </Dropzone>
              <Dropzone
                onDrop={onDrop}
                noDrag
              >
                {({ getRootProps, getInputProps }) => (
                  <div {...getRootProps()}>
                    <Button
                      variant="secondary"
                      size="lg"
                      disabled={false}
                      onClick={() => {}}
                    >
                      {'Add folder'}
                      <input
                        {...getInputProps()}
                        webkitdirectory="true"
                        mozdirectory="true"
                        style={{ display: 'none' }}
                      />
                    </Button>
                  </div>
                )}
              </Dropzone>
            </div>
            <div className="text-foreground pt-6 text-base">or drag files or folders here</div>
            <div className="text-muted-foreground pt-1 text-base">
              (DICOM files and ZIP archives supported)
            </div>
          </div>
        )}
      </Dropzone>
    );
  };

  const getUploadProgressComponent = (): ReactElement => {
    const percent = getProgressPercent();
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8">
        {uploadState.uploading && (
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#D4AF37] border-t-transparent" />
        )}

        {/* Progress bar */}
        <div className="w-full max-w-md">
          <div className="bg-muted h-3 w-full overflow-hidden rounded-full">
            <div
              className="h-full rounded-full bg-[#D4AF37] transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="text-muted-foreground mt-1 text-center text-sm">{percent}%</div>
        </div>

        <div className="text-foreground text-center text-lg">{uploadState.statusText}</div>

        {/* Show close button when done */}
        {!uploadState.uploading && (
          <Button
            variant="default"
            size="lg"
            onClick={() => onCompleteRef.current()}
          >
            Close
          </Button>
        )}
      </div>
    );
  };

  return (
    <>
      {uploadState.uploading || uploadState.statusText ? (
        <div className={classNames('h-[480px]', baseClassNames)}>{getUploadProgressComponent()}</div>
      ) : (
        <div className={classNames('h-[480px]', baseClassNames)}>{getDropZoneComponent()}</div>
      )}
    </>
  );
}

DicomUpload.propTypes = {
  dataSource: PropTypes.object.isRequired,
  onComplete: PropTypes.func.isRequired,
  onStarted: PropTypes.func.isRequired,
};

export default DicomUpload;
