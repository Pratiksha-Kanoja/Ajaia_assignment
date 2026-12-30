import { z } from "zod";
import { MAX_TITLE_LENGTH } from "@/lib/limits";
import { getDb } from "@/server/db";
import { deleteDocument, getDocument, renameDocument, saveContent } from "@/server/documents";
import { noContent, route } from "@/server/http";
import { requireUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

const Title = z.object({
  title: z
    .string()
    .trim()
    .min(1, "A document needs a title.")
    .max(MAX_TITLE_LENGTH, `Keep the title under ${MAX_TITLE_LENGTH} characters.`),
});
const Content = z.object({
  content: z.record(z.string(), z.unknown()),
  baseVersion: z.number().int().positive(),
});

export const GET = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const document = await getDocument(await getDb(), user.id, (await params).id);
  return Response.json({ document });
});

/** Rename the document. */
export const PATCH = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { title } = Title.parse(await request.json());
  await renameDocument(await getDb(), user.id, (await params).id, title);
  return Response.json({ title });
});

/** Replace the content. Returns 409 if `baseVersion` is out of date. */
export const PUT = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const input = Content.parse(await request.json());
  return Response.json(await saveContent(await getDb(), user.id, (await params).id, input));
});

export const DELETE = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  await deleteDocument(await getDb(), user.id, (await params).id);
  return noContent();
});
