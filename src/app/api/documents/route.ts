import { getDb } from "@/server/db";
import { createDocument, listDocuments } from "@/server/documents";
import { route } from "@/server/http";
import { requireUser } from "@/server/session";

export const GET = route(async () => {
  const user = await requireUser();
  return Response.json({ documents: await listDocuments(await getDb(), user.id) });
});

export const POST = route(async () => {
  const user = await requireUser();
  const document = await createDocument(await getDb(), user.id);
  return Response.json({ document }, { status: 201 });
});
