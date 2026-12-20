"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";

export type PickItem = {
  id: number;
  name: string;
  category: string;
  unit: string;
  barcode: string | null;
  stock: {
    onHand: number;
    fefo: { expiryDate: string; qty: number; days: number } | null;
    batches: { id: number; expiryDate: string; qty: number; days: number; status: string }[];
  };
};

export function ItemPicker({
  items,
  value,
  onChange,
  label = "আইটেম / Item",
}: {
  items: PickItem[];
  value: PickItem | null;
  onChange: (item: PickItem | null) => void;
  label?: string;
}) {
  const [text, setText] = useState(value?.name ?? "");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (value) setText(value.name);
  }, [value?.id, value?.name]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const filtered = useMemo(() => {
    const s = text.trim().toLowerCase();
    if (!s || (value && text === value.name)) return items.slice(0, 60);
    return items
      .filter(
        (i) =>
          i.name.toLowerCase().includes(s) ||
          i.category.toLowerCase().includes(s) ||
          (i.barcode ?? "").includes(s),
      )
      .slice(0, 60);
  }, [text, items, value]);

  return (
    <div ref={boxRef} className="relative">
      <div className="fieldbox">
        <span className="flabel">{label}</span>
        <div className="flex items-center gap-2 px-3 py-2.5">
          <Search size={15} className="shrink-0 text-reagent" />
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setOpen(true);
              if (value && e.target.value !== value.name) onChange(null);
            }}
            onFocus={() => setOpen(true)}
            placeholder="নাম লিখুন অথবা বারকোড স্ক্যান করুন…"
            className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted/70"
            autoComplete="off"
          />
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setText("");
              }}
              className="text-muted hover:text-stamp"
              aria-label="নির্বাচন মুছুন"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 max-h-[340px] overflow-y-auto border border-ink bg-card shadow-[6px_6px_0_rgba(23,27,24,.15)]">
          {filtered.length === 0 && (
            <div className="px-3 py-4 text-[13px] text-muted">
              কোনো আইটেম মেলেনি — অ্যাডমিন প্যানেল থেকে নতুন আইটেম যোগ করুন।
            </div>
          )}
          {filtered.map((i) => (
            <button
              key={i.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(i);
                setText(i.name);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-3 border-b border-rule px-3 py-2 text-left last:border-0 hover:bg-reagent-soft ${
                value?.id === i.id ? "bg-reagent-soft" : ""
              }`}
            >
              <span className="flex-1">
                <span className="block text-[13.5px] font-semibold leading-tight">
                  {i.name}
                </span>
                <span className="tnum block text-[11px] text-muted">
                  {i.category} · {i.barcode ?? "no barcode"}
                </span>
              </span>
              <span className="tnum shrink-0 text-right text-[12px]">
                <span
                  style={{
                    color:
                      i.stock.onHand === 0
                        ? "var(--color-stamp)"
                        : "var(--color-reagent)",
                  }}
                >
                  {i.stock.onHand}
                </span>
                <span className="block text-[10px] text-muted">{i.unit}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
