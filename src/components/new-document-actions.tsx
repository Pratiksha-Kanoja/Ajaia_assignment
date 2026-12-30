"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { IMPORT_EXTENSIONS, MAX_IMPORT_BYTES } from "@/lib/limits";
import type { DocumentDetail } from "@/lib/types";

export function NewDocumentActions() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"create" | "import" | null>(null);
  const [error, setError] = useState("");

  async function open(kind: "create" | "import", path: string, body?: FormData) {
    setBusy(kind);
    setError("");
    try {
      const { document } = await api<{ document: DocumentDetail }>(path, "POST", body);
      router.push(`/documents/${document.id}`);
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(null);
    }
  }

  function importFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // So choosing the same file again still fires.
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setError("That file is over the 2 MB limit.");
      return;
    }
    const body = new FormData();
    body.append("file", file);
    void open("import", "/api/documents/import", body);
  }

  return (
    <div className="new-actions">
      <div className="button-row">
        <button onClick={() => fileInput.current?.click()} disabled={busy !== null}>
          {busy === "import" ? "Importing…" : "Import file"}
        </button>
        <button
          className="primary"
          onClick={() => open("create", "/api/documents")}
          disabled={busy !== null}
        >
          {busy === "create" ? "Creating…" : "New document"}
        </button>
      </div>
      <input
        ref={fileInput}
        type="file"
        aria-label="File to import"
        accept={IMPORT_EXTENSIONS.join(",")}
        onChange={importFile}
        hidden
      />
      <p className="muted small">Imports .txt, .md and .docx files up to 2 MB.</p>
      {error && <p role="alert" className="error-text">{error}</p>}
    </div>
  );
}
