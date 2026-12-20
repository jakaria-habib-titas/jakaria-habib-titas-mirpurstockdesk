"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Mode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "কিছু একটা সমস্যা হয়েছে।");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("নেটওয়ার্ক সমস্যা — আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  function fillDemo() {
    setMode("login");
    setEmail("admin@mirpur.diag");
    setPassword("admin1234");
    setError(null);
  }

  return (
    <main className="min-h-screen grid lg:grid-cols-[1.15fr_1fr]">
      {/* ---------- plate: the branch store ---------- */}
      <section className="relative min-h-[34vh] lg:min-h-screen overflow-hidden bg-reagent-dark">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="images/store.jpg"
          alt="মিরপুর ব্রাঞ্চের স্টোর রুম"
          className="absolute inset-0 h-full w-full object-cover opacity-70 mix-blend-luminosity"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,51,48,.92) 0%, rgba(7,51,48,.55) 45%, rgba(12,80,73,.88) 100%)",
          }}
        />
        <div className="relative h-full flex flex-col justify-between p-7 sm:p-10 lg:p-14 text-paper">
          <div className="flex items-start justify-between gap-6">
            <div className="flex items-center gap-3">
              <Mark className="h-11 w-11 text-paper" />
              <div>
                <div className="micro text-paper/70!">Diagnostic Centre · Mirpur</div>
                <div className="font-display text-sm tracking-[0.22em] uppercase mt-1">
                  Store Ledger
                </div>
              </div>
            </div>
            <div className="hidden sm:block text-right tnum text-[11px] text-paper/70 leading-relaxed">
              FORM R–01
              <br />
              REV. 2026
            </div>
          </div>

          <div className="max-w-xl">
            <h1 className="font-display font-black leading-[0.92] text-[clamp(2.6rem,7vw,5.2rem)] tracking-[-0.03em]">
              মিরপুর
              <br />
              স্টক ডেস্ক
            </h1>
            <p className="mt-5 text-paper/85 text-[15px] leading-relaxed max-w-md">
              রিকোজিশন অনুযায়ী স্টক ইন, FEFO অনুযায়ী স্টক আউট, মেয়াদোত্তীর্ণ
              সতর্কতা এবং প্রতিটি মুভমেন্টের পূর্ণ হিসাব — একটি স্থানে।
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-[11px] tnum">
              {["FEFO ISSUE", "15-DAY EXPIRY ALERT", "BARCODE READY", "CSV / PDF"].map(
                (t) => (
                  <span
                    key={t}
                    className="border border-paper/40 px-2.5 py-1 tracking-[0.12em]"
                  >
                    {t}
                  </span>
                ),
              )}
            </div>
          </div>

          <div className="hidden lg:block micro text-paper/50!">
            Internal use only · শুধু ইন্টারনেল ব্যবহার
          </div>
        </div>
      </section>

      {/* ---------- the form ---------- */}
      <section className="flex items-center justify-center px-5 py-12 sm:px-10 bg-paper">
        <div className="w-full max-w-[420px]">
          <div className="flex border-b-2 border-ink mb-8">
            {(["login", "register"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={`flex-1 pb-2.5 font-display text-[11px] font-bold uppercase tracking-[0.16em] transition-colors ${
                  mode === m
                    ? "text-ink border-b-4 border-reagent -mb-[3px]"
                    : "text-muted hover:text-ink"
                }`}
              >
                {m === "login" ? "লগইন" : "রেজিস্টার"}
              </button>
            ))}
          </div>

          <h2 className="font-display font-extrabold text-3xl tracking-tight">
            {mode === "login" ? "স্বাগতম" : "নতুন ইউজার"}
          </h2>
          <p className="text-sm text-muted mt-1.5 mb-7 leading-relaxed">
            {mode === "login"
              ? "আপনার ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন। Gmail ঠিকানাও চলবে।"
              : "যেকোনো ইমেইল দিয়ে রেজিস্ট্রেশন করুন — অ্যাডমিন অনুমোদনের পরে কাজ শুরু।"}
          </p>

          <form onSubmit={submit} className="space-y-6">
            {mode === "register" && (
              <div className="fieldbox">
                <span className="flabel">পূর্ণ নাম / Full name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="মোঃ ..."
                  autoComplete="name"
                />
              </div>
            )}

            <div className="fieldbox">
              <span className="flabel">ইমেইল / E-mail</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com"
                autoComplete="email"
                className="tnum text-[15px]!"
              />
            </div>

            <div className="fieldbox">
              <span className="flabel">পাসওয়ার্ড / Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
            </div>

            {error && (
              <p className="border-l-4 border-stamp bg-stamp-soft px-3 py-2 text-[13px] text-stamp">
                {error}
              </p>
            )}

            <button className="btn btn-primary w-full" disabled={busy}>
              {busy
                ? "অপেক্ষা করুন…"
                : mode === "login"
                  ? "প্রবেশ করুন"
                  : "রেজিস্টার করুন"}
            </button>
          </form>

          <div className="mt-8 border border-dashed border-rule-strong p-4">
            <div className="micro mb-2">Demo credential — internal</div>
            <div className="tnum text-[13px] leading-relaxed">
              admin@mirpur.diag / admin1234
              <br />
              rahima@mirpur.diag / staff1234
            </div>
            <button
              onClick={fillDemo}
              className="mt-3 micro text-reagent! underline underline-offset-4 hover:text-ink!"
            >
              ডেমো তথ্য বসান
            </button>
          </div>

          <p className="mt-6 text-[11px] text-muted leading-relaxed">
            এটি ইন্টারনাল সিস্টেম — যিনি এই ঠিকানাটি পাবেন তিনিই ব্যবহার করতে
            পারবেন। সব ডাটা সার্ভারে সংরক্ষিত থাকে।
          </p>
        </div>
      </section>
    </main>
  );
}

/** Desk mark: a ruled sheet with a scan line. */
function Mark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden>
      <rect
        x="7.5"
        y="4.5"
        width="33"
        height="39"
        stroke="currentColor"
        strokeWidth="2.4"
      />
      <path d="M13 13h22M13 19h22M13 25h13" stroke="currentColor" strokeWidth="2" />
      <path
        d="M4 33.5h40"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeDasharray="3 3"
      />
      <path
        d="M13 30.5h22v9H13z"
        fill="currentColor"
        fillOpacity="0.25"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}
