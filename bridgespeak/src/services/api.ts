import type { Alternative, PredictionResult, TranslateMode } from "@/types";

/**
 * Client for the BridgeSpeak Flask API.
 *
 *   POST {VITE_API_URL}/predict-video   multipart field "file" -> FSL-105 sign (GRU)
 *   POST {VITE_API_URL}/predict-letter  multipart field "file" -> FSL letter   (SVM)
 *
 * Expected JSON response (confidence values are probabilities from 0 to 1):
 *   {
 *     "sign": "Kamusta",
 *     "category": "Greetings",                    // optional
 *     "confidence": 0.94,
 *     "alternatives": [{ "sign": "Hello", "confidence": 0.04 }],   // optional (top-k)
 *     "explanation": "Short plain-language note"  // optional
 *   }
 * On errors, return a non-2xx status with { "error": "message" }.
 *
 * When VITE_API_URL is empty, placeholder results are returned so the UI can be
 * developed before the models are ready.
 */
const API_URL = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, "") || "";

export const isApiConfigured = API_URL !== "";

const ENDPOINTS: Record<TranslateMode, string> = {
  video: "/predict-video",
  letter: "/predict-letter",
};

interface ApiResponse {
  sign: string;
  english?: string;
  englishSign?: string;
  category?: string;
  confidence?: number;
  alternatives?: { sign: string; english?: string; confidence: number }[];
  meaning?: string;
  explanation?: string;
}

export async function predict(mode: TranslateMode, file: File): Promise<PredictionResult> {
  if (!isApiConfigured) return demoPredict(mode);

  const body = new FormData();
  body.append("file", file);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${ENDPOINTS[mode]}`, { method: "POST", body });
  } catch {
    throw new Error(
      "Could not reach the BridgeSpeak server. If the server was sleeping, please wait a few seconds and try again (free cloud instances take ~50s to wake up on the first request)."
    );
  }

  if (!response.ok) {
    let message = `The server returned an error (${response.status}).`;
    try {
      const data = (await response.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      /* keep the default message */
    }
    throw new Error(message);
  }

  return normalise(mode, (await response.json()) as ApiResponse);
}

const toPercent = (p: number) => Math.round(Math.min(Math.max(p, 0), 1) * 100);

function normalise(mode: TranslateMode, data: ApiResponse): PredictionResult {
  const confidence = data.confidence !== undefined ? toPercent(data.confidence) : 95;
  const category = data.category ?? (mode === "letter" ? "Pagbabaybay · Alphabet" : "FSL sign");
  const alternatives: Alternative[] = (data.alternatives ?? []).map((a) => ({
    sign: a.sign,
    english: a.english,
    confidence: toPercent(a.confidence),
  }));
  const meaning = data.meaning ?? data.explanation ?? "";
  return {
    sign: data.sign,
    englishSign: data.english || data.englishSign,
    category,
    confidence,
    alternatives,
    meaning,
    explanation: meaning || (data.english ? `Ang ibig sabihin ng senyas na ito ay "${data.english}".` : ""),
  };
}

/* ---------- Demo mode (no API configured) ---------- */

const DEMO_VIDEO: PredictionResult[] = [
  {
    sign: "Magandang Umaga",
    englishSign: "Good Morning",
    category: "Pagbati · Greeting",
    confidence: 94,
    alternatives: [],
    meaning: "Magalang na pagbati na ginagamit sa umaga hanggang tanghali bilang pagpapakita ng kabutihang-loob at respeto.",
    explanation: "Magalang na pagbati na ginagamit sa umaga hanggang tanghali bilang pagpapakita ng kabutihang-loob at respeto.",
  },
  {
    sign: "Salamat",
    englishSign: "Thank You",
    category: "Pagbati · Greeting",
    confidence: 87,
    alternatives: [],
    meaning: "Pagpapahayag ng taos-pusong pasasalamat para sa tulong, pabor, o kabaitan.",
    explanation: "Pagpapahayag ng taos-pusong pasasalamat para sa tulong, pabor, o kabaitan.",
  },
  {
    sign: "Kamusta ka?",
    englishSign: "How Are You",
    category: "Pagbati · Greeting",
    confidence: 91,
    alternatives: [],
    meaning: "Pag-alam sa kalagayan, kalusugan, o nararamdaman ng kausap sa Filipino Sign Language.",
    explanation: "Pag-alam sa kalagayan, kalusugan, o nararamdaman ng kausap sa Filipino Sign Language.",
  },
];

const DEMO_LETTER: PredictionResult[] = [
  {
    sign: "Titik A",
    englishSign: "Letter A",
    category: "Pagbabaybay · Alphabet",
    confidence: 96,
    alternatives: [],
    meaning: "Nakatikom ang apat na daliri habang ang hinlalaki ay nakalapat nang patayo sa gilid ng hintuturo.",
    explanation: "Nakatikom ang apat na daliri habang ang hinlalaki ay nakalapat nang patayo sa gilid ng hintuturo.",
  },
  {
    sign: "Titik B",
    englishSign: "Letter B",
    category: "Pagbabaybay · Alphabet",
    confidence: 91,
    alternatives: [],
    meaning: "Nakaunat paitaas ang apat na daliri nang magkakadikit habang ang hinlalaki ay nakatiklop sa palad.",
    explanation: "Nakaunat paitaas ang apat na daliri nang magkakadikit habang ang hinlalaki ay nakatiklop sa palad.",
  },
];

async function demoPredict(mode: TranslateMode): Promise<PredictionResult> {
  await new Promise((resolve) => setTimeout(resolve, 1800));
  const pool = mode === "video" ? DEMO_VIDEO : DEMO_LETTER;
  return { ...pool[Math.floor(Math.random() * pool.length)], isDemo: true };
}
