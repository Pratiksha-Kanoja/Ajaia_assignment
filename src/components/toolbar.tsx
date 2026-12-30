"use client";

import { type Editor, useEditorState } from "@tiptap/react";

const BLOCKS = [
  { value: "paragraph", label: "Normal text" },
  { value: "1", label: "Heading 1" },
  { value: "2", label: "Heading 2" },
  { value: "3", label: "Heading 3" },
];

export function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      block: BLOCKS.find(({ value }) => editor.isActive("heading", { level: Number(value) }))
        ?.value ?? "paragraph",
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      strike: editor.isActive("strike"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      blockquote: editor.isActive("blockquote"),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();
  const setBlock = (value: string) =>
    value === "paragraph"
      ? chain().setParagraph().run()
      : chain().setHeading({ level: Number(value) as 1 | 2 | 3 }).run();

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <Tool label="Undo" disabled={!state.canUndo} onClick={() => chain().undo().run()}>
        <Icon path="M7 5 3 9l4 4M3 9h8a5 5 0 0 1 0 10H8" />
      </Tool>
      <Tool label="Redo" disabled={!state.canRedo} onClick={() => chain().redo().run()}>
        <Icon path="m13 5 4 4-4 4M17 9H9a5 5 0 0 0 0 10h3" />
      </Tool>
      <span className="divider" />
      <select
        aria-label="Text style"
        value={state.block}
        onChange={(event) => setBlock(event.target.value)}
      >
        {BLOCKS.map((block) => (
          <option key={block.value} value={block.value}>
            {block.label}
          </option>
        ))}
      </select>
      <span className="divider" />
      <Tool label="Bold" active={state.bold} onClick={() => chain().toggleBold().run()}>
        <b>B</b>
      </Tool>
      <Tool label="Italic" active={state.italic} onClick={() => chain().toggleItalic().run()}>
        <i>I</i>
      </Tool>
      <Tool label="Underline" active={state.underline} onClick={() => chain().toggleUnderline().run()}>
        <u>U</u>
      </Tool>
      <Tool label="Strikethrough" active={state.strike} onClick={() => chain().toggleStrike().run()}>
        <s>S</s>
      </Tool>
      <span className="divider" />
      <Tool label="Bulleted list" active={state.bulletList} onClick={() => chain().toggleBulletList().run()}>
        <Icon path="M8 5h9M8 10h9M8 15h9M3.5 5h.01M3.5 10h.01M3.5 15h.01" />
      </Tool>
      <Tool label="Numbered list" active={state.orderedList} onClick={() => chain().toggleOrderedList().run()}>
        <Icon path="M9 5h8M9 10h8M9 15h8M3 3.5 4.5 3v4M3 12.5c0-1.5 2.5-1.5 2.5 0 0 1-2.5 2-2.5 3.5h2.5" />
      </Tool>
      <Tool label="Quote" active={state.blockquote} onClick={() => chain().toggleBlockquote().run()}>
        <Icon path="M4 4v12M8 6h9M8 10h9M8 14h6" />
      </Tool>
    </div>
  );
}

function Tool(props: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="tool"
      title={props.label}
      aria-label={props.label}
      aria-pressed={props.active}
      disabled={props.disabled}
      onMouseDown={(event) => event.preventDefault()} // Keep the text selection.
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
    <path d={path} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
