import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountMenu } from "@/components/account-menu";
import { DocumentList } from "@/components/document-list";
import { NewDocumentActions } from "@/components/new-document-actions";
import { getDb } from "@/server/db";
import { listDocuments } from "@/server/documents";
import { getCurrentUser } from "@/server/session";

export const metadata: Metadata = { title: "Documents" };

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const documents = await listDocuments(await getDb(), user.id);
  const owned = documents.filter((document) => document.role === "owner");
  const shared = documents.filter((document) => document.role !== "owner");

  return (
    <>
      <header className="site-header">
        <span className="brand">Ajaia Docs</span>
        <AccountMenu user={user} />
      </header>
      <main className="home">
        <div className="home-heading">
          <h1>Documents</h1>
          <NewDocumentActions />
        </div>
        <DocumentList
          title="Owned by you"
          documents={owned}
          empty="You don’t own any documents yet. Create one, or import a file."
        />
        <DocumentList
          title="Shared with you"
          documents={shared}
          empty="Nothing has been shared with you yet."
        />
      </main>
    </>
  );
}
