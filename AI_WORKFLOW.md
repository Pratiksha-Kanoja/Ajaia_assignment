# AI workflow note

## Tools

I used Claude Code (Claude Opus 5.6). It wrote the code, tests and first drafts of these documents from the assignment brief and my direction to use Next.js.

## Where it sped things up

- Going from the brief to a working full-stack app in one session
- Writing access-control, conflict and import tests alongside the code
- Checking the app in a real browser, including two users editing one document

## What was changed or rejected

| Problem in the generated work | Correction |
| --- | --- |
| The formatting toolbar was blank after reloading a document. Types, tests and the build all passed. It showed up only in the browser. | The toolbar now mounts once the editor is ready. |
| Switching account right after typing could lose the last edit, because the session ended before the save. | Leaving a document now saves first, and asks if the save fails. |
| A test named "drops unsafe links" didn't check for `javascript:` links. | The check now fails if one gets through. |

## How it was verified

- **Automated:** 25 tests. The permission and save tests run the real SQL on an in-memory Postgres, including two simultaneous saves.
- **In the browser, on the production build:** create, format, rename, reload, restart the server, import `.docx`, share, view-only access, no access, conflict, and a phone-sized screen.
- **Hosted database path:** two app servers started together against a separate Postgres server.
- **Not automated:** the browser flow. It was a manual check.
