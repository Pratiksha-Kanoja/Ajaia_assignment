import Link from "next/link";
import type { DocumentSummary } from "@/lib/types";
import { LocalTime } from "./local-time";

const describe = (document: DocumentSummary) => {
  if (document.role === "owner") {
    const count = document.sharedWithCount;
    return count === 0 ? "Private" : `Shared with ${count} ${count === 1 ? "person" : "people"}`;
  }
  return `${document.owner.name} · ${document.role === "editor" ? "Can edit" : "View only"}`;
};

export function DocumentList(props: {
  title: string;
  documents: DocumentSummary[];
  empty: string;
}) {
  return (
    <section className="document-list">
      <h2>{props.title}</h2>
      {props.documents.length === 0 ? (
        <p className="muted empty">{props.empty}</p>
      ) : (
        <ul>
          {props.documents.map((document) => (
            <li key={document.id}>
              <Link href={`/documents/${document.id}`} prefetch={false}>
                <span className="document-title">{document.title}</span>
                <span className="muted">{describe(document)}</span>
                <span className="muted document-date">
                  <LocalTime iso={document.updatedAt} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
