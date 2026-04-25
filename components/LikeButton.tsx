"use client";

import { Heart } from "lucide-react";

interface LikeButtonProps {
  isLiked: boolean;
  likeCount: number;
  onClick: () => void;
}

export function LikeButton({ isLiked, likeCount, onClick }: LikeButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`group inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[12px] font-medium transition duration-150 hover:scale-[1.04] ${
        isLiked
          ? "border-accent-secondary/18 bg-accent-secondary/12 text-accent-secondary shadow-[0_6px_16px_rgba(139,92,246,0.12)]"
          : "border-border-strong bg-surface-secondary text-text-secondary hover:border-border-default hover:bg-surface-hover hover:text-text-primary"
      }`}
      aria-label={isLiked ? "Unlike" : "Like"}
    >
      <Heart
        size={14}
        className={`transition-all duration-150 group-hover:scale-110 ${
          isLiked
            ? "fill-accent-secondary text-accent-secondary"
            : "text-text-tertiary"
        }`}
      />
      <span className={isLiked ? "text-accent-secondary" : "text-text-secondary"}>
        {likeCount}
      </span>
    </button>
  );
}
