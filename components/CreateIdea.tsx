"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { parseTags } from "@/lib/utils";

interface CreateIdeaProps {
  onSubmit: (
    content: string,
    tags: string[],
    displayName: string,
    badgeType: null
  ) => void;
  disabled?: boolean;
  variant?: "default" | "compact";
}

const MAX_CONTENT_LENGTH = 200;
const MAX_TAGS = 3;
const MAX_DISPLAY_NAME_LENGTH = 32;

function mergeTags(existingTags: string[], rawInput: string) {
  const nextTags = [...existingTags];

  parseTags(rawInput).forEach((tag) => {
    if (!nextTags.includes(tag) && nextTags.length < MAX_TAGS) {
      nextTags.push(tag);
    }
  });

  return nextTags;
}

export function CreateIdea({
  onSubmit,
  disabled = false,
  variant = "default",
}: CreateIdeaProps) {
  const [content, setContent] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [displayName, setDisplayName] = useState("");

  const commitTagInput = () => {
    if (!tagInput.trim()) {
      return;
    }

    setSelectedTags((previousTags) => mergeTags(previousTags, tagInput));
    setTagInput("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (disabled) {
      return;
    }

    if (!content.trim()) {
      return;
    }

    if (content.length > MAX_CONTENT_LENGTH) {
      alert("Idea is too long!");
      return;
    }

    const normalizedDisplayName = displayName.trim();
    if (!normalizedDisplayName) {
      return;
    }

    const finalTags = mergeTags(selectedTags, tagInput);
    onSubmit(content, finalTags, normalizedDisplayName, null);

    setContent("");
    setTagInput("");
    setSelectedTags([]);
    setDisplayName("");
  };

  const handleClear = () => {
    setContent("");
    setTagInput("");
    setSelectedTags([]);
    setDisplayName("");
  };

  const handleTagKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!["Enter", " ", ","].includes(event.key)) {
      return;
    }

    if (!tagInput.trim()) {
      return;
    }

    event.preventDefault();
    commitTagInput();
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setSelectedTags((previousTags) =>
      previousTags.filter((tag) => tag !== tagToRemove)
    );
  };

  const remainingChars = MAX_CONTENT_LENGTH - content.length;
  const isValid =
    content.trim().length > 0 &&
    displayName.trim().length > 0 &&
    selectedTags.length > 0;
  const canPublish = !disabled && isValid;
  const isCompact = variant === "compact";

  return (
    <form
      id="create-idea"
      onSubmit={handleSubmit}
      className={`glass-panel soft-glow overflow-hidden rounded-2xl before:absolute transition-colors duration-200 ${
        isCompact ? "px-3 py-3" : "px-4 py-3"
      }`}
    >
      <div className={`flex items-center justify-between gap-3 ${isCompact ? "mb-2" : "mb-3"}`}>
        <h3 className="text-sm font-semibold tracking-tight text-text-primary transition-colors duration-200">
          Criar postagem
        </h3>
        <div className="rounded-full border border-accent-secondary/14 bg-accent-secondary/10 px-2.5 py-1 text-[11px] font-medium text-accent-secondary transition-colors duration-200">
          {content.length}/{MAX_CONTENT_LENGTH}
        </div>
      </div>

      <div className={isCompact ? "space-y-1.5" : "space-y-2"}>
        <input
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value.slice(0, MAX_DISPLAY_NAME_LENGTH))}
          placeholder="Nome"
          disabled={disabled}
          className="w-full rounded-xl border border-border-default bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary outline-none placeholder:text-text-placeholder transition-colors duration-200 focus:border-accent-tertiary/24 focus:bg-surface-hover focus:shadow-[0_0_0_1px_rgba(59,130,246,0.12)] disabled:cursor-not-allowed disabled:opacity-50"
        />

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value.slice(0, MAX_CONTENT_LENGTH))}
          placeholder="Escreva aqui..."
          disabled={disabled}
          className={`w-full resize-none rounded-xl border border-border-default bg-surface-secondary px-3.5 text-text-primary outline-none placeholder:text-text-placeholder focus:border-accent-tertiary/28 focus:bg-surface-hover focus:shadow-[0_0_0_1px_rgba(59,130,246,0.14)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 ${
            isCompact ? "min-h-[74px] py-2.5 text-sm leading-5" : "min-h-[96px] py-3 text-[15px] leading-6"
          }`}
          rows={isCompact ? 2 : 3}
        />
      </div>

      <div className={`${isCompact ? "mt-1.5" : "mt-2"} space-y-1.5`}>
        <input
          type="text"
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={handleTagKeyDown}
          onBlur={commitTagInput}
          placeholder="Tags"
          disabled={disabled}
          className="w-full rounded-xl border border-border-default bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary outline-none placeholder:text-text-placeholder transition-colors duration-200 focus:border-accent-tertiary/24 focus:bg-surface-hover focus:shadow-[0_0_0_1px_rgba(59,130,246,0.12)] disabled:cursor-not-allowed disabled:opacity-50"
        />

        {(selectedTags.length > 0 || tagInput.trim()) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full border border-[color:var(--badge-tertiary-border)] bg-[color:var(--badge-tertiary-bg)] px-2 py-1 text-[11px] font-medium text-[color:var(--badge-tertiary-text)]"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full transition-colors duration-200 hover:bg-black/8 dark:hover:bg-white/10"
                  aria-label={`Remove tag ${tag}`}
                >
                  <X size={10} />
                </button>
              </span>
            ))}

            <span className="text-[11px] text-text-secondary">
              {selectedTags.length}/{MAX_TAGS} tags
            </span>
          </div>
        )}
      </div>

      <div className={`flex items-center justify-between gap-3 ${isCompact ? "mt-2.5" : "mt-3"}`}>
        <div className="flex min-w-0 items-center gap-2 text-[11px] text-text-secondary transition-colors duration-200">
          {disabled && <span className="truncate text-orange-500">Login obrigatório</span>}
          {!disabled && selectedTags.length >= MAX_TAGS && (
            <span className="truncate text-text-secondary">Máximo de 3 tags</span>
          )}
          {!disabled && !displayName.trim() && (
            <span className="truncate text-text-secondary">Defina um nome anônimo</span>
          )}
          {!disabled && selectedTags.length === 0 && (
            <span className="truncate text-orange-500">Tag obrigatória</span>
          )}
          {remainingChars < 20 && remainingChars > 0 && (
            <span className="truncate text-accent-primary">{remainingChars} left</span>
          )}
        </div>
        <div className="flex gap-2 justify-end">
          {!isCompact && (
            <button
              type="button"
              onClick={handleClear}
              disabled={disabled || (!content && !tagInput && selectedTags.length === 0 && !displayName)}
              className="flex items-center gap-1.5 rounded-full border border-border-strong bg-surface-secondary px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50 transition-colors duration-200"
            >
              <X size={14} />
              Clear
            </button>
          )}
          <button
            type="submit"
            disabled={disabled || !isValid}
            className={`flex items-center gap-1.5 rounded-full border-2 text-xs font-semibold transition-all duration-200 ${
              canPublish
                ? "publish-ready border-accent-primary bg-accent-primary text-orange-500 shadow-[0_8px_18px_rgba(74,20,140,0.3)] hover:scale-[1.04] hover:shadow-[0_12px_24px_rgba(74,20,140,0.4)] hover:brightness-110 dark:border-accent-tertiary dark:bg-accent-tertiary dark:shadow-[0_8px_18px_rgba(255,191,0,0.28)] dark:hover:shadow-[0_12px_24px_rgba(255,191,0,0.36)] dark:hover:brightness-105"
                : "border-border-default bg-surface-secondary text-text-tertiary shadow-none"
            } disabled:cursor-not-allowed disabled:opacity-50 ${
              isCompact ? "px-3 py-1.5" : "px-3.5 py-1.5"
            }`}
          >
            <Plus size={14} />
            Publicar
          </button>
        </div>
      </div>
    </form>
  );
}

