"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Camera,
  LogOut,
  Menu,
  Package,
  ScanLine,
  ScrollText,
  ShieldCheck,
  X,
} from "lucide-react";
import { api, toBn } from "./ui";

export type ShellUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type ScanItem = {
  id: number;
  name: string;
  unit: string;
  barcode: string | null;
  stock: {
    onHand: number;
    fefo: { expiryDate: string; qty: number; days: number } | null;
  };
};

const NAV = [
  { href: "/", label: "ড্যাশবোর্ড", en: "Dashboard", icon: Package },
  { href: "/stock-in", label: "স্টক ইন", en: "Requisition in", icon: ArrowDownToLine },
  { href: "/stock-out", label: "স্টক আউট", en: "Issue out", icon: ArrowUpFromLine },
  { href: "/ledger", label: "লেজার", en: "Movement", icon: ScrollText },
  { href: "/items", label: "আইটেম তালিকা", en: "Items", icon: ScanLine },
  { href: "/admin", label: "অ্যাডমিন", en: "Admin", icon: ShieldCheck, admin: true },
];

export function Shell({
  user,
  children,
}: {
  user: ShellUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hit, setHit] = useState<ScanItem | null>(null);
  const [miss, setMiss] = useState<string | null>(null);
  const [camOpen, setCamOpen] = useState(false);
  const [camMsg, setCamMsg] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ soon: number; expired: number } | null>(
    null,
  );
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  /* ---------------- barcode ---------------- */

  const doScan = useCallback(
    async (code: string) => {
      const value = code.trim();
      if (!value) return;
      try {
        const data = await api<{ items: ScanItem[]; match: ScanItem | null }>(
          `/api/items?barcode=${encodeURIComponent(value)}`,
        );
        if (data.match) {
          setHit(data.match);
          setMiss(null);
        } else if (data.items.length === 1) {
          setHit(data.items[0]);
          setMiss(null);
        } else {
          setHit(null);
          setMiss(`কোনো আইটেম পাওয়া যায়নি — কোড: ${value}`);
        }
      } catch (e) {
        setMiss((e as Error).message);
      }
    },
    [],
  );

  /* standing expiry warning — visible on every screen */
  useEffect(() => {
    api<{ totals: { soonBatches: number; expiredBatches: number } }>(
      "/api/stats",
    )
      .then((d) =>
        setAlert({
          soon: d.totals.soonBatches,
          expired: d.totals.expiredBatches,
        }),
      )
      .catch(() => undefined);
  }, [pathname]);

  /* USB scanners type fast and finish with Enter */
  useEffect(() => {
    let buf = "";
    let last = 0;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.tagName === "SELECT" ||
          t.isContentEditable)
      )
        return;
      const now = Date.now();
      if (now - last > 130) buf = "";
      last = now;
      if (e.key === "Enter") {
        if (buf.length >= 4) void doScan(buf);
        buf = "";
        return;
      }
      if (e.key.length === 1) buf += e.key;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doScan]);

  /* ---------------- camera ---------------- */

  const closeCam = useCallback(() => {
    stopRef.current?.();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamOpen(false);
    setCamMsg(null);
  }, []);

  async function openCam() {
    setCamOpen(true);
    setCamMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const W = window as unknown as {
        BarcodeDetector?: new (o: { formats: string[] }) => {
          detect: (
            src: HTMLVideoElement,
          ) => Promise<{ rawValue: string }[]>;
        };
      };
      if (!W.BarcodeDetector) {
        setCamMsg(
          "এই ব্রাউজারে ক্যামেরা স্ক্যান সাপোর্ট নেই (Chrome/Android ট্রাই করুন) — অথবা USB স্ক্যানার ব্যবহার করুন।",
        );
        return;
      }
      const detector = new W.BarcodeDetector({
        formats: ["ean_13", "ean_8", "code_128", "code_39", "upc_a", "qr_code"],
      });
      let stopped = false;
      const tick = async () => {
        if (stopped || !videoRef.current) return;
        try {
          const found = await detector.detect(videoRef.current);
          if (found[0]?.rawValue) {
            void doScan(found[0].rawValue);
            closeCam();
            return;
          }
        } catch {
          /* frame not ready */
        }
      };
      const id = window.setInterval(() => void tick(), 400);
      stopRef.current = () => {
        stopped = true;
        window.clearInterval(id);
      };
      void tick();
    } catch {
      setCamMsg("ক্যামেরা অনুমতি পাওয়া যায়নি — ব্রাউজার সেটিংস থেকে অনুমতি দিন।");
    }
  }

  useEffect(() => () => closeCam(), [closeCam]);

  /* ---------------- logout ---------------- */

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  const items = NAV.filter((n) => !n.admin || user.role === "admin");

  const navList = (
    <nav className="flex flex-col">
      {items.map((n) => {
        const active =
          n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
        const Icon = n.icon;
        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={() => setMobileOpen(false)}
            className={`group relative flex items-center gap-3 border-l-4 px-4 py-3 transition-colors ${
              active
                ? "border-signal bg-reagent text-paper"
                : "border-transparent text-paper/70 hover:bg-reagent-dark hover:text-paper"
            }`}
          >
            <Icon size={17} strokeWidth={1.8} />
            <span className="flex flex-col leading-none">
              <span className="font-display text-[13.5px] font-semibold">
                {n.label}
              </span>
              <span className="micro mt-1 text-paper/60 opacity-80 group-hover:opacity-100">
                {n.en}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-3 px-4 py-5 border-b border-paper/15">
      <svg viewBox="0 0 48 48" className="h-9 w-9 shrink-0" fill="none" aria-hidden>
        <rect x="7.5" y="4.5" width="33" height="39" stroke="currentColor" strokeWidth="2.6" />
        <path d="M13 13h22M13 19h22M13 25h13" stroke="currentColor" strokeWidth="2" />
        <path d="M4 33.5h40" stroke="currentColor" strokeWidth="2.4" strokeDasharray="3 3" />
        <path
          d="M13 30.5h22v9H13z"
          fill="currentColor"
          fillOpacity="0.3"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
      <div className="leading-tight">
        <div className="font-display text-[15px] font-extrabold tracking-tight">
          মিরপুর স্টক ডেস্ক
        </div>
        <div className="micro text-paper/55">Mirpur Branch · Store</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-[248px]">
      {/* ---------- fixed rail ---------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col bg-reagent text-paper lg:flex">
        {brand}
        <div className="flex-1 overflow-y-auto py-3">{navList}</div>
        <div className="border-t border-paper/15 px-4 py-4">
          <div className="micro text-paper/50">Signed in</div>
          <div className="mt-1.5 truncate font-display text-[13.5px] font-semibold">
            {user.name}
          </div>
          <div className="tnum truncate text-[11px] text-paper/60">
            {user.email}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span
              className="border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em]"
              style={{
                borderColor: user.role === "admin" ? "var(--color-signal)" : "rgba(244,240,228,.4)",
                color: user.role === "admin" ? "#f0c266" : "rgba(244,240,228,.75)",
              }}
            >
              {user.role}
            </span>
            <button
              onClick={logout}
              className="ml-auto flex items-center gap-1.5 text-[11px] uppercase tracking-[0.1em] text-paper/70 hover:text-paper"
            >
              <LogOut size={13} /> লগআউট
            </button>
          </div>
        </div>
      </aside>

      {/* ---------- mobile bar ---------- */}
      <div className="sticky top-0 z-50 flex items-center gap-3 border-b-2 border-ink bg-reagent px-4 py-2.5 text-paper lg:hidden">
        <button onClick={() => setMobileOpen((v) => !v)} aria-label="মেনু">
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <span className="font-display text-sm font-extrabold">মিরপুর স্টক ডেস্ক</span>
        <button
          onClick={logout}
          className="ml-auto text-[11px] uppercase tracking-widest text-paper/70"
        >
          লগআউট
        </button>
      </div>
      {mobileOpen && (
        <div className="fixed inset-x-0 top-[46px] z-40 border-b-2 border-ink bg-reagent text-paper lg:hidden">
          {navList}
        </div>
      )}

      {/* ---------- top strip: scanner + clock ---------- */}
      <header className="sticky top-[46px] z-30 border-b-2 border-ink bg-paper/95 backdrop-blur-sm lg:top-0">
        <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 sm:px-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void doScan(query);
              setQuery("");
            }}
            className="flex min-w-[240px] flex-1 items-center gap-2 border border-rule-strong bg-card px-3 py-1.5 focus-within:border-reagent"
          >
            <ScanLine size={16} className="text-reagent" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="বারকোড স্ক্যান করুন অথবা টাইপ করুন…  ( / চাপুন )"
              className="tnum w-full bg-transparent py-1 text-[13.5px] outline-none placeholder:text-muted/70"
            />
            <button
              type="button"
              onClick={openCam}
              title="ক্যামেরা দিয়ে স্ক্যান"
              className="text-muted hover:text-reagent"
            >
              <Camera size={16} />
            </button>
            <span className="micro hidden border-l border-rule pl-2 sm:block">
              ENTER
            </span>
          </form>
          <div className="tnum hidden text-[11px] text-muted md:block">
            {new Date().toLocaleDateString("en-GB", {
              weekday: "short",
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>
        </div>

        {(hit || miss) && (
          <div className="border-t border-rule bg-sheet px-4 py-2.5 sm:px-6">
            {miss && (
              <div className="flex items-center gap-3 text-[13px] text-stamp">
                <span className="border border-stamp px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest">
                  Not found
                </span>
                {miss}
              </div>
            )}
            {hit && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <span className="border border-ink bg-ink px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-paper">
                  Scanned
                </span>
                <span className="font-display text-sm font-bold">{hit.name}</span>
                <span className="tnum text-[12px] text-muted">
                  barcode {hit.barcode ?? "—"}
                </span>
                <span className="tnum text-[13px]">
                  <span className="micro mr-1">হাতে</span>
                  {hit.stock.onHand} {hit.unit}
                </span>
                {hit.stock.fefo && (
                  <span className="tnum text-[12px] text-signal">
                    FEFO {hit.stock.fefo.expiryDate} · {hit.stock.fefo.qty}{" "}
                    {hit.unit}
                  </span>
                )}
                <div className="ml-auto flex gap-2">
                  <Link
                    href={`/stock-out?item=${hit.id}`}
                    onClick={() => setHit(null)}
                    className="btn btn-stamp py-1!.5"
                  >
                    স্টক আউট
                  </Link>
                  <Link
                    href={`/stock-in?item=${hit.id}`}
                    onClick={() => setHit(null)}
                    className="btn btn-primary py-1!.5"
                  >
                    স্টক ইন
                  </Link>
                  <button
                    onClick={() => setHit(null)}
                    className="btn btn-ghost py-1!.5"
                  >
                    বন্ধ
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      {alert && (alert.soon > 0 || alert.expired > 0) && (
        <Link
          href="/"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-signal bg-signal-soft px-4 py-2 text-[13px] sm:px-6 lg:px-8"
        >
          <span className="micro" style={{ color: "var(--color-signal)" }}>
            Expiry alert · ১৫ দিন
          </span>
          <span className="text-ink">
            {toBn(alert.soon)} টি ব্যাচ ১৫ দিনের মধ্যে মেয়াদ শেষ হবে
            {alert.expired > 0 && (
              <>
                <span className="mx-1.5 opacity-40">·</span>
                <b style={{ color: "var(--color-stamp)" }}>
                  {toBn(alert.expired)} টি ব্যাচের মেয়াদ ইতিমধ্যে শেষ
                </b>
              </>
            )}
          </span>
          <span className="micro ml-auto text-reagent">রেজিস্টার দেখুন →</span>
        </Link>
      )}

      <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>

      <footer className="border-t border-rule px-4 py-6 text-[11px] text-muted sm:px-6 lg:px-8">
        মিরপুর ব্রাঞ্চ স্টোর লেজার · Internal system · FEFO issue · 15-day
        expiry alert · CSV / PDF export
      </footer>

      {/* ---------- camera modal ---------- */}
      {camOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          style={{ background: "rgba(7,51,48,.85)" }}
          onMouseDown={(e) => e.target === e.currentTarget && closeCam()}
        >
          <div className="w-full max-w-lg border-2 border-paper bg-paper p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
                ক্যামেরা স্ক্যান
              </h3>
              <button onClick={closeCam} aria-label="বন্ধ">
                <X size={18} />
              </button>
            </div>
            <video
              ref={videoRef}
              playsInline
              muted
              className="aspect-video w-full bg-ink object-cover"
            />
            {camMsg ? (
              <p className="mt-3 border-l-4 border-signal bg-signal-soft px-3 py-2 text-[13px]">
                {camMsg}
              </p>
            ) : (
              <p className="mt-3 text-[12px] text-muted">
                লেবেলের বারকোড ক্যামেরার সামনে ধরুন — স্বয়ংক্রিয়ভাবে পড়া হবে।
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
