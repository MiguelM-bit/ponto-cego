"use client";

import Link from "next/link";
import { Flame, Hash, Home } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { ThemeToggle } from "./ThemeToggle";

interface WorkspaceSidebarProps {
  user: User | null;
  loading: boolean;
  popularTags: string[];
  activeTag?: string | null;
}

export function WorkspaceSidebar({
  user,
  loading,
  popularTags,
  activeTag = null,
}: WorkspaceSidebarProps) {
  const navItemBase =
    "group flex items-center gap-2 rounded-xl border px-2.5 py-2 text-sm transition-colors duration-200";

  return (
    <aside className="workspace-sidebar border-border-default/80 md:sticky md:top-4 md:h-[calc(100vh-2rem)] md:border-r md:pr-3 xl:pr-4">
      <div className="flex items-center justify-between rounded-2xl border border-border-default bg-surface-primary/70 px-2.5 py-2 backdrop-blur-sm transition-colors duration-200">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-default bg-surface-secondary text-sm">
            💡
          </span>
          <span className="hidden truncate text-sm font-semibold tracking-tight text-text-primary xl:block">
            GiveMeAIdeia
          </span>
        </Link>

        <ThemeToggle />
      </div>

      <div className="mt-3 space-y-2">
        <Link
          href="/"
          className={`${navItemBase} ${
            !activeTag
              ? "border-accent-secondary/24 bg-accent-secondary/10 text-accent-secondary"
              : "border-border-default bg-surface-primary/65 text-text-secondary hover:bg-surface-hover hover:text-text-primary"
          }`}
        >
          <Home size={16} className="shrink-0" />
          <span className="hidden xl:inline">Global Feed</span>
        </Link>

        <div className="rounded-xl border border-border-default bg-surface-primary/65 p-2 transition-colors duration-200">
          <div className="mb-1.5 flex items-center gap-1.5 px-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-tertiary">
            <Flame size={13} />
            <span className="hidden xl:inline">Popular Tags</span>
          </div>

          <div className="space-y-1">
            {popularTags.length > 0 ? (
              popularTags.slice(0, 6).map((tag) => {
                const isActive = activeTag?.toLowerCase() === tag.toLowerCase();
                return (
                  <Link
                    key={tag}
                    href={`/tag/${tag}`}
                    className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs transition-colors duration-200 ${
                      isActive
                        ? "bg-accent-primary/14 text-accent-primary"
                        : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                    }`}
                  >
                    <Hash size={12} className="shrink-0" />
                    <span className="hidden truncate xl:inline">{tag}</span>
                  </Link>
                );
              })
            ) : (
              <p className="px-2 py-1 text-xs text-text-tertiary">No tags yet</p>
            )}
          </div>
        </div>
      </div>

    </aside>
  );
}
