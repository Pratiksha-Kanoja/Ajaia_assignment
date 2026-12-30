"use client";

import { useState } from "react";
import { MAX_TITLE_LENGTH } from "@/lib/limits";

type Props = { title: string; readOnly: boolean; onRename: (title: string) => void };

/** Commits on Enter or blur; Escape or an empty title restores the old one. */
export function TitleInput({ title, readOnly, onRename }: Props) {
  const [draft, setDraft] = useState<string | null>(null);

  if (readOnly) return <h1 className="title-input">{title}</h1>;

  function commit() {
    const next = draft?.trim();
    setDraft(null);
    if (next && next !== title) onRename(next);
  }

  return (
    <input
      className="title-input"
      aria-label="Document title"
      value={draft ?? title}
      maxLength={MAX_TITLE_LENGTH}
      onFocus={(event) => event.target.select()}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") setDraft(null);
      }}
    />
  );
}
