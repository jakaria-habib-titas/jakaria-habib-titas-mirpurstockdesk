/**
 * Seed the Mirpur branch store:
 *   npx tsx scripts/seed.ts
 *  - admin + staff logins
 *  - every supplied item (with a scannable internal barcode)
 *  - opening stock balances (only when the batches table is empty)
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { count, eq } from "drizzle-orm";
import { db } from "../src/db/index";
import { batches, items, stockOuts, users } from "../src/db/schema";
import { SEED_ITEMS } from "../src/db/items-data";

const localISO = (days: number) => {
  const d = new Date(Date.now() + days * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
};

const ACCOUNTS = [
  { name: "Store Admin", email: "admin@mirpur.diag", password: "admin1234", role: "admin" },
  { name: "Rahima Khatun", email: "rahima@mirpur.diag", password: "staff1234", role: "staff" },
  { name: "Arif Hossain", email: "arif@mirpur.diag", password: "staff1234", role: "staff" },
];

/** Opening balances — mixes far-expiry, near-expiry (≤15 d) and one expired batch. */
const OPENING: { n: string; qty: number; days: number; by: string }[] = [
  { n: "Nitrile Examination Gloves Non powder", qty: 40, days: 240, by: "Rahima Khatun" },
  { n: "Nitrile Examination Gloves Non powder", qty: 12, days: 9, by: "Rahima Khatun" },
  { n: "Alcohol Swab", qty: 60, days: 120, by: "Rahima Khatun" },
  { n: "Alcohol Swab", qty: 25, days: 6, by: "Arif Hossain" },
  { n: "EDTA K2 Tube 3 ml", qty: 120, days: 300, by: "Rahima Khatun" },
  { n: "EDTA K2 Tube 3 ml", qty: 30, days: 12, by: "Arif Hossain" },
  { n: "Plasma Separator Tube ( PST )", qty: 50, days: 400, by: "Rahima Khatun" },
  { n: "Plasma Separator Tube ( PST )", qty: 20, days: -4, by: "Rahima Khatun" },
  { n: "Serum Separator Tube (SST)", qty: 45, days: 95, by: "Arif Hossain" },
  { n: "Serum Clot Activator Tube 4 ml", qty: 36, days: 7, by: "Arif Hossain" },
  { n: "Disposable Face Mask", qty: 200, days: 500, by: "Rahima Khatun" },
  { n: "Hand Sanitizer", qty: 18, days: 4, by: "Arif Hossain" },
  { n: "Povidone - Iodine 10% soln.", qty: 15, days: 520, by: "Rahima Khatun" },
  { n: "Cotton Absorbent, 400 gm/Roll", qty: 22, days: 700, by: "Rahima Khatun" },
  { n: "Scalp Vein Infusion Set, 23g Needle", qty: 80, days: 260, by: "Arif Hossain" },
  { n: "Syringe Disp. 5cc. 100/box", qty: 9, days: 26, by: "Rahima Khatun" },
  { n: "VTM Media", qty: 35, days: 14, by: "Arif Hossain" },
  { n: "Liquid Soap", qty: 11, days: 3, by: "Rahima Khatun" },
  { n: "Laboratory Report Form 500 Sheets/Pkt", qty: 12, days: 1200, by: "Arif Hossain" },
  { n: "Disposable Paper Glass", qty: 90, days: 900, by: "Rahima Khatun" },
];

const SAMPLE_OUT: { n: string; qty: number; takenBy: string; dept: string; daysAgo: number }[] = [
  { n: "Alcohol Swab", qty: 15, takenBy: "Sr. Nasrin (Sample Collection)", dept: "Sample Collection", daysAgo: 1 },
  { n: "Disposable Face Mask", qty: 30, takenBy: "Md. Jalal (Cleaning)", dept: "Housekeeping", daysAgo: 1 },
  { n: "EDTA K2 Tube 3 ml", qty: 24, takenBy: "Sr. Nasrin (Sample Collection)", dept: "Sample Collection", daysAgo: 2 },
];

async function main() {
  // --- accounts -----------------------------------------------------
  for (const a of ACCOUNTS) {
    const [exists] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, a.email))
      .limit(1);
    if (!exists) {
      await db.insert(users).values({
        name: a.name,
        email: a.email,
        passwordHash: await bcrypt.hash(a.password, 10),
        role: a.role,
      });
      console.log(`+ user  ${a.email}  (${a.role})`);
    }
  }

  // --- items --------------------------------------------------------
  let created = 0;
  for (const [i, it] of SEED_ITEMS.entries()) {
    const barcode = `8801${String(i + 1).padStart(8, "0")}`;
    const rows = await db
      .insert(items)
      .values({
        name: it.n,
        category: it.c,
        unit: it.u,
        barcode,
        active: it.a ?? true,
      })
      .onConflictDoNothing()
      .returning({ id: items.id });
    if (rows.length) created += 1;
  }
  console.log(`+ items  ${created} new (${SEED_ITEMS.length} in list)`);

  // --- opening stock (only on a fresh database) ---------------------
  const [{ n: batchCount }] = await db.select({ n: count() }).from(batches);
  if (Number(batchCount) === 0) {
    const all = await db.select().from(items);
    const byName = new Map(all.map((i) => [i.name, i]));
    const admin = await db.select().from(users).where(eq(users.email, "admin@mirpur.diag"));

    for (const row of OPENING) {
      const item = byName.get(row.n);
      if (!item) continue;
      await db.insert(batches).values({
        itemId: item.id,
        qtyIn: row.qty,
        qtyRemaining: row.qty,
        expiryDate: localISO(row.days),
        requisitionNo: "OPENING-BALANCE",
        source: "Main Branch",
        note: "Opening stock — Mirpur branch",
        receivedBy: admin[0]?.id ?? null,
      });
    }
    console.log(`+ stock  ${OPENING.length} opening batches`);

    // a few issue records so the ledger shows real movement
    const open = await db.select().from(batches);
    let outs = 0;
    for (const s of SAMPLE_OUT) {
      const item = byName.get(s.n);
      const batch = open.find((b) => b.itemId === item?.id);
      if (!item || !batch) continue;
      const at = new Date(Date.now() - s.daysAgo * 86_400_000);
      await db.insert(stockOuts).values({
        itemId: item.id,
        batchId: batch.id,
        qty: s.qty,
        expiryDate: String(batch.expiryDate).slice(0, 10),
        takenBy: s.takenBy,
        department: s.dept,
        purpose: "Routine use",
        outAt: at,
        recordedBy: admin[0]?.id ?? null,
      });
      await db
        .update(batches)
        .set({ qtyRemaining: Math.max(0, batch.qtyRemaining - s.qty) })
        .where(eq(batches.id, batch.id));
      outs += 1;
    }
    console.log(`+ ledger ${outs} sample issue records`);
  }

  console.log("\nDone. Sign in at /login");
  console.log("  admin  admin@mirpur.diag / admin1234");
  console.log("  staff  rahima@mirpur.diag / staff1234");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
