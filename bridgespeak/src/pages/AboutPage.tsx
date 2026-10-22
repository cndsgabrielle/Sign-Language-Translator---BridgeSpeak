import { CATEGORY_COLORS, DATASETS, LETTERS, METRICS, SIGNS_BY_CATEGORY } from "@/data/signs";

const fmt = (n: number) => n.toLocaleString("en-US");

const METRIC_LABELS = [
  ["accuracy", "Accuracy"],
  ["precision", "Precision"],
  ["recall", "Recall"],
  ["f1", "F1 Score"],
] as const;

const BENEFICIARIES = [
  { group: "Deaf & Hard-of-Hearing Individuals", desc: "Gain a bridge for everyday digital communication" },
  { group: "Families & Caregivers", desc: "Understand loved ones who use FSL without formal training" },
  { group: "Teachers & Educators", desc: "Use as a classroom aid when working with Deaf students" },
  { group: "Service Providers", desc: "Healthcare workers, government offices, and businesses serving Deaf clients" },
];

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="text-center">
      <p className="font-display text-3xl font-bold text-primary">{value}</p>
      <p className="mt-1 text-sm text-gray-500">{label}</p>
    </div>
  );
}

const card = "rounded-2xl border border-gray-100 bg-white shadow-sm";

export default function AboutPage() {
  const { video, letter } = DATASETS;

  return (
    <div className="px-4 py-12">
      <div className="mx-auto max-w-5xl space-y-16">
        {/* Purpose */}
        <section>
          <h1 className="mb-5 text-4xl font-bold text-primary">About BridgeSpeak</h1>
          <p className="max-w-3xl text-lg leading-relaxed text-gray-600">
            BridgeSpeak is an AI-powered web application that interprets Filipino Sign Language (FSL)
            from short video clips and fingerspelled letter photos, and translates them into readable
            text. It aims to reduce communication barriers between the Deaf and hard-of-hearing
            community and the broader hearing public in the Philippines.
          </p>
        </section>

        {/* Dataset & model */}
        <section>
          <h2 className="mb-3 text-2xl font-bold text-primary">Dataset & Model</h2>
          <p className="mb-8 max-w-3xl text-sm leading-relaxed text-gray-600">
            BridgeSpeak recognizes both dynamic signs from video and static fingerspelled letters from
            pictures, matched to the appropriate dataset and model.
          </p>

          <div className={`${card} mb-6 p-8`}>
            <span className="mb-5 inline-block rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary">
              Dynamic Signs · Video
            </span>
            <div className="mb-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
              <Stat value={video.name} label="Dataset" />
              <Stat value={String(video.signs)} label="Total Signs" />
              <Stat value={fmt(video.clips)} label="Video Clips" />
            </div>
            <p className="text-sm leading-relaxed text-gray-600">
              {video.name} ({video.source}) contains {fmt(video.clips)} four-second video clips covering{" "}
              {video.signs} common FSL words and phrases, grouped into categories such as greetings,
              survival phrases, numbers, and calendar terms, and pre-split into training and testing
              sets. MediaPipe extracts hand, body, and face keypoints across frames, normalized to the
              signer's shoulders, and a Gated Recurrent Unit (GRU) network classifies the keypoint
              sequence.
            </p>
          </div>

          <div className={`${card} mb-8 p-8`}>
            <span className="mb-5 inline-block rounded-full bg-[#FFF9E5] px-3 py-1 text-xs font-bold text-[#92600a]">
              Static Letters · Picture
            </span>
            <h3 className="mb-5 text-lg font-bold text-primary">FSL Alphabet Dataset</h3>
            <div className="mb-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
              <Stat value={String(letter.letters)} label="Supported Letters" />
              <Stat value={fmt(letter.images)} label="Total Images" />
              <Stat value={String(letter.imagesPerLetter)} label="Images per Letter" />
            </div>
            <p className="text-sm leading-relaxed text-gray-600">
              The FSL Dataset by Porton (2023, {letter.source}) contains hand images for each letter of the
              Filipino Sign Language manual alphabet. J and Z are excluded since both require motion.
              MediaPipe Hands extracts 21 hand landmarks from each image, and a lightweight Support
              Vector Machine (SVM) classifies the fingerspelled letter.
            </p>
          </div>

          <h3 className="mb-5 text-lg font-bold text-ink">Supported Signs by Category</h3>
          <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Object.entries(SIGNS_BY_CATEGORY).map(([category, signs]) => (
              <div key={category} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                <h4 className="mb-3 text-sm font-bold text-primary">{category}</h4>
                <div className="flex flex-wrap gap-1.5">
                  {signs.map((s) => (
                    <span
                      key={s}
                      style={{ backgroundColor: CATEGORY_COLORS[category] ?? "#F5F5F5" }}
                      className="rounded-full px-2.5 py-1 text-xs font-medium text-ink"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <h3 className="mb-5 text-lg font-bold text-ink">Supported Letters</h3>
          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap gap-1.5">
              {LETTERS.map((l) => (
                <span key={l} className="rounded-full bg-[#FFF9E5] px-2.5 py-1 text-xs font-medium text-ink">
                  {l}
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs text-gray-400">
              J and Z are excluded — both require hand motion and are not representable as static images.
            </p>
          </div>
        </section>

        {/* Pipeline */}
        <section>
          <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-primary">System Pipeline & Architecture</h2>
              <p className="mt-1 text-sm text-gray-500">
                End-to-end processing pipeline from sensory capture to Filipino sign interpretation.
              </p>
            </div>
            <span className="self-start rounded-full border border-primary/15 bg-primary-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary sm:self-auto">
              Dual-Model Pipeline
            </span>
          </div>

          <div className="space-y-6">
            {/* Pipeline 1: Dynamic Sign Video */}
            <div className={`${card} p-6 sm:p-8`}>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-black text-white">
                    01
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-gray-900">
                      Sign Video Pipeline
                    </h3>
                    <p className="text-xs text-gray-500">Continuous Motion Recognition · FSL-105</p>
                  </div>
                </div>
                <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-primary">
                  MediaPipe Holistic + GRU Network
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* Step 1 */}
                <div className="flex flex-col rounded-xl border border-gray-100 bg-slate-50/60 p-4 transition hover:bg-white hover:shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Phase 1
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-100 bg-white text-primary shadow-xs">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </div>
                  </div>
                  <h4 className="font-display text-sm font-bold text-gray-800">Video Capture</h4>
                  <p className="mt-0.5 text-xs font-semibold text-primary">MP4 / WebM (4–8s)</p>
                  <p className="mt-2 text-xs leading-relaxed text-gray-500">
                    Captures continuous sign execution sampled at 40 standardized sequence frames.
                  </p>
                </div>

                {/* Step 2 */}
                <div className="flex flex-col rounded-xl border border-gray-100 bg-slate-50/60 p-4 transition hover:bg-white hover:shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Phase 2
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-100 bg-white text-primary shadow-xs">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M11 4a2 2 0 114 0 2 2 0 01-4 0zM4 18a2 2 0 114 0 2 2 0 01-4 0zM18 18a2 2 0 114 0 2 2 0 01-4 0zM7 16l4.5-8.5m1 0L17 16m-9 1h8" />
                      </svg>
                    </div>
                  </div>
                  <h4 className="font-display text-sm font-bold text-gray-800">Holistic Extraction</h4>
                  <p className="mt-0.5 text-xs font-semibold text-primary">258 Coordinate Features</p>
                  <p className="mt-2 text-xs leading-relaxed text-gray-500">
                    Extracts hand, pose, and face landmarks normalized to shoulder span per frame.
                  </p>
                </div>

                {/* Step 3 */}
                <div className="flex flex-col rounded-xl border border-gray-100 bg-slate-50/60 p-4 transition hover:bg-white hover:shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Phase 3
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-100 bg-white text-primary shadow-xs">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <rect x="4" y="4" width="16" height="16" rx="2" strokeWidth={1.8} />
                        <rect x="9" y="9" width="6" height="6" strokeWidth={1.8} />
                        <path strokeLinecap="round" strokeWidth={1.8} d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
                      </svg>
                    </div>
                  </div>
                  <h4 className="font-display text-sm font-bold text-gray-800">GRU Neural Network</h4>
                  <p className="mt-0.5 text-xs font-semibold text-primary">Sequential Classification</p>
                  <p className="mt-2 text-xs leading-relaxed text-gray-500">
                    Recurrent neural layers process temporal dependencies across 105 distinct signs.
                  </p>
                </div>

                {/* Step 4 */}
                <div className="flex flex-col rounded-xl border border-gray-100 bg-slate-50/60 p-4 transition hover:bg-white hover:shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Phase 4
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-100 bg-white text-emerald-600 shadow-xs">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <h4 className="font-display text-sm font-bold text-gray-800">Sign Interpretation</h4>
                  <p className="mt-0.5 text-xs font-semibold text-emerald-700">Filipino Gloss + Context</p>
                  <p className="mt-2 text-xs leading-relaxed text-gray-500">
                    Outputs primary Filipino sign label, English gloss, and cultural definition.
                  </p>
                </div>
              </div>
            </div>

            {/* Pipeline 2: Static Letter Photo */}
            <div className={`${card} p-6 sm:p-8`}>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gold text-xs font-black text-primary">
                    02
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-gray-900">
                      Fingerspelled Letter Pipeline
                    </h3>
                    <p className="text-xs text-gray-500">Static Alphabet Classification · FSL Dataset</p>
                  </div>
                </div>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                  MediaPipe Hands + SVM Classifier
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* Step 1 */}
                <div className="flex flex-col rounded-xl border border-gray-100 bg-slate-50/60 p-4 transition hover:bg-white hover:shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Phase 1
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-100 bg-white text-primary shadow-xs">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  </div>
                  <h4 className="font-display text-sm font-bold text-gray-800">Photo Input</h4>
                  <p className="mt-0.5 text-xs font-semibold text-primary">RGB Image Frame</p>
                  <p className="mt-2 text-xs leading-relaxed text-gray-500">
                    Accepts fingerspelled letter image from webcam countdown snapshot or file upload.
                  </p>
                </div>

                {/* Step 2 */}
                <div className="flex flex-col rounded-xl border border-gray-100 bg-slate-50/60 p-4 transition hover:bg-white hover:shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Phase 2
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-100 bg-white text-primary shadow-xs">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11" />
                      </svg>
                    </div>
                  </div>
                  <h4 className="font-display text-sm font-bold text-gray-800">Hand Landmarks</h4>
                  <p className="mt-0.5 text-xs font-semibold text-primary">21 3D Coordinates (63D)</p>
                  <p className="mt-2 text-xs leading-relaxed text-gray-500">
                    Locates 21 skeletal joints, normalized relative to wrist origin and scale-standardized.
                  </p>
                </div>

                {/* Step 3 */}
                <div className="flex flex-col rounded-xl border border-gray-100 bg-slate-50/60 p-4 transition hover:bg-white hover:shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Phase 3
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-100 bg-white text-primary shadow-xs">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                      </svg>
                    </div>
                  </div>
                  <h4 className="font-display text-sm font-bold text-gray-800">SVM Classifier</h4>
                  <p className="mt-0.5 text-xs font-semibold text-primary">RBF Kernel Decision</p>
                  <p className="mt-2 text-xs leading-relaxed text-gray-500">
                    Support Vector Machine classifies landmark geometry across 24 alphabet classes.
                  </p>
                </div>

                {/* Step 4 */}
                <div className="flex flex-col rounded-xl border border-gray-100 bg-slate-50/60 p-4 transition hover:bg-white hover:shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Phase 4
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-100 bg-white text-emerald-600 shadow-xs">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <h4 className="font-display text-sm font-bold text-gray-800">Letter Result</h4>
                  <p className="mt-0.5 text-xs font-semibold text-emerald-700">Filipino & English Gloss</p>
                  <p className="mt-2 text-xs leading-relaxed text-gray-500">
                    Renders instant letter prediction (e.g., Titik C) with handshape guidance instructions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Metrics */}
        <section>
          <h2 className="mb-5 text-2xl font-bold text-primary">Accuracy & Evaluation</h2>
          <div className={`${card} space-y-8 p-8`}>
            {(
              [
                ["video", "Sign Video · GRU on FSL-105"],
                ["letter", "Fingerspelled Letter · SVM on FSL Dataset"],
              ] as const
            ).map(([key, title]) => (
              <div key={key}>
                <p className="mb-4 text-center text-xs font-bold uppercase tracking-wide text-gray-400">
                  {title}
                </p>
                <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
                  {METRIC_LABELS.map(([metric, label]) => (
                    <div key={metric} className="text-center">
                      <p
                        className={`font-display text-2xl font-bold ${METRICS[key][metric] ? "text-primary" : "text-gray-400"}`}
                      >
                        {METRICS[key][metric] ?? "—"}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <p className="text-center text-sm italic text-gray-400">
              Evaluation metrics will be published upon model finalization.
            </p>
          </div>
        </section>

        {/* Program relevance */}
        <section>
          <h2 className="mb-5 text-2xl font-bold text-primary">Program Relevance</h2>
          <div className={`${card} space-y-6 p-8`}>
            <p className="leading-relaxed text-gray-600">
              BridgeSpeak is a Computer Engineering capstone project that integrates three core
              disciplines: <strong>computer vision</strong> (MediaPipe keypoint extraction),{" "}
              <strong>machine learning</strong> (GRU and SVM classification), and{" "}
              <strong>web development</strong> (React + Vite front-end with a Python/Flask back-end API).
            </p>
            <div>
              <h3 className="mb-4 text-base font-bold text-ink">Who Benefits</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {BENEFICIARIES.map((b) => (
                  <div key={b.group} className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold" />
                    <div>
                      <p className="font-display text-sm font-semibold text-gray-800">{b.group}</p>
                      <p className="text-sm text-gray-500">{b.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
