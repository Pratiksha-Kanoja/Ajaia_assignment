import type { JSONContent } from "@tiptap/core";
import { generateJSON } from "@tiptap/html/server";
import mammoth from "mammoth";
import { marked } from "marked";
import { extensions } from "@/lib/extensions";
import { IMPORT_EXTENSIONS, MAX_IMPORT_BYTES, MAX_TITLE_LENGTH } from "@/lib/limits";
import { parseContent } from "./content";
import { badRequest, tooLarge } from "./errors";

type Extension = (typeof IMPORT_EXTENSIONS)[number];

/** Turns an uploaded file into a title and editable content. */
export async function importFile(
  filename: string,
  bytes: Uint8Array,
): Promise<{ title: string; content: JSONContent }> {
  const extension = filename.match(/\.[^.]+$/)?.[0].toLowerCase() as Extension | undefined;
  if (!extension || !IMPORT_EXTENSIONS.includes(extension)) {
    throw badRequest(`Choose a ${IMPORT_EXTENSIONS.join(", ")} file.`);
  }
  if (bytes.length === 0) throw badRequest("That file is empty.");
  if (bytes.length > MAX_IMPORT_BYTES) throw tooLarge("That file is over the 2 MB limit.");

  const title =
    filename.slice(0, -extension.length).trim().slice(0, MAX_TITLE_LENGTH) || "Imported document";
  return { title, content: parseContent(await convert(extension, bytes)) };
}

async function convert(extension: Extension, bytes: Uint8Array): Promise<JSONContent> {
  if (extension === ".txt") return textToContent(decodeText(bytes));
  if (extension === ".md") return htmlToContent(await marked.parse(decodeText(bytes)));
  return htmlToContent(await docxToHtml(bytes));
}

function decodeText(bytes: Uint8Array): string {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!text.includes("\0")) return text;
  } catch {
    // Not UTF-8: same message as below.
  }
  throw badRequest("That file isn't readable text. Save it as UTF-8 and try again.");
}

function textToContent(text: string): JSONContent {
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
  return {
    type: "doc",
    content: lines.map((line) =>
      line ? { type: "paragraph", content: [{ type: "text", text: line }] } : { type: "paragraph" },
    ),
  };
}

async function docxToHtml(bytes: Uint8Array): Promise<string> {
  try {
    const { value } = await mammoth.convertToHtml(
      { buffer: Buffer.from(bytes) },
      { styleMap: ["u => u"] }, // Mammoth drops underline unless asked.
    );
    return value;
  } catch {
    throw badRequest("That .docx file couldn't be read. It may be damaged or password protected.");
  }
}

/** Parsing through the editor schema drops scripts, images and anything else unsupported. */
function htmlToContent(html: string): JSONContent {
  const withSupportedHeadings = html.replace(/<(\/?)h[4-6]\b/gi, "<$1h3");
  return generateJSON(withSupportedHeadings, extensions) as JSONContent;
}
