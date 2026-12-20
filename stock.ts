import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { batches, items, stockOuts, users, type Item } from "@/db/schema";

export const WARN_DAYS = 15;

/** Days remaining until a YYYY-MM-DD date (0 = today, negative = past). */
export function daysLeft(expiry: string): number {
  const [y, m, d] = expiry.split("-").map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1);
  const today = new Date();
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target.getTime() - t0.getTime()) / 86_400_000);
}

export function expiryStatus(expiry: string): "expired" | "soon" | "ok" {
  const d = daysLeft(expiry);
  if (d < 0) return "expired";
  if (d <= WARN_DAYS) return "soon";
  return "ok";
}

export type OpenBatch = {
  id: number;
  expiryDate: string;
  qty: number;
  days: number;
  status: "expired" | "soon" | "ok";
};

export type ItemStock = {
  onHand: number;
  fefo: OpenBatch | null; // earliest-expiring open batch → "হাতে আছে"
  batches: OpenBatch[]; // FEFO order
  expiredQty: number;
  expiringQty: number;
};

const EMPTY: ItemStock = {
  onHand: 0,
  fefo: null,
  batches: [],
  expiredQty: 0,
  expiringQty: 0,
};

function toOpenBatch(b: {
  id: number;
  expiryDate: string | Date;
  qtyRemaining: number;
}): OpenBatch {
  const expiry =
    typeof b.expiryDate === "string"
      ? b.expiryDate
      : (b.expiryDate as Date).toISOString().slice(0, 10);
  const days = daysLeft(expiry);
  return {
    id: b.id,
    expiryDate: expiry,
    qty: b.qtyRemaining,
    days,
    status: days < 0 ? "expired" : days <= WARN_DAYS ? "soon" : "ok",
  };
}

/** FEFO stock map for the given item ids (or all items when omitted). */
export async function getStockMap(
  itemIds?: number[],
): Promise<Map<number, ItemStock>> {
  const where = itemIds?.length
    ? inArray(batches.itemId, itemIds)
    : undefined;
  const rows = await db
    .select({
      id: batches.id,
      itemId: batches.itemId,
      expiryDate: batches.expiryDate,
      qtyRemaining: batches.qtyRemaining,
    })
    .from(batches)
    .where(where)
    .orderBy(batches.expiryDate);

  const map = new Map<number, ItemStock>();
  for (const r of rows) {
    if (r.qtyRemaining <= 0) continue;
    const st = map.get(r.itemId) ?? { ...EMPTY, batches: [] };
    const b = toOpenBatch(r);
    st.batches.push(b);
    st.onHand += b.qty;
    if (b.status === "expired") st.expiredQty += b.qty;
    if (b.status === "soon") st.expiringQty += b.qty;
    map.set(r.itemId, st);
  }
  for (const st of map.values()) {
    st.fefo = st.batches[0] ?? null; // already ordered by expiry date
  }
  return map;
}

export type ItemRow = Item & {
  stock: ItemStock;
  totalIn: number;
  totalOut: number;
};

export async function listItems(opts: {
  q?: string;
  barcode?: string;
  activeOnly?: boolean;
} = {}): Promise<ItemRow[]> {
  const conds = [];
  if (opts.activeOnly !== false) conds.push(eq(items.active, true));
  if (opts.barcode) conds.push(eq(items.barcode, opts.barcode));
  const rows = await db
    .select()
    .from(items)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(items.category, items.name);

  const stock = await getStockMap(rows.map((r) => r.id));

  const [inAgg, outAgg] = await Promise.all([
    db
      .select({
        itemId: batches.itemId,
        qty: sql<number>`coalesce(sum(${batches.qtyIn}),0)`,
      })
      .from(batches)
      .groupBy(batches.itemId),
    db
      .select({
        itemId: stockOuts.itemId,
        qty: sql<number>`coalesce(sum(${stockOuts.qty}),0)`,
      })
      .from(stockOuts)
      .groupBy(stockOuts.itemId),
  ]);
  const inMap = new Map(inAgg.map((r) => [r.itemId, Number(r.qty)]));
  const outMap = new Map(outAgg.map((r) => [r.itemId, Number(r.qty)]));

  let list = rows.map((r) => ({
    ...r,
    stock: stock.get(r.id) ?? { ...EMPTY, batches: [] },
    totalIn: inMap.get(r.id) ?? 0,
    totalOut: outMap.get(r.id) ?? 0,
  }));

  if (opts.q) {
    const q = opts.q.toLowerCase();
    list = list.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        (r.barcode ?? "").toLowerCase().includes(q),
    );
  }
  return list;
}

export type LedgerRow = {
  key: string;
  id: number;
  type: "in" | "out";
  at: string;
  itemId: number;
  itemName: string;
  category: string;
  qty: number;
  expiryDate: string;
  days: number;
  status: "expired" | "soon" | "ok";
  person: string; // who received / who took it
  ref: string; // requisition no. or department
  note: string;
  by: string; // who recorded the entry
};

export async function getLedger(opts: {
  type?: "in" | "out";
  itemId?: number;
  q?: string;
  from?: string;
  to?: string;
  limit?: number;
} = {}): Promise<LedgerRow[]> {
  const [inRows, outRows] = await Promise.all([
    db
      .select({
        id: batches.id,
        itemId: batches.itemId,
        qty: batches.qtyIn,
        expiryDate: batches.expiryDate,
        at: batches.receivedAt,
        requisitionNo: batches.requisitionNo,
        source: batches.source,
        note: batches.note,
        itemName: items.name,
        category: items.category,
        by: users.name,
      })
      .from(batches)
      .leftJoin(items, eq(batches.itemId, items.id))
      .leftJoin(users, eq(batches.receivedBy, users.id)),
    db
      .select({
        id: stockOuts.id,
        itemId: stockOuts.itemId,
        qty: stockOuts.qty,
        expiryDate: stockOuts.expiryDate,
        at: stockOuts.outAt,
        requisitionNo: stockOuts.department,
        source: stockOuts.purpose,
        note: stockOuts.purpose,
        itemName: items.name,
        category: items.category,
        by: users.name,
        takenBy: stockOuts.takenBy,
      })
      .from(stockOuts)
      .leftJoin(items, eq(stockOuts.itemId, items.id))
      .leftJoin(users, eq(stockOuts.recordedBy, users.id)),
  ]);

  const iso = (d: string | Date) =>
    typeof d === "string" ? d : d.toISOString();

  const rows: LedgerRow[] = [
    ...inRows.map((r) => ({
      key: `in-${r.id}`,
      id: r.id,
      type: "in" as const,
      at: iso(r.at),
      itemId: r.itemId,
      itemName: r.itemName ?? "—",
      category: r.category ?? "",
      qty: r.qty,
      expiryDate: iso(r.expiryDate).slice(0, 10),
      days: daysLeft(iso(r.expiryDate).slice(0, 10)),
      status: expiryStatus(iso(r.expiryDate).slice(0, 10)),
      person: r.source ?? "Main Branch",
      ref: r.requisitionNo ?? "",
      note: r.note ?? "",
      by: r.by ?? "—",
    })),
    ...outRows.map((r) => ({
      key: `out-${r.id}`,
      id: r.id,
      type: "out" as const,
      at: iso(r.at),
      itemId: r.itemId,
      itemName: r.itemName ?? "—",
      category: r.category ?? "",
      qty: r.qty,
      expiryDate: iso(r.expiryDate).slice(0, 10),
      days: daysLeft(iso(r.expiryDate).slice(0, 10)),
      status: expiryStatus(iso(r.expiryDate).slice(0, 10)),
      person: r.takenBy,
      ref: r.requisitionNo ?? "",
      note: r.note ?? "",
      by: r.by ?? "—",
    })),
  ];

  let list = rows;
  if (opts.type) list = list.filter((r) => r.type === opts.type);
  if (opts.itemId) list = list.filter((r) => r.itemId === opts.itemId);
  if (opts.from) list = list.filter((r) => r.at.slice(0, 10) >= opts.from!);
  if (opts.to) list = list.filter((r) => r.at.slice(0, 10) <= opts.to!);
  if (opts.q) {
    const q = opts.q.toLowerCase();
    list = list.filter(
      (r) =>
        r.itemName.toLowerCase().includes(q) ||
        r.person.toLowerCase().includes(q) ||
        r.ref.toLowerCase().includes(q) ||
        r.by.toLowerCase().includes(q),
    );
  }
  list.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  return list.slice(0, opts.limit ?? 400);
}

export type AlertRow = {
  itemId: number;
  itemName: string;
  category: string;
  unit: string;
  batchId: number;
  expiryDate: string;
  qty: number;
  onHand: number;
  days: number;
  status: "expired" | "soon";
};

/** Every open batch that is expired or expires within 15 days. */
export async function getExpiryAlerts(): Promise<AlertRow[]> {
  const rows = await db
    .select({
      itemId: batches.itemId,
      itemName: items.name,
      category: items.category,
      unit: items.unit,
      batchId: batches.id,
      expiryDate: batches.expiryDate,
      qty: batches.qtyRemaining,
    })
    .from(batches)
    .innerJoin(items, eq(batches.itemId, items.id))
    .where(gt(batches.qtyRemaining, 0))
    .orderBy(batches.expiryDate);

  const stock = await getStockMap();

  return rows
    .map((r) => {
      const expiry =
        typeof r.expiryDate === "string"
          ? r.expiryDate
          : String(r.expiryDate).slice(0, 10);
      const days = daysLeft(expiry);
      return {
        ...r,
        expiryDate: expiry,
        onHand: stock.get(r.itemId)?.onHand ?? r.qty,
        days,
        status: (days < 0 ? "expired" : "soon") as "expired" | "soon",
      };
    })
    .filter((r) => r.days <= WARN_DAYS)
    .sort((a, b) => a.days - b.days);
}

export async function getRecent(limit = 12) {
  return getLedger({ limit });
}
