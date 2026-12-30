import type { JSONContent } from "@tiptap/core";

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id    text PRIMARY KEY,
  name  text NOT NULL,
  email text NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS documents (
  id         uuid PRIMARY KEY,
  owner_id   text NOT NULL REFERENCES users(id),
  title      text NOT NULL,
  content    jsonb NOT NULL,
  version    integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS documents_owner_idx ON documents(owner_id);
CREATE TABLE IF NOT EXISTS document_shares (
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id     text NOT NULL REFERENCES users(id),
  role        text NOT NULL CHECK (role IN ('viewer', 'editor')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (document_id, user_id)
);
CREATE INDEX IF NOT EXISTS document_shares_user_idx ON document_shares(user_id);
`;

export const SEED_USERS = [
  { id: "alice", name: "Alice Chen", email: "alice@example.com" },
  { id: "bob", name: "Bob Martinez", email: "bob@example.com" },
  { id: "carol", name: "Carol Okafor", email: "carol@example.com" },
];

const text = (value: string, ...marks: string[]): JSONContent => ({
  type: "text",
  text: value,
  ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}),
});
const paragraph = (...content: JSONContent[]): JSONContent => ({ type: "paragraph", content });
const item = (...content: JSONContent[]): JSONContent => ({
  type: "listItem",
  content: [paragraph(...content)],
});

/** Inserted together with the users, so sharing is visible on first sign-in. */
export const SEED_DOCUMENT = {
  id: "00000000-0000-4000-8000-000000000001",
  ownerId: "alice",
  title: "Q3 launch plan",
  content: {
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 1 }, content: [text("Q3 launch plan")] },
      paragraph(
        text("Alice owns this document. "),
        text("Bob can edit it", "bold"),
        text(" and "),
        text("Carol can only view it", "italic"),
        text(". Sign in as each of them to compare."),
      ),
      { type: "heading", attrs: { level: 2 }, content: [text("Before launch")] },
      {
        type: "bulletList",
        content: [
          item(text("Confirm the "), text("release date", "underline"), text(" with support")),
          item(text("Finish the onboarding copy")),
        ],
      },
    ],
  } satisfies JSONContent,
  shares: [
    { userId: "bob", role: "editor" },
    { userId: "carol", role: "viewer" },
  ],
};
