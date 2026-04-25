"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const { signIn, signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const isLogin = mode === "login";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      if (isLogin) {
        await signIn(email, password);
        router.push("/");
        router.refresh();
        return;
      }

      const result = await signUp(email, password);

      if (result.requiresEmailConfirmation) {
        setMessage(
          "Conta criada. Enviamos um email de confirmacao para voce. Verifique a caixa de entrada e o spam antes de tentar login."
        );
        return;
      }

      setMessage("Conta criada e autenticada com sucesso. Redirecionando...");
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="glass-panel mx-auto w-full max-w-md rounded-2xl px-5 py-5 sm:px-6 sm:py-6 transition-colors duration-200">
      <h1 className="text-2xl font-semibold tracking-[-0.03em] text-text-primary transition-colors duration-200">
        {isLogin ? "Entre no PontoCego" : "Crie sua conta"}
      </h1>
      <p className="mt-1 text-sm text-text-secondary transition-colors duration-200">
        {isLogin
          ? "Use seu email para acessar a rede anonima do setor. Se a senha estiver incorreta, voce vera a mensagem na tela."
          : "Cadastro com email para publicar de forma anonima e segura. Voce precisara confirmar seu email."}
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <div>
          <label htmlFor="email" className="mb-1 block text-xs font-medium text-text-primary transition-colors duration-200">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
            className="w-full rounded-xl border border-border-default bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary outline-none placeholder:text-text-tertiary focus:border-accent-tertiary/24 focus:bg-surface-hover focus:shadow-[0_0_0_1px_rgba(59,130,246,0.12)] transition-colors duration-200"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-xs font-medium text-text-primary transition-colors duration-200">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={6}
            autoComplete={isLogin ? "current-password" : "new-password"}
            className="w-full rounded-xl border border-border-default bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary outline-none placeholder:text-text-tertiary focus:border-accent-tertiary/24 focus:bg-surface-hover focus:shadow-[0_0_0_1px_rgba(59,130,246,0.12)] transition-colors duration-200"
            placeholder="At least 6 characters"
          />
        </div>

        {error && (
          <p className="rounded-xl border border-[color:var(--status-danger-border)] bg-[color:var(--status-danger-bg)] px-3 py-2 text-sm text-[color:var(--status-danger-text)]">
            {error}
          </p>
        )}

        {message && (
          <p className="rounded-xl border border-[color:var(--status-success-border)] bg-[color:var(--status-success-bg)] px-3 py-2 text-sm text-[color:var(--status-success-text)]">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center rounded-full border border-accent-primary/18 bg-accent-primary px-3.5 py-2 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(251,146,60,0.14)] hover:scale-[1.01] hover:bg-accent-primary/90 disabled:cursor-not-allowed disabled:opacity-60 transition-all duration-200"
        >
          {loading ? "Aguarde..." : isLogin ? "Entrar" : "Criar conta"}
        </button>
      </form>

      <p className="mt-4 text-sm text-text-secondary transition-colors duration-200">
        {isLogin ? "Ainda nao tem conta? " : "Ja tem conta? "}
        <Link
          href={isLogin ? "/register" : "/login"}
          className="font-medium text-accent-primary hover:text-accent-primary/90 transition-colors duration-200"
        >
          {isLogin ? "Criar conta" : "Entrar"}
        </Link>
      </p>
    </section>
  );
}

