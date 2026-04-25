"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Lock, ShieldAlert } from "lucide-react";
import { useIdeas } from "@/hooks/useIdeas";
import { useAuth } from "@/hooks/useAuth";
import { IdeaCard } from "@/components/IdeaCard";
import { CreateIdea } from "@/components/CreateIdea";
import { createEmptyReactionMap } from "@/lib/reactions";
import { getSupabaseClient } from "@/lib/supabase";
import { requireValidatedSessionUser } from "@/lib/auth-guard";
import type { ReactionType } from "@/lib/types";

type IdeaReactionsMap = {
  [ideaId: string]: Map<ReactionType, Set<string>>;
};

export default function Home() {
  const { user, username, loading: authLoading } = useAuth();
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [ideaReactions, setIdeaReactions] = useState<IdeaReactionsMap>({});
  const [commentCounts, setCommentCounts] = useState<{ [ideaId: string]: number }>({});

  const { ideas, createIdea, loading, error } = useIdeas({
    currentUserId: user?.id ?? null,
    currentUsername: username,
    onAuthRequired: () => {
      setAuthNotice("Entre para publicar ou reagir de forma anonima.");
    },
  });

  useEffect(() => {
    const fetchReactionsAndComments = async () => {
      if (ideas.length === 0) {
        setIdeaReactions({});
        setCommentCounts({});
        return;
      }

      const supabase = getSupabaseClient();
      const ideaIds = ideas.map((idea) => idea.id);

      try {
        const { data: reactionsData } = await supabase
          .from("reactions")
          .select("idea_id, user_id, type")
          .in("idea_id", ideaIds);

        const reactionsMap: IdeaReactionsMap = {};
        ideas.forEach((idea) => {
          reactionsMap[idea.id] = createEmptyReactionMap();
        });

        (reactionsData ?? []).forEach((reaction: any) => {
          reactionsMap[reaction.idea_id]
            ?.get(reaction.type as ReactionType)
            ?.add(reaction.user_id as string);
        });

        setIdeaReactions(reactionsMap);

        const { data: commentsData } = await supabase
          .from("comments")
          .select("idea_id")
          .in("idea_id", ideaIds);

        const counts = Object.fromEntries(ideaIds.map((id) => [id, 0]));
        (commentsData ?? []).forEach((comment: any) => {
          counts[comment.idea_id] = (counts[comment.idea_id] ?? 0) + 1;
        });

        setCommentCounts(counts);
      } catch (fetchError) {
        console.error("Failed to fetch feed metadata:", fetchError);
      }
    };

    void fetchReactionsAndComments();
  }, [ideas]);

  const handleToggleReaction = async (ideaId: string, reactionType: ReactionType) => {
    if (!user) {
      setAuthNotice("Entre para reagir.");
      return;
    }

    try {
      await requireValidatedSessionUser(user.id);
    } catch {
      setAuthNotice("Sua sessao expirou. Entre novamente para reagir.");
      return;
    }

    const supabase = getSupabaseClient();
    const currentReactionMap = ideaReactions[ideaId] ?? new Map();
    const currentUsers = currentReactionMap.get(reactionType) ?? new Set<string>();
    const hasReacted = currentUsers.has(user.id);

    setIdeaReactions((previous) => {
      const next = { ...previous };
      const reactionMap = new Map(next[ideaId] ?? new Map());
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
    }
  };

  if (!authLoading && !user) {
    return (
      <main className="mx-auto flex max-w-[620px] flex-col gap-4">
        <section className="glass-panel rounded-3xl px-5 py-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-border-default bg-surface-secondary text-accent-primary">
            <Lock size={20} />
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-text-primary">Login Necessário</h1>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            Faça login ou cadastre-se para continuar. O acesso a este conteúdo é exclusivo para usuários conectados à rede.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <Link href="/login" className="rounded-full border border-accent-primary/18 bg-accent-primary px-4 py-2 text-sm font-semibold text-white transition-colors duration-200 hover:bg-accent-primary/90">
              Entrar
            </Link>
            <Link href="/register" className="rounded-full border border-border-strong bg-surface-secondary px-4 py-2 text-sm font-medium text-text-secondary transition-colors duration-200 hover:bg-surface-hover">
              Criar conta
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-[620px] flex-col gap-4">
      {authNotice && (
        <section className="glass-panel rounded-2xl border-[color:var(--status-danger-border)] bg-[color:var(--status-danger-bg)] px-4 py-3 text-sm text-[color:var(--status-danger-text)]">
          <div className="flex items-center gap-2">
            <ShieldAlert size={16} />
            <span>{authNotice}</span>
          </div>
        </section>
      )}

      <CreateIdea
        disabled={!user}
        variant="default"
        onSubmit={(content, tags, displayName, badgeType) => {
          setAuthNotice(null);
          void createIdea(content, tags, displayName, badgeType);
        }}
      />

      <section className="space-y-3">
        {loading && ideas.length === 0 && (
          <section className="glass-panel rounded-3xl px-4 py-8 text-center text-sm text-text-secondary">
            Carregando bastidores...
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
    </main>
  );
}
