"use client";

import type { PdfFileMeta } from "@/lib/types";

type Props = {
  files: PdfFileMeta[];
  /** Smaller iframe height for compact lists (e.g. upload queue). */
  compact?: boolean;
  /** File names only, each opens the PDF in a new tab (no iframe). */
  linksOnly?: boolean;
};

export function PdfPreviewList({ files, compact, linksOnly }: Props) {
  if (!files.length) return null;

  if (linksOnly) {
    return (
      <ul className="m-0 list-none space-y-1.5 p-0">
        {files.map((p) => (
          <li key={p.fullPath} className="min-w-0">
            <a
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="break-words text-slate-900 underline decoration-slate-400 underline-offset-2 hover:text-slate-700"
            >
              {p.name}
            </a>
          </li>
        ))}
      </ul>
    );
  }

  const h = compact ? "min-h-[200px] h-[220px]" : "min-h-[280px] h-[360px]";

  return (
    <div className="mt-3 space-y-4">
      {files.map((p) => (
        <div
          key={p.fullPath}
          className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
        >
          <div className={`${h} w-full bg-slate-100`}>
            <iframe
              title={p.name}
              src={`${p.url}#view=FitH`}
              className="h-full w-full border-0"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-3 py-2 text-xs text-slate-700">
            <span className="min-w-0 truncate font-medium" title={p.name}>
              {p.name}
            </span>
            <a
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 text-slate-900 underline"
            >
              Шинэ цонхонд нээх
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}
