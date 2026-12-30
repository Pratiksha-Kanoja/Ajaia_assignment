# Architecture note

## What I prioritized

The risk in a shared editor is losing someone's work or showing it to the wrong person. I put the effort into saving, conflicts and access checks, and kept everything around them small.

## Shape

One Next.js app serves the pages and a JSON API, backed by Postgres.

```
Browser (TipTap editor + autosave) → API routes → server/documents.ts → Postgres
```

There are three tables: `users`, `documents` and `document_shares`. A share row holds a role, `viewer` or `editor`. Ownership is a column on the document, so there is always exactly one owner.

## Key decisions

**Access checks live with the queries.** Every function in `server/documents.ts` takes the acting user and checks access itself, so a new route can't forget to. A document you can't see returns 404, which doesn't reveal that it exists.

**Conflicts are detected, not merged.** Each document has a version number. A save names the version it started from, and the `UPDATE` only applies if that is still current. If not, the person chooses which version to keep. Live merging (for example with Yjs) needs a persistent connection service and would have taken most of the timebox.

**Autosave is a separate class.** `lib/autosaver.ts` allows one request at a time, keeps text typed during a save, retries network failures and stops on a conflict. Keeping it out of React made those cases testable.

**One definition of a document.** `lib/extensions.ts` is used by the editor, the server's validation and the importer. Content is stored as the editor's JSON, so formatting survives exactly, and imported scripts or unsupported markup are dropped.

**Postgres everywhere.** Local development uses PGlite, an embedded Postgres, so reviewers install nothing. Hosting uses a normal Postgres server. Both run the same SQL.

**Demo sign-in.** You choose a seeded account without a password. The session cookie is signed, so an identity can't be forged by editing it. Real authentication would replace `server/session.ts` only.

## What I left out

| Left out | Why |
| --- | --- |
| Real-time co-editing | High cost. Conflict detection covers the data-loss risk. |
| Passwords and sign-up | Adds friction for reviewers and shows little about the product. |
| Comments, history, export | Optional. I chose viewer and editor roles as the one stretch feature. |
| Images and tables | They need file storage and more editor UI. |

## Next, with 2–4 more hours

1. Version history. It would also let someone recover text discarded in a conflict.
2. Browser tests for the main flow, which is currently checked by hand.
3. Real sign-in, inviting people by email, and rate limits.
4. Export to Markdown.
