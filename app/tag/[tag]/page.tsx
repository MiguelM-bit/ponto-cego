"use client";

import React, { use } from "react";
import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useIdeas } from "@/hooks/useIdeas";
import { useAuth } from "@/hooks/useAuth";
import { IdeaCard } from "@/components/IdeaCard";
import { createEmptyReactionMap } from "@/lib/reactions";
import { getSupabaseClient } from "@/lib/supabase";
import { requireValidatedSessionUser } from "@/lib/auth-guard";
import type { ReactionType } from "@/lib/types";

interface TagPageProps {
  params: Promise<{
    tag: string;
  }>;
}

type IdeaReactionsMap = {
  [ideaId: string]: Map<ReactionType, Set<string>>;
};

export default function TagPage({ params }: TagPageProps) {
  const resolvedParams = use(params);
  const tag = decodeURIComponent(resolvedParams.tag);
  const { user, username, loading: authLoading } = useAuth();
  const [ideaReactions, setIdeaReactions] = useState<IdeaReactionsMap>({});
  const [commentCounts, setCommentCounts] = useState<{ [ideaId: string]: number }>({});

  const { ideas, loading, error } = useIdeas({
    initialTag: tag,
    currentUserId: user?.id ?? null,
    currentUsername: username,
  });

  // Fetch reactions and comment counts for all ideas in this tag
  useEffect(() => {
    const fetchReactionsAndComments = async () => {
      if (ideas.length === 0) {
        setIdeaReactions({});
        setCommentCounts({});
        return;
      }

      const supabase = getSupabaseClient();
      const ideaIds = ideas.map((i) => i.id);

      try {
        // Fetch reactions
        const { data: reactionsData } = await supabase
          .from("reactions")
          .select("idea_id, user_id, type")
          .in("idea_id", ideaIds);

        const reactionsMap: IdeaReactionsMap = {};
        ideas.forEach((idea) => {
          reactionsMap[idea.id] = createEmptyReactionMap();
        });

        (reactionsData ?? []).forEach((reaction: any) => {
          if (reactionsMap[reaction.idea_id]) {
            reactionsMap[reaction.idea_id]
              .get(reaction.type as ReactionType)
              ?.add(reaction.user_id);
          }
        });

        setIdeaReactions(reactionsMap);

        // Fetch comment counts
        const { data: commentsData } = await supabase
          .from("comments")
          .select("idea_id")
          .in("idea_id", ideaIds);

        const counts: { [ideaId: string]: number } = {};
        ideaIds.forEach((id) => {
          counts[id] = 0;
        });

        (commentsData ?? []).forEach((comment: any) => {
          counts[comment.idea_id] = (counts[comment.idea_id] ?? 0) + 1;
        });

        setCommentCounts(counts);
      } catch (err) {
        console.error("Failed to fetch reactions/comments:", err);
      }
    };

    void fetchReactionsAndComments();
  }, [ideas]);

  const handleToggleReaction = async (ideaId: string, reactionType: ReactionType) => {
    if (!user) {
      return;
    }

    try {
      await requireValidatedSessionUser(user.id);
    } catch {
      return;
    }

    const supabase = getSupabaseClient();
    const currentReactionMap = ideaReactions[ideaId] ?? createEmptyReactionMap();
    const currentUsers = currentReactionMap.get(reactionType) ?? new Set<string>();
    const hasReacted = currentUsers.has(user.id);

    setIdeaReactions((previous) => {
      const next = { ...previous };
      const reactionMap = new Map(next[ideaId] ?? createEmptyReactionMap());
      const userIds = new Set<string>(reactionMap.get(reactionType) ?? new Set<string>());

      if (hasReacted) {
        userIds.delete(user.id);
      } else {
        userIds.add(user.id);
      }

      reactionMap.set(reactionType, userIds);
      next[ideaId] = reactionMap;
      return next;
    });

    try {
      if (hasReacted) {
        await supabase
          .from("reactions")
          .delete()
          .eq("idea_id", ideaId)
          .eq("user_id", user.id)
          .eq("type", reactionType);
      } else {
        await supabase.from("reactions").insert({
          idea_id: ideaId,
          user_id: user.id,
          type: reactionType,
        });
      }
    } catch (toggleError) {
      console.error("Failed to toggle reaction:", toggleError);

      setIdeaReactions((previous) => {
        const next = { ...previous };
        const reactionMap = new Map(next[ideaId] ?? createEmptyReactionMap());
        const userIds = new Set<string>(reactionMap.get(reactionType) ?? new Set<string>());

        if (hasReacted) {
          userIds.add(user.id);
        } else {
          userIds.delete(user.id);
        }

        reactionMap.set(reactionType, userIds);
        next[ideaId] = reactionMap;
        return next;
      });
    }
  };

  const relatedTags = useMemo(() => {
    const counts = new Map<string, number>();

    ideas.forEach((idea) => {
      idea.tags.forEach((item) => counts.set(item, (counts.get(item) ?? 0) + 1));
    });

    return Array.from(counts.entries())
      .sort((left, right) => right[1] - left[1])
      .map(([item]) => item);
  }, [ideas]);

  if (!authLoading && !user) {
    return (
      <main className="mx-auto w-full max-w-[620px] space-y-4">
        <section className="glass-panel rounded-3xl px-5 py-6 text-center">
          <p className="text-sm text-text-secondary">Entre para acessar os filtros anonimos do setor.</p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <Link href="/login" className="rounded-full border border-accent-primary/16 bg-accent-primary px-4 py-2 text-sm font-semibold text-white">Entrar</Link>
            <Link href="/register" className="rounded-full border border-border-strong bg-surface-secondary px-4 py-2 text-sm font-semibold text-text-primary">Criar conta</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[620px] space-y-4">
      <section className="glass-panel rounded-3xl px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border-default bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-text-secondary transition-colors duration-200 hover:bg-surface-hover"
          >
            <ArrowLeft size={14} />
            Voltar ao feed
          </Link>

          <div className="rounded-full border border-border-default bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-text-secondary">
            {ideas.length} posts
          </div>
        </div>

        <h1 className="mt-4 text-[1.8rem] font-semibold tracking-[-0.04em] text-text-primary">
          #{tag}
        </h1>

        {relatedTags.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {relatedTags.slice(0, 6).map((item) => (
              <Link key={item} href={`/tag/${item}`} className="rounded-full border border-border-default bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-text-secondary transition-colors duration-200 hover:bg-surface-hover">
                #{item}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        {loading && ideas.length === 0 && (
          <section className="glass-panel rounded-3xl px-4 py-6 text-center text-sm text-text-secondary">
            Carregando posts...
          </section>
        )}

        {error && (
          <section className="glass-panel rounded-3xl border-[color:var(--status-danger-border)] bg-[color:var(--status-danger-bg)] px-4 py-4 text-sm text-[color:var(--status-danger-text)]">
            {error}
          </section>
        )}

        {ideas.map((idea) => (
          <IdeaCard
            key={idea.id}
            idea={idea}
            reactionMap={ideaReactions[idea.id] ?? new Map()}
            onToggleReaction={(type) => void handleToggleReaction(idea.id, type)}
            commentCount={commentCounts[idea.id] ?? 0}
            currentUserId={user?.id ?? null}
          />
        ))}
      </section>

      {!loading && ideas.length === 0 && (
        <section className="glass-panel idea-enter rounded-3xl px-4 py-10 text-center text-text-secondary">
          <p className="text-lg font-semibold text-text-primary">Nenhum post em #{tag}</p>
        </section>
      )}
    </main>
  );
}
