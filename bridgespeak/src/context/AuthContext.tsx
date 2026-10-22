import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import * as authService from "@/services/auth";
import type { Credentials, SignUpData, User } from "@/types";

interface AuthContextValue {
  user: User | null;
  /** false until the stored session has been checked */
  ready: boolean;
  logIn: (credentials: Credentials) => Promise<void>;
  signUp: (data: SignUpData) => Promise<void>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    authService
      .getSession()
      .then((u) => {
        if (mounted) setUser(u);
      })
      .finally(() => {
        if (mounted) setReady(true);
      });

    if (isSupabaseConfigured && supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        if (!session?.user) {
          setUser(null);
        } else {
          const username =
            session.user.user_metadata?.username ||
            session.user.user_metadata?.name ||
            session.user.email?.split("@")[0] ||
            "User";
          setUser({
            id: session.user.id,
            email: session.user.email ?? "",
            name:
              session.user.user_metadata?.name ||
              session.user.user_metadata?.full_name ||
              username,
            username,
          });
        }
      });

      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    }

    return () => {
      mounted = false;
    };
  }, []);

  const value: AuthContextValue = {
    user,
    ready,
    logIn: async (credentials) => setUser(await authService.logIn(credentials)),
    signUp: async (data) => setUser(await authService.signUp(data)),
    logOut: async () => {
      await authService.logOut();
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
