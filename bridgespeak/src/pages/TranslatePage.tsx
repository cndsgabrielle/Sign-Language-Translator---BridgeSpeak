import { useCallback, useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import Spinner from "@/components/Spinner";
import CameraCapture from "@/components/CameraCapture";
import { useAuth } from "@/context/AuthContext";
import { addHistory } from "@/services/history";
import { predict } from "@/services/api";
import type { PredictionResult, TranslateMode } from "@/types";

const MODES: Record<
  TranslateMode,
  {
    label: string;
    accept: string;
    mimePrefix: string;
    maxMb: number;
    dropText: string;
    formats: string;
    loadingText: string;
    tips: string[];
  }
> = {
  video: {
    label: "Sign Video",
    accept: "video/*",
    mimePrefix: "video/",
    maxMb: 50,
    dropText: "Drag & drop a sign video here",
    formats: "MP4, MOV, WebM",
    loadingText: "Extracting keypoints and running the GRU model on your video",
    tips: [
      "Use a plain, uncluttered background",
      "Keep both hands and your face visible",
      "Sign for about 4 seconds",
      "Ensure good, even lighting",
      "Face the camera directly",
    ],
  },
  letter: {
    label: "Fingerspelled Letter",
    accept: "image/*",
    mimePrefix: "image/",
    maxMb: 10,
    dropText: "Drag & drop a photo of the letter here",
    formats: "JPG, PNG",
    loadingText: "Extracting hand landmarks and classifying the letter with the SVM model",
    tips: [
      "Use a plain, uncluttered background",
      "Keep your whole hand visible and centered",
      "Capture the sign at its clearest point",
      "Ensure good, even lighting",
      "J and Z are not supported (they need motion)",
    ],
  },
};

export default function TranslatePage() {
  const { user } = useAuth();
  const [mode, setMode] = useState<TranslateMode>("video");
  const [inputSource, setInputSource] = useState<"upload" | "camera">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const config = MODES[mode];

  // Create (and clean up) a preview URL for the chosen file.
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const changeMode = (next: TranslateMode) => {
    if (next === mode || loading) return;
    setMode(next);
    setFile(null);
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFile = useCallback(
    (f: File) => {
      if (!f.type.startsWith(config.mimePrefix)) {
        setError(`Please choose ${mode === "video" ? "a video" : "an image"} file (${config.formats}).`);
        return;
      }
      if (f.size > config.maxMb * 1024 * 1024) {
        setError(`That file is too large. The limit is ${config.maxMb} MB.`);
        return;
      }
      setError(null);
      setResult(null);
      setFile(f);
    },
    [config, mode],
  );

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const openPicker = () => inputRef.current?.click();
  const onZoneKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker();
    }
  };

  const handleTranslate = async () => {
    if (!file || loading) return;
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const prediction = await predict(mode, file);
      setResult(prediction);
      if (user) {
        addHistory(user.id, {
          mode,
          sign: prediction.sign,
          englishSign: prediction.englishSign,
          category: prediction.category,
          confidence: prediction.confidence,
        }).catch((err) => {
          console.warn("Could not save to history:", err);
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-4 py-12">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-2 text-3xl font-bold text-primary">Translate</h1>
        <p className="mb-8 text-gray-500">
          Choose what you are signing, upload a file, and get an instant translation.
        </p>

        {/* Mode switch */}
        <div
          role="tablist"
          aria-label="Translation type"
          className="mb-10 inline-flex rounded-2xl border border-gray-200 bg-white p-1 shadow-sm"
        >
          {(Object.keys(MODES) as TranslateMode[]).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => changeMode(m)}
              disabled={loading}
              className={`rounded-xl px-5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed ${
                mode === m ? "bg-primary text-white" : "text-primary hover:bg-primary-50"
              }`}
            >
              {MODES[m].label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          {/* Left: upload or camera */}
          <div className="flex flex-col gap-6">
            {/* Input method selector: Upload vs Camera */}
            <div className="flex items-center gap-1.5 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-xs">
              <button
                type="button"
                onClick={() => {
                  setInputSource("upload");
                  setFile(null);
                  setError(null);
                }}
                disabled={loading}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
                  inputSource === "upload"
                    ? "bg-primary text-white shadow-xs"
                    : "text-gray-600 hover:text-primary hover:bg-gray-50"
                }`}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                Upload {mode === "video" ? "Video" : "Photo"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputSource("camera");
                  setFile(null);
                  setError(null);
                }}
                disabled={loading}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
                  inputSource === "camera"
                    ? "bg-primary text-white shadow-xs"
                    : "text-gray-600 hover:text-primary hover:bg-gray-50"
                }`}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Use Camera
              </button>
            </div>

            {inputSource === "camera" ? (
              <div className="flex flex-col gap-4">
                <CameraCapture
                  mode={mode}
                  onCaptured={(f) => setFile(f)}
                  onRetake={() => {
                    setFile(null);
                    setResult(null);
                  }}
                  isCaptured={Boolean(file)}
                />

                {previewUrl && mode === "video" && (
                  <div className="flex flex-col gap-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                      Recorded Video Preview:
                    </p>
                    <video
                      src={previewUrl}
                      controls
                      className="max-h-70 w-full rounded-2xl border border-gray-100 shadow-sm"
                    />
                  </div>
                )}
                {previewUrl && mode === "letter" && (
                  <div className="flex flex-col gap-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                      Captured Photo Preview:
                    </p>
                    <img
                      src={previewUrl}
                      alt="Captured sign"
                      className="max-h-70 w-full rounded-2xl border border-gray-100 bg-gray-50 object-contain shadow-sm"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <input
                  ref={inputRef}
                  type="file"
                  accept={config.accept}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                    e.target.value = "";
                  }}
                />

                {file ? (
                  <>
                    <div className="flex justify-center py-2">
                      <button
                        type="button"
                        onClick={openPicker}
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-xs transition hover:bg-gray-50"
                      >
                        <svg className="h-4 w-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        {mode === "video" ? "Upload a New Video" : "Upload a New Photo"}
                      </button>
                    </div>

                    {previewUrl && mode === "video" && (
                      <div className="flex flex-col gap-2">
                        <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                          Uploaded Video Preview:
                        </p>
                        <video
                          src={previewUrl}
                          controls
                          className="max-h-70 w-full rounded-2xl border border-gray-100 shadow-sm"
                        />
                      </div>
                    )}
                    {previewUrl && mode === "letter" && (
                      <div className="flex flex-col gap-2">
                        <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                          Uploaded Photo Preview:
                        </p>
                        <img
                          src={previewUrl}
                          alt="Uploaded sign"
                          className="max-h-70 w-full rounded-2xl border border-gray-100 bg-gray-50 object-contain shadow-sm"
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`Upload a ${mode === "video" ? "video" : "photo"}`}
                    className={`upload-zone flex min-h-[220px] flex-col items-center justify-center rounded-2xl bg-primary-50 p-10 text-center ${dragOver ? "drag-over" : ""}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={openPicker}
                    onKeyDown={onZoneKey}
                  >
                    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="mb-4 opacity-60" aria-hidden="true">
                      <rect x="6" y="10" width="36" height="28" rx="5" stroke="#0038A8" strokeWidth="2.5" />
                      <path d="M18 18 L18 30 L32 24 Z" fill="#0038A8" opacity="0.6" />
                      <path d="M24 6 L24 14 M20 10 L24 6 L28 10" stroke="#0038A8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <p className="mb-1 text-base font-semibold text-primary">{config.dropText}</p>
                    <p className="text-sm text-gray-400">
                      or click to browse · {config.formats} · up to {config.maxMb} MB
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-base font-bold text-primary">Tips for Best Results</h3>
              <ul className="space-y-2">
                {config.tips.map((tip) => (
                  <li key={tip} className="flex items-start gap-2 text-sm text-gray-600">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={handleTranslate}
              disabled={!file || loading}
              className="w-full rounded-2xl bg-primary py-4 text-lg font-bold text-white transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:bg-gray-400"
            >
              {loading ? "Translating…" : "Translate"}
            </button>
          </div>

          {/* Right: result */}
          <div className="flex flex-col gap-6" aria-live="polite">
            {error && (
              <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-danger">
                <span aria-hidden="true">⚠</span> {error}
              </div>
            )}

            {loading && (
              <div className="flex min-h-64 flex-col items-center justify-center gap-5 rounded-2xl border border-gray-100 bg-white p-10 shadow-sm">
                <Spinner />
                <p className="text-base font-semibold text-primary">Analyzing sign…</p>
                <p className="text-center text-sm text-gray-400">{config.loadingText}</p>
              </div>
            )}

            {result && !loading && (
              <div className="flex flex-col gap-6 rounded-2xl border border-gray-100 bg-white p-8 shadow-md">
                {result.isDemo && (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                    Demo result: the AI model isn't connected yet, so this is placeholder output.
                  </p>
                )}

                {/* Header: Interpretation Title & Category */}
                <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-5">
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Sign Language Interpretation
                    </p>
                    <h2 className="text-4xl font-extrabold tracking-tight text-primary">
                      {result.sign}
                    </h2>
                    {result.englishSign && (
                      <p className="mt-1 text-base font-medium text-gray-500 italic">
                        ({result.englishSign})
                      </p>
                    )}
                  </div>
                  <span className="mt-1 whitespace-nowrap rounded-full border border-primary-100 bg-primary-50 px-3.5 py-1.5 text-xs font-bold text-primary">
                    {result.category}
                  </span>
                </div>

                {/* Cultural & Linguistic Meaning Card */}
                <div className="rounded-2xl border border-primary-100 bg-primary-50/70 p-5 shadow-sm">
                  <div className="mb-2.5 flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                      i
                    </span>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                      Kahulugan
                    </h4>
                  </div>
                  <p className="text-sm leading-relaxed text-gray-700">
                    {result.meaning || result.explanation}
                  </p>
                </div>
              </div>
            )}

            {!result && !loading && !error && (
              <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none" opacity="0.3" aria-hidden="true">
                  <circle cx="24" cy="24" r="18" stroke="#0038A8" strokeWidth="2.5" />
                  <path d="M18 20 Q20 16 24 16 Q28 16 30 20 Q32 24 28 26 L24 28" stroke="#0038A8" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                  <circle cx="24" cy="33" r="2" fill="#0038A8" />
                </svg>
                <p className="text-sm text-gray-400">
                  Upload {mode === "video" ? "a video" : "a photo"} and click Translate to see results here
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
