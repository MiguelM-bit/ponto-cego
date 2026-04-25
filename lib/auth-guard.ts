import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase";

type SessionValidationResult =
  | {
      valid: true;
      session: Session;
      user: User;
    }
  | {
      valid: false;
      reason:
        | "no-session"
        | "session-error"
        | "refresh-failed"
        | "profile-missing"
        | "profile-check-failed";
    };

type SessionValidationFailureReason = Extract<
  SessionValidationResult,
  { valid: false }
>["reason"];

const AUTH_TOKEN_KEY_PATTERN = /^sb-.*-auth-token$/;

function clearStorageCache(storage: Storage) {
  const keysToDelete: string[] = [];

  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key) {
      continue;
    }

    if (AUTH_TOKEN_KEY_PATTERN.test(key) || key.startsWith("pontocego:")) {
      keysToDelete.push(key);
    }
  }

  keysToDelete.forEach((key) => {
    storage.removeItem(key);
  });
}

export function clearClientAuthState() {
  if (typeof window === "undefined") {
    return;
  }

  clearStorageCache(window.localStorage);
  clearStorageCache(window.sessionStorage);
}

async function getActiveSession() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    return {
      session: null,
      reason: "session-error" as const,
    };
  }

  const session = data.session;

  if (!session) {
    return {
      session: null,
      reason: "no-session" as const,
    };
  }

  const nowInSeconds = Math.floor(Date.now() / 1000);
  const nearExpiration =
    typeof session.expires_at === "number" && session.expires_at <= nowInSeconds + 30;

  if (!nearExpiration) {
    return {
      session,
      reason: null,
    };
  }

  const { data: refreshedData, error: refreshError } = await supabase.auth.refreshSession();

  if (refreshError || !refreshedData.session) {
    return {
      session: null,
      reason: "refresh-failed" as const,
    };
  }

  return {
    session: refreshedData.session,
    reason: null,
  };
}

export async function validateSessionAndProfile(): Promise<SessionValidationResult> {
  const supabase = getSupabaseClient();
  const sessionResult = await getActiveSession();

  if (!sessionResult.session) {
    return {
      valid: false,
      reason: sessionResult.reason,
    };
  }

  const session = sessionResult.session;
  const authUserId = session.user.id;

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("id")
    .eq("id", authUserId)
    .maybeSingle();

  if (profileError) {
    return {
      valid: false,
      reason: "profile-check-failed",
    };
  }

  if (!profile) {
    return {
      valid: false,
      reason: "profile-missing",
    };
  }

  return {
    valid: true,
    session,
    user: session.user,
  };
}

export async function forceClientSignOut(options?: { redirectToLogin?: boolean }) {
  const redirectToLogin = options?.redirectToLogin ?? false;
  const supabase = getSupabaseClient();

  try {
    await supabase.auth.signOut({ scope: "local" });
  } finally {
    clearClientAuthState();
  }

  if (
    redirectToLogin &&
    typeof window !== "undefined" &&
    window.location.pathname !== "/login"
  ) {
    window.location.replace("/login");
  }
}

function getAuthValidationErrorMessage(reason: SessionValidationFailureReason) {
  switch (reason) {
    case "no-session":
      return "No active session.";
    case "session-error":
      return "Session could not be validated.";
    case "refresh-failed":
      return "Session refresh failed.";
    case "profile-missing":
      return "User profile does not exist.";
    case "profile-check-failed":
      return "Could not validate user profile.";
    default:
      return "Authentication validation failed.";
  }
}

export async function requireValidatedSessionUser(expectedUserId?: string | null) {
  const validation = await validateSessionAndProfile();

  if (!validation.valid) {
    if (validation.reason !== "no-session") {
      await forceClientSignOut({ redirectToLogin: true });
    }

    throw new Error(getAuthValidationErrorMessage(validation.reason));
  }

  if (expectedUserId && validation.user.id !== expectedUserId) {
    await forceClientSignOut({ redirectToLogin: true });
    throw new Error("Session user mismatch.");
  }

  return validation;
}