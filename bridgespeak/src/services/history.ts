import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { HistoryEntry, TranslateMode } from "@/types";

const keyFor = (userId: string) => `bridgespeak.history.${userId}`;

// Purge any legacy unauthenticated or guest history keys
try {
  localStorage.removeItem("bridgespeak.history.guest");
  localStorage.removeItem("bridgespeak.history");
  localStorage.removeItem("bridgespeak.history.undefined");
  localStorage.removeItem("bridgespeak.history.null");
} catch {
  /* storage unavailable */
}

function readAll(userId: string): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(keyFor(userId));
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function saveLocal(
  userId: string,
  entry: Omit<HistoryEntry, "id" | "createdAt">,
): HistoryEntry {
  const saved: HistoryEntry = {
    ...entry,
    id: typeof crypto.randomUUID === "function" ? crypto.randomUUID() : String(Date.now()),
    createdAt: new Date().toISOString(),
  };
  try {
    const current = readAll(userId);
    localStorage.setItem(keyFor(userId), JSON.stringify([saved, ...current]));
  } catch {
    /* storage unavailable */
  }
  return saved;
}

/** Newest first. Returns empty array for unauthenticated / guest users. */
export async function listHistory(userId: string): Promise<HistoryEntry[]> {
  if (!userId || userId === "guest") return [];

  const localItems = readAll(userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("translations")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        return data.map((row) => ({
          id: String(row.id),
          createdAt: row.created_at,
          mode: row.mode as TranslateMode,
          sign: row.sign,
          englishSign: row.english_sign,
          category: row.category,
          confidence: row.confidence ?? 0,
        }));
      }
    } catch (err) {
      console.warn("Supabase listHistory query failed, using local storage:", err);
    }
  }

  return localItems;
}

/** Only records history for logged-in users. */
export async function addHistory(
  userId: string,
  entry: Omit<HistoryEntry, "id" | "createdAt">,
): Promise<HistoryEntry | null> {
  if (!userId || userId === "guest") return null;

  const localSaved = saveLocal(userId, entry);

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from("translations")
        .insert({
          user_id: userId,
          mode: entry.mode,
          sign: entry.sign,
          english_sign: entry.englishSign || null,
          category: entry.category,
          confidence: entry.confidence ?? 0,
        });
    } catch (err) {
      console.warn("Could not save to Supabase translations table:", err);
    }
  }

  return localSaved;
}
