/* =====================================================================
   LEXICAL RICH TEXT EDITOR — Article body editor for CMS
   ===================================================================== */

import { useCallback, useMemo, useRef, useState } from "react";
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  type EditorState,
  type LexicalEditor,
} from "lexical";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { AutoLinkPlugin } from "@lexical/react/LexicalAutoLinkPlugin";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $generateHtmlFromNodes } from "@lexical/html";
import {
  $createHeadingNode,
  $createQuoteNode,
  HeadingNode,
  QuoteNode,
} from "@lexical/rich-text";
import {
  $createListNode,
  $createListItemNode,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  ListNode,
  ListItemNode,
  REMOVE_LIST_COMMAND,
} from "@lexical/list";
import { LinkNode, AutoLinkNode, TOGGLE_LINK_COMMAND } from "@lexical/link";
import { $setBlocksType } from "@lexical/selection";
import {
  Bold,
  Italic,
  Underline,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link,
  Unlink,
  Type,
} from "lucide-react";

/* ─── Types ───────────────────────────────────────────────────────── */

export interface LexicalEditorProps {
  initialValue?: Record<string, unknown> | string | null;
  onChange: (jsonState: Record<string, unknown>, html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

/* ─── Old block → Lexical converter ───────────────────────────────── */

interface OldBlock {
  type: string;
  text?: string;
  items?: string[];
  attribution?: string;
}

function convertOldBlocksToLexical(blocks: OldBlock[]): string {
  const textNode = (text: string) => ({
    detail: 0,
    format: 0,
    mode: "normal",
    style: "",
    text,
    type: "text",
    version: 1,
  });

  const rootChildren: Record<string, unknown>[] = [];

  for (const block of blocks) {
    switch (block.type) {
      case "paragraph":
        rootChildren.push({
          children: [textNode(block.text || "")],
          direction: null,
          format: "",
          indent: 0,
          type: "paragraph",
          version: 1,
        });
        break;
      case "heading":
        rootChildren.push({
          children: [textNode(block.text || "")],
          direction: null,
          format: "",
          indent: 0,
          type: "heading",
          version: 1,
          tag: "h2",
        });
        break;
      case "quote": {
        const quoteChildren = [textNode(block.text || "")];
        if (block.attribution) {
          quoteChildren.push(textNode(" — " + block.attribution));
        }
        rootChildren.push({
          children: quoteChildren,
          direction: null,
          format: "",
          indent: 0,
          type: "quote",
          version: 1,
        });
        break;
      }
      case "list":
        if (block.items) {
          rootChildren.push({
            children: block.items.map((item, i) => ({
              children: [textNode(item)],
              direction: null,
              format: "",
              indent: 0,
              type: "listitem",
              version: 1,
              value: i + 1,
            })),
            direction: null,
            format: "",
            indent: 0,
            type: "list",
            version: 1,
            listType: "bullet",
            start: 1,
            tag: "ul",
          });
        }
        break;
      default:
        rootChildren.push({
          children: [textNode(block.text || "")],
          direction: null,
          format: "",
          indent: 0,
          type: "paragraph",
          version: 1,
        });
    }
  }

  return JSON.stringify({ root: { children: rootChildren, direction: null, format: "", indent: 0, type: "root", version: 1 } });
}

function getInitialEditorState(initialValue: Record<string, unknown> | string | null | undefined): string | undefined {
  if (!initialValue) return undefined;
  if (typeof initialValue === "string") return initialValue;
  if ("root" in initialValue) return JSON.stringify(initialValue);
  if ("blocks" in initialValue && Array.isArray(initialValue.blocks)) {
    return convertOldBlocksToLexical(initialValue.blocks as OldBlock[]);
  }
  return undefined;
}

/* ─── Theme ───────────────────────────────────────────────────────── */

const editorTheme = {
  paragraph: "mb-2",
  heading: {
    h1: "text-xl font-semibold mb-3",
    h2: "text-lg font-semibold mb-2",
    h3: "text-base font-semibold mb-2",
  },
  list: {
    ul: "list-disc pl-5 mb-2",
    ol: "list-decimal pl-5 mb-2",
  },
  listitem: "mb-1",
  quote: "border-l-2 border-soft-grey pl-3 italic text-metadata-grey mb-2",
  link: "text-wk-green underline hover:no-underline",
  text: {
    bold: "font-bold",
    italic: "italic",
    underline: "underline",
    strikethrough: "line-through",
  },
};

/* ─── Toolbar Button ──────────────────────────────────────────────── */

function ToolbarButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active?: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
        active
          ? "bg-ink-black text-white"
          : "text-metadata-grey hover:text-ink-black hover:bg-paper"
      }`}
    >
      <Icon className="w-3.5 h-3.5" />
    </button>
  );
}

/* ─── Formatting Toolbar ─────────────────────────────────────────── */

function FormattingToolbar() {
  const [editor] = useLexicalComposerContext();
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
  });
  const [blockType, setBlockType] = useState("paragraph");

  const updateToolbar = useCallback(() => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) {
      setActiveFormats({
        bold: selection.hasFormat("bold"),
        italic: selection.hasFormat("italic"),
        underline: selection.hasFormat("underline"),
      });
      const anchorNode = selection.anchor.getNode();
      const parent = anchorNode.getParent();
      if (parent) {
        const type = parent.getType();
        setBlockType(type === "heading" ? (parent as unknown as { getTag: () => string }).getTag() : type);
      }
    }
  }, []);

  // Listen for selection changes
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const attachListener = useCallback(() => {
    if (unsubscribeRef.current) return;
    unsubscribeRef.current = editor.registerUpdateListener(({ editorState }) => {
      editorState.read(() => {
        updateToolbar();
      });
    });
  }, [editor, updateToolbar]);

  // Attach once editor is ready
  const [ready, setReady] = useState(false);
  if (!ready) {
    setReady(true);
    attachListener();
  }

  const formatHeading = (tag: "h2" | "h3") => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $setBlocksType(selection, () => $createHeadingNode(tag));
      }
    });
  };

  const formatParagraph = () => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $setBlocksType(selection, () => $createParagraphNode());
      }
    });
  };

  const formatQuote = () => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $setBlocksType(selection, () => $createQuoteNode());
      }
    });
  };

  const formatBulletList = () => {
    if (blockType === "bullet") {
      editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
    } else {
      editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
    }
  };

  const formatNumberedList = () => {
    if (blockType === "number") {
      editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
    } else {
      editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined);
    }
  };

  const insertLink = () => {
    const url = window.prompt("Enter URL:");
    if (!url) return;
    editor.dispatchCommand(TOGGLE_LINK_COMMAND, url);
  };

  const removeLink = () => {
    editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
  };

  return (
    <div className="flex items-center gap-0.5 p-2 border-b border-soft-grey bg-paper/50 rounded-t-lg flex-wrap">
      <ToolbarButton
        label="Bold"
        icon={Bold}
        active={activeFormats.bold}
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "bold")}
      />
      <ToolbarButton
        label="Italic"
        icon={Italic}
        active={activeFormats.italic}
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "italic")}
      />
      <ToolbarButton
        label="Underline"
        icon={Underline}
        active={activeFormats.underline}
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "underline")}
      />
      <div className="w-px h-5 bg-soft-grey mx-1" />
      <ToolbarButton
        label="Paragraph"
        icon={Type}
        active={blockType === "paragraph"}
        onClick={formatParagraph}
      />
      <ToolbarButton
        label="Heading 2"
        icon={Heading2}
        active={blockType === "h2"}
        onClick={() => formatHeading("h2")}
      />
      <ToolbarButton
        label="Heading 3"
        icon={Heading3}
        active={blockType === "h3"}
        onClick={() => formatHeading("h3")}
      />
      <ToolbarButton
        label="Quote"
        icon={Quote}
        active={blockType === "quote"}
        onClick={formatQuote}
      />
      <div className="w-px h-5 bg-soft-grey mx-1" />
      <ToolbarButton
        label="Bullet List"
        icon={List}
        active={blockType === "bullet"}
        onClick={formatBulletList}
      />
      <ToolbarButton
        label="Numbered List"
        icon={ListOrdered}
        active={blockType === "number"}
        onClick={formatNumberedList}
      />
      <div className="w-px h-5 bg-soft-grey mx-1" />
      <ToolbarButton label="Link" icon={Link} onClick={insertLink} />
      <ToolbarButton label="Remove Link" icon={Unlink} onClick={removeLink} />
    </div>
  );
}

/* ─── Editor ──────────────────────────────────────────────────────── */

export default function LexicalRichTextEditor({
  initialValue,
  onChange,
  placeholder = "Start writing...",
  minHeight = "320px",
}: LexicalEditorProps) {
  const initialConfig = useMemo(
    () => ({
      namespace: "ArticleEditor",
      theme: editorTheme,
      onError: (error: Error) => {
        console.error("Lexical error:", error);
      },
      nodes: [HeadingNode, ListNode, ListItemNode, QuoteNode, LinkNode, AutoLinkNode],
      editable: true,
      editorState: getInitialEditorState(initialValue),
    }),
    [initialValue]
  );

  const handleChange = useCallback(
    (editorState: EditorState, editor: LexicalEditor) => {
      const json = editorState.toJSON();
      editorState.read(() => {
        const html = $generateHtmlFromNodes(editor, null);
        onChange(json, html);
      });
    },
    [onChange]
  );

  return (
    <div className="border border-soft-grey rounded-lg bg-white overflow-hidden">
      <LexicalComposer initialConfig={initialConfig}>
        <FormattingToolbar />
        <div className="relative" style={{ minHeight }}>
          <RichTextPlugin
            contentEditable={
              <ContentEditable className="px-3 py-3 text-sm font-inter text-ink-black outline-none min-h-[280px] leading-relaxed" />
            }
            placeholder={
              <div className="absolute top-3 left-3 text-sm text-metadata-grey font-inter pointer-events-none select-none">
                {placeholder}
              </div>
            }
            ErrorBoundary={({ error }: { error: Error }) => (
              <div className="px-3 py-3 text-sm text-red-600 font-inter">
                Editor error: {error.message}
              </div>
            )}
          />
          <OnChangePlugin onChange={handleChange} />
          <HistoryPlugin />
          <ListPlugin />
          <LinkPlugin />
          <AutoLinkPlugin />
        </div>
      </LexicalComposer>
    </div>
  );
}