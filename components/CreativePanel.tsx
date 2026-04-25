"use client";

import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { LogIn, UserPlus } from "lucide-react";
import { CreateIdea } from "./CreateIdea";
import { UserMenu } from "./UserMenu";

interface CreativePanelProps {
  user: User | null;
  username: string | null;
  loading: boolean;
  onSignOut: () => Promise<void>;
  totalIdeas: number;
  userIdeaCount: number;
  userLikesReceived: number;
  disabledCreate?: boolean;
  onCreateIdea: (content: string, tags: string[]) => void;
}

export function CreativePanel({
  user,
  username,
  loading,
  onSignOut,
  totalIdeas,
  userIdeaCount,
  userLikesReceived,
  disabledCreate = false,
  onCreateIdea,
}: CreativePanelProps) {
  const displayName = username ?? user?.email?.split("@")[0] ?? "guest";

  return (
    <aside className="hidden lg:block lg:w-[300px] lg:pl-4">
      <div className="sticky top-4 space-y-3">
        <section className="glass-panel rounded-2xl p-3 transition-colors duration-200">
          {user ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[11px] text-text-secondary">Signed in</p>
                <p className="truncate text-sm font-semibold text-text-primary">@{displayName}</p>
              </div>
              <UserMenu user={user} onSignOut={onSignOut} />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-accent-primary/20 bg-accent-primary/14 px-2.5 py-1.5 text-xs font-medium text-accent-primary hover:bg-accent-primary/20 transition-colors duration-200"
              >
                <LogIn size={13} />
                {loading ? "..." : "Login"}
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border-strong bg-surface-secondary px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:bg-surface-hover transition-colors duration-200"
              >
                <UserPlus size={13} />
                Register
              </Link>
            </div>
          )}
        </section>

        <CreateIdea disabled={disabledCreate} onSubmit={onCreateIdea} variant="compact" />
      </div>
    </aside>
  );
}
