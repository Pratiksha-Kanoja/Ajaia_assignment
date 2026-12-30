import { getSchema, type JSONContent } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import { extensions } from "@/lib/extensions";
import { MAX_CONTENT_CHARS } from "@/lib/limits";
import { badRequest, tooLarge } from "./errors";

const schema = getSchema(extensions);

export const EMPTY_CONTENT: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

/** Rejects anything the editor couldn't open, so a bad request can't corrupt a document. */
export function parseContent(value: unknown): JSONContent {
  if (JSON.stringify(value)?.length > MAX_CONTENT_CHARS) {
    throw tooLarge("This document is too long to save.");
  }
  try {
    const node = Node.fromJSON(schema, value as JSONContent);
    node.check();
    if (node.type !== schema.topNodeType) throw new Error("Not a document");
    return node.toJSON();
  } catch {
    throw badRequest("The document content isn't valid.");
  }
}
