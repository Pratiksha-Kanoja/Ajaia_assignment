import { getDb } from "@/server/db";
import { createDocument } from "@/server/documents";
import { badRequest } from "@/server/errors";
import { route } from "@/server/http";
import { importFile } from "@/server/import";
import { requireUser } from "@/server/session";

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw badRequest("Choose a file to import.");

  const imported = await importFile(file.name, new Uint8Array(await file.arrayBuffer()));
  const document = await createDocument(await getDb(), user.id, imported);
  return Response.json({ document }, { status: 201 });
});
