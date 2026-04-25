"use client";

import { Sparkles } from "lucide-react";
import { REACTION_OPTIONS } from "@/lib/reactions";
import type { ReactionType } from "@/lib/types";

interface ReactionsBarProps {
  reactionMap: Map<ReactionType, Set<string>>;
  onToggle: (type: ReactionType) => void;
  currentUserId?: string | null;
  disabled?: boolean;
  compact?: boolean;
}

export function ReactionsBar({
  reactionMap,
  onToggle,
  currentUserId = null,
  disabled = false,
  compact = false,
}: ReactionsBarProps) {
  const buttons = REACTION_OPTIONS.map(({ type, emoji, label }) => {
    const userIds = reactionMap.get(type) ?? new Set<string>();
    const count = userIds.size;
    const hasReacted = currentUserId ? userIds.has(currentUserId) : false;

    return (
      <button
        key={type}
        type="button"
        onClick={() => onToggle(type)}
        disabled={disabled}
        title={label}
        className={`group inline-flex min-w-[2.5rem] shrink-0 items-center justify-center gap-1 rounded-full border px-2 py-1 text-[12px] font-medium transition-all duration-200 ${
          hasReacted
            ? "border-accent-secondary/60 bg-accent-secondary/12 text-accent-secondary shadow-[0_0_0_1px_rgba(0,77,64,0.12)] scale-[1.02]"
            : "border-border-default bg-surface-secondary text-text-secondary hover:border-border-strong hover:bg-surface-hover"
        } ${disabled ? "cursor-not-allowed opacity-50" : "hover:-translate-y-px"}`}
        aria-label={`${label}: ${count}`}
      >
        <span className="text-sm transition-transform duration-200 group-hover:scale-110">
          {emoji}
        </span>
        <span className="min-w-[0.35rem] text-center">{count > 0 ? count : ""}</span>
      </button>
    );
  });

  if (compact) {
    return (
      <div className="group/reactions relative flex items-center justify-end">
        <div className="pointer-events-none absolute right-11 top-1/2 z-20 flex -translate-y-1/2 translate-x-2 items-center gap-1 rounded-full border border-border-default bg-surface-primary/96 p-1 opacity-0 shadow-[0_14px_28px_rgba(0,0,0,0.18)] backdrop-blur-sm transition-all duration-250 ease-out group-hover/reactions:pointer-events-auto group-hover/reactions:translate-x-0 group-hover/reactions:opacity-100 group-focus-within/reactions:pointer-events-auto group-focus-within/reactions:translate-x-0 group-focus-within/reactions:opacity-100">
          {buttons}
        </div>

        <button
          type="button"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-default bg-surface-secondary text-text-secondary transition-all duration-200 hover:border-border-strong hover:bg-surface-hover hover:text-text-primary group-hover/reactions:scale-105 group-focus-within/reactions:scale-105"
          aria-label="Mostrar reações"
        >
          <Sparkles size={14} className="transition-transform duration-200 group-hover/reactions:rotate-12 group-focus-within/reactions:rotate-12" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {buttons}
    </div>
  );
}
