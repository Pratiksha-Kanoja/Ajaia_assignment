"use client";

import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Share, ShareRole, User } from "@/lib/types";
import { Avatar } from "./avatar";

type Props = {
  documentPath: string;
  title: string;
  owner: User;
  users: User[];
  onClose: () => void;
};

export function ShareDialog({ documentPath, title, owner, users, onClose }: Props) {
  const sharesPath = `${documentPath}/shares`;
  const dialog = useRef<HTMLDialogElement>(null);
  const [shares, setShares] = useState<Share[] | null>(null);
  const [selected, setSelected] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function update(request: Promise<{ shares: Share[] }>) {
    setBusy(true);
    setError("");
    try {
      setShares((await request).shares);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    void update(api(sharesPath));
  }, [sharesPath]);

  const grant = (userId: string, role: ShareRole) =>
    update(api(sharesPath, "PUT", { userId, role }));

  const available = users.filter(
    (user) => user.id !== owner.id && !shares?.some((share) => share.user.id === user.id),
  );
  const selectedId = available.some((user) => user.id === selected) ? selected : available[0]?.id;

  return (
    <dialog ref={dialog} className="share-dialog" aria-labelledby="share-title" onClose={onClose}>
      <h2 id="share-title">Share “{title}”</h2>

      {shares && available.length > 0 && (
        <form
          className="share-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (selectedId) void grant(selectedId, role);
          }}
        >
          <select
            aria-label="Person"
            value={selectedId}
            onChange={(event) => setSelected(event.target.value)}
          >
            {available.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} ({user.email})
              </option>
            ))}
          </select>
          <RoleSelect label="Access" value={role} onChange={setRole} disabled={busy} />
          <button className="primary" disabled={busy}>
            Add
          </button>
        </form>
      )}
      {shares && available.length === 0 && (
        <p className="muted">Everyone with an account already has access.</p>
      )}
      {error && <p role="alert" className="error-text">{error}</p>}

      <h3>People with access</h3>
      <ul className="people">
        <li>
          <Avatar user={owner} />
          <span className="person">{owner.name} (you)</span>
          <span className="muted">Owner</span>
        </li>
        {shares?.map((share) => (
          <li key={share.user.id}>
            <Avatar user={share.user} />
            <span className="person">{share.user.name}</span>
            <RoleSelect
              label={`Access for ${share.user.name}`}
              value={share.role}
              onChange={(next) => grant(share.user.id, next)}
              disabled={busy}
            />
            <button
              className="link-button"
              aria-label={`Remove ${share.user.name}`}
              disabled={busy}
              onClick={() => update(api(`${sharesPath}/${share.user.id}`, "DELETE"))}
            >
              Remove
            </button>
          </li>
        ))}
        {!shares && !error && <li className="muted">Loading…</li>}
      </ul>

      <div className="dialog-actions">
        <button onClick={() => dialog.current?.close()}>Done</button>
      </div>
    </dialog>
  );
}

function RoleSelect(props: {
  label: string;
  value: ShareRole;
  disabled: boolean;
  onChange: (role: ShareRole) => void;
}) {
  return (
    <select
      aria-label={props.label}
      value={props.value}
      disabled={props.disabled}
      onChange={(event) => props.onChange(event.target.value as ShareRole)}
    >
      <option value="editor">Can edit</option>
      <option value="viewer">Can view</option>
    </select>
  );
}
