import { getDb } from "@/server/db";
import { listShares, unshareDocument } from "@/server/documents";
import { route } from "@/server/http";
import { requireUser } from "@/server/session";

type Context = { params: Promise<{ id: string; userId: string }> };

export const DELETE = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id, userId } = await params;
  const db = await getDb();
  await unshareDocument(db, user.id, id, userId);
  return Response.json({ shares: await listShares(db, user.id, id) });
});
