import { z } from "zod";
import { getDb } from "@/server/db";
import { listShares, shareDocument } from "@/server/documents";
import { route } from "@/server/http";
import { requireUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

const Body = z.object({ userId: z.string().min(1), role: z.enum(["viewer", "editor"]) });

export const GET = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  return Response.json({ shares: await listShares(await getDb(), user.id, (await params).id) });
});

/** Grant access, or change an existing person's role. */
export const PUT = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  const db = await getDb();
  await shareDocument(db, user.id, id, Body.parse(await request.json()));
  return Response.json({ shares: await listShares(db, user.id, id) });
});
