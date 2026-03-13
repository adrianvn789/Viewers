import React, { useState, useRef, useCallback, useEffect } from 'react';

/**
 * CineExportTab -- Records the active viewport canvas as a video file.
 *
 * Uses canvas.captureStream() + MediaRecorder API to record the viewport
 * while cine playback is active. Outputs WebM format (natively supported
 * by all modern browsers via MediaRecorder).
 *
 * Props:
 *   - servicesManager: OHIF services manager for viewport access
 *   - commandsManager: OHIF commands manager for cine control
 */

interface CineExportTabProps {
  servicesManager: any;
  commandsManager: any;
}

type RecordingState = 'idle' | 'recording' | 'stopped';

const CineExportTab: React.FC<CineExportTabProps> = ({
  servicesManager,
  commandsManager,
}) => {
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  /**
   * Get the canvas element from the currently active viewport.
   */
  const getActiveCanvas = useCallback((): HTMLCanvasElement | null => {
    try {
      const { cornerstoneViewportService, viewportGridService } =
        servicesManager.services;
      const activeViewportId = viewportGridService.getActiveViewportId();

      if (!activeViewportId) {
        return null;
      }

      // Get the rendering engine viewport and its canvas
      const viewport =
        cornerstoneViewportService.getCornerstoneViewport(activeViewportId);
      if (!viewport) {
        return null;
      }

      return viewport.canvas || viewport.getCanvas?.() || null;
    } catch {
      return null;
    }
  }, [servicesManager]);

  /**
   * Start recording the viewport canvas.
   */
  const startRecording = useCallback(() => {
    const canvas = getActiveCanvas();
    if (!canvas) {
      console.warn('[horus-ai] No active viewport canvas found for recording');
      return;
    }

    // Check browser support
    if (!canvas.captureStream || !window.MediaRecorder) {
      console.warn('[horus-ai] MediaRecorder or captureStream not supported');
      return;
    }

    // Clean up any previous recording
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }

    chunksRef.current = [];

    try {
      // Capture at 30fps
      const stream = canvas.captureStream(30);

      // Prefer webm/vp9 > webm/vp8 > webm
      const mimeType = [
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm',
      ].find(mt => MediaRecorder.isTypeSupported(mt)) || 'video/webm';

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 5_000_000, // 5 Mbps for good quality
      });

      recorder.ondataavailable = (e: BlobEvent) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setDownloadUrl(url);
        setRecordingState('stopped');
      };

      recorder.start(100); // Collect data every 100ms
      mediaRecorderRef.current = recorder;

      // Start cine playback if not already running
      try {
        commandsManager.runCommand('toggleCine');
      } catch {
        // Cine may already be running
      }

      // Start elapsed timer
      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 500);

      setRecordingState('recording');
    } catch (err) {
      console.error('[horus-ai] Failed to start recording:', err);
    }
  }, [getActiveCanvas, commandsManager, downloadUrl]);

  /**
   * Stop recording and generate the downloadable video.
   */
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // Stop cine playback
    try {
      commandsManager.runCommand('toggleCine');
    } catch {
      // Cine may already be stopped
    }
  }, [commandsManager]);

  /**
   * Download the recorded video.
   */
  const downloadVideo = useCallback(() => {
    if (!downloadUrl) {
      return;
    }

    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `horus-cine-export-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [downloadUrl]);

  /**
   * Reset to idle state for a new recording.
   */
  const resetRecording = useCallback(() => {
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
    }
    setDownloadUrl(null);
    setElapsed(0);
    setRecordingState('idle');
    chunksRef.current = [];
  }, [downloadUrl]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      if (downloadUrl) {
        URL.revokeObjectURL(downloadUrl);
      }
    };
  }, [downloadUrl]);

  const formatTime = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div style={{ padding: '12px', color: '#e0e0e0' }}>
      <h3 style={{ margin: '0 0 12px', fontSize: '14px', fontWeight: 600 }}>
        Record Cine Loop
      </h3>

      {recordingState === 'idle' && (
        <div>
          <p style={{ fontSize: '12px', marginBottom: '12px', color: '#999' }}>
            Records the active viewport during cine playback as a WebM video file.
            Cine playback will start automatically when recording begins.
          </p>
          <button
            onClick={startRecording}
            style={{
              background: '#d94444',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              padding: '8px 16px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            Start Recording
          </button>
        </div>
      )}

      {recordingState === 'recording' && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: '#d94444',
                display: 'inline-block',
                animation: 'pulse 1s infinite',
              }}
            />
            <span style={{ fontSize: '14px', fontWeight: 600 }}>
              Recording... {formatTime(elapsed)}
            </span>
          </div>
          <button
            onClick={stopRecording}
            style={{
              background: '#666',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              padding: '8px 16px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            Stop Recording
          </button>
        </div>
      )}

      {recordingState === 'stopped' && downloadUrl && (
        <div>
          <p style={{ fontSize: '12px', marginBottom: '8px', color: '#999' }}>
            Recording complete ({formatTime(elapsed)}).
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={downloadVideo}
              style={{
                background: '#50b848',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                padding: '8px 16px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 500,
              }}
            >
              Download Video
            </button>
            <button
              onClick={resetRecording}
              style={{
                background: '#444',
                color: '#ccc',
                border: 'none',
                borderRadius: '4px',
                padding: '8px 16px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 500,
              }}
            >
              New Recording
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </div>
  );
};

export default CineExportTab;
