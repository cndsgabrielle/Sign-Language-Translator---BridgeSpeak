/** "video" = a signed word/phrase (GRU model), "letter" = a fingerspelled letter photo (SVM model). */
export type TranslateMode = "video" | "letter";

export interface User {
  id: string;
  name: string;
  username?: string;
  email: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface SignUpData extends Credentials {
  name: string;
  username: string;
}

export interface Alternative {
  sign: string;
  english?: string;
  /** 0-100 */
  confidence: number;
}

export interface PredictionResult {
  sign: string;
  englishSign?: string;
  category: string;
  /** 0-100 */
  confidence: number;
  alternatives: Alternative[];
  meaning?: string;
  explanation: string;
  /** true when the result is placeholder data because the API is not connected. */
  isDemo?: boolean;
}

export interface HistoryEntry {
  id: string;
  /** ISO date string */
  createdAt: string;
  mode: TranslateMode;
  sign: string;
  englishSign?: string;
  category: string;
  /** 0-100 */
  confidence: number;
}
