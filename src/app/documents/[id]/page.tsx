import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DocumentEditor } from "@/components/document-editor";
import { getDb } from "@/server/db";
import { getDocument } from "@/server/documents";
import { AppError } from "@/server/errors";
import { getCurrentUser } from "@/server/session";
import { listUsers } from "@/server/users";

export const metadata: Metadata = { title: "Document" };

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const db = await getDb();
  const document = await getDocument(db, user.id, (await params).id).catch((error) => {
    if (error instanceof AppError && error.status === 404) return null;
    throw error;
  });
  if (!document) {
    return (
      <main className="login">
        <h1>Document unavailable</h1>
        <p className="muted">
          It doesn’t exist, or it isn’t shared with {user.name}. Ask the owner for access, or switch
          to another account.
        </p>
        <Link href="/">Back to documents</Link>
      </main>
    );
  }
  return (
    <DocumentEditor
      key={`${user.id}:${document.id}`}
      initial={document}
      currentUser={user}
      users={await listUsers(db)}
    />
  );
}
