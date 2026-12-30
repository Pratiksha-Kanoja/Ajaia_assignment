import { beforeAll, describe, expect, it } from "vitest";
import { connectEmbedded, type Db } from "@/server/db";
import {
  createDocument,
  deleteDocument,
  getDocument,
  listDocuments,
  listShares,
  renameDocument,
  saveContent,
  shareDocument,
  unshareDocument,
} from "@/server/documents";

// These run the real SQL against an in-memory Postgres.
let db: Db;
beforeAll(async () => {
  db = await connectEmbedded();
});

const textDocument = (text: string, marks: string[] = []) => ({
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text, ...(marks.length && { marks: marks.map((type) => ({ type })) }) }],
    },
  ],
});
const status = (code: number) => expect.objectContaining({ status: code });

describe("sharing", () => {
  it("hides a document until it is shared, and again once access is removed", async () => {
    const { id } = await createDocument(db, "alice", { title: "Private" });
    await expect(getDocument(db, "bob", id)).rejects.toEqual(status(404));

    await shareDocument(db, "alice", id, { userId: "bob", role: "viewer" });
    expect(await getDocument(db, "bob", id)).toMatchObject({
      role: "viewer",
      owner: { id: "alice" },
    });
    expect((await listDocuments(db, "bob")).map((d) => d.id)).toContain(id);
    await expect(getDocument(db, "carol", id)).rejects.toEqual(status(404));

    await unshareDocument(db, "alice", id, "bob");
    await expect(getDocument(db, "bob", id)).rejects.toEqual(status(404));
    expect((await listDocuments(db, "bob")).map((d) => d.id)).not.toContain(id);
  });

  it("lets viewers read but not change anything", async () => {
    const { id, version } = await createDocument(db, "alice");
    await shareDocument(db, "alice", id, { userId: "bob", role: "viewer" });

    const save = saveContent(db, "bob", id, { content: textDocument("x"), baseVersion: version });
    await expect(save).rejects.toEqual(status(403));
    await expect(renameDocument(db, "bob", id, "Mine now")).rejects.toEqual(status(403));
    expect((await getDocument(db, "alice", id)).version).toBe(version);
  });

  it("lets editors edit and rename, but not share or delete", async () => {
    const { id, version } = await createDocument(db, "alice");
    await shareDocument(db, "alice", id, { userId: "bob", role: "editor" });

    await saveContent(db, "bob", id, { content: textDocument("From Bob"), baseVersion: version });
    await renameDocument(db, "bob", id, "Renamed by Bob");
    expect(await getDocument(db, "alice", id)).toMatchObject({
      title: "Renamed by Bob",
      content: textDocument("From Bob"),
    });

    const share = shareDocument(db, "bob", id, { userId: "carol", role: "viewer" });
    await expect(share).rejects.toEqual(status(403));
    await expect(listShares(db, "bob", id)).rejects.toEqual(status(403));
    await expect(unshareDocument(db, "bob", id, "bob")).rejects.toEqual(status(403));
    await expect(deleteDocument(db, "bob", id)).rejects.toEqual(status(403));
  });

  it("changes the role when sharing with the same person twice", async () => {
    const { id } = await createDocument(db, "alice");
    await shareDocument(db, "alice", id, { userId: "bob", role: "viewer" });
    await shareDocument(db, "alice", id, { userId: "bob", role: "editor" });
    expect(await listShares(db, "alice", id)).toEqual([
      expect.objectContaining({ role: "editor", user: expect.objectContaining({ id: "bob" }) }),
    ]);
  });

  it("rejects sharing with yourself or an unknown person", async () => {
    const { id } = await createDocument(db, "alice");
    for (const userId of ["alice", "nobody"]) {
      await expect(shareDocument(db, "alice", id, { userId, role: "viewer" })).rejects.toEqual(
        status(400),
      );
    }
  });

  it("deletes shared documents for everyone", async () => {
    const { id } = await createDocument(db, "alice");
    await shareDocument(db, "alice", id, { userId: "bob", role: "editor" });
    await deleteDocument(db, "alice", id);
    await expect(getDocument(db, "alice", id)).rejects.toEqual(status(404));
    await expect(getDocument(db, "bob", id)).rejects.toEqual(status(404));
  });
});

describe("saving", () => {
  it("keeps formatting", async () => {
    const { id, version } = await createDocument(db, "alice");
    const content = textDocument("Important", ["bold", "underline"]);
    await saveContent(db, "alice", id, { content, baseVersion: version });
    expect((await getDocument(db, "alice", id)).content).toEqual(content);
  });

  it("accepts only one of two saves made from the same version", async () => {
    const { id, version } = await createDocument(db, "alice");
    await shareDocument(db, "alice", id, { userId: "bob", role: "editor" });
    const results = await Promise.allSettled([
      saveContent(db, "alice", id, { content: textDocument("Alice"), baseVersion: version }),
      saveContent(db, "bob", id, { content: textDocument("Bob"), baseVersion: version }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")?.reason).toEqual(status(409));
    expect((await getDocument(db, "alice", id)).version).toBe(version + 1);
  });

  it("rejects content the editor can't open", async () => {
    const { id, version } = await createDocument(db, "alice");
    for (const content of [
      { type: "doc", content: [{ type: "iframe" }] },
      { type: "paragraph" },
      { type: "doc", content: [{ type: "text", text: "loose text" }] },
    ]) {
      const save = saveContent(db, "alice", id, { content, baseVersion: version });
      await expect(save).rejects.toEqual(status(400));
    }
  });

  it("treats a malformed id as not found", async () => {
    await expect(getDocument(db, "alice", "not-a-uuid")).rejects.toEqual(status(404));
  });
});
