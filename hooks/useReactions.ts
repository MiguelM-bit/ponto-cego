"use client";

import { useCallback, useEffect, useState } from "react";
import { createEmptyReactionMap, REACTION_TYPES } from "@/lib/reactions";
import { getSupabaseClient } from "@/lib/supabase";
import { requireValidatedSessionUser } from "@/lib/auth-guard";
import type { Reaction, ReactionType } from "@/lib/types";

interface UseReactionsOptions {
  targetId: string; // idea_id or comment_id
  targetType: "idea" | "comment";
  currentUserId?: string | null;
  currentUsername?: string | null;
  onAuthRequired?: (action: "react") => void;
}

type RawReactionRow = {
  user_id: string;
  type: string;
};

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

export function useReactions({
  targetId,
  targetType,
  currentUserId = null,
  currentUsername = null,
  onAuthRequired,
}: UseReactionsOptions) {
  // Map: type => Set of user_ids who reacted
  const [reactionMap, setReactionMap] = useState<Map<ReactionType, Set<string>>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReactions = useCallback(async () => {
    if (!targetId) {
      setReactionMap(new Map());
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = getSupabaseClient();

      const query = supabase
        .from("reactions")
        .select("user_id, type")
        .eq(targetType === "idea" ? "idea_id" : "comment_id", targetId);

      const { data, error: fetchError } = await query;

      if (fetchError) {
        throw fetchError;
      }

      const map = createEmptyReactionMap();

      const rawRows = (data ?? []) as unknown as RawReactionRow[];
      rawRows.forEach((row) => {
        const type = row.type as ReactionType;
        if (REACTION_TYPES.includes(type)) {
          map.get(type)?.add(row.user_id);
        }
      });

      setReactionMap(map);
    } catch (err) {
      setError(getErrorMessage(err));
      setReactionMap(new Map());
    } finally {
      setLoading(false);
    }
  }, [targetId, targetType]);

  const toggleReaction = useCallback(
    async (type: ReactionType) => {
      if (!currentUserId) {
        onAuthRequired?.("react");
        return;
      }

      const currentSet = reactionMap.get(type) ?? new Set<string>();
      const hasReacted = currentSet.has(currentUserId);

      // Optimistic update
      setReactionMap((prev) => {
        const newMap = new Map(prev);
        const newSet = new Set(newMap.get(type) ?? new Set<string>());

        if (hasReacted) {
          newSet.delete(currentUserId);
        } else {
          newSet.add(currentUserId);
        }

        newMap.set(type, newSet);
        return newMap;
      });

      try {
        await requireValidatedSessionUser(currentUserId);
        const supabase = getSupabaseClient();

        if (hasReacted) {
          const { error: deleteError } = await supabase
            .from("reactions")
            .delete()
            .eq("user_id", currentUserId)
            .eq(targetType === "idea" ? "idea_id" : "comment_id", targetId)
            .eq("type", type);

          if (deleteError) {
            throw deleteError;
          }

          return;
        }

        const insertData =
          targetType === "idea"
            ? {
                user_id: currentUserId,
                idea_id: targetId,
                comment_id: null,
                type,
              }
            : {
                user_id: currentUserId,
                idea_id: null,
                comment_id: targetId,
                type,
              };

        const { error: insertError } = await supabase.from("reactions").insert(insertData);

        if (insertError && insertError.code !== "23505") {
          throw insertError;
        }
      } catch (err) {
        // Revert optimistic update on error
        setReactionMap((prev) => {
          const newMap = new Map(prev);
          const newSet = new Set(newMap.get(type) ?? new Set<string>());

          if (hasReacted) {
            newSet.add(currentUserId);
          } else {
            newSet.delete(currentUserId);
          }

          newMap.set(type, newSet);
          return newMap;
        });

        setError(getErrorMessage(err));
      }
    },
    [currentUserId, reactionMap, targetId, targetType, onAuthRequired]
  );

  useEffect(() => {
    void fetchReactions();
  }, [fetchReactions]);

  return {
    reactionMap,
    loading,
    error,
    fetchReactions,
    toggleReaction,
  };
}
