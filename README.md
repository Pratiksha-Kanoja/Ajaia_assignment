# Ajaia Docs

A small shared document editor: write rich text, import files, and share documents as viewer or editor.

**Live app:** _add the URL after deploying_

## Demo accounts

There are no passwords. Pick an account on the sign-in page.

| Account | Access to the sample document "Q3 launch plan" |
| --- | --- |
| Alice Chen | Owner |
| Bob Martinez | Can edit |
| Carol Okafor | Can view |

To see both sides of sharing at once, sign in as a second account in a private window.

## Run it locally

You need Node.js 22 or later. No database or environment variables are required.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Data is stored in `.data/` by an embedded Postgres. Delete that folder to start again.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the automated tests |
| `npm run typecheck` | Checks types |
| `npm run build && npm start` | Runs the production build |

## What it does

- **Documents:** create, rename, edit, reopen and delete. Changes save automatically.
- **Formatting:** headings, bold, italic, underline, strikethrough, bulleted and numbered lists, quotes, undo and redo. The usual keyboard shortcuts work.
- **Import:** turns a `.txt`, `.md` or `.docx` file of up to 2 MB into a new editable document. Try the files in `samples/`.
- **Sharing:** the owner adds people as viewer or editor, changes their role, or removes them. Owned and shared documents are listed separately.
- **Conflicts:** if someone else saved first, you choose which version to keep. Nothing is overwritten silently.

## Limits

- No live co-editing. Other people's saves appear when you open the document or return to its tab.
- Import drops images, and table text becomes plain paragraphs. Text files must be UTF-8.
- Anyone with the live URL can use any demo account, so don't put private content in it.

## Deploy to Vercel

1. Import this repository into Vercel.
2. Add a Postgres database, such as Neon from the Vercel Marketplace. It sets `DATABASE_URL`.
3. Set `SESSION_SECRET` to the output of `openssl rand -hex 32`.
4. Deploy. Tables and demo accounts are created on the first request.

## Where things are

```
src/app/          Pages and API routes
src/components/   Editor, toolbar, share dialog, document list
src/lib/          Shared by browser and server: autosave, document format, limits
src/server/       Database, permissions, import, session
tests/            Permissions, conflicts, import, autosave, session
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for the design and tradeoffs.
