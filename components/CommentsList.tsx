"use client";

import type { Comment } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";
import { ReactionsBar } from "./ReactionsBar";
import type { ReactionType } from "@/lib/types";

interface CommentsListProps {
  comments: Comment[];
  reactionMap: Map<string, Map<ReactionType, Set<string>>>;
  onToggleReaction: (commentId: string, type: ReactionType) => void;
  currentUserId?: string | null;
  topCommentId?: string | null;
}

export function CommentsList({
  comments,
  reactionMap,
  onToggleReaction,
  currentUserId = null,
  topCommentId = null,
}: CommentsListProps) {
  if (comments.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border-default px-3 py-4 text-sm text-text-secondary">
        No comments yet. Be the first to reply!
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {comments.map((comment) => {
        const commentReactionMap = reactionMap.get(comment.id) ?? new Map();
        const isTopComment = topCommentId === comment.id;

        return (
          <div
            key={comment.id}
            className={`rounded-xl border px-3 py-2.5 transition-colors duration-200 ${
              isTopComment
                ? "border-[color:var(--badge-primary-border)] bg-[color:var(--badge-primary-bg)]"
                : "border-border-default bg-surface-primary/50"
            }`}
          >
            {isTopComment && (
              <div className="mb-2 inline-flex items-center rounded-full border border-[color:var(--badge-primary-border)] bg-[color:var(--badge-primary-bg)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--badge-primary-text)]">
                🔥 Top comment
              </div>
            )}

            <div className="flex items-center gap-1.5 text-[12px] leading-none">
              <p className="truncate font-semibold text-text-primary">
                {comment.display_name}
              </p>
              <span className="text-text-tertiary">·</span>
              <p className="shrink-0 text-[11px] text-text-secondary">
                {formatRelativeTime(comment.created_at)}
              </p>
            </div>

            <p className="mt-1.5 text-[13px] leading-4 text-text-primary">
              {comment.content}
            </p>

            <div className="mt-2 flex items-center justify-between">
              <div />
              <ReactionsBar
                reactionMap={commentReactionMap}
                onToggle={(type) => onToggleReaction(comment.id, type)}
                currentUserId={currentUserId}
                compact
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
