export interface IdeaUser {
  id: string;
  username: string;
  avatar_url: string | null;
}

export type BadgeType = "hot" | "gold-gossip" | "verified";

export interface Idea {
  id: string;
  content: string;
  user_id: string;
  display_name: string;
  badge_type: BadgeType | null;
  tags: string[];
  created_at: Date;
}

export interface Comment {
  id: string;
  idea_id: string;
  user_id: string;
  display_name: string;
  content: string;
  created_at: Date;
}

export type ReactionType =
  | 'owl_confirm'
  | 'bitter_coffee'
  | 'clown_fic'
  | 'get_popcorn'
  | 'system_down'
  | 'shhh';

export interface Reaction {
  id: string;
  user_id: string;
  idea_id: string | null;
  comment_id: string | null;
  type: ReactionType;
  created_at: Date;
}
