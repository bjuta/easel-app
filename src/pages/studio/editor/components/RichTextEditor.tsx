import { useRef, useEffect, useState } from "react";
import { Bold, Italic, Lock, Unlock } from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  maxWords?: number;
  locked?: boolean;
  onToggleLock?: () => void;
}

function stripHtml(html: string): string {
  if (!html) return "";
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function wordCount(html: string): number {
  const text = stripHtml(html);
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}

export default function RichTextEditor({
  value,
  onChange,
  maxWords,
  locked,
  onToggleLock,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value || "";
    }
  }, [value]);

  function exec(cmd: string) {
    const el = editorRef.current;
    if (!el || locked) return;
    el.focus();
    document.execCommand(cmd, false);
    onChange(el.innerHTML);
  }

  function insertLineBreak() {
    const el = editorRef.current;
    if (!el || locked) return;
    el.focus();
    document.execCommand("insertHTML", false, "<br>");
    onChange(el.innerHTML);
  }

  return (
    <div
      className={`rounded-md border transition-colors overflow-hidden ${
        locked
          ? "bg-soft-grey/20 border-soft-grey"
          : isFocused
          ? "border-easel-green"
          : "border-soft-grey"
      } bg-white`}
    >
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-2 py-1.5 border-b border-soft-grey/50">
        <button
          type="button"
          onClick={() => exec("bold")}
          disabled={locked}
          className="w-6 h-6 rounded hover:bg-soft-grey/50 flex items-center justify-center text-ink-black transition-colors disabled:opacity-30"
          title="Bold"
        >
          <Bold className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => exec("italic")}
          disabled={locked}
          className="w-6 h-6 rounded hover:bg-soft-grey/50 flex items-center justify-center text-ink-black transition-colors disabled:opacity-30"
          title="Italic"
        >
          <Italic className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={insertLineBreak}
          disabled={locked}
          className="w-6 h-6 rounded hover:bg-soft-grey/50 flex items-center justify-center text-ink-black transition-colors disabled:opacity-30 text-[10px] font-semibold"
          title="Line Break"
        >
          <span>↵</span>
        </button>

        <div className="flex-1" />

        {maxWords !== undefined && (
          <span
            className={`text-[10px] font-inter ${
              wordCount(value) > maxWords ? "text-red-500" : "text-metadata-grey"
            }`}
          >
            {wordCount(value)} / {maxWords} words
          </span>
        )}

        {onToggleLock && (
          <button
            type="button"
            onClick={onToggleLock}
            className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${
              locked
                ? "bg-easel-green/20 text-easel-green"
                : "bg-soft-grey/50 text-metadata-grey hover:text-ink-black"
            }`}
          >
            {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
          </button>
        )}
      </div>

      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable={!locked}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !locked) {
            e.preventDefault();
            document.execCommand("insertHTML", false, "<br>");
            onChange(editorRef.current?.innerHTML || "");
          }
        }}
        onPaste={(e) => {
          e.preventDefault();
          if (locked) return;
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertHTML", false, text.replace(/\n/g, "<br>"));
          onChange(editorRef.current?.innerHTML || "");
        }}
        onInput={() => {
          if (editorRef.current) onChange(editorRef.current.innerHTML);
        }}
        className={`w-full px-3 py-2 text-sm font-inter text-ink-black outline-none min-h-[3rem] ${
          locked ? "cursor-not-allowed" : "cursor-text"
        }`}
        style={{ minHeight: "3rem" }}
      />
    </div>
  );
}