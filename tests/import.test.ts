import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { importFile } from "@/server/import";

const sample = (name: string) => readFile(new URL(`../samples/${name}`, import.meta.url));
const bytes = (text: string) => new TextEncoder().encode(text);

describe("importFile", () => {
  it("keeps headings, inline formatting and lists from .docx", async () => {
    const { title, content } = await importFile("Offsite.docx", await sample("sample.docx"));
    expect(title).toBe("Offsite");
    expect(content.content?.map((node) => node.type)).toEqual([
      "heading",
      "paragraph",
      "heading",
      "orderedList",
    ]);
    const marks = content.content?.[1].content?.flatMap((n) => n.marks?.map((m) => m.type) ?? []);
    expect(marks).toEqual(["bold", "italic", "underline"]);
    expect(content.content?.[3].content).toHaveLength(3);
  });

  it("keeps structure from .md", async () => {
    const { content } = await importFile("sample.md", await sample("sample.md"));
    expect(content.content?.map((node) => node.type)).toEqual([
      "heading",
      "paragraph",
      "heading",
      "bulletList",
      "heading",
      "orderedList",
      "blockquote",
    ]);
  });

  it("keeps lines from .txt and treats markup as plain text", async () => {
    const { content } = await importFile("a.TXT", bytes("one\r\n\r\n<b>two</b>\n"));
    expect(content.content).toEqual([
      { type: "paragraph", content: [{ type: "text", text: "one" }] },
      { type: "paragraph" },
      { type: "paragraph", content: [{ type: "text", text: "<b>two</b>" }] },
    ]);
  });

  it("drops scripts and unsafe links from .md", async () => {
    const markdown = "Hi <script>alert(1)</script> <img src=x onerror=alert(1)> [x](javascript:alert(1))";
    const { content } = await importFile("a.md", bytes(markdown));
    expect(JSON.stringify(content)).not.toMatch(/script|onerror/i);
  });

  it.each([
    ["an unsupported type", "a.pdf", bytes("x"), 400],
    ["no extension", "notes", bytes("x"), 400],
    ["an empty file", "a.txt", bytes(""), 400],
    ["binary data named .txt", "a.txt", new Uint8Array([0xff, 0xfe, 0, 1]), 400],
    ["a damaged .docx", "a.docx", bytes("not a zip"), 400],
    ["an oversized file", "a.txt", new Uint8Array(2 * 1024 * 1024 + 1), 413],
  ])("rejects %s", async (_name, filename, data, status) => {
    await expect(importFile(filename, data)).rejects.toMatchObject({ status });
  });
});
