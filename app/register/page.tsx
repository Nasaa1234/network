"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  getFirebaseAuth,
  getFirestoreDb,
  isFirebaseConfigured,
} from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading: authLoading, role } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(role === "admin" ? "/admin" : "/dashboard");
    }
  }, [authLoading, user, role, router]);

  if (!isFirebaseConfigured()) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900">
          Firebase тохируулга (.env.local) оруулна уу.
        </p>
      </div>
    );
  }

  if (!authLoading && user) {
    return null;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Нууц үг хамгийн багадаа 6 тэмдэгт байна.");
      return;
    }
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(
        getFirebaseAuth(),
        email.trim(),
        password
      );
      const emailForDoc = cred.user.email ?? email.trim();
      await setDoc(doc(getFirestoreDb(), "users", cred.user.uid), {
        email: emailForDoc,
        role: "user",
        createdAt: serverTimestamp(),
      });
      router.replace("/dashboard");
    } catch (err: unknown) {
      const code = err && typeof err === "object" && "code" in err ? String((err as { code: string }).code) : "";
      if (code === "auth/email-already-in-use") {
        setError("Энэ и-мэйлээр бүртгэл аль хэдийн байна.");
      } else if (code === "permission-denied" || code === "firestore/permission-denied") {
        setError(
          "Firestore зөвшөөрөлгүй. Console → Firestore Database → Rules дээр firebase/firestore.rules-ийг оруулж Publish хийнэ үү."
        );
      } else {
        setError(
          code
            ? `Алдаа: ${code}. Console дээр Rules, төсөл (.env) таарах эсэхийг шалгана уу.`
            : "Бүртгүүлэхэд алдаа гарлаа. Дахин оролдоно уу."
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-semibold text-slate-900">Бүртгүүлэх</h1>
      <p className="mt-2 text-sm text-slate-600">
        Олимпиадын бүртгэлд оролцохын тулд энд бүртгэл үүсгэнэ үү.
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            И-мэйл
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-700">
            Нууц үг
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </div>
        {error && (
          <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {busy ? "Түр хүлээнэ үү..." : "Бүртгүүлэх"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        Бүртгэлтэй юу?{" "}
        <Link href="/login" className="font-medium text-slate-900 underline">
          Нэвтрэх
        </Link>
      </p>
    </div>
  );
}
