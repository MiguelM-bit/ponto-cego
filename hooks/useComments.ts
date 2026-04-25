"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { requireValidatedSessionUser } from "@/lib/auth-guard";
import type { Comment } from "@/lib/types";

type RawCommentRow = {
  id: string;
  idea_id: string;
  user_id: string;
  display_name: string;
  content: string;
  created_at: string;
};

interface UseCommentsOptions {
  ideaId: string;
  currentUserId?: string | null;
  currentUsername?: string | null;
  currentDisplayName?: string | null;
  onAuthRequired?: (action: "create") => void;
}

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Unexpected error while talking to Supabase.";
}

function normalizeComment(row: RawCommentRow): Comment {
  return {
    id: row.id,
    idea_id: row.idea_id,
    user_id: row.user_id,
    display_name: row.display_name,
    content: row.content,
    created_at: new Date(row.created_at),
  };
}

export function useComments({
  ideaId,
  currentUserId = null,
  currentUsername = null,
  currentDisplayName = null,
  onAuthRequired,
}: UseCommentsOptions) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    if (!ideaId) {
      setComments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = getSupabaseClient();

      const { data, error: fetchError } = await supabase
        .from("comments")
        .select("id, idea_id, user_id, display_name, content, created_at")
        .eq("idea_id", ideaId)
        .order("created_at", { ascending: true });

      if (fetchError) {
        throw fetchError;
      }

      const rawRows = (data ?? []) as unknown as RawCommentRow[];
      setComments(rawRows.map(normalizeComment));
    } catch (err) {
      setError(getErrorMessage(err));
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [ideaId]);

  const createComment = useCallback(
    async (content: string): Promise<Comment | null> => {
      if (!currentUserId) {
        onAuthRequired?.("create");
        return null;
      }

      const normalizedContent = content.trim();
      if (!normalizedContent) {
        return null;
      }

      const fallbackName = currentDisplayName ?? currentUsername ?? `insider_${currentUserId.slice(0, 6)}`;
      const optimisticId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? `temp-${crypto.randomUUID()}`
          : `temp-${Date.now()}`;

      const optimisticComment: Comment = {
        id: optimisticId,
        idea_id: ideaId,
        user_id: currentUserId,
        display_name: fallbackName,
        content: normalizedContent,
        created_at: new Date(),
      };

      setComments((prev) => [...prev, optimisticComment]);

      try {
        setError(null);
        await requireValidatedSessionUser(currentUserId);
        const supabase = getSupabaseClient();

        const { data, error: insertError } = await supabase
          .from("comments")
          .insert({
            idea_id: ideaId,
            user_id: currentUserId,
            display_name: fallbackName,
            content: normalizedContent,
          })
          .select("id")
          .single();

        if (insertError) {
          throw insertError;
        }

        const { data: createdRow, error: fetchError } = await supabase
          .from("comments")
          .select("id, idea_id, user_id, display_name, content, created_at")
          .eq("id", data.id)
          .single();

        if (fetchError) {
          throw fetchError;
        }

        const hydratedComment = normalizeComment(createdRow as unknown as RawCommentRow);

        setComments((prev) =>
          prev.map((comment) => (comment.id === optimisticId ? hydratedComment : comment))
        );

        return hydratedComment;
      } catch (err) {
        setComments((prev) => prev.filter((comment) => comment.id !== optimisticId));
        setError(getErrorMessage(err));
        return null;
      }
    },
    [currentDisplayName, currentUserId, currentUsername, ideaId, onAuthRequired]
  );

  useEffect(() => {
    void fetchComments();
  }, [fetchComments]);

  return {
    comments,
    loading,
    error,
    fetchComments,
    createComment,
  };
}
