import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import type { Credentials, SignUpData, User } from "@/types";

const SESSION_KEY = "bridgespeak.session";
const NAMES_KEY = "bridgespeak.names";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

function nameFromEmail(email: string) {
  return email
    .split("@")[0]
    .replace(/[._]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function getSession(): Promise<User | null> {
  if (isSupabaseConfigured && supabase) {
    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();
      if (error || !session?.user) return null;

      const username =
        session.user.user_metadata?.username ||
        session.user.user_metadata?.name ||
        nameFromEmail(session.user.email ?? "user");

      return {
        id: session.user.id,
        email: session.user.email ?? "",
        name:
          session.user.user_metadata?.name ||
          session.user.user_metadata?.full_name ||
          username,
        username,
      };
    } catch (err) {
      console.warn("Supabase getSession failed, falling back to local storage:", err);
    }
  }
  return read<User>(SESSION_KEY);
}

export async function signUp(data: SignUpData): Promise<User> {
  const email = data.email.trim().toLowerCase();
  const name = data.name.trim();
  const username = data.username.trim().replace(/^@/, "");

  if (isSupabaseConfigured && supabase) {
    const { data: authData, error } = await supabase.auth.signUp({
      email,
      password: data.password,
      options: {
        data: { name, username },
      },
    });

    if (error) throw new Error(error.message);
    if (!authData.user) throw new Error("Could not create user account.");

    return {
      id: authData.user.id,
      email: authData.user.email ?? email,
      name: authData.user.user_metadata?.name ?? name,
      username: authData.user.user_metadata?.username ?? username,
    };
  }

  // Fallback local auth
  const user: User = { id: email, name, username, email };
  write(NAMES_KEY, { ...(read<Record<string, string>>(NAMES_KEY) ?? {}), [email]: user.name });
  write(SESSION_KEY, user);
  return user;
}

export async function logIn(credentials: Credentials): Promise<User> {
  const email = credentials.email.trim().toLowerCase();

  if (isSupabaseConfigured && supabase) {
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email,
      password: credentials.password,
    });

    if (error) throw new Error(error.message);
    if (!authData.user) throw new Error("Could not log into user account.");

    const username =
      authData.user.user_metadata?.username ||
      authData.user.user_metadata?.name ||
      nameFromEmail(email);

    return {
      id: authData.user.id,
      email: authData.user.email ?? email,
      name:
        authData.user.user_metadata?.name ||
        authData.user.user_metadata?.full_name ||
        username,
      username,
    };
  }

  // Fallback local auth
  const names = read<Record<string, string>>(NAMES_KEY) ?? {};
  const user: User = {
    id: email,
    name: names[email] ?? nameFromEmail(email),
    username: names[email] ?? nameFromEmail(email),
    email,
  };
  write(SESSION_KEY, user);
  return user;
}

export async function logOut(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn("Supabase signOut error:", err);
    }
  }
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export async function resendConfirmationEmail(email: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim().toLowerCase(),
    });
    if (error) throw new Error(error.message);
  }
}
