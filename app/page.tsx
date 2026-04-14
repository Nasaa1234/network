import { Countdown } from "@/components/Countdown";

export default function HomePage() {
  return (
    <div className="relative">


      <div className="relative mx-auto max-w-3xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          Монгол Улсын их, дээд сургууль ·2026
        </p>
        <h1 className="mt-4 text-balance text-center text-2xl font-bold leading-tight text-slate-900 sm:text-3xl md:text-4xl">
          Компьютерын сүлжээний улсын XIV олимпиад
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-center text-sm leading-relaxed text-slate-600 sm:text-base">
          <span className="font-medium text-slate-800">
            Компьютерын сүлжээний улсын XIV олимпиадын бүртгэл.
          </span>{" "}
          Зорилго: компьютерын сүлжээ, кибер аюулгүй байдлын салбарын мэргэжилтнүүдийн чадавхыг
          нэмэгдүүлэх, мэргэжлийг сурталчлах, судлаач, инженер, оюутнуудын бүтээлч чадварыг
          нийгэмд таниулах, эрдэм шинжилгээ, судалгааны ажлыг дэмжихэд оршино.
        </p>

        <div className="mt-10">
          <Countdown />
        </div>

        <section className="mt-16 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">I шат — онлайн бүртгэл</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Олимпиадын I шатанд оролцогч{" "}
            <strong>2026 оны 4 дугаар сарын 16–30-ны хооронд</strong>{" "}
            <a
              href="https://olympiad.sict.edu.mn"
              className="font-medium text-sky-800 underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              olympiad.sict.edu.mn
            </a>{" "}
            хаягаар бүртгүүлнэ. Оролцогч материалаа (.pdf) маягтад хавсаргана: овог, нэр, төрөл
            (инженер эсвэл оюутан), оюутны хувьд сургууль болон мэргэжил, утас, и-мэйл, иргэний
            үнэмлэхний E-Mongolia лавлагаа, оюутны үнэмлэх болон сургуулийн тодорхойлолт, дүнгийн
            жагсаалт гэх мэт. Инженерийн хувьд ажлын газрын тодорхойлолт, E-Mongolia дипломын
            лавлагаа зэргийг PDF-ээр илгээнэ.
          </p>
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-950">
            <strong>Анхааруулга:</strong> бүртгэлийн материал дутуу, бүрэн бус мэдээлэлтэй
            оролцогчийн эрхийг баталгаажуулж мандат олгох боломжгүй.
          </p>
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">Хуваарь</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            <li>
              <span className="font-medium text-slate-800">I шат (танхим)</span> — 2026 оны 5
              дугаар сарын 2
            </li>
            <li>
              <span className="font-medium text-slate-800">II шат (танхим)</span> — 2026 оны 5
              дугаар сарын 9 (оюутан: 20, инженер: 10 оролцогч)
            </li>
            <li>
              <span className="font-medium text-slate-800">Эрдэм шинжилгээний хурал</span> — 2026
              оны 5 дугаар сарын 9
            </li>
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            Оюутан ангилалд 1–4-р курсын оюутан оролцоно (мэргэжил харгалзахгүй). Чөлөөт, эсвэл 4
            жилээс дээш суралцагчид оюутан ангилалд орохгүй. Инженер ангилалд их, дээд сургууль төгссөн эсвэл салбартаа ажиллаж буй мэргэжилтэн оролцох боломжтой.
          </p>
          <p className="mt-3 text-sm text-slate-600">
            I шатны эхлэх цаг, нэмэлт мэдээллийг{" "}
            <a
              href="https://www.sict.edu.mn"
              className="font-medium text-sky-800 underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              sict.edu.mn
            </a>{" "}
            хаягаар мэдээлнэ.
          </p>
        </section>
      </div>
    </div>
  );
}
