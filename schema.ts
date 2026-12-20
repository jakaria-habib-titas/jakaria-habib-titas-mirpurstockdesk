import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/*  USERS + SESSIONS  (internal login — any e-mail, incl. Gmail)       */
/* ------------------------------------------------------------------ */

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("staff"), // "admin" | "staff"
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ------------------------------------------------------------------ */
/*  ITEMS  (the master list — seeded with every store item)           */
/* ------------------------------------------------------------------ */

export const items = pgTable(
  "items",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    category: text("category").notNull().default("General"),
    unit: text("unit").notNull().default("pcs"),
    barcode: text("barcode"),
    reorderLevel: integer("reorder_level").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("items_barcode_idx").on(t.barcode)],
);

/* ------------------------------------------------------------------ */
/*  BATCHES  — one row per stock-in, always carries an expiry date     */
/* ------------------------------------------------------------------ */

export const batches = pgTable(
  "batches",
  {
    id: serial("id").primaryKey(),
    itemId: integer("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    qtyIn: integer("qty_in").notNull(),
    qtyRemaining: integer("qty_remaining").notNull(),
    expiryDate: date("expiry_date").notNull(),
    requisitionNo: text("requisition_no"),
    source: text("source").notNull().default("Main Branch"),
    note: text("note"),
    receivedAt: timestamp("received_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    receivedBy: integer("received_by").references(() => users.id, {
      onDelete: "set null",
    }),
  },
  (t) => [uniqueIndex("batches_item_expiry_idx").on(t.itemId, t.expiryDate)],
);

/* ------------------------------------------------------------------ */
/*  STOCK OUT  — who took what, from which expiry batch                */
/* ------------------------------------------------------------------ */

export const stockOuts = pgTable("stock_outs", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id")
    .notNull()
    .references(() => items.id, { onDelete: "cascade" }),
  batchId: integer("batch_id")
    .notNull()
    .references(() => batches.id, { onDelete: "cascade" }),
  qty: integer("qty").notNull(),
  expiryDate: date("expiry_date").notNull(),
  takenBy: text("taken_by").notNull(),
  department: text("department"),
  purpose: text("purpose"),
  outAt: timestamp("out_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  recordedBy: integer("recorded_by").references(() => users.id, {
    onDelete: "set null",
  }),
});

/* ------------------------------------------------------------------ */

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const itemsRelations = relations(items, ({ many }) => ({
  batches: many(batches),
  stockOuts: many(stockOuts),
}));

export const batchesRelations = relations(batches, ({ one, many }) => ({
  item: one(items, {
    fields: [batches.itemId],
    references: [items.id],
  }),
  receivedByUser: one(users, {
    fields: [batches.receivedBy],
    references: [users.id],
  }),
  stockOuts: many(stockOuts),
}));

export const stockOutsRelations = relations(stockOuts, ({ one }) => ({
  item: one(items, {
    fields: [stockOuts.itemId],
    references: [items.id],
  }),
  batch: one(batches, {
    fields: [stockOuts.batchId],
    references: [batches.id],
  }),
  recordedByUser: one(users, {
    fields: [stockOuts.recordedBy],
    references: [users.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type Item = typeof items.$inferSelect;
export type Batch = typeof batches.$inferSelect;
export type StockOut = typeof stockOuts.$inferSelect;
