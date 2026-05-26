import { useState, useCallback, useEffect, useRef } from "react";
import { MessageCircle, X, Check, CornerDownRight } from "lucide-react";
import { useCanvasComments, type CanvasComment, MENTION_RE } from "@/hooks/useCanvasComments";
import MentionInput from "@/components/feature/MentionInput";

interface CanvasCommentsProps {
  assetId: string | null;
  containerRef: React.RefObject<HTMLDivElement | null>;
  isActive: boolean;
  onToggleActive: () => void;
  highlightCommentId?: number | null;
}

/* ── inline mention chip renderer ── */
function CommentBody({ body }: { body: string }) {
  const elements: React.ReactNode[] = [];
  const matches = Array.from(body.matchAll(MENTION_RE));
  let lastIndex = 0;

  for (const match of matches) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      elements.push(
        <span key={`txt-${lastIndex}`} className="text-xs font-inter text-wk-ink leading-relaxed">
          {body.slice(lastIndex, index)}
        </span>
      );
    }
    elements.push(
      <span
        key={`mention-${index}`}
        className="inline-flex items-center px-1 py-0.5 rounded bg-sky-100 text-sky-700 text-[11px] font-medium mx-0.5 align-middle cursor-default"
        title={`Mentioned ${match[1]}`}
      >
        @{match[1]}
      </span>
    );
    lastIndex = index + match[0].length;
  }

  if (lastIndex < body.length) {
    elements.push(
      <span key={`txt-end`} className="text-xs font-inter text-wk-ink leading-relaxed">
        {body.slice(lastIndex)}
      </span>
    );
  }

  return <>{elements.length > 0 ? elements : <span className="text-xs font-inter text-wk-ink leading-relaxed">{body}</span>}</>;
}

function CommentPin({
  comment,
  isSelected,
  isHighlighted,
  onClick,
  index,
}: {
  comment: CanvasComment;
  isSelected: boolean;
  isHighlighted: boolean;
  onClick: () => void;
  index: number;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`absolute z-40 flex items-center justify-center rounded-full transition-all ${
        isSelected ? "scale-110" : "hover:scale-105"
      } ${comment.resolved ? "opacity-40" : "opacity-100"}`}
      style={{
        left: `${comment.canvasX}%`,
        top: `${comment.canvasY}%`,
        transform: "translate(-50%, -50%)",
      }}
    >
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-inter font-bold text-white shadow-md ${
          isHighlighted
            ? "ring-[3px] ring-sky-400 ring-offset-2 ring-offset-white animate-pulse"
            : isSelected
            ? "ring-2 ring-white ring-offset-2 ring-offset-wk-green"
            : ""
        }`}
        style={{ backgroundColor: isHighlighted ? "#0ea5e9" : "#4ade80" }}
      >
        {index + 1}
      </div>
    </button>
  );
}

function CommentThread({
  comment,
  replies,
  onReply,
  onResolve,
  onDelete,
  isHighlighted,
  threadRef,
}: {
  comment: CanvasComment;
  replies: CanvasComment[];
  onReply: (parentId: number, body: string) => void;
  onResolve: (id: number, resolved: boolean) => void;
  onDelete: (id: number) => void;
  isHighlighted: boolean;
  threadRef?: (el: HTMLDivElement | null) => void;
}) {
  const [replyText, setReplyText] = useState("");
  const [showReply, setShowReply] = useState(false);

  return (
    <div
      ref={threadRef}
      className={`p-3 rounded-lg border transition-colors ${
        isHighlighted
          ? "bg-sky-50 border-sky-200 shadow-sm"
          : comment.resolved
          ? "bg-wk-softGrey/20 border-wk-softGrey/30"
          : "bg-white border-wk-softGrey"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-[11px] font-inter font-semibold text-wk-ink truncate">
              {comment.authorName || "Anonymous"}
            </span>
            <span className="text-[10px] text-wk-metaGrey font-inter">
              {new Date(comment.createdAt).toLocaleDateString()}
            </span>
          </div>
          <div className="text-xs font-inter text-wk-ink leading-relaxed">
            <CommentBody body={comment.body} />
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onResolve(comment.id, !comment.resolved)}
            className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${
              comment.resolved
                ? "bg-wk-green/20 text-wk-green"
                : "bg-wk-softGrey/30 text-wk-metaGrey hover:text-wk-ink"
            }`}
            title={comment.resolved ? "Unresolve" : "Resolve"}
          >
            <Check className="w-3 h-3" />
          </button>
          <button
            onClick={() => onDelete(comment.id)}
            className="w-6 h-6 rounded flex items-center justify-center bg-wk-softGrey/30 text-wk-metaGrey hover:text-red-500 transition-colors"
            title="Delete"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {replies.length > 0 && (
        <div className="mt-2 ml-4 space-y-2 border-l-2 border-wk-softGrey/40 pl-3">
          {replies.map((reply) => (
            <div key={reply.id} className="flex items-start gap-2">
              <CornerDownRight className="w-3 h-3 text-wk-metaGrey mt-0.5 shrink-0" />
              <div className="flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-inter font-medium text-wk-ink">
                    {reply.authorName || "Anonymous"}
                  </span>
                  <span className="text-[9px] text-wk-metaGrey font-inter">
                    {new Date(reply.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="text-[11px] font-inter text-wk-metaGrey leading-relaxed">
                  <CommentBody body={reply.body} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showReply ? (
        <div className="mt-2 flex items-center gap-2">
          <MentionInput
            value={replyText}
            onChange={setReplyText}
            onKeyDown={(e) => {
              if (e.key === "Enter" && replyText.trim()) {
                onReply(comment.id, replyText.trim());
                setReplyText("");
                setShowReply(false);
              }
            }}
            placeholder="Reply..."
            className="flex-1 px-2.5 py-1.5 rounded-md border border-wk-softGrey text-xs font-inter text-wk-ink focus:outline-none focus:border-wk-green"
            autoFocus
          />
          <button
            onClick={() => {
              if (replyText.trim()) {
                onReply(comment.id, replyText.trim());
                setReplyText("");
                setShowReply(false);
              }
            }}
            className="px-2.5 py-1.5 rounded-md bg-wk-ink text-white text-[11px] font-inter font-medium hover:bg-soft-black transition-colors"
          >
            Reply
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowReply(true)}
          className="mt-2 text-[11px] font-inter text-wk-metaGrey hover:text-wk-ink transition-colors"
        >
          Reply
        </button>
      )}
    </div>
  );
}

export default function CanvasComments({
  assetId,
  containerRef,
  isActive,
  onToggleActive,
  highlightCommentId,
}: CanvasCommentsProps) {
  const { comments, loading, addComment, resolveComment, deleteComment } =
    useCanvasComments(assetId);
  const [selectedCommentId, setSelectedCommentId] = useState<number | null>(null);
  const [pinMode, setPinMode] = useState(false);
  const [pendingPin, setPendingPin] = useState<{ x: number; y: number } | null>(null);
  const [newCommentText, setNewCommentText] = useState("");
  const [showResolved, setShowResolved] = useState(true);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const threadRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const rootComments = comments.filter((c) => c.parentId === null);
  const visibleComments = showResolved
    ? rootComments
    : rootComments.filter((c) => !c.resolved);

  /* ── deep-link highlight handling ── */
  useEffect(() => {
    if (!highlightCommentId) return;
    const target = comments.find((c) => c.id === highlightCommentId);
    if (!target) return;

    setSelectedCommentId(highlightCommentId);
    setHighlightedId(highlightCommentId);

    // Scroll the thread into view after a brief layout pause
    const timer = setTimeout(() => {
      const el = threadRefs.current[highlightCommentId];
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 150);

    // Clear highlight ring after 5s
    const clearTimer = setTimeout(() => {
      setHighlightedId((prev) => (prev === highlightCommentId ? null : prev));
    }, 5000);

    return () => {
      clearTimeout(timer);
      clearTimeout(clearTimer);
    };
  }, [highlightCommentId, comments]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent) => {
      if (!pinMode || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      setPendingPin({ x, y });
    },
    [pinMode, containerRef]
  );

  const submitNewComment = useCallback(async () => {
    if (!pendingPin || !newCommentText.trim()) return;
    await addComment(newCommentText.trim(), pendingPin.x, pendingPin.y);
    setNewCommentText("");
    setPendingPin(null);
    setPinMode(false);
  }, [pendingPin, newCommentText, addComment]);

  const handleReply = useCallback(
    async (parentId: number, body: string) => {
      const parent = comments.find((c) => c.id === parentId);
      if (!parent) return;
      await addComment(body, parent.canvasX, parent.canvasY, parentId);
    },
    [comments, addComment]
  );

  if (!isActive) return null;

  return (
    <>
      {/* Pin overlay on canvas */}
      <div
        className={`absolute inset-0 z-30 ${
          pinMode ? "cursor-crosshair" : "pointer-events-none"
        }`}
        onClick={handleCanvasClick}
      >
        {!pinMode &&
          rootComments.map((c, i) => (
            <CommentPin
              key={c.id}
              comment={c}
              index={i}
              isSelected={selectedCommentId === c.id}
              isHighlighted={highlightedId === c.id}
              onClick={() =>
                setSelectedCommentId(c.id === selectedCommentId ? null : c.id)
              }
            />
          ))}
      </div>

      {/* Pending pin preview */}
      {pendingPin && (
        <div
          className="absolute z-40 pointer-events-none"
          style={{
            left: `${pendingPin.x}%`,
            top: `${pendingPin.y}%`,
            transform: "translate(-50%, -50%)",
          }}
        >
          <div className="w-6 h-6 rounded-full bg-wk-green flex items-center justify-center text-[10px] font-inter font-bold text-white shadow-lg animate-bounce">
            +
          </div>
        </div>
      )}

      {/* Comment panel */}
      <div className="absolute top-14 inset-x-3 sm:inset-x-auto sm:right-3 sm:w-72 z-40 max-h-[calc(100%-80px)] bg-white rounded-xl border border-wk-softGrey shadow-lg flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-wk-softGrey">
          <div className="flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5 text-wk-metaGrey" />
            <span className="text-xs font-inter font-semibold text-wk-ink">
              Comments{" "}
              {rootComments.length > 0 &&
                `(${rootComments.filter((c) => !c.resolved).length})`}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowResolved(!showResolved)}
              className={`text-[10px] font-inter px-2 py-1 rounded transition-colors ${
                showResolved
                  ? "bg-wk-softGrey/30 text-wk-metaGrey"
                  : "bg-wk-green/10 text-wk-green"
              }`}
            >
              {showResolved ? "Hide resolved" : "Show resolved"}
            </button>
            <button
              onClick={() => {
                setPinMode(!pinMode);
                setPendingPin(null);
              }}
              className={`text-[10px] font-inter px-2 py-1 rounded transition-colors ${
                pinMode ? "bg-wk-green text-white" : "bg-wk-softGrey/30 text-wk-metaGrey"
              }`}
            >
              {pinMode ? "Drop pin" : "Pin mode"}
            </button>
            <button
              onClick={onToggleActive}
              className="w-6 h-6 rounded flex items-center justify-center text-wk-metaGrey hover:text-wk-ink hover:bg-wk-softGrey/30 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {loading && (
            <div className="text-center py-4 text-wk-metaGrey text-xs font-inter">
              Loading comments...
            </div>
          )}

          {!loading && visibleComments.length === 0 && (
            <div className="text-center py-6 text-wk-metaGrey text-xs font-inter">
              {showResolved
                ? "No comments yet. Click Pin mode to add one."
                : "No unresolved comments."}
            </div>
          )}

          {visibleComments.map((comment) => (
            <CommentThread
              key={comment.id}
              comment={comment}
              replies={comments.filter((c) => c.parentId === comment.id)}
              onReply={handleReply}
              onResolve={resolveComment}
              onDelete={deleteComment}
              isHighlighted={highlightedId === comment.id}
              threadRef={(el) => { threadRefs.current[comment.id] = el; }}
            />
          ))}
        </div>

        {/* New comment composer */}
        {pendingPin && (
          <div className="p-3 border-t border-wk-softGrey bg-wk-paper/50">
            <p className="text-[10px] font-inter text-wk-metaGrey mb-1.5">
              Pin at {pendingPin.x.toFixed(1)}%, {pendingPin.y.toFixed(1)}%
            </p>
            <div className="flex items-center gap-2">
              <MentionInput
                value={newCommentText}
                onChange={setNewCommentText}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newCommentText.trim())
                    submitNewComment();
                }}
                placeholder="Add a comment..."
                className="flex-1 px-2.5 py-1.5 rounded-md border border-wk-softGrey text-xs font-inter text-wk-ink focus:outline-none focus:border-wk-green"
                autoFocus
              />
              <button
                onClick={submitNewComment}
                disabled={!newCommentText.trim()}
                className="px-2.5 py-1.5 rounded-md bg-wk-ink text-white text-[11px] font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-40"
              >
                Post
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}