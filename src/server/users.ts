import type { User } from "@/lib/types";
import type { Db } from "./db";

export const listUsers = (db: Db) =>
  db.query<User>(`SELECT id, name, email FROM users ORDER BY name`);

export async function findUser(db: Db, id: string): Promise<User | null> {
  const [user] = await db.query<User>(`SELECT id, name, email FROM users WHERE id = $1`, [id]);
  return user ?? null;
}
