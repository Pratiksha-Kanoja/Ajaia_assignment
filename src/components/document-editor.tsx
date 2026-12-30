"use client";

import type { JSONContent } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { Autosaver, type SaveStatus } from "@/lib/autosaver";
import { extensions } from "@/lib/extensions";
import type { DocumentDetail, User } from "@/lib/types";
import { AccountMenu } from "./account-menu";
import { ShareDialog } from "./share-dialog";
import { TitleInput } from "./title-input";
import { Toolbar } from "./toolbar";

type Props = { initial: DocumentDetail; currentUser: User; users: User[] };

export function DocumentEditor({ initial, currentUser, users }: Props) {
  const router = useRouter();
  const path = `/api/documents/${initial.id}`;
  const [title, setTitle] = useState(initial.title);
  const [role, setRole] = useState(initial.role);
  const [status, setStatus] = useState<SaveStatus>({ state: "saved" });
  const [notice, setNotice] = useState("");
  const [sharing, setSharing] = useState(false);
  const canEdit = role !== "viewer";

  const [saver] = useState(
    () =>
      new Autosaver<JSONContent>({
        version: initial.version,
        onStatus: setStatus,
        save: async (content, baseVersion) =>
          (await api<{ version: number }>(path, "PUT", { content, baseVersion })).version,
      }),
  );

  const editor = useEditor({
    extensions,
    content: initial.content,
    editable: canEdit,
    immediatelyRender: false, // The editor needs a DOM, so skip it on the server.
    editorProps: { attributes: { "aria-label": "Document content", class: "prose" } },
    onUpdate: ({ editor }) => saver.change(editor.getJSON()),
  });

  useEffect(() => {
    editor?.setEditable(canEdit, false);
  }, [editor, canEdit]);

  const showLatest = useCallback(
    (latest: DocumentDetail) => {
      editor?.commands.setContent(latest.content, { emitUpdate: false });
      setTitle(latest.title);
      setRole(latest.role);
      saver.reset(latest.version);
    },
    [editor, saver],
  );

  // Pick up other people's saves on open and whenever the tab regains focus.
  const checking = useRef(false);
  useEffect(() => {
    if (!editor) return;
    async function refresh() {
      if (checking.current || saver.hasUnsavedChanges) return;
      checking.current = true;
      try {
        const { document } = await api<{ document: DocumentDetail }>(path);
        setRole(document.role);
        if (document.version > saver.version && !saver.hasUnsavedChanges) showLatest(document);
      } catch {
        // Best effort: a real problem will surface on the next save.
      } finally {
        checking.current = false;
      }
    }
    void refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [editor, path, saver, showLatest]);

  // Save when leaving through the app; warn when closing the tab mid-save.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!saver.hasUnsavedChanges) return;
      void saver.flush();
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void saver.flush();
    };
  }, [saver]);

  /** Saves before leaving, and asks first if that didn't work. */
  async function readyToLeave() {
    if (saver.hasUnsavedChanges) await saver.flush();
    return (
      !saver.hasUnsavedChanges ||
      window.confirm("Your latest changes aren’t saved. Leave without them?")
    );
  }

  async function resolveConflict(choice: "theirs" | "mine") {
    setNotice("");
    try {
      const { document } = await api<{ document: DocumentDetail }>(path);
      if (choice === "theirs") showLatest(document);
      else await saver.overwrite(document.version);
    } catch (error) {
      setNotice(errorMessage(error));
    }
  }

  async function rename(next: string) {
    const previous = title;
    setTitle(next);
    setNotice("");
    try {
      await api(path, "PATCH", { title: next });
    } catch (error) {
      setTitle(previous);
      setNotice(errorMessage(error));
    }
  }

  async function remove() {
    if (!window.confirm(`Delete “${title}”? This can’t be undone.`)) return;
    try {
      await api(path, "DELETE");
      saver.reset(saver.version);
      router.push("/");
    } catch (error) {
      setNotice(errorMessage(error));
    }
  }

  return (
    <div className="editor-page">
      <header className="site-header editor-header">
        <Link
          href="/"
          onClick={async (event) => {
            if (!saver.hasUnsavedChanges) return;
            event.preventDefault();
            if (await readyToLeave()) router.push("/");
          }}
        >
          Documents
        </Link>
        <div className="title-block">
          <TitleInput title={title} readOnly={!canEdit} onRename={rename} />
          <p className="muted small">
            {role === "owner" ? "Owned by you" : `Owned by ${initial.owner.name}`}
            {canEdit && (
              <>
                {" · "}
                <span role="status">{statusLabel(status)}</span>
              </>
            )}
          </p>
        </div>
        <div className="button-row">
          {role === "owner" && (
            <>
              <button className="danger" onClick={remove}>
                Delete
              </button>
              <button className="primary" onClick={() => setSharing(true)}>
                Share
              </button>
            </>
          )}
        </div>
        <AccountMenu user={currentUser} beforeSignOut={readyToLeave} />
      </header>

      {canEdit ? (
        // useEditorState never notices an editor that arrives later, so wait for it.
        editor ? <Toolbar editor={editor} /> : <div className="toolbar" />
      ) : (
        <p className="banner">You have view-only access. Ask {initial.owner.name} if you need to edit.</p>
      )}
      {status.state === "conflict" && (
        <div className="banner warning" role="alert">
          <span>
            Someone else saved this document while you were editing. Your changes aren’t saved yet.
          </span>
          <span className="button-row">
            <button onClick={() => resolveConflict("theirs")}>Discard mine, load theirs</button>
            <button onClick={() => resolveConflict("mine")}>Replace theirs with mine</button>
          </span>
        </div>
      )}
      {status.state === "error" && (
        <div className="banner warning" role="alert">
          <span>
            {status.message} Your changes aren’t saved.{status.retrying && " Retrying…"}
          </span>
          <button onClick={() => saver.flush()}>Save now</button>
        </div>
      )}
      {notice && <p className="banner warning" role="alert">{notice}</p>}

      <main className="page-area">
        <EditorContent editor={editor} className="paper" />
      </main>

      {sharing && (
        <ShareDialog
          documentPath={path}
          title={title}
          owner={currentUser}
          users={users}
          onClose={() => setSharing(false)}
        />
      )}
    </div>
  );
}

function statusLabel(status: SaveStatus) {
  switch (status.state) {
    case "saved":
      return "Saved";
    case "saving":
      return "Saving…";
    case "unsaved":
      return "Unsaved changes";
    default:
      return "Not saved";
  }
}
