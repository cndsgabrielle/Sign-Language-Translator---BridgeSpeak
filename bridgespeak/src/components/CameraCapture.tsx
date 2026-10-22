import { useEffect, useRef, useState } from "react";
import Spinner from "./Spinner";

interface CameraCaptureProps {
  mode: "video" | "letter";
  onCaptured: (file: File) => void;
  onRetake: () => void;
  isCaptured: boolean;
}

export default function CameraCapture({
  mode,
  onCaptured,
  onRetake,
  isCaptured,
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [startingCamera, setStartingCamera] = useState(true);

  // Countdown before photo / recording
  const [preCountdown, setPreCountdown] = useState<number | null>(null);

  // Recording state for video
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(8);

  // Start webcam
  const startCamera = async () => {
    setStartingCamera(true);
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: { ideal: "user" },
          },
          audio: false,
        });
      } catch (firstErr) {
        // Fallback to basic video constraint if overconstrained
        console.warn("First camera constraint attempt failed, trying basic video:true", firstErr);
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access error:", err);
      const isDenied =
        err instanceof Error &&
        (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
      const isInUse =
        err instanceof Error &&
        (err.name === "NotReadableError" || err.name === "TrackStartError");

      if (isDenied) {
        setCameraError(
          "Camera access is blocked. Click the lock or camera icon in your browser address bar (next to localhost) and select 'Allow' for Camera, then click Try Again."
        );
      } else if (isInUse) {
        setCameraError(
          "Camera is in use by another app (like Zoom, Teams, or Windows Camera). Please close it and click Try Again."
        );
      } else {
        setCameraError(
          "Could not connect to camera. Please check your webcam connection and Windows camera permissions."
        );
      }
    } finally {
      setStartingCamera(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!isCaptured) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isCaptured, mode]);

  // Capture Photo for fingerspelled letter
  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Mirror image to match live camera preview
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], "camera_letter_sign.jpg", { type: "image/jpeg" });
        stopCamera();
        onCaptured(file);
      },
      "image/jpeg",
      0.95
    );
  };

  // Start 3-second countdown before taking photo
  const triggerPhotoCountdown = () => {
    if (preCountdown !== null) return;
    setPreCountdown(3);
  };

  // Pre-countdown effect
  useEffect(() => {
    if (preCountdown === null) return;
    if (preCountdown === 0) {
      setPreCountdown(null);
      if (mode === "letter") {
        capturePhoto();
      } else {
        startRecording();
      }
      return;
    }

    const timer = setTimeout(() => {
      setPreCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => clearTimeout(timer);
  }, [preCountdown, mode]);

  // Start Video Recording (4 seconds)
  const startRecording = () => {
    const stream = streamRef.current;
    if (!stream) return;

    chunksRef.current = [];
    let mimeType = "video/webm";
    if (MediaRecorder.isTypeSupported("video/webm;codecs=vp9")) {
      mimeType = "video/webm;codecs=vp9";
    } else if (MediaRecorder.isTypeSupported("video/webm")) {
      mimeType = "video/webm";
    } else if (MediaRecorder.isTypeSupported("video/mp4")) {
      mimeType = "video/mp4";
    }

    try {
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const ext = mimeType.includes("mp4") ? "mp4" : "webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const file = new File([blob], `camera_sign_video.${ext}`, { type: mimeType });
        stopCamera();
        setIsRecording(false);
        onCaptured(file);
      };

      recorder.start(100);
      setIsRecording(true);
      setRecordingSeconds(8);
    } catch (err) {
      console.error("MediaRecorder start failed:", err);
      setCameraError("Could not start recording with your browser.");
    }
  };

  // Recording countdown (8 -> 0 seconds)
  useEffect(() => {
    if (!isRecording) return;
    if (recordingSeconds <= 0) {
      stopRecording();
      return;
    }

    const timer = setTimeout(() => {
      setRecordingSeconds((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [isRecording, recordingSeconds]);

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const handleRetake = () => {
    onRetake();
    startCamera();
  };

  if (isCaptured) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-3">
        <button
          onClick={handleRetake}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-xs transition hover:bg-gray-50"
        >
          <svg className="h-4 w-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {mode === "video" ? "Re-record Video" : "Retake Photo"}
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-gray-900 shadow-sm">
      {startingCamera && (
        <div className="flex min-h-[300px] w-full flex-col items-center justify-center gap-3 p-8 text-white">
          <Spinner />
          <p className="text-sm font-medium">Opening camera…</p>
        </div>
      )}

      {cameraError && (
        <div className="flex min-h-[300px] w-full flex-col items-center justify-center gap-4 p-8 text-center text-white">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/20 text-red-400">
            ⚠
          </div>
          <p className="max-w-xs text-sm text-red-200">{cameraError}</p>
          <button
            onClick={startCamera}
            className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Video Viewfinder */}
      <div className={`relative w-full ${startingCamera || cameraError ? "hidden" : "block"}`}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="max-h-[380px] w-full object-cover"
          style={{ transform: "scaleX(-1)" }} // mirror front camera
        />

        {/* Hand Placement Guide Overlay for letter mode */}
        {mode === "letter" && !isRecording && preCountdown === null && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-44 w-44 rounded-3xl border-2 border-dashed border-white/60 bg-white/5 backdrop-blur-[1px]"></div>
          </div>
        )}

        {/* Countdown Overlay */}
        {preCountdown !== null && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-xs">
            <span className="text-7xl font-black text-white drop-shadow-lg animate-ping">
              {preCountdown}
            </span>
            <p className="mt-3 text-sm font-semibold uppercase tracking-wider text-white drop-shadow">
              {mode === "video" ? "Get ready to sign..." : "Pose hand..."}
            </p>
          </div>
        )}

        {/* Recording Overlay */}
        {isRecording && (
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between rounded-xl bg-black/60 px-4 py-2 text-white backdrop-blur-xs">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-red-500 animate-pulse"></span>
              <span className="text-xs font-bold uppercase tracking-wider text-red-300">
                Recording Sign
              </span>
            </div>
            <span className="font-mono text-sm font-bold text-white">
              {recordingSeconds}s remaining
            </span>
          </div>
        )}

        {/* Action Controls Bar */}
        <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-4 px-4">
          {mode === "letter" ? (
            <button
              onClick={triggerPhotoCountdown}
              disabled={preCountdown !== null}
              className="flex items-center gap-2 rounded-2xl bg-white px-6 py-3 font-display text-sm font-bold text-primary shadow-lg transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
            >
              <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {preCountdown !== null ? `Capturing in ${preCountdown}s...` : "Capture Photo (3s timer)"}
            </button>
          ) : isRecording ? (
            <button
              onClick={stopRecording}
              className="flex items-center gap-2 rounded-2xl bg-danger px-6 py-3 font-display text-sm font-bold text-white shadow-lg transition-all hover:bg-red-700 active:scale-95"
            >
              <span className="h-3 w-3 rounded-xs bg-white"></span>
              Stop Recording Early
            </button>
          ) : (
            <button
              onClick={() => setPreCountdown(3)}
              disabled={preCountdown !== null}
              className="flex items-center gap-2 rounded-2xl bg-danger px-6 py-3 font-display text-sm font-bold text-white shadow-lg transition-all hover:scale-105 hover:bg-red-600 active:scale-95 disabled:opacity-50"
            >
              <span className="h-3 w-3 rounded-full bg-white animate-pulse"></span>
              {preCountdown !== null ? `Starting in ${preCountdown}s...` : "Record Sign Video"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
