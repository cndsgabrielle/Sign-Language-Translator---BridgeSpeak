import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { DATASETS } from "@/data/signs";

const STEPS: { title: string; desc: string; icon: ReactNode }[] = [
  {
    title: "Upload a Video or Picture",
    desc: "Choose Sign Video or Fingerspelled Letter, then upload a short clip or a photo of the sign.",
    icon: (
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="4" y="8" width="32" height="24" rx="4" stroke="#0038A8" strokeWidth="2.5" fill="#EEF3FF" />
        <path d="M16 15 L16 25 L26 20 Z" fill="#0038A8" opacity="0.7" />
      </svg>
    ),
  },
  {
    title: "AI Reads the Signs",
    desc: "MediaPipe extracts keypoints, then a GRU model (videos) or an SVM (letters) identifies the sign.",
    icon: (
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <circle cx="20" cy="20" r="14" stroke="#0038A8" strokeWidth="2.5" fill="#EEF3FF" />
        <circle cx="20" cy="20" r="6" fill="#0038A8" opacity="0.5" />
        <path d="M14 14 L20 20 M26 14 L20 20 M20 20 L20 28" stroke="#0038A8" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Get the Text Result",
    desc: "See the translated sign in Filipino, English translation, and cultural meaning instantly.",
    icon: (
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="4" y="10" width="32" height="20" rx="4" stroke="#0038A8" strokeWidth="2.5" fill="#EEF3FF" />
        <line x1="10" y1="17" x2="22" y2="17" stroke="#0038A8" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="22" x2="18" y2="22" stroke="#0038A8" strokeWidth="2" strokeLinecap="round" />
        <circle cx="29" cy="22" r="5" fill="#FCD116" />
        <path d="M27 22 L28.5 23.5 L31 21" stroke="#0038A8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

const STATS = [
  {
    value: String(DATASETS.video.signs),
    title: "FSL Signs Recognized",
    desc: "Greetings, survival phrases, numbers, calendar terms",
  },
  {
    value: String(DATASETS.letter.letters),
    title: "Fingerspelled Letters",
    desc: "The static letters of the FSL manual alphabet",
  },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-linear-to-br from-primary to-primary-light px-4 py-24">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 flex justify-center">
            <span className="rounded-full bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
              Filipino Sign Language AI
            </span>
          </div>
          <h1 className="mb-6 text-5xl font-bold leading-[1.1] text-white sm:text-6xl">BridgeSpeak</h1>
          <p className="mx-auto mb-10 max-w-2xl text-xl leading-relaxed text-blue-100 sm:text-2xl">
            Instantly translate Filipino Sign Language into text to help break barriers between the
            Deaf community and the hearing world.
          </p>
          <Link
            to="/translate"
            className="inline-block rounded-2xl bg-gold px-10 py-4 text-lg font-bold text-primary shadow-lg transition-all hover:scale-105 hover:opacity-90 active:scale-95"
          >
            Try It Now
          </Link>
          <p className="mt-5 text-sm text-blue-200">
            Recognizes {DATASETS.video.signs} FSL signs · {DATASETS.letter.letters} fingerspelled letters
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-surface px-4 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-4 text-center text-3xl font-bold text-primary">How It Works</h2>
          <p className="mb-14 text-center text-base text-gray-500">Three steps from video to meaning</p>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <div
                key={step.title}
                className="flex flex-col items-center rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50">
                  {step.icon}
                </div>
                <div className="mb-3 rounded-full bg-gold px-2 py-0.5 font-display text-xs font-bold text-primary">
                  Step {i + 1}
                </div>
                <h3 className="mb-2 text-lg font-bold text-primary">{step.title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{step.desc}</p>
              </div>
            ))}
          </div>

          <div className="mx-auto mt-14 grid max-w-md grid-cols-1 gap-5 sm:max-w-3xl sm:grid-cols-2">
            {STATS.map((s) => (
              <div
                key={s.title}
                className="flex items-center gap-4 rounded-2xl border-2 border-gold bg-white px-6 py-5 shadow-sm transition-all hover:shadow-md"
              >
                <span className="w-16 shrink-0 font-display text-4xl font-bold text-primary">
                  {s.value}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-semibold text-ink">{s.title}</p>
                  <p className="text-sm leading-snug text-gray-500">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
