import type { ReactionType } from "@/lib/types";

export const REACTION_OPTIONS: Array<{
  emoji: string;
  type: ReactionType;
  label: string;
}> = [
  { emoji: "🦉", type: "owl_confirm", label: "Confirmar / Validar" },
  { emoji: "☕", type: "bitter_coffee", label: "Empatia" },
  { emoji: "🤡", type: "clown_fic", label: "Fanfic / Mentira" },
  { emoji: "🍿", type: "get_popcorn", label: "Acompanhando / Entretenimento" },
  { emoji: "📉", type: "system_down", label: "Deu ruim / Prejuízo" },
  { emoji: "🤫", type: "shhh", label: "Segredo / Sensível" },
];

export const REACTION_TYPES = REACTION_OPTIONS.map((reaction) => reaction.type);

export function createEmptyReactionMap() {
  return new Map<ReactionType, Set<string>>(
    REACTION_TYPES.map((type) => [type, new Set<string>()])
  );
}

export function getReactionCount(reactionMap?: Map<ReactionType, Set<string>>) {
  if (!reactionMap) {
    return 0;
  }

  return Array.from(reactionMap.values()).reduce(
    (total, userIds) => total + userIds.size,
    0
  );
}