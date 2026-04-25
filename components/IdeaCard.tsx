"use client";

import Link from "next/link";
import type { Idea, ReactionType } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";
import { ReactionsBar } from "./ReactionsBar";
import { MessageCircle } from "lucide-react";

interface IdeaCardProps {
  idea: Idea;
  reactionMap: Map<ReactionType, Set<string>>;
  onToggleReaction: (type: ReactionType) => void;
  commentCount?: number;
  currentUserId?: string | null;
}

export function IdeaCard({
  idea,
  reactionMap,
  onToggleReaction,
  commentCount = 0,
  currentUserId = null,
}: IdeaCardProps) {
  return (
    <article className="idea-enter rounded-3xl border border-border-default bg-surface-primary px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.18)] transition-colors duration-200 hover:border-border-strong hover:bg-surface-hover">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[13px] leading-none">
            <p className="truncate font-semibold text-text-primary">
              {idea.display_name}
            </p>
          </div>
          <p className="mt-1 text-[11px] text-text-secondary">
            {formatRelativeTime(idea.created_at)}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <p className="text-[15px] leading-6 text-text-primary">{idea.content}</p>
      </div>

      {idea.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {idea.tags.map((tag) => (
            <Link
              key={tag}
              href={`/tag/${tag}`}
              className="rounded-full border border-border-default bg-surface-secondary px-2.5 py-1 text-[10px] font-medium text-text-secondary transition-colors duration-200 hover:bg-surface-hover hover:text-text-primary"
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border-default pt-3">
        <div className="flex items-center gap-2">
          <Link
            href={`/idea/${idea.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-text-secondary transition-colors duration-200 hover:bg-surface-hover hover:text-text-primary"
          >
            <MessageCircle size={13} />
            Comentar
          </Link>

          {commentCount > 0 && (
            <span className="rounded-full border border-border-default bg-surface-secondary px-2 py-1 text-[11px] font-medium text-text-secondary">
              {commentCount}
            </span>
          )}
        </div>

        <ReactionsBar
          reactionMap={reactionMap}
          onToggle={onToggleReaction}
          currentUserId={currentUserId}
          compact
        />
      </div>
    </article>
  );
}
