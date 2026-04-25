"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";

interface UserMenuProps {
  user: User;
  onSignOut: () => Promise<void>;
}

function getInitial(user: User) {
  const source = user.email ?? user.id;
  return source.charAt(0).toUpperCase();
}

function getUsername(user: User) {
  const email = user.email;
  if (!email) {
    return "user";
  }

  return email.split("@")[0] ?? "user";
}

export function UserMenu({ user, onSignOut }: UserMenuProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const username = useMemo(() => getUsername(user), [user]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current) {
        return;
      }

      if (!containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleSignOut = async () => {
    setLoading(true);
    setError(null);

    try {
      await onSignOut();
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to log out.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={containerRef} className="relative z-[70]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-accent-secondary/18 bg-accent-secondary/12 text-xs font-bold text-accent-secondary transition-colors duration-200"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="User menu"
      >
        {getInitial(user)}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full z-[80] mt-2 w-56 rounded-2xl border border-border-strong p-3 shadow-[0_18px_42px_rgba(15,23,42,0.18)] ring-1 ring-black/5 backdrop-blur-sm transition-colors duration-200 dark:ring-white/8"
          style={{ backgroundColor: "var(--surface-primary)" }}
        >
          <p className="text-sm font-semibold text-text-primary">@{username}</p>
          <p className="mt-0.5 truncate text-xs text-text-secondary">{user.email}</p>

          {error && (
            <p className="mt-2 rounded-lg border border-[color:var(--status-danger-border)] bg-[color:var(--status-danger-bg)] px-2 py-1.5 text-xs text-[color:var(--status-danger-text)]">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            disabled={loading}
            className="mt-3 w-full rounded-full border border-border-strong bg-surface-secondary px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors duration-200 hover:bg-surface-hover hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Logging out..." : "Logout"}
          </button>
        </div>
      )}
    </div>
  );
}
