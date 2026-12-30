import StarterKit from "@tiptap/starter-kit";

/**
 * The single definition of what a document may contain. The browser editor,
 * the server-side validator and the file importer all use it, so anything
 * that can be saved can also be displayed.
 */
export const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: false },
  }),
];
