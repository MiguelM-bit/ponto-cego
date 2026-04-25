"use client";

import React, { FormEvent, use } from "react";
import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useComments } from "@/hooks/useComments";
import { useReactions } from "@/hooks/useReactions";
import { createEmptyReactionMap, getReactionCount, REACTION_TYPES } from "@/lib/reactions";
import { formatRelativeTime } from "@/lib/utils";
import { ReactionsBar } from "@/components/ReactionsBar";
import { CommentsList } from "@/components/CommentsList";
import { getSupabaseClient } from "@/lib/supabase";
import { requireValidatedSessionUser } from "@/lib/auth-guard";
import type { BadgeType, Idea, ReactionType } from "@/lib/types";

type CommentSortMode = "relevant" | "newest";
const BADGE_LABELS: Record<BadgeType, string> = {
  hot: "🔥 Quente",
  "gold-gossip": "🟡 Fofoca de Ouro",
  verified: "🟢 Verificado",
};

interface IdeaDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function IdeaDetailPage({ params }: IdeaDetailPageProps) {
  const resolvedParams = use(params);
  const ideaId = decodeURIComponent(resolvedParams.id);
  const { user, username, loading: authLoading } = useAuth();

  const [idea, setIdea] = useState<Idea | null>(null);
  const [ideaLoading, setIdeaLoading] = useState(true);
  const [ideaError, setIdeaError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [content, setContent] = useState("");
  const [commentDisplayName, setCommentDisplayName] = useState("");
  const [commentSortMode, setCommentSortMode] = useState<CommentSortMode>("relevant");
  const [commentReactionMaps, setCommentReactionMaps] = useState<
    Map<string, Map<ReactionType, Set<string>>>
  >(new Map());

  const { comments, loading: commentsLoading, error: commentsError, createComment } = useComments({
    ideaId,
    currentUserId: user?.id ?? null,
    currentUsername: username,
    currentDisplayName: commentDisplayName,
    onAuthRequired: () => {
      setAuthNotice("Entre para comentar anonimamente.");
    },
  });

  const {
    reactionMap: ideaReactionMap,
    toggleReaction: toggleIdeaReaction,
  } = useReactions({
    targetId: ideaId,
    targetType: "idea",
    currentUserId: user?.id ?? null,
    currentUsername: username,
    onAuthRequired: () => {
      setAuthNotice("Entre para reagir.");
    },
  });

  // Fetch idea details
  useEffect(() => {
    const fetchIdea = async () => {
      setIdeaLoading(true);
      setIdeaError(null);

      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
          .from("ideas")
          .select("id, content, created_at, user_id, display_name, badge_type, idea_tags(tags(name))")
          .eq("id", ideaId)
          .single() as { data: any; error: any };

        if (error) throw error;

        const tags = (data?.idea_tags ?? [])
          .map((link: any) => link.tags?.name)
          .filter(Boolean);

        setIdea({
          id: data.id,
          content: data.content,
          user_id: data.user_id,
          display_name: data.display_name,
          badge_type: data.badge_type,
          tags,
          created_at: new Date(data.created_at),
        });
      } catch (err) {
        setIdeaError(err instanceof Error ? err.message : "Failed to load post");
      } finally {
        setIdeaLoading(false);
      }
    };

    void fetchIdea();
  }, [ideaId]);

  useEffect(() => {
    const fetchCommentReactions = async () => {
      if (comments.length === 0) {
        setCommentReactionMaps(new Map());
        return;
      }

      const nextMaps = new Map<string, Map<ReactionType, Set<string>>>();
      comments.forEach((comment) => {
        nextMaps.set(comment.id, createEmptyReactionMap());
      });

      const persistedCommentIds = comments
        .map((comment) => comment.id)
        .filter((commentId) => !commentId.startsWith("temp-"));

      if (persistedCommentIds.length === 0) {
        setCommentReactionMaps(nextMaps);
        return;
      }

      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
          .from("reactions")
          .select("comment_id, user_id, type")
          .in("comment_id", persistedCommentIds);

        if (error) {
          throw error;
        }

        (data ?? []).forEach((reaction: any) => {
          const commentId = reaction.comment_id as string | null;
          const reactionType = reaction.type as ReactionType;

          if (!commentId || !REACTION_TYPES.includes(reactionType)) {
            return;
          }

          nextMaps.get(commentId)?.get(reactionType)?.add(reaction.user_id as string);
        });

        setCommentReactionMaps(nextMaps);
      } catch (fetchError) {
        console.error("Failed to fetch comment reactions:", fetchError);
        setCommentReactionMaps(nextMaps);
      }
    };

    void fetchCommentReactions();
  }, [comments]);

  const charCount = content.trim().length;

  const sortedComments = useMemo(() => {
    return [...comments].sort((leftComment, rightComment) => {
      if (commentSortMode === "newest") {
        return rightComment.created_at.getTime() - leftComment.created_at.getTime();
      }

      const reactionDelta =
        getReactionCount(commentReactionMaps.get(rightComment.id)) -
        getReactionCount(commentReactionMaps.get(leftComment.id));

      if (reactionDelta !== 0) {
        return reactionDelta;
      }

      return rightComment.created_at.getTime() - leftComment.created_at.getTime();
    });
  }, [commentReactionMaps, commentSortMode, comments]);

  const topCommentId = useMemo(() => {
    if (comments.length === 0) {
      return null;
    }

    const [topComment] = [...comments].sort((leftComment, rightComment) => {
      const reactionDelta =
        getReactionCount(commentReactionMaps.get(rightComment.id)) -
        getReactionCount(commentReactionMaps.get(leftComment.id));

      if (reactionDelta !== 0) {
        return reactionDelta;
      }

      return rightComment.created_at.getTime() - leftComment.created_at.getTime();
    });

    if (!topComment) {
      return null;
    }

    return getReactionCount(commentReactionMaps.get(topComment.id)) >= 2
      ? topComment.id
      : null;
  }, [commentReactionMaps, comments]);

  const handleCreateComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!commentDisplayName.trim()) {
      return;
    }
    const created = await createComment(content);
    if (created) {
      setContent("");
      setIsComposerOpen(false);
      setCommentDisplayName("");
    }
  };

  const handleToggleCommentReaction = async (
    commentId: string,
    reactionType: ReactionType
  ) => {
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

    const currentReactionMap = commentReactionMaps.get(commentId) ?? createEmptyReactionMap();
    const currentUserIds = currentReactionMap.get(reactionType) ?? new Set<string>();
    const hasReacted = currentUserIds.has(user.id);

    setCommentReactionMaps((previousMaps) => {
      const nextMaps = new Map(previousMaps);
      const nextReactionMap = new Map(nextMaps.get(commentId) ?? createEmptyReactionMap());
      const nextUserIds = new Set<string>(nextReactionMap.get(reactionType) ?? new Set<string>());

      if (hasReacted) {
        nextUserIds.delete(user.id);
      } else {
        nextUserIds.add(user.id);
      }

      nextReactionMap.set(reactionType, nextUserIds);
      nextMaps.set(commentId, nextReactionMap);
      return nextMaps;
    });

    try {
      const supabase = getSupabaseClient();

      if (hasReacted) {
        const { error } = await supabase
          .from("reactions")
          .delete()
          .eq("comment_id", commentId)
          .eq("user_id", user.id)
          .eq("type", reactionType);

        if (error) {
          throw error;
        }
      } else {
        const { error } = await supabase.from("reactions").insert({
          user_id: user.id,
          idea_id: null,
          comment_id: commentId,
          type: reactionType,
        });

        if (error && error.code !== "23505") {
          throw error;
        }
      }
    } catch (toggleError) {
      console.error("Failed to toggle comment reaction:", toggleError);

      setCommentReactionMaps((previousMaps) => {
        const nextMaps = new Map(previousMaps);
        const nextReactionMap = new Map(nextMaps.get(commentId) ?? createEmptyReactionMap());
        const nextUserIds = new Set<string>(nextReactionMap.get(reactionType) ?? new Set<string>());

        if (hasReacted) {
          nextUserIds.add(user.id);
        } else {
          nextUserIds.delete(user.id);
        }

        nextReactionMap.set(reactionType, nextUserIds);
        nextMaps.set(commentId, nextReactionMap);
        return nextMaps;
      });
    }
  };

  if (!authLoading && !user) {
    return (
      <main className="mx-auto w-full max-w-[620px] space-y-4">
        <section className="glass-panel rounded-3xl px-5 py-6 text-center">
          <p className="text-sm text-text-secondary">Entre para abrir as discussoes anonimas do setor.</p>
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
      <section className="glass-panel rounded-3xl px-4 py-3">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border-default bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-text-secondary transition-colors duration-200 hover:bg-surface-hover"
          >
            <ArrowLeft size={14} />
            Voltar ao feed
          </Link>

          <div className="mt-3 flex items-end justify-between gap-4">
            <h1 className="text-[1.55rem] font-semibold text-text-primary">
              Discussao anonima
            </h1>
            <div className="rounded-full border border-border-default bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-text-secondary">
              {comments.length} {comments.length === 1 ? "comment" : "comments"}
            </div>
          </div>
      </section>

      {authNotice && (
        <section className="glass-panel rounded-3xl border-[color:var(--status-danger-border)] bg-[color:var(--status-danger-bg)] px-4 py-3 text-sm text-[color:var(--status-danger-text)]">
          <div className="flex flex-wrap items-center gap-2">
            <span>{authNotice}</span>
            <Link href="/login" className="rounded-full border border-[color:var(--status-danger-border)] bg-[color:var(--status-danger-bg)] px-2.5 py-1 text-xs font-medium transition-opacity duration-200 hover:opacity-90">
              Ir para login
            </Link>
          </div>
        </section>
      )}

      {ideaLoading && !idea && (
        <section className="glass-panel rounded-3xl px-4 py-6 text-center text-sm text-text-secondary">
          Carregando post...
        </section>
      )}

      {ideaError && (
        <section className="glass-panel rounded-3xl border-[color:var(--status-danger-border)] bg-[color:var(--status-danger-bg)] px-4 py-4 text-sm text-[color:var(--status-danger-text)]">
          {ideaError}
        </section>
      )}

      {!ideaLoading && !idea && !ideaError && (
        <section className="glass-panel rounded-3xl px-4 py-6 text-center text-sm text-text-secondary">
          Post nao encontrado.
        </section>
      )}

      {idea && (
        <>
          <section className="glass-panel rounded-3xl border border-border-default/85 px-4 py-4">
              <header className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold uppercase text-text-secondary">Post original</h2>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="font-semibold text-text-primary">{idea.display_name}</span>
                    {idea.badge_type && (
                      <span className="rounded-full border border-[color:var(--badge-primary-border)] bg-[color:var(--badge-primary-bg)] px-2 py-1 text-[10px] font-semibold text-[color:var(--badge-primary-text)]">
                        {BADGE_LABELS[idea.badge_type]}
                      </span>
                    )}
                  </div>
                </div>
                <span className="rounded-full border border-border-default bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-text-secondary">
                  {formatRelativeTime(idea.created_at)}
                </span>
              </header>

              <p className="text-[15px] leading-6 text-text-primary">{idea.content}</p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {/* Tags */}
                {idea.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {idea.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/tag/${tag}`}
                        className="rounded-full border border-border-default bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-text-secondary hover:bg-surface-hover"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                )}

                {/* Reactions */}
                <ReactionsBar
                  reactionMap={ideaReactionMap}
                  onToggle={(type) => {
                    setAuthNotice(null);
                    toggleIdeaReaction(type);
                  }}
                  currentUserId={user?.id ?? null}
                  compact
                />
              </div>
            </section>

          <section className="glass-panel rounded-3xl px-4 py-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-semibold uppercase text-text-secondary">Responder de forma anonima</h2>
                <button
                  type="button"
                  onClick={() => setIsComposerOpen((prev) => !prev)}
                  className="rounded-full border border-accent-primary/20 bg-accent-primary/10 px-3 py-1.5 text-xs font-medium text-accent-primary hover:bg-accent-primary/20 transition"
                >
                  {isComposerOpen ? "Fechar" : "Escrever comentario"}
                </button>
              </div>

              {isComposerOpen && (
                <form onSubmit={handleCreateComment} className="space-y-2">
                  <input
                    value={commentDisplayName}
                    onChange={(event) => setCommentDisplayName(event.target.value.slice(0, 32))}
                    placeholder="Nome anonimo deste comentario"
                    className="w-full rounded-xl border border-border-default bg-surface-secondary px-3 py-2 text-sm text-text-primary outline-none transition focus:border-accent-primary/40 focus:ring-2 focus:ring-accent-primary/20"
                  />
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value.slice(0, 200))}
                    placeholder="Adicione contexto, rumor ou leitura de mercado..."
                    maxLength={200}
                    className="w-full rounded-xl border border-border-default bg-surface-secondary px-3 py-2 text-sm text-text-primary outline-none transition focus:border-accent-primary/40 focus:ring-2 focus:ring-accent-primary/20"
                    rows={3}
                  />

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-text-secondary">{charCount}/200</span>
                    <button
                      type="submit"
                      disabled={charCount === 0 || !commentDisplayName.trim()}
                      className="rounded-full border border-border-strong bg-surface-secondary px-3 py-1.5 text-xs font-semibold text-text-primary transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Publicar comentario
                    </button>
                  </div>
                </form>
              )}
          </section>

          <section className="glass-panel rounded-3xl px-4 py-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase text-text-secondary">
                  Comentarios ({comments.length})
                </h2>

                <label className="flex items-center gap-2 text-xs text-text-secondary">
                  <span>Sort by</span>
                  <select
                    value={commentSortMode}
                    onChange={(event) => setCommentSortMode(event.target.value as CommentSortMode)}
                    className="rounded-full border border-border-default bg-surface-secondary px-2.5 py-1 text-xs text-text-primary outline-none transition-colors duration-200 hover:bg-surface-hover focus:border-accent-tertiary/24"
                  >
                    <option value="relevant">Most relevant</option>
                    <option value="newest">Newest</option>
                  </select>
                </label>
              </div>

              {commentsLoading && comments.length === 0 ? (
                <div className="text-sm text-text-secondary px-3 py-4">Carregando comentarios...</div>
              ) : commentsError ? (
                <div className="text-sm text-red-500 px-3 py-4">{commentsError}</div>
              ) : (
                <CommentsList
                  comments={sortedComments}
                  reactionMap={commentReactionMaps}
                  onToggleReaction={handleToggleCommentReaction}
                  currentUserId={user?.id ?? null}
                  topCommentId={topCommentId}
                />
              )}
          </section>
        </>
      )}
    </main>
  );
}
