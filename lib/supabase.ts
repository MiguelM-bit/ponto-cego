import { createClient } from "@supabase/supabase-js";

type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          username: string;
          avatar_url: string | null;
        };
        Insert: {
          id: string;
          username: string;
          avatar_url?: string | null;
        };
        Update: {
          username?: string;
          avatar_url?: string | null;
        };
        Relationships: [];
      };
      ideas: {
        Row: {
          id: string;
          content: string;
          user_id: string;
          display_name: string;
          badge_type: string | null;
          created_at: string;
        };
        Insert: {
          content: string;
          user_id: string;
          display_name: string;
          badge_type?: string | null;
          created_at?: string;
          id?: string;
        };
        Update: {
          content?: string;
          user_id?: string;
          display_name?: string;
          badge_type?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      tags: {
        Row: {
          id: string;
          name: string;
        };
        Insert: {
          id?: string;
          name: string;
        };
        Update: {
          name?: string;
        };
        Relationships: [];
      };
      idea_tags: {
        Row: {
          idea_id: string;
          tag_id: string;
        };
        Insert: {
          idea_id: string;
          tag_id: string;
        };
        Update: {
          idea_id?: string;
          tag_id?: string;
        };
        Relationships: [];
      };
      comments: {
        Row: {
          id: string;
          idea_id: string;
          user_id: string;
          display_name: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          idea_id: string;
          user_id: string;
          display_name: string;
          content: string;
          created_at?: string;
        };
        Update: {
          idea_id?: string;
          user_id?: string;
          display_name?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      reactions: {
        Row: {
          id: string;
          user_id: string;
          idea_id: string | null;
          comment_id: string | null;
          type: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          idea_id?: string | null;
          comment_id?: string | null;
          type: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          idea_id?: string | null;
          comment_id?: string | null;
          type?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase env missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)."
    );
  }

  return { url, anonKey };
}

let cachedClient: ReturnType<typeof createClient<Database>> | null = null;

export function getSupabaseClient() {
  if (cachedClient) {
    return cachedClient;
  }

  const { url, anonKey } = getSupabaseEnv();
  cachedClient = createClient<Database>(url, anonKey);

  return cachedClient;
}

export type SupabaseClient = ReturnType<typeof getSupabaseClient>;

export default getSupabaseClient;
