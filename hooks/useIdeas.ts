"use client";

import { useState, useCallback, useEffect } from "react";
import { parseTags } from "@/lib/utils";
import { getSupabaseClient } from "@/lib/supabase";
import { requireValidatedSessionUser } from "@/lib/auth-guard";
import type { BadgeType, Idea } from "@/lib/types";

type RawIdeaRow = {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  display_name: string;
  badge_type: BadgeType | null;
  idea_tags?: Array<{
    tags?: {
      name: string;
    } | null;
  }>;
};

interface UseIdeasOptions {
  initialTag?: string | null;
  currentUserId?: string | null;
  currentUsername?: string | null;
  currentDisplayName?: string | null;
  onAuthRequired?: (action: "create") => void;
}

function normalizeIdea(row: RawIdeaRow): Idea {
  const tags = (row.idea_tags ?? [])
    .map((link) => link.tags?.name)
    .filter((tag): tag is string => Boolean(tag));

  return {
    id: row.id,
    content: row.content,
    user_id: row.user_id,
    display_name: row.display_name,
    badge_type: row.badge_type,
    tags,
    created_at: new Date(row.created_at),
  };
}

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  ) {
    const details =
      "details" in error && typeof (error as { details: unknown }).details === "string"
        ? (error as { details: string }).details
        : null;
    const hint =
      "hint" in error && typeof (error as { hint: unknown }).hint === "string"
        ? (error as { hint: string }).hint
        : null;

    return [
      (error as { message: string }).message,
      details && details !== "null" ? details : null,
      hint && hint !== "null" ? `Hint: ${hint}` : null,
    ]
      .filter(Boolean)
      .join(" | ");
  }

  if (error instanceof Error) {
    return error.message;
  }
  return "Unexpected error while talking to Supabase.";
}

function createOptimisticIdea(
  content: string,
  tags: string[],
  currentUserId: string,
  currentDisplayName: string,
  badgeType: BadgeType | null
): Idea {
  const optimisticId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? `temp-${crypto.randomUUID()}`
      : `temp-${Date.now()}`;

  return {
    id: optimisticId,
    content,
    user_id: currentUserId,
    display_name: currentDisplayName,
    badge_type: badgeType,
    tags,
    created_at: new Date(),
  };
}

async function fetchIdeaById(ideaId: string): Promise<Idea | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("ideas")
    .select("id, content, created_at, user_id, display_name, badge_type, idea_tags(tags(name))")
    .eq("id", ideaId)
    .single();

  if (error) {
    throw error;
  }

  return normalizeIdea(data as unknown as RawIdeaRow);
}

export function useIdeas({
  initialTag = null,
  currentUserId = null,
  currentUsername = null,
  currentDisplayName = null,
  onAuthRequired,
}: UseIdeasOptions = {}) {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIdeas = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const supabase = getSupabaseClient();
      const { data, error: fetchError } = await supabase
        .from("ideas")
        .select("id, content, created_at, user_id, display_name, badge_type, idea_tags(tags(name))")
        .order("created_at", { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      const rows = (data ?? []) as unknown as RawIdeaRow[];
      setIdeas(rows.map(normalizeIdea));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const createIdea = useCallback(
    async (
      content: string,
      tags: string[],
      displayName?: string,
      badgeType: BadgeType | null = null
    ): Promise<Idea | null> => {
      if (!currentUserId) {
        onAuthRequired?.("create");
        return null;
      }

      const normalizedContent = content.trim();
      if (!normalizedContent) {
        return null;
      }

      const normalizedTags = Array.from(
        new Set(
          parseTags(tags.join(","))
            .map((tag) => tag.toLowerCase())
            .filter(Boolean)
        )
      );

      const normalizedDisplayName = (displayName ?? currentDisplayName ?? currentUsername ?? `insider_${currentUserId.slice(0, 6)}`)
        .trim()
        .slice(0, 32);

      if (!normalizedDisplayName) {
        return null;
      }

      const optimisticIdea = createOptimisticIdea(
        normalizedContent,
        normalizedTags,
        currentUserId,
        normalizedDisplayName,
        badgeType
      );
      setIdeas((prev) => [optimisticIdea, ...prev]);

      try {
        setError(null);
        await requireValidatedSessionUser(currentUserId);
        const supabase = getSupabaseClient();

        const { data: createdIdea, error: createIdeaError } = await supabase
          .from("ideas")
          .insert({
            content: normalizedContent,
            user_id: currentUserId,
            display_name: normalizedDisplayName,
            badge_type: badgeType,
          })
          .select("id")
          .single();

        if (createIdeaError) {
          throw createIdeaError;
        }

        const ideaId = createdIdea.id;

        if (normalizedTags.length > 0) {
          const tagIds: string[] = [];

          for (const tagName of normalizedTags) {
            const { data: existingTag, error: tagLookupError } = await supabase
              .from("tags")
              .select("id")
              .eq("name", tagName)
              .maybeSingle();

            if (tagLookupError && tagLookupError.code !== "PGRST116") {
              throw tagLookupError;
            }

            if (existingTag) {
              tagIds.push(existingTag.id);
              continue;
            }

            const { data: newTag, error: createTagError } = await supabase
              .from("tags")
              .insert({ name: tagName })
              .select("id")
              .single();

            if (createTagError) {
              throw createTagError;
            }

            tagIds.push(newTag.id);
          }

          if (tagIds.length > 0) {
            const { error: linkError } = await supabase.from("idea_tags").upsert(
              tagIds.map((tagId) => ({
                idea_id: ideaId,
                tag_id: tagId,
              })),
              { onConflict: "idea_id,tag_id" }
            );

            if (linkError) {
              throw linkError;
            }
          }
        }

        const hydratedIdea = await fetchIdeaById(ideaId);
        if (hydratedIdea) {
          setIdeas((prev) =>
            prev.map((idea) =>
              idea.id === optimisticIdea.id ? hydratedIdea : idea
            )
          );
          return hydratedIdea;
        }

        return null;
      } catch (err) {
        setIdeas((prev) => prev.filter((idea) => idea.id !== optimisticIdea.id));
        setError(getErrorMessage(err));
        return null;
      }
    },
    [currentDisplayName, currentUserId, currentUsername, onAuthRequired]
  );

  const filterByTag = useCallback(
    async (tag: string | null) => {
      if (!tag) {
        await fetchIdeas();
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const supabase = getSupabaseClient();
        const normalizedTag = tag.trim().toLowerCase();

        const { data: tagRow, error: tagError } = await supabase
          .from("tags")
          .select("id")
          .eq("name", normalizedTag)
          .maybeSingle();

        if (tagError && tagError.code !== "PGRST116") {
          throw tagError;
        }

        if (!tagRow) {
          setIdeas([]);
          return;
        }

        const { data: tagLinks, error: linkError } = await supabase
          .from("idea_tags")
          .select("idea_id")
          .eq("tag_id", tagRow.id);

        if (linkError) {
          throw linkError;
        }

        const ideaIds = Array.from(
          new Set((tagLinks ?? []).map((link) => link.idea_id))
        );

        if (ideaIds.length === 0) {
          setIdeas([]);
          return;
        }

        const { data, error: fetchError } = await supabase
          .from("ideas")
          .select(
            "id, content, created_at, user_id, users(id, username, avatar_url), idea_tags(tags(name))"
          )
          .in("id", ideaIds)
          .order("created_at", { ascending: false });

        if (fetchError) {
          throw fetchError;
        }

        const rows = (data ?? []) as unknown as RawIdeaRow[];
        setIdeas(rows.map(normalizeIdea));
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [currentUserId, fetchIdeas]
  );

  useEffect(() => {
    if (initialTag) {
      void filterByTag(initialTag);
      return;
    }

    void fetchIdeas();
  }, [fetchIdeas, filterByTag, initialTag]);

  return {
    ideas,
    loading,
    error,
    fetchIdeas,
    createIdea,
    filterByTag,
  };
}
