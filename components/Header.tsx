"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { isFirebaseConfigured } from "@/lib/firebase";

export function Header() {
  const { user, role, signOut, loading } = useAuth();
  const configured = isFirebaseConfigured();

  return (
    <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-nowrap items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6">
        <Link
          href="/"
          className="shrink-0 whitespace-nowrap text-xs font-semibold tracking-tight text-slate-900 sm:text-sm"
        >
          <span className="sm:hidden">Олимпиад</span>
          <span className="hidden sm:inline">
            Сүлжээний Компьютерын сүлжээний улсын XIV олимпиад
          </span>
        </Link>
        <nav className="flex shrink-0 flex-nowrap items-center gap-1.5 text-xs sm:gap-2 sm:text-sm">
          {!configured && (
            <span className="rounded-md bg-amber-50 px-2 py-1 text-amber-800">
              Firebase тохируулга шаардлагатай
            </span>
          )}
          {loading ? (
            <span className="text-slate-400">...</span>
          ) : user ? (
            <>
              {role !== "admin" && (
                <Link
                  href="/dashboard"
                  className="rounded-md px-3 py-1.5 text-slate-700 hover:bg-slate-100"
                >
                  Миний бүртгэл
                </Link>
              )}
              {role === "admin" && (
                <Link
                  href="/admin"
                  className="rounded-md px-3 py-1.5 text-slate-700 hover:bg-slate-100"
                >
                  Админ
                </Link>
              )}
              <button
                type="button"
                onClick={() => signOut()}
                className="rounded-md border border-slate-200 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
              >
                Гарах
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-md px-3 py-1.5 text-slate-700 hover:bg-slate-100"
              >
                Нэвтрэх
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-800"
              >
                Бүртгүүлэх
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
