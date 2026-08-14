"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase, hasSupabase } from "./supabase";

export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  signIn: async () => ({ error: "not ready" }),
  signUp: async () => ({ error: "not ready" }),
  signOut: async () => {},
});

const DEMO_USER_KEY = "stackfeed_demo_user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hasSupabase()) {
      // Demo mode: restore a local session so bookmarks work without backend auth.
      try {
        const raw = localStorage.getItem(DEMO_USER_KEY);
        if (raw) {
          // Restoring a session is a side-effect subscription read.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setUser(JSON.parse(raw) as AuthUser);
        }
      } catch {}
      setLoading(false);
      return;
    }

    supabase!.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setUser({
          id: data.session.user.id,
          email: data.session.user.email,
        });
      }
      setLoading(false);
    });

    const { data: sub } = supabase!.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email });
      } else {
        setUser(null);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!hasSupabase()) {
      const id = `demo-${email.replace(/[^a-z0-9]/gi, "") || "user"}`;
      const u = { id, email, name: email.split("@")[0] };
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(u));
      setUser(u);
      return {};
    }
    const { error } = await supabase!.auth.signInWithPassword({ email, password });
    return error ? { error: error.message } : {};
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!hasSupabase()) {
      // Demo mode: treat sign-up like sign-in.
      return signIn(email, password);
    }
    const { error } = await supabase!.auth.signUp({ email, password });
    if (error) return { error: error.message };
    return {};
  }, [signIn]);

  const signOut = useCallback(async () => {
    if (!hasSupabase()) {
      localStorage.removeItem(DEMO_USER_KEY);
      setUser(null);
      return;
    }
    await supabase!.auth.signOut();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}