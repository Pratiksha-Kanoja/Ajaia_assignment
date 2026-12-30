# Submission

**Candidate:** Pratiksha Kanoja

**Live app:** _add URL_

**Walkthrough video:** see `walkthrough-video-url.txt`

## Included

| Item | What it is |
| --- | --- |
| `src/`, `tests/` and config files | Source code |
| `README.md` | Setup, demo accounts and limits |
| `ARCHITECTURE.md` | Design, priorities and tradeoffs |
| `AI_WORKFLOW.md` | How AI was used and checked |
| `samples/` | Files to try importing |
| `docs/screenshots/` | Main screens |
| `walkthrough-video-url.txt` | Video link |

## Test accounts

Choose Alice, Bob or Carol on the sign-in page. There are no passwords. Alice owns the sample document, Bob can edit it and Carol can only view it.

## A two-minute review

1. Sign in as **Alice**, create a document, format some text and reload.
2. Choose **Import file** and upload `samples/sample.docx`.
3. Choose **Share** and add **Bob** as an editor.
4. Switch to **Bob**. The document is under "Shared with you".
5. Switch to **Carol** and open "Q3 launch plan". It is view-only.
6. To see conflict handling, open one document as Alice and as Bob in a private window, then type in both.

## Status

**Working:** everything in the brief's core list, plus viewer and editor roles.

**Not included:** live co-editing, passwords, images and tables, and automated browser tests.

**Next 2–4 hours:** version history, browser tests, real sign-in and Markdown export.
