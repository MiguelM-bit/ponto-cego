"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase";
import { clearClientAuthState, forceClientSignOut, validateSessionAndProfile } from "@/lib/auth-guard";

interface SignUpResult {
  requiresEmailConfirmation: boolean;
}

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  ) {
    const message = (error as { message: string }).message;

    if (message.toLowerCase().includes("email not confirmed")) {
      return "Seu email ainda nao foi confirmado. Verifique sua caixa de entrada e spam.";
    }

    if (message.toLowerCase().includes("invalid login credentials")) {
      return "Senha incorreta ou email nao cadastrado.";
    }

    if (
      message.toLowerCase().includes("already registered") ||
      message.toLowerCase().includes("user already registered")
    ) {
      return "Ja existe uma conta com este email. Tente fazer login ou utilize outro email.";
    }

    if (message.toLowerCase().includes("email address") && message.toLowerCase().includes("invalid")) {
      return "Email invalido. Verifique o formato e tente novamente.";
    }

    if (message.toLowerCase().includes("password") && message.toLowerCase().includes("at least")) {
      return "A senha precisa ter no minimo 6 caracteres.";
    }

    if (message.toLowerCase().includes("rate limit")) {
      return "Muitas tentativas. Aguarde alguns minutos e tente novamente.";
    }

    return message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Authentication request failed.";
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const isForceSignOutRef = useRef(false);

  const forceSignOut = useCallback(async (redirectToLogin: boolean) => {
    if (isForceSignOutRef.current) {
      return;
    }

    isForceSignOutRef.current = true;

    try {
      await forceClientSignOut({ redirectToLogin });
      setUser(null);
    } finally {
      isForceSignOutRef.current = false;
      setLoading(false);
    }
  }, []);

  const validateAndSyncUser = useCallback(async () => {
    const validation = await validateSessionAndProfile();

    if (validation.valid) {
      setUser(validation.user);
      return;
    }

    if (validation.reason === "no-session") {
      clearClientAuthState();
      setUser(null);
      return;
    }

    const isAuthScreen =
      typeof window !== "undefined" &&
      (window.location.pathname === "/login" || window.location.pathname === "/register");

    await forceSignOut(!isAuthScreen);
  }, [forceSignOut]);

  useEffect(() => {
    let isMounted = true;
    const supabase = getSupabaseClient();

    const runInitialValidation = async () => {
      try {
        await validateAndSyncUser();
      } catch {
        await forceSignOut(true);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void runInitialValidation();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) {
        return;
      }

      if (event === "SIGNED_OUT") {
        clearClientAuthState();
        setUser(null);
        setLoading(false);
        return;
      }

      if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED" || event === "SIGNED_IN" || event === "INITIAL_SESSION") {
        setLoading(true);
        void validateAndSyncUser().finally(() => {
          if (isMounted) {
            setLoading(false);
          }
        });
        return;
      }

      if (!session) {
        setUser(null);
      }

      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [forceSignOut, validateAndSyncUser]);

  const signIn = useCallback(async (email: string, password: string) => {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw new Error(getErrorMessage(error));
    }

    const validation = await validateSessionAndProfile();
    if (!validation.valid) {
      await forceClientSignOut({ redirectToLogin: false });

      if (validation.reason === "profile-missing") {
        throw new Error(
          "Sua conta nao esta habilitada na base de usuarios. Contate o suporte para restauracao."
        );
      }

      if (validation.reason === "profile-check-failed") {
        throw new Error("Nao foi possivel validar sua conta agora. Tente novamente em instantes.");
      }

      throw new Error("Sua sessao nao pode ser validada. Faca login novamente.");
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const supabase = getSupabaseClient();
    const usernameSeed = email.split("@")[0]?.trim().toLowerCase() || "user";

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: usernameSeed,
        },
        emailRedirectTo:
          typeof window !== "undefined" ? `${window.location.origin}/login` : undefined,
      },
    });

    if (error) {
      throw new Error(getErrorMessage(error));
    }

    const hasNoIdentity =
      Array.isArray(data.user?.identities) && data.user?.identities.length === 0;

    if (hasNoIdentity) {
      throw new Error(
        "Ja existe uma conta com este email. Tente fazer login ou utilize outro email."
      );
    }

    return {
      requiresEmailConfirmation: !data.session,
    } as SignUpResult;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await forceClientSignOut({ redirectToLogin: false });
      setUser(null);
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  }, []);

  const username = useMemo(() => {
    const email = user?.email;
    if (!email) {
      return null;
    }

    return email.split("@")[0] ?? null;
  }, [user?.email]);

  return {
    user,
    username,
    loading,
    signIn,
    signUp,
    signOut,
  };
}
