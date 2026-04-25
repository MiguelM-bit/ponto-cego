"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

interface TagBadgeProps {
  tag: string;
  href?: string;
}

function getTagTone(tag: string) {
  const normalizedTag = tag.toLowerCase();

  if (["startup", "business", "growth", "product"].includes(normalizedTag)) {
    return "border-accent-tertiary/20 bg-accent-tertiary/12 text-accent-tertiary hover:bg-accent-tertiary/18 dark:border-sky-300/20 dark:bg-sky-400/12 dark:text-sky-100 dark:hover:bg-sky-400/18";
  }

  if (["idea", "creative", "design", "ai", "art"].includes(normalizedTag)) {
    return "border-accent-secondary/20 bg-accent-secondary/12 text-accent-secondary hover:bg-accent-secondary/18 dark:border-violet-300/20 dark:bg-violet-400/12 dark:text-violet-100 dark:hover:bg-violet-400/18";
  }

  if (["random", "notes", "thoughts", "general"].includes(normalizedTag)) {
    return "border-border-strong bg-surface-secondary text-text-primary hover:bg-surface-hover dark:border-white/10 dark:bg-white/8 dark:text-slate-100 dark:hover:bg-white/12";
  }

  return "border-border-strong bg-surface-secondary text-text-primary hover:bg-surface-hover dark:border-slate-300/18 dark:bg-slate-300/10 dark:text-slate-100 dark:hover:bg-slate-300/14";
}

export function TagBadge({ tag, href }: TagBadgeProps) {
  const tagEl = (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-[0.02em] transition duration-150 hover:scale-[1.02]",
        getTagTone(tag)
      )}
    >
      #{tag}
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex">
        {tagEl}
      </Link>
    );
  }

  return tagEl;
}
