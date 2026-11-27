"use client";

import { useEffect, useId, useRef } from "react";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Underline,
} from "lucide-react";

type FormattingCommand =
  | "bold"
  | "italic"
  | "underline"
  | "insertUnorderedList"
  | "insertOrderedList";

interface RichTextEditorProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
}

const allowedTags = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "ul",
  "ol",
  "li",
]);

const blockedTags = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
  "template",
]);

function copySafeNodes(nodes: NodeListOf<ChildNode>, target: Document): Node[] {
  return Array.from(nodes).flatMap((node): Node[] => {
    if (node.nodeType === Node.TEXT_NODE) {
      return [target.createTextNode(node.textContent ?? "")];
    }
    if (!(node instanceof Element)) return [];

    const tag = node.tagName.toLowerCase();
    if (blockedTags.has(tag)) return [];

    const safeChildren = copySafeNodes(node.childNodes, target);
    if (tag === "div") {
      const paragraph = target.createElement("p");
      paragraph.append(...safeChildren);
      return [paragraph];
    }
    if (!allowedTags.has(tag)) return safeChildren;

    const safeElement = target.createElement(tag);
    safeElement.append(...safeChildren);
    return [safeElement];
  });
}

function sanitizeRichText(value: string): string {
  const parsed = new DOMParser().parseFromString(value, "text/html");
  const container = document.createElement("div");
  container.append(...copySafeNodes(parsed.body.childNodes, document));
  return container.innerHTML;
}

const toolbarButtons: Array<{
  command: FormattingCommand;
  label: string;
  icon: typeof Bold;
}> = [
  { command: "bold", label: "Bold", icon: Bold },
  { command: "italic", label: "Italic", icon: Italic },
  { command: "underline", label: "Underline", icon: Underline },
  { command: "insertUnorderedList", label: "Bulleted list", icon: List },
  { command: "insertOrderedList", label: "Numbered list", icon: ListOrdered },
];

export default function RichTextEditor({
  label,
  value,
  onChange,
  placeholder = "Write a description…",
  helperText,
  error,
  disabled = false,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const editorId = useId();

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || document.activeElement === editor) return;

    const safeValue = sanitizeRichText(value);
    if (editor.innerHTML !== safeValue) editor.innerHTML = safeValue;
  }, [value]);

  function handleInput() {
    const editor = editorRef.current;
    if (!editor) return;

    const safeValue = sanitizeRichText(editor.innerHTML);
    if (editor.innerHTML !== safeValue) editor.innerHTML = safeValue;
    onChange(safeValue);
  }

  function applyFormatting(command: FormattingCommand) {
    if (!editorRef.current || disabled) return;

    editorRef.current.focus();
    document.execCommand(command, false);
    handleInput();
  }

  return (
    <div className="flex w-full flex-col gap-1.5">
      <label
        htmlFor={editorId}
        className="select-none text-sm font-medium text-foreground"
      >
        {label}
      </label>

      <div
        role="toolbar"
        aria-label={`${label} formatting`}
        className="flex flex-wrap gap-1 rounded-t-xl border border-border bg-surface p-2"
      >
        {toolbarButtons.map(({ command, label: buttonLabel, icon: Icon }) => (
          <button
            key={command}
            type="button"
            aria-label={buttonLabel}
            title={buttonLabel}
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => applyFormatting(command)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-background hover:text-foreground disabled:opacity-50"
          >
            <Icon size={17} aria-hidden="true" />
          </button>
        ))}
      </div>

      <div
        ref={editorRef}
        id={editorId}
        role="textbox"
        aria-label={label}
        aria-multiline="true"
        aria-invalid={Boolean(error)}
        aria-disabled={disabled}
        contentEditable={!disabled}
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={handleInput}
        className={[
          "min-h-40 w-full rounded-b-xl border border-t-0 border-border bg-background px-3.5 py-3",
          "text-[16px] leading-relaxed text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20",
          "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6",
          "[&_p]:my-2",
          "empty:before:pointer-events-none empty:before:text-muted empty:before:content-[attr(data-placeholder)]",
          error ? "border-tertiary focus:ring-tertiary/25" : "",
          disabled ? "cursor-not-allowed bg-surface opacity-60" : "",
        ].join(" ")}
      />

      {error ? (
        <p role="alert" className="text-xs font-medium text-tertiary">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-muted">{helperText}</p>
      ) : null}
    </div>
  );
}
