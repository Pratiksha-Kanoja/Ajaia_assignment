import type { JSONContent } from "@tiptap/core";

export type ShareRole = "viewer" | "editor";
export type Role = "owner" | ShareRole;

export type User = { id: string; name: string; email: string };

export type DocumentSummary = {
  id: string;
  title: string;
  role: Role;
  owner: User;
  sharedWithCount: number;
  updatedAt: string;
};

export type DocumentDetail = DocumentSummary & {
  content: JSONContent;
  /** Increments on every content save. Used to detect conflicting edits. */
  version: number;
};

export type Share = { user: User; role: ShareRole };
