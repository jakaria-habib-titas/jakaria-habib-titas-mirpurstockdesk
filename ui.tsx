"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

/* ------------------------------------------------------------------ */
/*  fetch helper                                                       */
/* ------------------------------------------------------------------ */

export async function api<T = unknown>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers:
      init?.body && typeof init.body === "string"
        ? { "content-type": "application/json", ...(init?.headers ?? {}) }
        : init?.headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      (data as { error?: string }).error ?? `Request failed (${res.status})`,
    );
    (err as Error & { payload?: unknown }).payload = data;
    throw err;
  }
  return data as T;
}

/* ------------------------------------------------------------------ */
/*  number / date helpers                                              */
/* ------------------------------------------------------------------ */

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export function toBn(n: number | string) {
  return String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function daysLeft(expiry: string): number {
  const [y, m, d] = expiry.split("-").map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1);
  const now = new Date();
  const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - t0.getTime()) / 86_400_000);
}

export function statusOf(expiry: string): "expired" | "soon" | "ok" {
  const d = daysLeft(expiry);
  if (d < 0) return "expired";
  if (d <= 15) return "soon";
  return "ok";
}

export const STATUS_COLOR: Record<string, string> = {
  expired: "#c0361a",
  soon: "#b87503",
  ok: "#0c5049",
};

export function todayISO(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

/* ------------------------------------------------------------------ */
/*  expiry chip — the FEFO countdown stamp                             */
/* ------------------------------------------------------------------ */

export function ExpiryChip({
  expiry,
  size = "md",
}: {
  expiry: string;
  size?: "sm" | "md";
}) {
  const d = daysLeft(expiry);
  const status = statusOf(expiry);
  const bg =
    status === "expired"
      ? "var(--color-stamp-soft)"
      : status === "soon"
        ? "var(--color-signal-soft)"
        : "transparent";
  const fg =
    status === "expired"
      ? "var(--color-stamp)"
      : status === "soon"
        ? "var(--color-signal)"
        : "var(--color-muted)";
  const border =
    status === "ok" ? "var(--color-rule)" : fg;

  return (
    <span
      className={`inline-flex items-baseline gap-1.5 border font-display font-bold uppercase tracking-[0.08em] ${
        size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-[11px]"
      }`}
      style={{ background: bg, color: fg, borderColor: border }}
      title={`এক্সপায়ারেশন: ${expiry}`}
    >
      <span className="tnum font-medium normal-case tracking-normal">
        {expiry}
      </span>
      <span className="opacity-60">·</span>
      <span>
        {d < 0
          ? `${toBn(Math.abs(d))} দিন আগে শেষ`
          : d === 0
            ? "আজই শেষ"
            : `${toBn(d)} দিন বাকি`}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  modal + stamp                                                      */
/* ------------------------------------------------------------------ */

export function Modal({
  open,
  onClose,
  title,
  children,
  width = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto p-4 sm:p-8"
      style={{ background: "rgba(23,27,24,.55)" }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className={`slide-up w-full ${width} border border-ink bg-paper shadow-[10px_10px_0_rgba(23,27,24,.18)]`}
      >
        <div className="flex items-center justify-between border-b-2 border-ink bg-sheet px-5 py-3">
          <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="font-display text-lg leading-none text-muted hover:text-stamp"
            aria-label="বন্ধ করুন"
          >
            ✕
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/** Rubber stamp that thumps onto the sheet after a save. */
export function StampOverlay({
  label,
  sub,
}: {
  label: string;
  sub?: string;
}) {
  if (!label) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[300] flex items-center justify-center">
      <div
        className="stamp border-[5px] px-8 py-4 text-center"
        style={{
          color: "var(--color-stamp)",
          borderColor: "var(--color-stamp)",
          background: "rgba(244,240,228,.82)",
          boxShadow: "inset 0 0 0 2px rgba(192,54,26,.35)",
        }}
      >
        <div className="font-display text-3xl font-black uppercase tracking-[0.18em]">
          {label}
        </div>
        {sub && (
          <div className="tnum mt-1 text-[12px] tracking-[0.1em] opacity-80">
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  small parts                                                        */
/* ------------------------------------------------------------------ */

export function SectionHead({
  title,
  sub,
  right,
}: {
  title: string;
  sub?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-2">
      <div>
        <h2 className="font-display text-base font-extrabold uppercase tracking-[0.1em]">
          {title}
        </h2>
        {sub && <p className="mt-0.5 text-[12px] text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <div className="border border-dashed border-rule-strong px-4 py-8 text-center text-sm text-muted">
      {text}
    </div>
  );
}

/** Row-edge FEFO bar: 4px of expiry colour on the first cell. */
export function edgeStyle(expiry: string): React.CSSProperties {
  const s = statusOf(expiry);
  return {
    borderLeft: `4px solid ${
      s === "expired"
        ? "var(--color-stamp)"
        : s === "soon"
          ? "var(--color-signal)"
          : "transparent"
    }`,
  };
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 4200);
    return () => clearTimeout(t);
  }, [msg]);
  const node = msg ? (
    <div className="fixed bottom-5 left-1/2 z-[300] w-[min(92vw,520px)] -translate-x-1/2">
      <div
        className="drawer-in border-l-4 bg-ink px-4 py-3 text-sm text-paper shadow-lg"
        style={{ borderColor: "var(--color-signal)" }}
      >
        {msg}
      </div>
    </div>
  ) : null;
  return { show: setMsg, node };
}
