import jsQR from 'jsqr';
import { useEffect, useRef, useState } from 'react';

/** About five frames a second. */
const EVERY_MS = 200;
/** Enough to read a QR code held in front of the phone, and quick to look through. */
const LONGEST_SIDE = 640;

export type CameraStatus = 'starting' | 'on' | 'unavailable';

// Missing on a page without HTTPS.
const hasCamera = () => Boolean(navigator.mediaDevices?.getUserMedia);

/**
 * Shows the back camera in the video element and reads the first QR code in front of it, then turns the
 * camera off. No picture leaves the phone.
 */
export function useQrScanner(onRead: (text: string) => void) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<CameraStatus>(() => (hasCamera() ? 'starting' : 'unavailable'));
  const latestOnRead = useRef(onRead);

  useEffect(() => {
    latestOnRead.current = onRead;
  }, [onRead]);

  useEffect(() => {
    if (!hasCamera()) {
      return;
    }
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    const canvas = document.createElement('canvas');

    const turnOff = (camera?: MediaStream) => camera?.getTracks().forEach((track) => track.stop());

    function stop() {
      stopped = true;
      clearInterval(timer);
      turnOff(stream);
    }

    function look() {
      const { videoWidth = 0, videoHeight = 0 } = video.current ?? {};
      if (videoWidth === 0) {
        return;
      }
      const scale = Math.min(1, LONGEST_SIDE / Math.max(videoWidth, videoHeight));
      canvas.width = Math.round(videoWidth * scale);
      canvas.height = Math.round(videoHeight * scale);
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) {
        return;
      }
      context.drawImage(video.current!, 0, 0, canvas.width, canvas.height);
      const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(data, width, height);
      if (code) {
        stop();
        latestOnRead.current(code.data);
      }
    }

    async function start() {
      try {
        const camera = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        // The screen may be gone while the browser was asking for the permission.
        if (stopped) {
          turnOff(camera);
          return;
        }
        stream = camera;
        // The system can take the camera away: the permission withdrawn, or another application.
        camera.getTracks().forEach((track) =>
          track.addEventListener('ended', () => {
            if (!stopped) {
              stop();
              setStatus('unavailable');
            }
          }),
        );
        video.current!.srcObject = camera;
        await video.current!.play();
        if (!stopped) {
          setStatus('on');
          timer = setInterval(look, EVERY_MS);
        }
      } catch {
        if (!stopped) {
          stop();
          setStatus('unavailable');
        }
      }
    }

    void start();
    return stop;
  }, []);

  return { video, status };
}
