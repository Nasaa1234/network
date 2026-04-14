"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type QuerySnapshot,
} from "firebase/firestore";
import { PdfPreviewList } from "@/components/PdfPreviewList";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import type { Submission } from "@/lib/types";

const statusLabel: Record<string, string> = {
  pending: "Хянагдаж байна",
  approved: "Баталгаажсан",
  rejected: "Татгалзсан",
};

type Row = Submission & { id: string };

function firebaseErrCode(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    return String((err as { code: string }).code);
  }
  return "";
}

function submittedAtMs(v: unknown): number {
  if (v != null && typeof v === "object" && "toMillis" in v) {
    const t = v as { toMillis?: () => number };
    if (typeof t.toMillis === "function") return t.toMillis();
  }
  return 0;
}

function rowsFromSnapshot(snap: QuerySnapshot): Row[] {
  const list: Row[] = [];
  snap.forEach((d) => {
    list.push({ id: d.id, ...(d.data() as Submission) });
  });
  return list.sort((a, b) => submittedAtMs(b.submittedAt) - submittedAtMs(a.submittedAt));
}

function SubmissionDetails({ r }: { r: Row }) {
  return (
    <div className="max-w-md space-y-1.5 text-xs text-slate-700">
      <p>
        <span className="font-medium text-slate-600">Утас:</span> {r.phone || "—"}
      </p>
      <p>
        <span className="font-medium text-slate-600">И-мэйл:</span> {r.email || "—"}
      </p>
      {r.type === "student" ? (
        <>
          <p>
            <span className="font-medium text-slate-600">Сургууль:</span> {r.school ?? "—"}
          </p>
          <p>
            <span className="font-medium text-slate-600">Мэргэжил:</span> {r.major ?? "—"}
          </p>
        </>
      ) : (
        <p>
          <span className="font-medium text-slate-600">Ажлын газар:</span> {r.workplace ?? "—"}
        </p>
      )}
      <p className="break-all font-mono text-[11px] text-slate-500" title="Firestore баримтын ID = Auth UID">
        <span className="font-sans font-medium text-slate-600">UID:</span> {r.userId || r.id}
      </p>
    </div>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const { user, role, loading: authLoading } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadHint, setLoadHint] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isFirebaseConfigured()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    setLoadHint(null);
    const db = getFirestoreDb();
    const col = collection(db, "submissions");
    try {
      try {
        const q = query(col, orderBy("submittedAt", "desc"));
        const snap = await getDocs(q);
        setRows(rowsFromSnapshot(snap));
      } catch (firstErr: unknown) {
        const code = firebaseErrCode(firstErr);
        const snap = await getDocs(col);
        setRows(rowsFromSnapshot(snap));
        if (code === "failed-precondition") {
          setLoadHint(
            "submittedAt-аар эрэмбэлэх индекс байхгүй байсан тул бүх баримтыг татаж, хуудсан дээр эрэмбэллээ. Firestore → Indexes дээр санал болгосон индексийг үүсгэж болно."
          );
        }
      }
    } catch (err: unknown) {
      const code = firebaseErrCode(err);
      const msg = err instanceof Error ? err.message : String(err);
      setRows([]);
      if (code === "permission-denied" || code === "firestore/permission-denied") {
        setLoadError(
          "Илгээлт унших эрхгүй. Жагсаалт авахын тулд Auth token дээр admin claim хэрэгтэй: Firebase Console → Service account JSON татаж, төсөлд scripts/set-admin-claim.cjs ажиллуулна (README/скриптийн тайлбар). Дараа нь firebase/firestore.rules Publish, апп дээр Гарах → дахин Нэвтрэх. Мөн users дээр role=admin, .env төсөл таарах эсэхийг шалгана."
        );
      } else {
        setLoadError(code ? `${code}: ${msg}` : msg);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!authLoading && user && role !== "admin") {
      router.replace("/dashboard");
    }
  }, [authLoading, user, role, router]);

  useEffect(() => {
    if (user && role === "admin") {
      void load();
    }
  }, [user, role, load]);

  if (!isFirebaseConfigured()) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900">
          Firebase тохируулга (.env.local) оруулна уу.
        </p>
      </div>
    );
  }

  if (authLoading || !user || role !== "admin") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-slate-600">
        Ачааллаж байна...
      </div>
    );
  }

  async function setStatus(id: string, status: "approved" | "rejected") {
    setBusyId(id);
    try {
      await updateDoc(doc(getFirestoreDb(), "submissions", id), {
        status,
        updatedAt: serverTimestamp(),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-900">Админ самбар</h1>

      {!loading && loadError && (
        <p className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          {loadError}
        </p>
      )}
      {!loading && loadHint && (
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          {loadHint}
        </p>
      )}

      {loading ? (
        <p className="mt-8 text-slate-600">Ачааллаж байна...</p>
      ) : !loadError && rows.length === 0 ? (
        <p className="mt-8 text-slate-600">Одоогоор илгээлт алга.</p>
      ) : rows.length > 0 ? (
        <div className="mt-8 space-y-4 lg:hidden">
          {rows.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">
                    {r.lastname} {r.firstname}
                  </p>
                  <p className="text-xs text-slate-600">
                    {r.type === "student" ? "Оюутан" : "Инженер"}
                  </p>
                </div>
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${r.status === "approved"
                      ? "bg-emerald-100 text-emerald-800"
                      : r.status === "rejected"
                        ? "bg-rose-100 text-rose-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                >
                  {statusLabel[r.status] ?? r.status}
                </span>
              </div>
              <div className="mt-3 border-t border-slate-100 pt-3">
                <SubmissionDetails r={r} />
              </div>
              <div className="mt-3 text-xs text-slate-600">
                <span className="font-medium text-slate-600">Файл:</span>{" "}
                {r.pdfFiles?.length ? (
                  <div className="mt-2 max-w-full">
                    <PdfPreviewList files={r.pdfFiles} linksOnly />
                  </div>
                ) : (
                  "Файл байхгүй"
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  disabled={busyId === r.id || r.status === "approved"}
                  onClick={() => setStatus(r.id, "approved")}
                  className="rounded-md bg-emerald-700 px-2.5 py-1 text-xs text-white hover:bg-emerald-800 disabled:opacity-40"
                >
                  Батлах
                </button>
                <button
                  type="button"
                  disabled={busyId === r.id || r.status === "rejected"}
                  onClick={() => setStatus(r.id, "rejected")}
                  className="rounded-md border border-rose-300 px-2.5 py-1 text-xs text-rose-800 hover:bg-rose-50 disabled:opacity-40"
                >
                  Татгалзах
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {!loading && rows.length > 0 && (
        <div className="mt-8 hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm lg:block">
          <table className="min-w-[900px] w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">Овог, нэр</th>
                <th className="px-4 py-3">Бүртгэлийн мэдээлэл</th>
                <th className="px-4 py-3">Төрөл</th>
                <th className="px-4 py-3">Төлөв</th>
                <th className="px-4 py-3">Файл</th>
                <th className="px-4 py-3">{"\u04ae\u0439\u043b\u0434\u044d\u043b"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="px-4 py-3 text-slate-900">
                    <span className="font-medium">
                      {r.lastname} {r.firstname}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <SubmissionDetails r={r} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                    {r.type === "student" ? "Оюутан" : "Инженер"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${r.status === "approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : r.status === "rejected"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                    >
                      {statusLabel[r.status] ?? r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {r.pdfFiles?.length ? (
                      <PdfPreviewList files={r.pdfFiles} linksOnly />
                    ) : (
                      <span>Файл байхгүй</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                      <button
                        type="button"
                        disabled={busyId === r.id || r.status === "approved"}
                        onClick={() => setStatus(r.id, "approved")}
                        className="rounded-md bg-emerald-700 px-2.5 py-1 text-xs text-white hover:bg-emerald-800 disabled:opacity-40"
                      >
                        Батлах
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id || r.status === "rejected"}
                        onClick={() => setStatus(r.id, "rejected")}
                        className="rounded-md border border-rose-300 px-2.5 py-1 text-xs text-rose-800 hover:bg-rose-50 disabled:opacity-40"
                      >
                        Татгалзах
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
