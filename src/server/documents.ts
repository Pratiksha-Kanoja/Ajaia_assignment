import { randomUUID } from "node:crypto";
import type { JSONContent } from "@tiptap/core";
import type { DocumentDetail, DocumentSummary, Role, Share, ShareRole, User } from "@/lib/types";
import { EMPTY_CONTENT, parseContent } from "./content";
import type { Db } from "./db";
import { badRequest, conflict, forbidden, notFound } from "./errors";

/*
 * Every function takes the acting user's id and checks access itself, so no
 * route or page can forget to. A document you can't see is reported as "not
 * found", which avoids confirming that it exists.
 */

type SummaryRow = {
  id: string;
  title: string;
  role: Role;
  owner_id: string;
  owner_name: string;
  owner_email: string;
  shared_with_count: number;
  updated_at: Date | string;
};
type DetailRow = SummaryRow & { content: JSONContent; version: number };

const SUMMARY_COLUMNS = `
  d.id, d.title, d.updated_at,
  CASE WHEN d.owner_id = $1 THEN 'owner' ELSE s.role END AS role,
  o.id AS owner_id, o.name AS owner_name, o.email AS owner_email,
  (SELECT count(*)::int FROM document_shares c WHERE c.document_id = d.id) AS shared_with_count`;

const VISIBLE_DOCUMENTS = `
  FROM documents d
  JOIN users o ON o.id = d.owner_id
  LEFT JOIN document_shares s ON s.document_id = d.id AND s.user_id = $1
  WHERE (d.owner_id = $1 OR s.user_id IS NOT NULL)`;

const toSummary = (row: SummaryRow): DocumentSummary => ({
  id: row.id,
  title: row.title,
  role: row.role,
  owner: { id: row.owner_id, name: row.owner_name, email: row.owner_email },
  sharedWithCount: row.shared_with_count,
  updatedAt: new Date(row.updated_at).toISOString(),
});

export async function listDocuments(db: Db, userId: string): Promise<DocumentSummary[]> {
  const rows = await db.query<SummaryRow>(
    `SELECT ${SUMMARY_COLUMNS} ${VISIBLE_DOCUMENTS} ORDER BY d.updated_at DESC`,
    [userId],
  );
  return rows.map(toSummary);
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function getDocument(db: Db, userId: string, id: string): Promise<DocumentDetail> {
  if (!UUID.test(id)) throw notFound();
  const [row] = await db.query<DetailRow>(
    `SELECT ${SUMMARY_COLUMNS}, d.content, d.version ${VISIBLE_DOCUMENTS} AND d.id = $2`,
    [userId, id],
  );
  if (!row) throw notFound();
  return { ...toSummary(row), content: row.content, version: row.version };
}

export async function createDocument(
  db: Db,
  userId: string,
  input: { title?: string; content?: JSONContent } = {},
): Promise<DocumentDetail> {
  const id = randomUUID();
  const content = input.content ? parseContent(input.content) : EMPTY_CONTENT;
  await db.query(
    `INSERT INTO documents (id, owner_id, title, content) VALUES ($1, $2, $3, $4::jsonb)`,
    [id, userId, input.title ?? "Untitled document", JSON.stringify(content)],
  );
  return getDocument(db, userId, id);
}

async function requireEditor(db: Db, userId: string, id: string) {
  const document = await getDocument(db, userId, id);
  if (document.role === "viewer") throw forbidden("You have view-only access to this document.");
}

async function requireOwner(db: Db, userId: string, id: string) {
  const document = await getDocument(db, userId, id);
  if (document.role !== "owner") throw forbidden("Only the owner can do that.");
}

/** Titles are last-write-wins and leave `version` alone, so a rename never conflicts with typing. */
export async function renameDocument(db: Db, userId: string, id: string, title: string) {
  await requireEditor(db, userId, id);
  await db.query(`UPDATE documents SET title = $2, updated_at = now() WHERE id = $1`, [id, title]);
}

/**
 * Saves only if the document is still at the version the editor started from.
 * Checking inside the UPDATE makes this safe when two saves arrive together.
 */
export async function saveContent(
  db: Db,
  userId: string,
  id: string,
  input: { content: unknown; baseVersion: number },
): Promise<{ version: number }> {
  await requireEditor(db, userId, id);
  const content = parseContent(input.content);
  const [row] = await db.query<{ version: number }>(
    `UPDATE documents SET content = $2::jsonb, version = version + 1, updated_at = now()
     WHERE id = $1 AND version = $3 RETURNING version`,
    [id, JSON.stringify(content), input.baseVersion],
  );
  if (!row) throw conflict();
  return row;
}

export async function deleteDocument(db: Db, userId: string, id: string) {
  await requireOwner(db, userId, id);
  await db.query(`DELETE FROM documents WHERE id = $1`, [id]);
}

export async function listShares(db: Db, userId: string, id: string): Promise<Share[]> {
  await requireOwner(db, userId, id);
  const rows = await db.query<User & { role: ShareRole }>(
    `SELECT u.id, u.name, u.email, s.role FROM document_shares s
     JOIN users u ON u.id = s.user_id WHERE s.document_id = $1 ORDER BY u.name`,
    [id],
  );
  return rows.map(({ role, ...user }) => ({ user, role }));
}

/** Adds someone, or changes their role if they already have access. */
export async function shareDocument(
  db: Db,
  userId: string,
  id: string,
  input: { userId: string; role: ShareRole },
) {
  await requireOwner(db, userId, id);
  if (input.userId === userId) throw badRequest("You already own this document.");
  const [target] = await db.query(`SELECT 1 FROM users WHERE id = $1`, [input.userId]);
  if (!target) throw badRequest("That person doesn't have an account.");
  await db.query(
    `INSERT INTO document_shares (document_id, user_id, role) VALUES ($1, $2, $3)
     ON CONFLICT (document_id, user_id) DO UPDATE SET role = EXCLUDED.role`,
    [id, input.userId, input.role],
  );
}

export async function unshareDocument(db: Db, userId: string, id: string, targetUserId: string) {
  await requireOwner(db, userId, id);
  await db.query(`DELETE FROM document_shares WHERE document_id = $1 AND user_id = $2`, [
    id,
    targetUserId,
  ]);
}
