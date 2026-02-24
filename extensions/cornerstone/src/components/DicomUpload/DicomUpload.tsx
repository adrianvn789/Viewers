import React, { useCallback, useRef, useState } from 'react';
import { ReactElement } from 'react';
import Dropzone from 'react-dropzone';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import DicomFileUploader from '../../utils/DicomFileUploader';
import DicomUploadProgress from './DicomUploadProgress';
import { Button } from '@ohif/ui-next';

type DicomUploadProps = {
  dataSource;
  onComplete: () => void;
  onStarted: () => void;
};

function DicomUpload({ dataSource, onComplete, onStarted }: DicomUploadProps): ReactElement {
  const baseClassNames =
    'min-h-[375px] flex flex-col bg-background select-none rounded-lg overflow-hidden';
  const [dicomFileUploaderArr, setDicomFileUploaderArr] = useState([]);
  const [zipUploading, setZipUploading] = useState(false);
  const [zipStatus, setZipStatus] = useState('');

  // Use refs so the async onDrop always has the latest callbacks
  const onCompleteRef = useRef(onComplete);
  const onStartedRef = useRef(onStarted);
  onCompleteRef.current = onComplete;
  onStartedRef.current = onStarted;

  const onDrop = useCallback(async acceptedFiles => {
    onStartedRef.current();

    // Separate ZIP files from DICOM files
    const zipFiles: File[] = [];
    const dicomFiles: File[] = [];
    for (const file of acceptedFiles) {
      if (file.name.toLowerCase().endsWith('.zip')) {
        zipFiles.push(file);
      } else {
        dicomFiles.push(file);
      }
    }

    // Upload ZIP files via gateway form-data endpoint (supports extraction)
    if (zipFiles.length > 0) {
      setZipUploading(true);
      setZipStatus(`Uploading ${zipFiles.length} ZIP file(s)...`);
      let allOk = true;
      for (const zipFile of zipFiles) {
        setZipStatus(`Uploading ${zipFile.name}...`);
        try {
          const formData = new FormData();
          formData.append('files', zipFile, zipFile.name);
          const resp = await fetch('/dicom-web/studies', { method: 'POST', body: formData });
          if (!resp.ok) {
            allOk = false;
            setZipStatus(`Failed: ${zipFile.name} (${resp.status})`);
          }
        } catch (err) {
          allOk = false;
          setZipStatus(`Error: ${zipFile.name}`);
        }
      }
      setZipUploading(false);
      if (allOk) {
        setZipStatus('Upload complete!');
      }
    }

    // Upload DICOM files via existing STOW-RS path
    const uploaders = dicomFiles.map(file => new DicomFileUploader(file, dataSource));
    setDicomFileUploaderArr(uploaders);

    // If only ZIPs were uploaded (no DICOM files), trigger completion after short delay
    if (dicomFiles.length === 0 && zipFiles.length > 0) {
      setTimeout(() => onCompleteRef.current(), 500);
    }
  }, [dataSource]);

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
            <div className="text-muted-foreground pt-1 text-base">(DICOM files and ZIP archives supported)</div>
          </div>
        )}
      </Dropzone>
    );
  };

  return (
    <>
      {zipUploading || zipStatus ? (
        <div className={classNames('h-[480px]', baseClassNames)}>
          <div className="flex h-full flex-col items-center justify-center gap-4">
            {zipUploading && (
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#D4AF37] border-t-transparent" />
            )}
            <div className="text-foreground text-lg">{zipStatus}</div>
          </div>
        </div>
      ) : dicomFileUploaderArr.length ? (
        <div className={classNames('h-[calc(100vh-300px)]', baseClassNames)}>
          <DicomUploadProgress
            dicomFileUploaderArr={Array.from(dicomFileUploaderArr)}
            onComplete={onComplete}
          />
        </div>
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
