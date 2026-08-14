"use client";

import { useState } from "react";
import { LogIn, LogOut, UserRound, X } from "lucide-react";
import { useAuth } from "@/lib/auth";

export function AuthButton({ onUserChanged }: { onUserChanged?: () => void }) {
  const { user, loading, signIn, signUp, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res =
      mode === "signin" ? await signIn(email, password) : await signUp(email, password);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setOpen(false);
    setEmail("");
    setPassword("");
    onUserChanged?.();
  }

  if (loading) {
    return (
      <div className="h-9 w-9 rounded-full bg-zinc-800 animate-pulse" aria-hidden />
    );
  }

  if (user) {
    return (
      <div className="flex items-center gap-2">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)] text-sm font-semibold text-zinc-300"
          title={user.email}
        >
          {(user.name ?? user.email ?? "u").slice(0, 1).toUpperCase()}
        </span>
        <button
          onClick={async () => {
            await signOut();
            onUserChanged?.();
          }}
          className="rounded-full border border-[var(--border-subtle)] p-2 text-zinc-400 transition-colors hover:text-zinc-100"
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-opacity hover:opacity-90"
      >
        <LogIn className="h-3.5 w-3.5" />
        Sign in
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                {mode === "signin" ? "Sign in" : "Create account"}
              </h3>
              <button
                onClick={() => setOpen(false)}
                className="rounded-full p-1 text-zinc-500 hover:text-zinc-200"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-500">
              <UserRound className="h-3 w-3" />
              {hasDemoMode() ? "Demo mode — no password checks. Bookmarks save locally." : "Bookmarks sync to your account."}
            </p>

            <form onSubmit={submit} className="mt-4 space-y-3">
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--background)] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (6+ chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--background)] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
              />

              {error && <p className="text-xs text-red-400">{error}</p>}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-zinc-100 py-2 text-sm font-semibold text-zinc-900 transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
              </button>
            </form>

            <button
              onClick={() => setMode((m) => (m === "signin" ? "signup" : "signin"))}
              className="mt-3 w-full text-center text-xs text-zinc-400 hover:text-zinc-200"
            >
              {mode === "signin"
                ? "No account? Create one"
                : "Already have an account? Sign in"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function hasDemoMode(): boolean {
  return !process.env.NEXT_PUBLIC_SUPABASE_URL;
}