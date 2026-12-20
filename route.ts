import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { guard } from "@/lib/auth";

export async function GET() {
  const [me, err] = await guard(true);
  if (err) return err;

  const list = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      active: users.active,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.createdAt));

  return Response.json({ users: list, me });
}

export async function PATCH(req: Request) {
  const [me, err] = await guard(true);
  if (err) return err;

  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return Response.json({ error: "id প্রয়োজন" }, { status: 400 });
  if (id === me!.id && body.active === false) {
    return Response.json(
      { error: "নিজের অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না।" },
      { status: 400 },
    );
  }

  const patch: Partial<typeof users.$inferInsert> = {};
  if (body.role === "admin" || body.role === "staff") patch.role = body.role;
  if (typeof body.active === "boolean") patch.active = body.active;

  const [row] = await db
    .update(users)
    .set(patch)
    .where(eq(users.id, id))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      active: users.active,
    });

  if (!row) return Response.json({ error: "ইউজার পাওয়া যায়নি" }, { status: 404 });
  return Response.json({ user: row });
}
