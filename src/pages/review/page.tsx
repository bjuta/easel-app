import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Loader2,
  MessageSquare,
  Send,
  Mail,
  Image,
  ArrowUpRight,
  ExternalLink,
  Copy,
  Check,
  Ban,
} from "lucide-react";

interface ApprovalRequest {
  id: number;
  asset_id: number;
  token: string;
  reviewer_email: string;
  reviewer_name: string | null;
  status: string;
  message: string | null;
  created_by: string | null;
  organization_id: number | null;
  created_at: string;
  updated_at: string;
  expires_at: string | null;
  creator_name?: string | null;
}

interface StudioAsset {
  id: number;
  title: string;
  copy_headline: string;
  copy_subline: string;
  copy_cta: string;
  entity_type: string;
  template_family: string;
  color_mode: string;
  typography_mode: string;
  primary_intent: string;
  image_url: string;
  image_role: string;
  approval_status: string;
  format: string;
  logo_position: string;
}

interface ApprovalComment {
  id: number;
  request_id: number;
  author_name: string | null;
  author_email: string | null;
  author_role: string;
  body: string;
  created_at: string;
}

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") || "";

export default function PublicReviewPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [request, setRequest] = useState<ApprovalRequest | null>(null);
  const [asset, setAsset] = useState<StudioAsset | null>(null);
  const [comments, setComments] = useState<ApprovalComment[]>([]);
  const [isExpired, setIsExpired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const [commentBody, setCommentBody] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchReview = useCallback(async () => {
    if (!token) {
      setError("No review token provided. Please check your link.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `${SUPABASE_URL}/functions/v1/get-review-request?token=${encodeURIComponent(token)}`,
        { method: "GET", headers: { "Content-Type": "application/json" } }
      );
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to load review request");
        setLoading(false);
        return;
      }

      setRequest(data.request as ApprovalRequest);
      setAsset(data.asset as StudioAsset | null);
      setComments((data.comments || []) as ApprovalComment[]);
      setIsExpired(data.isExpired || false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchReview();
  }, [fetchReview]);

  async function submitAction(action: "approve" | "reject") {
    if (!token) return;
    setActionLoading(action);
    setActionSuccess(null);
    setError(null);

    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/submit-review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          action,
          comment: commentBody.trim() || undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `Failed to ${action}`);
        setActionLoading(null);
        return;
      }

      setActionSuccess(
        action === "approve"
          ? "You approved this asset. The team has been notified."
          : "You rejected this asset. It has been sent back for edits."
      );
      setCommentBody("");
      await fetchReview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setActionLoading(null);
    }
  }

  async function submitCommentOnly() {
    if (!token || !commentBody.trim()) return;
    setCommentSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/submit-review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          action: "comment",
          comment: commentBody.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to post comment");
        setCommentSubmitting(false);
        return;
      }

      setCommentBody("");
      await fetchReview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setCommentSubmitting(false);
    }
  }

  function handleCopyLink() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function statusBadge(status: string) {
    switch (status) {
      case "approved":
        return "bg-easel-green/15 text-easel-green";
      case "rejected":
        return "bg-red-50 text-red-600";
      case "expired":
        return "bg-soft-grey text-metadata-grey";
      case "pending":
      default:
        return "bg-amber-50 text-amber-700";
    }
  }

  function statusIcon(status: string) {
    switch (status) {
      case "approved":
        return <CheckCircle2 className="w-3.5 h-3.5" />;
      case "rejected":
        return <XCircle className="w-3.5 h-3.5" />;
      case "expired":
        return <AlertCircle className="w-3.5 h-3.5" />;
      default:
        return <Clock className="w-3.5 h-3.5" />;
    }
  }

  function timeAgo(date: string) {
    const diff = Date.now() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center font-inter px-4">
        <Loader2 className="w-8 h-8 text-easel-green animate-spin mb-3" />
        <p className="text-sm text-metadata-grey">Loading review request...</p>
      </div>
    );
  }

  if (error && !request) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center font-inter px-4">
        <div className="text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h1 className="font-garamond text-2xl font-semibold text-ink-black mb-2">
            Review Link Invalid
          </h1>
          <p className="text-sm text-metadata-grey mb-6">{error}</p>
          <p className="text-xs text-metadata-grey">
            If you believe this is a mistake, please contact the team that sent you this link.
          </p>
        </div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center font-inter px-4">
        <div className="text-center max-w-md">
          <Ban className="w-12 h-12 text-soft-grey mx-auto mb-4" />
          <h1 className="font-garamond text-2xl font-semibold text-ink-black mb-2">
            Nothing to Review
          </h1>
          <p className="text-sm text-metadata-grey">
            This review link does not point to an active request.
          </p>
        </div>
      </div>
    );
  }

  const isClosed = request.status !== "pending" || isExpired;
  const assetTitle = asset?.copy_headline || asset?.title || `Asset #${request.asset_id}`;
  const reviewUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <div className="min-h-screen bg-paper font-inter animate-page-enter">
      {/* Minimal header */}
      <header className="bg-white border-b border-soft-grey">
        <div className="max-w-2xl mx-auto px-4 md:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-garamond text-lg font-semibold text-ink-black tracking-tight">
              EASEL
            </span>
            <span className="text-[10px] font-medium text-metadata-grey bg-paper px-2 py-0.5 rounded-full uppercase tracking-wide">
              Review
            </span>
          </div>
          <button
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-metadata-grey hover:text-ink-black transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy Link"}
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 md:px-6 py-8">
        {/* Error banner */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Success banner */}
        {actionSuccess && (
          <div className="mb-6 p-4 bg-easel-green/10 border border-easel-green/30 rounded-xl flex items-center gap-2 text-sm text-easel-green">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {actionSuccess}
          </div>
        )}

        {/* Meta header — email style */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className="text-[11px] font-medium text-metadata-grey bg-paper px-2 py-0.5 rounded-full uppercase tracking-wide">
              Approval Request
            </span>
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full ${statusBadge(
                isExpired ? "expired" : request.status
              )}`}
            >
              {statusIcon(isExpired ? "expired" : request.status)}
              {isExpired ? "Expired" : request.status}
            </span>
          </div>

          <div className="bg-white rounded-xl border border-soft-grey p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[11px] text-metadata-grey mb-0.5 uppercase tracking-wide font-medium">
                  From
                </p>
                <p className="text-ink-black font-medium">
                  {request.creator_name || "EASEL Studio"}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-metadata-grey mb-0.5 uppercase tracking-wide font-medium">
                  To
                </p>
                <p className="text-ink-black font-medium">
                  {request.reviewer_name || request.reviewer_email}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-metadata-grey mb-0.5 uppercase tracking-wide font-medium">
                  Sent
                </p>
                <p className="text-ink-black">{formatDate(request.created_at)}</p>
              </div>
              {request.expires_at && (
                <div>
                  <p className="text-[11px] text-metadata-grey mb-0.5 uppercase tracking-wide font-medium">
                    Expires
                  </p>
                  <p className={isExpired ? "text-red-600 font-medium" : "text-ink-black"}>
                    {formatDate(request.expires_at)}
                  </p>
                </div>
              )}
            </div>

            {request.message && (
              <div className="mt-4 pt-4 border-t border-soft-grey">
                <p className="text-[11px] text-metadata-grey mb-1 uppercase tracking-wide font-medium">
                  Message
                </p>
                <p className="text-sm text-ink-black leading-relaxed italic">
                  &ldquo;{request.message}&rdquo;
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Asset preview card */}
        {asset && (
          <div className="bg-white rounded-xl border border-soft-grey overflow-hidden mb-6">
            {/* Image */}
            <div className="relative bg-deep-charcoal/5">
              {asset.image_url ? (
                <img
                  src={asset.image_url}
                  alt={assetTitle}
                  className="w-full h-auto max-h-[520px] object-contain object-center"
                  loading="eager"
                />
              ) : (
                <div className="w-full h-64 flex items-center justify-center">
                  <Image className="w-8 h-8 text-metadata-grey" />
                </div>
              )}
            </div>

            {/* Copy block */}
            <div className="p-5">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full uppercase tracking-wide">
                  {asset.entity_type}
                </span>
                <span className="text-[10px] font-medium text-metadata-grey bg-paper px-2 py-0.5 rounded-full">
                  {asset.template_family}
                </span>
                <span className="text-[10px] font-medium text-metadata-grey bg-paper px-2 py-0.5 rounded-full">
                  {asset.color_mode}
                </span>
              </div>

              <h2 className="font-garamond text-2xl font-semibold text-ink-black mb-2 leading-snug">
                {assetTitle}
              </h2>

              {asset.copy_subline && (
                <p className="text-sm text-metadata-grey leading-relaxed mb-4">
                  {asset.copy_subline}
                </p>
              )}

              {asset.copy_cta && (
                <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-easel-green bg-easel-green/10 px-3 py-1.5 rounded-lg">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  {asset.copy_cta}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action buttons — email style big buttons */}
        {!isClosed && (
          <div className="mb-6">
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => submitAction("approve")}
                disabled={actionLoading === "approve"}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-inter font-medium bg-easel-green text-white hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {actionLoading === "approve" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                Approve Asset
              </button>
              <button
                onClick={() => submitAction("reject")}
                disabled={actionLoading === "reject"}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-inter font-medium text-red-600 border border-red-200 bg-white hover:bg-red-50 transition-colors disabled:opacity-50"
              >
                {actionLoading === "reject" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
                Request Changes
              </button>
            </div>
            <p className="text-center text-[11px] text-metadata-grey mt-2">
              Your decision will be shared with the team immediately.
            </p>
          </div>
        )}

        {isClosed && (
          <div className="mb-6 p-5 bg-white rounded-xl border border-soft-grey text-center">
            <div className="inline-flex items-center gap-2 mb-2">
              {statusIcon(request.status)}
              <span className="text-sm font-medium text-ink-black capitalize">
                This request is {isExpired ? "expired" : request.status}
              </span>
            </div>
            <p className="text-xs text-metadata-grey">
              {isExpired
                ? "This review link has expired and can no longer be acted upon."
                : "This request has already been resolved. No further actions are available."}
            </p>
          </div>
        )}

        {/* Comments */}
        <div className="bg-white rounded-xl border border-soft-grey p-5">
          <h3 className="font-garamond text-lg font-semibold text-ink-black mb-4 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-metadata-grey" />
            Comments
            {comments.length > 0 && (
              <span className="text-[11px] font-medium text-metadata-grey bg-paper px-2 py-0.5 rounded-full">
                {comments.length}
              </span>
            )}
          </h3>

          {comments.length === 0 ? (
            <p className="text-sm text-metadata-grey italic">
              No comments yet.{!isClosed && " Add your thoughts below."}
            </p>
          ) : (
            <div className="space-y-4 mb-6">
              {comments.map((comment) => (
                <div key={comment.id} className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[11px] font-medium uppercase ${
                      comment.author_role === "system"
                        ? "bg-easel-green/10 text-easel-green"
                        : "bg-paper text-metadata-grey"
                    }`}
                  >
                    {(comment.author_name || "?").charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-xs font-medium text-ink-black font-inter">
                        {comment.author_name || "Anonymous"}
                      </span>
                      <span className="text-[10px] text-metadata-grey">
                        {timeAgo(comment.created_at)}
                      </span>
                      {comment.author_role !== "system" && (
                        <span className="text-[10px] text-metadata-grey bg-paper px-1.5 py-0.5 rounded-full capitalize">
                          {comment.author_role}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-ink-black leading-relaxed">{comment.body}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Comment input */}
          {!isClosed && (
            <div className="border-t border-soft-grey pt-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-easel-green/10 flex items-center justify-center shrink-0">
                  <Mail className="w-3.5 h-3.5 text-easel-green" />
                </div>
                <div className="flex-1">
                  <textarea
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    rows={3}
                    placeholder="Leave a comment for the team..."
                    maxLength={500}
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none mb-2"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-metadata-grey">
                      {commentBody.length}/500
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={submitCommentOnly}
                        disabled={!commentBody.trim() || commentSubmitting}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-inter font-medium bg-paper text-ink-black hover:bg-soft-grey/40 transition-colors disabled:opacity-50"
                      >
                        {commentSubmitting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        Post Comment
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Review link box */}
        <div className="mt-6 p-4 bg-white rounded-xl border border-soft-grey flex items-center gap-3">
          <ExternalLink className="w-4 h-4 text-metadata-grey shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[11px] text-metadata-grey font-medium mb-0.5">Review Link</p>
            <p className="text-xs text-ink-black truncate font-mono">{reviewUrl}</p>
          </div>
          <button
            onClick={handleCopyLink}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-paper text-ink-black hover:bg-soft-grey/40 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </main>

      {/* Minimal footer */}
      <footer className="mt-12 py-6 border-t border-soft-grey">
        <div className="max-w-2xl mx-auto px-4 md:px-6 text-center">
          <p className="font-garamond text-sm font-semibold text-ink-black tracking-tight">
            EASEL
          </p>
          <p className="text-[11px] text-metadata-grey mt-1">
            Brand production, made simple.
          </p>
        </div>
      </footer>
    </div>
  );
}