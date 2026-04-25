"use client";

import Link from "next/link";
import { Bell, Search } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

export function Navbar() {
  const { user, loading, signOut } = useAuth();

  return (
    <nav className="sticky top-0 z-50 border-b border-border-default bg-surface-primary shadow-[0_1px_0_rgba(0,0,0,0.02)] transition-colors duration-200">
      <div className="mx-auto flex max-w-[720px] items-center justify-between px-4 py-3">
        <Link href="/" className="group flex items-center gap-2.5">
          <div
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border-strong bg-surface-secondary shadow-[0_4px_12px_rgba(0,0,0,0.1)] transition-transform duration-200 group-hover:scale-[1.05] dark:shadow-[0_4px_12px_rgba(255,194,26,0.08)]"
          >
            <img
              src="/logo-light.svg"
              alt="PontoCego logo"
              className="h-6 w-6 block dark:hidden"
            />
            <img
              src="/logo-dark.svg"
              alt="PontoCego logo"
              className="h-6 w-6 hidden dark:block"
            />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight text-text-primary leading-tight">
              PONTOCEGO
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />

          <button
            type="button"
            aria-label="Search"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-default bg-surface-secondary text-text-secondary transition-colors duration-200 hover:bg-surface-hover hover:text-text-primary"
          >
            <Search size={16} />
          </button>

          <button
            type="button"
            aria-label="Notifications"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-default bg-surface-secondary text-text-secondary transition-colors duration-200 hover:bg-surface-hover hover:text-text-primary"
          >
            <Bell size={16} />
          </button>

          {user ? (
            <UserMenu user={user} onSignOut={signOut} />
          ) : (
            <>
              <Link
                href="/register"
                className="inline-flex items-center rounded-full border border-border-strong bg-surface-secondary px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors duration-200 hover:bg-surface-hover"
              >
                Criar conta
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center rounded-full border border-accent-primary/16 bg-accent-primary/14 px-3 py-1.5 text-xs font-medium text-accent-primary transition-colors duration-200 hover:bg-accent-primary/22"
              >
                {loading ? "..." : "Entrar"}
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
