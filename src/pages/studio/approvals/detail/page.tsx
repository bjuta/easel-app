import { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  AlertCircle,
  MessageSquare,
  Send,
  Mail,
  Image,
  Pencil,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import { useProfile } from "@/hooks/useProfile";
import { workflowTriggers } from "@/lib/workflowEngine";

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

interface StudioAsset {
  id: number;
  title: string;
  copy_headline: string;
  copy_subline: string;
  entity_type: string;
  template_family: string;
  color_mode: string;
  image_url: string;
  approval_status: string;
  format: string;
}

interface NotificationSettings {
  user_id: string;
  organization_id: number;
  email_enabled: boolean;
  review_email_enabled: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  timezone_offset: number;
}

export default function ApprovalDetailPage() {
  return (
    <BrandConfigProvider>
      <ApprovalDetailContent />
    </BrandConfigProvider>
  );
}

function isQuietHours(start: string, end: string, offsetMinutes: number): boolean {
  const now = new Date();
  const localMinutes =
    ((now.getUTCHours() * 60 + now.getUTCMinutes() + offsetMinutes) + 1440) % 1440;

  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const startMinutes = sh * 60 + sm;
  const endMinutes = eh * 60 + em;

  if (startMinutes === endMinutes) return false;
  if (startMinutes < endMinutes) {
    return localMinutes >= startMinutes && localMinutes <= endMinutes;
  }
  return localMinutes >= startMinutes || localMinutes <= endMinutes;
}

function nextQuietHoursEndUTC(end: string, offsetMinutes: number): string {
  const now = new Date();
  const localMinutes =
    ((now.getUTCHours() * 60 + now.getUTCMinutes() + offsetMinutes) + 1440) % 1440;

  const [eh, em] = end.split(":").map(Number);
  const endMinutes = eh * 60 + em;

  const target = new Date(now);
  target.setUTCMinutes(0, 0, 0);

  let targetUtcMinutes = (endMinutes - offsetMinutes + 1440) % 1440;
  let targetUtcHours = Math.floor(targetUtcMinutes / 60);
  targetUtcMinutes = targetUtcMinutes % 60;
  target.setUTCHours(targetUtcHours, targetUtcMinutes, 0, 0);

  if (localMinutes >= endMinutes) {
    target.setUTCDate(target.getUTCDate() + 1);
  }
  return target.toISOString();
}

function ApprovalDetailContent() {
  const { id } = useParams<{ id: string }>();
  const { organizationId } = useBrandConfig();
  const { profile: currentProfile } = useProfile();
  const [request, setRequest] = useState<ApprovalRequest | null>(null);
  const [asset, setAsset] = useState<StudioAsset | null>(null);
  const [comments, setComments] = useState<ApprovalComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const requestId = parseInt(id || "0", 10);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (!requestId) {
      setError("Invalid request ID");
      setLoading(false);
      return;
    }

    let reqQuery = supabase
      .from("studio_approval_requests")
      .select("*")
      .eq("id", requestId);
    if (organizationId) {
      reqQuery = reqQuery.eq("organization_id", organizationId);
    }
    const { data: reqData, error: reqErr } = await reqQuery.maybeSingle();

    if (reqErr) {
      setError(reqErr.message);
      setLoading(false);
      return;
    }

    if (!reqData) {
      setLoading(false);
      return;
    }

    setRequest(reqData as ApprovalRequest);

    // Fetch asset
    const { data: assetData } = await supabase
      .from("studio_assets")
      .select(
        "id, title, copy_headline, copy_subline, entity_type, template_family, color_mode, image_url, approval_status, format"
      )
      .eq("id", reqData.asset_id)
      .maybeSingle();

    setAsset(assetData as StudioAsset | null);

    // Fetch comments
    const { data: commentData } = await supabase
      .from("studio_approval_comments")
      .select("*")
      .eq("request_id", requestId)
      .order("created_at", { ascending: true });

    setComments((commentData || []) as ApprovalComment[]);
    setLoading(false);
  }, [requestId, organizationId]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  async function addComment() {
    if (!commentBody.trim() || !requestId) return;
    setSubmitting(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    const displayName =
      currentProfile?.display_name ||
      currentProfile?.full_name ||
      user?.user_metadata?.full_name ||
      user?.email ||
      "Team Member";
    const userEmail = user?.email || null;

    const { error: insertErr } = await supabase.from("studio_approval_comments").insert([
      {
        request_id: requestId,
        body: commentBody.trim(),
        author_name: displayName,
        author_email: userEmail,
        author_role: "reviewer",
      },
    ]);

    if (insertErr) {
      setError(insertErr.message);
      setSubmitting(false);
      return;
    }

    setCommentBody("");
    await fetchDetail();
    setSubmitting(false);
  }

  async function updateStatus(newStatus: string) {
    if (!requestId || !request) return;
    setActionLoading(newStatus);

    let updateQuery = supabase
      .from("studio_approval_requests")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", requestId);
    if (organizationId) {
      updateQuery = updateQuery.eq("organization_id", organizationId);
    }
    const { error: updErr } = await updateQuery;

    if (updErr) {
      setError(updErr.message);
      setActionLoading(null);
      return;
    }

    // If approved, also update asset status
    if (newStatus === "approved" && asset) {
      let assetQuery = supabase
        .from("studio_assets")
        .update({ approval_status: "approved" })
        .eq("id", request.asset_id);
      if (organizationId) {
        assetQuery = assetQuery.eq("organization_id", organizationId);
      }
      await assetQuery;

      // Fire workflow engine for asset approval
      if (organizationId) {
        workflowTriggers.assetApproved(
          organizationId,
          String(request.asset_id),
          assetTitle,
          request.created_by || undefined
        ).catch(() => {
          // Workflow triggers are fire-and-forget
        });
      }
    }

    // If rejected, revert asset to draft
    if (newStatus === "rejected" && asset) {
      let assetQuery = supabase
        .from("studio_assets")
        .update({ approval_status: "draft" })
        .eq("id", request.asset_id);
      if (organizationId) {
        assetQuery = assetQuery.eq("organization_id", organizationId);
      }
      await assetQuery;
    }

    // ---- Notification + Digest for the request creator ----
    try {
      const assetTitle =
        asset?.copy_headline || asset?.title || `Asset #${request.asset_id}`;

      const {
        data: { user },
      } = await supabase.auth.getUser();
      const currentUserId = user?.id;
      const actorDisplayName =
        currentProfile?.display_name ||
        currentProfile?.full_name ||
        user?.user_metadata?.full_name ||
        user?.email ||
        "a team member";
      const actorEmail = user?.email || null;

      // System comment
      await supabase.from("studio_approval_comments").insert({
        request_id: request.id,
        body: `Review ${newStatus} by ${actorDisplayName}.`,
        author_name: "System",
        author_role: "system",
      });

      // In-app notification
      await supabase.from("studio_notifications").insert({
        organization_id: request.organization_id,
        type: newStatus === "approved" ? "review_approved" : "review_rejected",
        title: newStatus === "approved" ? "Asset approved" : "Asset rejected",
        body: `Your approval request for "${assetTitle}" was ${newStatus} by ${actorDisplayName}.`,
        actor_name: actorDisplayName,
        actor_email: actorEmail,
        request_id: request.id,
        asset_id: request.asset_id,
      });

      // Only queue digest if the creator is not the one taking action
      if (request.created_by && request.created_by !== currentUserId) {
        // Look up creator email
        const { data: memberRow } = await supabase
          .from("studio_organization_members")
          .select("email")
          .eq("user_id", request.created_by)
          .eq("organization_id", request.organization_id)
          .maybeSingle();

        const creatorEmail = memberRow?.email || null;

        if (creatorEmail) {
          // Look up notification settings
          const { data: settings } = await supabase
            .from("studio_notification_settings")
            .select("*")
            .eq("user_id", request.created_by)
            .eq("organization_id", request.organization_id)
            .maybeSingle();

          const defaults: NotificationSettings = {
            user_id: request.created_by,
            organization_id: request.organization_id || 0,
            email_enabled: true,
            review_email_enabled: true,
            quiet_hours_enabled: false,
            quiet_hours_start: "00:00",
            quiet_hours_end: "00:00",
            timezone_offset: 0,
          };

          const s: NotificationSettings = settings
            ? ({
                user_id: settings.user_id,
                organization_id: settings.organization_id,
                email_enabled: Boolean(settings.email_enabled),
                review_email_enabled: Boolean(settings.review_email_enabled),
                quiet_hours_enabled: Boolean(settings.quiet_hours_enabled),
                quiet_hours_start: settings.quiet_hours_start || "00:00",
                quiet_hours_end: settings.quiet_hours_end || "00:00",
                timezone_offset: Number(settings.timezone_offset) || 0,
              } as NotificationSettings)
            : defaults;

          const wantsEmail = s.email_enabled && s.review_email_enabled;
          if (wantsEmail) {
            const subject =
              newStatus === "approved"
                ? "Your asset was approved"
                : "Your asset was rejected";
            const html = `
              <p>Your approval request for <em>${assetTitle}</em> was ${newStatus} by ${actorDisplayName}.</p>
              <p><a href="${window.location.origin}/studio/approvals/${request.id}">View in Studio</a></p>
            `;

            const inQuietHours =
              s.quiet_hours_enabled &&
              isQuietHours(
                s.quiet_hours_start,
                s.quiet_hours_end,
                s.timezone_offset
              );

            if (inQuietHours) {
              await supabase.from("studio_email_digest_queue").insert({
                user_id: request.created_by,
                organization_id: request.organization_id,
                recipient_email: creatorEmail,
                type: newStatus === "approved" ? "review_approved" : "review_rejected",
                subject,
                html_body: html,
                scheduled_at: nextQuietHoursEndUTC(
                  s.quiet_hours_end,
                  s.timezone_offset
                ),
                context: { request_id: request.id, asset_id: request.asset_id },
              });
            } else {
              // Fire directly — let process-email-digest pick up, or just queue for immediate send
              await supabase.from("studio_email_digest_queue").insert({
                user_id: request.created_by,
                organization_id: request.organization_id,
                recipient_email: creatorEmail,
                type: newStatus === "approved" ? "review_approved" : "review_rejected",
                subject,
                html_body: html,
                scheduled_at: new Date().toISOString(),
                context: { request_id: request.id, asset_id: request.asset_id },
              });
            }
          }
        }
      }
    } catch {
      // Notifications are best-effort; don’t block the approval flow
    }

    await fetchDetail();
    setActionLoading(null);
  }

  function handleCopyReviewLink() {
    if (!request) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const link = `${origin}/review?token=${encodeURIComponent(request.token)}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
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
      <div className="min-h-screen bg-paper font-inter">
        <main className="max-w-3xl mx-auto px-4 md:px-6 py-16 text-center">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3 text-metadata-grey" />
          <p className="text-sm text-metadata-grey">Loading request...</p>
        </main>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="min-h-screen bg-paper font-inter">
        <main className="max-w-3xl mx-auto px-4 md:px-6 py-16 text-center">
          {!organizationId ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-8 max-w-lg mx-auto">
              <Building2 className="w-10 h-10 text-amber-600 mx-auto mb-3" />
              <h2 className="font-garamond text-xl font-semibold text-ink-black mb-2">
                Select an Organization
              </h2>
              <p className="text-sm text-metadata-grey mb-4">
                Choose an organization from the navbar dropdown to view approval requests.
              </p>
              <Link
                to="/studio/organizations"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
              >
                Manage Organizations
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <>
              <AlertCircle className="w-12 h-12 text-soft-grey mx-auto mb-4" />
              <h1 className="font-garamond text-2xl font-semibold text-ink-black mb-2">
                Request not found
              </h1>
              <p className="text-sm text-metadata-grey mb-4">
                The approval request does not exist or is not in the current organization.
              </p>
              <Link
                to="/studio/approvals"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Approvals
              </Link>
            </>
          )}
        </main>
      </div>
    );
  }

  const assetTitle =
    asset?.copy_headline || asset?.title || `Asset #${request.asset_id}`;

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-3xl mx-auto px-4 md:px-6 py-8">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link
            to="/studio/approvals"
            className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors mb-4 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Requests
          </Link>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Request Header */}
        <div className="bg-white rounded-lg border border-soft-grey p-6 mb-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h1 className="font-garamond text-xl font-semibold text-ink-black">
                  Approval Request
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full ${statusBadge(
                    request.status
                  )}`}
                >
                  {statusIcon(request.status)}
                  {request.status}
                </span>
              </div>
              <p className="text-sm text-metadata-grey">
                Sent to{" "}
                <span className="font-medium text-ink-black">
                  {request.reviewer_name || request.reviewer_email}
                </span>{" "}
                · {formatDate(request.created_at)}
              </p>
              {/* Public review link */}
              <div className="flex items-center gap-2 mt-2">
                <ExternalLink className="w-3.5 h-3.5 text-metadata-grey shrink-0" />
                <span className="text-[11px] text-metadata-grey truncate flex-1 font-mono">
                  {typeof window !== "undefined"
                    ? `${window.location.origin}/review?token=...`
                    : `/review?token=...`}
                </span>
                <button
                  onClick={handleCopyReviewLink}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-black hover:text-easel-green transition-colors shrink-0"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLink ? "Copied" : "Copy Link"}
                </button>
              </div>
            </div>
            {request.status === "pending" && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => updateStatus("approved")}
                  disabled={actionLoading === "approved"}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-inter font-medium bg-easel-green text-white hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap"
                >
                  {actionLoading === "approved" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Approve
                </button>
                <button
                  onClick={() => updateStatus("rejected")}
                  disabled={actionLoading === "rejected"}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-inter font-medium text-red-600 border border-red-200 hover:bg-red-50 transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {actionLoading === "rejected" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" />
                  )}
                  Reject
                </button>
              </div>
            )}
          </div>

          {request.message && (
            <div className="bg-paper rounded-lg p-4 mb-4">
              <p className="text-sm text-metadata-grey italic">
                &ldquo;{request.message}&rdquo;
              </p>
            </div>
          )}

          {/* Asset Preview */}
          {asset && (
            <div className="flex items-start gap-4 p-4 rounded-lg border border-soft-grey bg-paper/50">
              <div className="w-16 h-16 rounded-md bg-deep-charcoal/5 flex items-center justify-center shrink-0 overflow-hidden">
                {asset.image_url ? (
                  <img
                    src={asset.image_url}
                    alt=""
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <Image className="w-5 h-5 text-metadata-grey" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-garamond text-sm font-semibold text-ink-black truncate">
                  {assetTitle}
                </h3>
                <p className="text-[11px] text-metadata-grey mt-0.5">
                  {asset.template_family} · {asset.color_mode} · {asset.format}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full capitalize">
                    {asset.entity_type}
                  </span>
                  <span
                    className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                      asset.approval_status === "approved"
                        ? "bg-easel-green/15 text-easel-green"
                        : "bg-soft-grey text-metadata-grey"
                    }`}
                  >
                    {asset.approval_status}
                  </span>
                </div>
              </div>
              <Link
                to={`/studio/editor?asset=${asset.id}`}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-black hover:text-easel-green transition-colors shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </Link>
            </div>
          )}
        </div>

        {/* Comments Section */}
        <div className="bg-white rounded-lg border border-soft-grey p-6">
          <h2 className="font-garamond text-lg font-semibold text-ink-black mb-4 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-metadata-grey" />
            Comments
            {comments.length > 0 && (
              <span className="text-[11px] font-medium text-metadata-grey bg-paper px-2 py-0.5 rounded-full">
                {comments.length}
              </span>
            )}
          </h2>

          {comments.length === 0 ? (
            <p className="text-sm text-metadata-grey italic">
              No comments yet. Start the conversation below.
            </p>
          ) : (
            <div className="space-y-4 mb-6">
              {comments.map((comment) => (
                <div key={comment.id} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-paper flex items-center justify-center shrink-0 text-[11px] font-medium text-metadata-grey uppercase">
                    {(comment.author_name || comment.author_email || "?").charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-xs font-medium text-ink-black font-inter">
                        {comment.author_name || comment.author_email || "Anonymous"}
                      </span>
                      <span className="text-[10px] text-metadata-grey">
                        {timeAgo(comment.created_at)}
                      </span>
                      <span className="text-[10px] text-metadata-grey bg-paper px-1.5 py-0.5 rounded-full capitalize">
                        {comment.author_role}
                      </span>
                    </div>
                    <p className="text-sm text-ink-black leading-relaxed">{comment.body}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add comment */}
          {request.status === "pending" && (
            <div className="border-t border-soft-grey pt-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-easel-green/10 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-3.5 h-3.5 text-easel-green" />
                </div>
                <div className="flex-1">
                  <textarea
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    rows={3}
                    placeholder="Add a comment..."
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none mb-2"
                    maxLength={500}
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-metadata-grey">
                      {commentBody.length}/500
                    </span>
                    <button
                      onClick={addComment}
                      disabled={!commentBody.trim() || submitting}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors disabled:opacity-50"
                    >
                      {submitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      Post
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {request.status !== "pending" && (
            <div className="border-t border-soft-grey pt-4 text-center">
              <p className="text-sm text-metadata-grey">
                This request is {request.status}. Comments are closed.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}