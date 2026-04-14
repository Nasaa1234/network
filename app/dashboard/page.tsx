"use client";

import { CldUploadWidget } from "next-cloudinary";
import { useRouter } from "next/navigation";
import {
  FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";
import {
  deleteField,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { PdfPreviewList } from "@/components/PdfPreviewList";
import {
  cldClientConfig,
  isCloudinaryConfigured,
  pdfMetaFromUploadWidgetResult,
} from "@/lib/cloudinary";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import type { ParticipantType, PdfFileMeta, Submission } from "@/lib/types";

const statusLabel: Record<string, string> = {
  pending: "Хянагдаж байна",
  approved: "Баталгаажсан",
  rejected: "Татгалзсан",
};

/** Cloudinary Upload Widget `maxFileSize` is in bytes. */
const PDF_MAX_FILE_BYTES = 200 * 1024;

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, role } = useAuth();
  const [existing, setExisting] = useState<Submission | null>(null);
  const [loadSubmission, setLoadSubmission] = useState(true);
  const [lastname, setLastname] = useState("");
  const [firstname, setFirstname] = useState("");
  const [type, setType] = useState<ParticipantType>("student");
  const [school, setSchool] = useState("");
  const [major, setMajor] = useState("");
  const [workplace, setWorkplace] = useState("");
  const [phone, setPhone] = useState("");
  const [emailField, setEmailField] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadedPdfs, setUploadedPdfs] = useState<PdfFileMeta[]>([]);

  const refreshSubmission = useCallback(async () => {
    if (!user || !isFirebaseConfigured()) return;
    setLoadSubmission(true);
    try {
      const snap = await getDoc(doc(getFirestoreDb(), "submissions", user.uid));
      if (snap.exists()) {
        setExisting(snap.data() as Submission);
      } else {
        setExisting(null);
        if (user.email) setEmailField(user.email);
      }
    } catch {
      setExisting(null);
      setError("Ачаалахад алдаа гарлаа. Сүлжээ, дүрмийг шалгаад дахин оролдоно уу.");
    } finally {
      setLoadSubmission(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!authLoading && user && role === "admin") {
      router.replace("/admin");
    }
  }, [authLoading, user, role, router]);

  useEffect(() => {
    if (user) {
      void refreshSubmission();
    }
  }, [user, refreshSubmission]);

  useEffect(() => {
    if (!existing) return;
    setLastname(existing.lastname);
    setFirstname(existing.firstname);
    setType(existing.type);
    setSchool(existing.school ?? "");
    setMajor(existing.major ?? "");
    setWorkplace(existing.workplace ?? "");
    setPhone(existing.phone);
    setEmailField(existing.email ?? "");
    if (existing.status === "rejected") {
      setUploadedPdfs(existing.pdfFiles ?? []);
    } else {
      setUploadedPdfs([]);
    }
  }, [existing]);

  if (!isFirebaseConfigured()) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900">
          Firebase тохируулга (.env.local) оруулна уу.
        </p>
      </div>
    );
  }

  if (authLoading || !user || loadSubmission || role === "admin") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center text-slate-600">
        Ачааллаж байна...
      </div>
    );
  }

  const formLocked = Boolean(
    existing && existing.status !== "rejected"
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!user) return;
    if (type === "student") {
      if (!school.trim() || !major.trim()) {
        setError("Оюутны хувьд сургууль, мэргэжлээ бүрэн бөглөнө үү.");
        return;
      }
    }

    setBusy(true);
    try {
      const ref = doc(getFirestoreDb(), "submissions", user.uid);
      const preCheck = await getDoc(ref);

      if (!preCheck.exists()) {
        const payload: Omit<Submission, "submittedAt" | "updatedAt"> & {
          submittedAt: ReturnType<typeof serverTimestamp>;
          updatedAt: ReturnType<typeof serverTimestamp>;
        } = {
          userId: user.uid,
          lastname: lastname.trim(),
          firstname: firstname.trim(),
          type,
          phone: phone.trim(),
          email: emailField.trim(),
          pdfFiles: uploadedPdfs,
          status: "pending",
          submittedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (type === "student") {
          payload.school = school.trim();
          payload.major = major.trim();
        } else {
          const w = workplace.trim();
          if (w) payload.workplace = w;
        }
        await setDoc(ref, payload);
        await refreshSubmission();
        return;
      }

      const prev = preCheck.data() as Submission;
      if (prev.status !== "rejected") {
        setError(
          "Давхар илгээлт хийх боломжгүй. Татгалзсан тохиолдолд л мэдээллээ засаж дахин илгээнэ үү."
        );
        setExisting(prev);
        return;
      }

      const patch: Record<string, unknown> = {
        lastname: lastname.trim(),
        firstname: firstname.trim(),
        type,
        phone: phone.trim(),
        email: emailField.trim(),
        pdfFiles: uploadedPdfs,
        status: "pending",
        updatedAt: serverTimestamp(),
      };
      if (type === "student") {
        patch.school = school.trim();
        patch.major = major.trim();
        patch.workplace = deleteField();
      } else {
        patch.school = deleteField();
        patch.major = deleteField();
        const w = workplace.trim();
        patch.workplace = w ? w : deleteField();
      }

      await updateDoc(ref, patch);
      await refreshSubmission();
    } catch (err: unknown) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: string }).code)
          : "";
      if (code === "firestore/permission-denied" || code === "permission-denied") {
        setError("Firestore дүрэм илгээлтийг хорьж байна. Firestore Rules-ийг шалгаад Publish хийнэ үү.");
      } else {
        setError(
          code
            ? `Илгээхэд алдаа: ${code}. Сүлжээ, Firestore Rules-ийг шалгана уу.`
            : "Илгээхэд алдаа гарлаа. Дахин оролдоно уу."
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-900">Онлайн бүртгэл</h1>
      <p className="mt-2 text-sm text-slate-600">
        Мэдээллээ бөглөж илгээнэ үү. Татгалзсан тохиолдолд засварлаад дахин илгээнэ үү.
      </p>

      {existing && (
        <div
          className={`mt-6 rounded-xl border p-4 ${existing.status === "approved"
            ? "border-emerald-200 bg-emerald-50"
            : existing.status === "rejected"
              ? "border-rose-200 bg-rose-50"
              : "border-amber-200 bg-amber-50"
            }`}
        >
          {existing.status === "pending" && (
            <p className="mb-2 text-sm font-medium text-emerald-800">
              Мэдээлэл амжилттай илгээгдлээ. Хяналт хийгдэж байна.
            </p>
          )}
          {existing.status === "rejected" && (
            <p className="mb-2 text-sm font-medium text-rose-900">
              Татгалзсан тул доорх мэдээллээ засаж, PDF-ээ шалгаад дахин илгээнэ үү.
            </p>
          )}
          <p className="text-sm font-medium text-slate-900">
            Таны илгээлтийн төлөв:{" "}
            <span className="font-semibold">{statusLabel[existing.status] ?? existing.status}</span>
          </p>
          <p className="mt-1 text-sm text-slate-700">
            {existing.lastname} {existing.firstname} ·{" "}
            {existing.type === "student" ? "Оюутан" : "Инженер"}
          </p>
          {/* {existing.pdfFiles && existing.pdfFiles.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-medium text-slate-600">PDF баримтууд</p>
              <PdfPreviewList files={existing.pdfFiles} />
            </div>
          )} */}
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">Овог</label>
            <input
              required
              disabled={formLocked}
              value={lastname}
              onChange={(e) => setLastname(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Нэр</label>
            <input
              required
              disabled={formLocked}
              value={firstname}
              onChange={(e) => setFirstname(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 disabled:bg-slate-100"
            />
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-700">Төрөл</span>
          <div className="mt-2 flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-800">
              <input
                type="radio"
                name="ptype"
                checked={type === "student"}
                disabled={formLocked}
                onChange={() => setType("student")}
              />
              Оюутан
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-800">
              <input
                type="radio"
                name="ptype"
                checked={type === "engineer"}
                disabled={formLocked}
                onChange={() => setType("engineer")}
              />
              Инженер
            </label>
          </div>
        </div>

        {type === "student" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Сурч буй сургууль
              </label>
              <input
                required={!formLocked}
                disabled={formLocked}
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Сурч буй мэргэжил
              </label>
              <input
                required={!formLocked}
                disabled={formLocked}
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 disabled:bg-slate-100"
              />
            </div>
          </div>
        ) : (
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Ажлын газар / тодорхойлолт (текст){" "}
              <span className="font-normal text-slate-500">— сонголттой</span>
            </label>
            <input
              disabled={formLocked}
              value={workplace}
              onChange={(e) => setWorkplace(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 disabled:bg-slate-100"
            />
          </div>
        )}

        {!formLocked && isCloudinaryConfigured() && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
            <label className="block text-sm font-medium text-slate-700">
              PDF баримт
            </label>
            {type === "student" ? (
              <div className="mt-1 text-xs text-slate-600 space-y-1">
                <ul className="list-disc pl-5">
                  <li>Иргэний үнэмлэхийн E-Mongolia лавлагаа</li>
                  <li>Оюутны үнэмлэх болон сургуулийн тодорхойлолт</li>
                  <li>Оюутны дүнгийн жагсаалтыг хичээлийн жил / улирлаар гаргасан хувилбар</li>
                </ul>
              </div>
            ) : (
              <div className="mt-1 text-xs text-slate-600 space-y-1">
                <ul className="list-disc pl-5">
                  <li>Иргэний үнэмлэхийн E-Mongolia лавлагаа</li>
                  <li>Ажлын газрын тодорхойлолт</li>
                  <li>E-Mongolia дипломын лавлагаа</li>
                </ul>
              </div>
            )}


            <div className="mt-3">
              <CldUploadWidget
                config={cldClientConfig()}
                uploadPreset={process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET}
                options={{
                  sources: ["local"],
                  multiple: true,
                  maxFiles: 15,
                  resourceType: "raw",
                  clientAllowedFormats: ["pdf"],
                  maxFileSize: PDF_MAX_FILE_BYTES,
                }}
                onSuccess={(result) => {
                  const meta = pdfMetaFromUploadWidgetResult(result);
                  if (!meta) return;
                  setUploadedPdfs((prev) => {
                    if (prev.some((p) => p.fullPath === meta.fullPath)) return prev;
                    return [...prev, meta];
                  });
                }}
              >
                {({ open }) => (
                  <button
                    type="button"
                    onClick={() => open()}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50"
                  >
                    PDF оруулах
                  </button>
                )}
              </CldUploadWidget>
            </div>
            {uploadedPdfs.length > 0 && (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {uploadedPdfs.map((p) => (
                    <button
                      key={p.fullPath}
                      type="button"
                      onClick={() =>
                        setUploadedPdfs((prev) => prev.filter((x) => x.fullPath !== p.fullPath))
                      }
                      className="rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-800 hover:bg-rose-100"
                    >
                      {p.name} — хасах
                    </button>
                  ))}
                </div>
                <PdfPreviewList files={uploadedPdfs} compact />
              </div>
            )}
          </div>
        )}

        {!formLocked && !isCloudinaryConfigured() && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
            PDF оруулахын тулд .env.local дээр{" "}
            <span className="font-mono">NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME</span>,{" "}
            <span className="font-mono">NEXT_PUBLIC_CLOUDINARY_API_KEY</span>,{" "}
            <span className="font-mono">NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET</span>{" "}
            (unsigned, raw, зөвхөн PDF) тохируулна уу. Хэрэв PDF холбоос HTTP 401 өгвөл Cloudinary дээр upload preset (нийтэд нээлттэй эсэх) болон Security-ийн strict/signed delivery тохиргоог шалгана уу — зөвхөн API түлхүүр нэмснээр 401 автоматаар засагдахгүй.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">Утас</label>
            <input
              required
              disabled={formLocked}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">И-мэйл</label>
            <input
              type="email"
              required
              disabled={formLocked}
              value={emailField}
              onChange={(e) => setEmailField(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 disabled:bg-slate-100"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>
        )}

        <button
          type="submit"
          disabled={formLocked || busy}
          className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {formLocked
            ? "Илгээсэн"
            : busy
              ? "Илгээж байна..."
              : existing?.status === "rejected"
                ? "Дахин илгээх"
                : "Илгээх"}
        </button>
      </form>
    </div>
  );
}
