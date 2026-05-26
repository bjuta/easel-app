import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function isQuietHours(start: string, end: string, offsetMinutes = 0): boolean {
  const now = new Date();
  const localMinutes = ((now.getUTCHours() * 60 + now.getUTCMinutes() + offsetMinutes) + 1440) % 1440;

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

function nextQuietHoursEndUTC(end: string, offsetMinutes = 0): Date {
  const now = new Date();
  const localMinutes = ((now.getUTCHours() * 60 + now.getUTCMinutes() + offsetMinutes) + 1440) % 1440;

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

  return target;
}

async function getCreatorEmail(
  supabaseAdmin: ReturnType<typeof createClient>,
  userId: string,
  orgId: number,
): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from("studio_organization_members")
    .select("email")
    .eq("user_id", userId)
    .eq("organization_id", orgId)
    .maybeSingle();
  return data?.email || null;
}

async function getCreatorDisplayName(
  supabaseAdmin: ReturnType<typeof createClient>,
  userId: string,
): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("display_name, full_name")
    .eq("id", userId)
    .maybeSingle();
  return data?.display_name || data?.full_name || null;
}

async function getNotificationDecision(
  supabaseAdmin: ReturnType<typeof createClient>,
  userId: string,
  orgId: number,
  campaignId?: number | null,
): Promise<{
  shouldSend: boolean;
  reason?: string;
  quietEnd?: string;
  timezoneOffset?: number;
}> {
  if (campaignId) {
    const { data: campaignFilter } = await supabaseAdmin
      .from("studio_notification_campaign_filters")
      .select("muted")
      .eq("user_id", userId)
      .eq("organization_id", orgId)
      .eq("campaign_id", campaignId)
      .maybeSingle();

    if (campaignFilter?.muted) {
      return { shouldSend: false, reason: "campaign_muted" };
    }
  }

  const { data: settings } = await supabaseAdmin
    .from("studio_notification_settings")
    .select("email_enabled, review_email_enabled, quiet_hours_enabled, quiet_hours_start, quiet_hours_end, timezone_offset")
    .eq("user_id", userId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!settings) {
    return { shouldSend: true };
  }

  if (!settings.email_enabled) {
    return { shouldSend: false, reason: "email_disabled" };
  }

  if (!settings.review_email_enabled) {
    return { shouldSend: false, reason: "review_email_disabled" };
  }

  const offset = settings.timezone_offset || 0;

  if (settings.quiet_hours_enabled && isQuietHours(settings.quiet_hours_start, settings.quiet_hours_end, offset)) {
    return {
      shouldSend: false,
      reason: `quiet_hours (${settings.quiet_hours_start}\u2013${settings.quiet_hours_end})`,
      quietEnd: settings.quiet_hours_end,
      timezoneOffset: offset,
    };
  }

  return { shouldSend: true };
}

async function queueDigest(
  supabaseAdmin: ReturnType<typeof createClient>,
  opts: {
    userId: string;
    orgId: number;
    email: string;
    type: string;
    subject: string;
    html: string;
    quietEnd: string;
    timezoneOffset?: number;
    context?: Record<string, unknown>;
  },
) {
  const scheduledAt = nextQuietHoursEndUTC(opts.quietEnd, opts.timezoneOffset || 0);
  const { error } = await supabaseAdmin.from("studio_email_digest_queue").insert({
    user_id: opts.userId,
    organization_id: opts.orgId,
    recipient_email: opts.email,
    type: opts.type,
    subject: opts.subject,
    html_body: opts.html,
    scheduled_at: scheduledAt.toISOString(),
    context: opts.context || {},
  });
  return { queued: !error, error: error?.message };
}

async function sendEmailNotification(
  recipientEmail: string,
  subject: string,
  html: string,
) {
  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) return { sent: false, reason: "No RESEND_API_KEY configured" };

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Easel Studio <studio@notifications.easelmode.com>",
        to: recipientEmail,
        subject,
        html,
      }),
    });
    if (res.ok) {
      return { sent: true };
    }
    return { sent: false, reason: `Resend error: ${res.status}` };
  } catch (err) {
    return { sent: false, reason: err.message };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { token, action, comment } = body;

    if (!token || !action) {
      return new Response(JSON.stringify({ error: "Token and action are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action !== "approve" && action !== "reject" && action !== "comment") {
      return new Response(JSON.stringify({ error: "Invalid action" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { data: request, error: reqErr } = await supabaseAdmin
      .from("studio_approval_requests")
      .select("*, asset:studio_assets(id, title, copy_headline, campaign_id)")
      .eq("token", token)
      .maybeSingle();

    if (reqErr || !request) {
      return new Response(JSON.stringify({ error: "Request not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (request.expires_at && new Date(request.expires_at) < new Date()) {
      await supabaseAdmin
        .from("studio_approval_requests")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("id", request.id);

      return new Response(JSON.stringify({ error: "Request has expired" }), {
        status: 410,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const campaignId = request.asset?.campaign_id ?? null;
    const assetTitle = request.asset?.copy_headline || request.asset?.title || `Asset #${request.asset_id}`;

    // Look up creator email and display name
    const creatorEmail = request.created_by
      ? await getCreatorEmail(supabaseAdmin, request.created_by, request.organization_id)
      : null;
    const creatorName = request.created_by
      ? await getCreatorDisplayName(supabaseAdmin, request.created_by)
      : null;
    const creatorDisplay = creatorName || creatorEmail || "your team";

    if (action === "comment") {
      if (!comment || !comment.trim()) {
        return new Response(JSON.stringify({ error: "Comment body is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: commentData, error: commentErr } = await supabaseAdmin
        .from("studio_approval_comments")
        .insert([
          {
            request_id: request.id,
            body: comment.trim(),
            author_name: request.reviewer_name || request.reviewer_email,
            author_email: request.reviewer_email,
            author_role: "reviewer",
          },
        ])
        .select()
        .single();

      if (commentErr) {
        return new Response(JSON.stringify({ error: commentErr.message }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const reviewerDisplay = request.reviewer_name || request.reviewer_email;

      await supabaseAdmin.from("studio_notifications").insert([
        {
          organization_id: request.organization_id,
          type: "review_comment",
          title: `New comment on review request`,
          body: `${reviewerDisplay} commented: "${comment.trim().slice(0, 200)}"`,
          actor_email: request.reviewer_email,
          actor_name: request.reviewer_name,
          request_id: request.id,
          asset_id: request.asset_id,
        },
      ]);

      let emailResult: { sent: boolean; reason?: string; queued?: boolean } = { sent: false, reason: "no_creator" };
      if (request.created_by && creatorEmail) {
        const decision = await getNotificationDecision(
          supabaseAdmin,
          request.created_by,
          request.organization_id,
          campaignId,
        );

        const subject = "New comment on your approval request";
        const html = `<p><strong>${reviewerDisplay}</strong> left a comment on your approval request for <em>${assetTitle}</em>:</p><blockquote style="border-left:3px solid #ccc;padding-left:12px;margin:12px 0;color:#444;">${comment.trim()}</blockquote><p><a href="${Deno.env.get("STUDIO_URL") || ""}/studio/approvals/${request.id}">View in Studio</a></p>`;

        if (decision.shouldSend) {
          emailResult = await sendEmailNotification(creatorEmail, subject, html);
        } else if (decision.reason?.startsWith("quiet_hours") && decision.quietEnd) {
          const q = await queueDigest(supabaseAdmin, {
            userId: request.created_by,
            orgId: request.organization_id,
            email: creatorEmail,
            type: "review_comment",
            subject,
            html,
            quietEnd: decision.quietEnd,
            timezoneOffset: decision.timezoneOffset,
            context: { request_id: request.id, asset_id: request.asset_id },
          });
          emailResult = { sent: false, reason: decision.reason, queued: q.queued };
        } else {
          emailResult = { sent: false, reason: decision.reason };
        }
      }

      return new Response(
        JSON.stringify({ success: true, comment: commentData, email: emailResult }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (request.status !== "pending") {
      return new Response(JSON.stringify({ error: `Request is already ${request.status}` }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const newStatus = action === "approve" ? "approved" : "rejected";
    const assetStatus = action === "approve" ? "approved" : "draft";

    const { error: updErr } = await supabaseAdmin
      .from("studio_approval_requests")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", request.id);

    if (updErr) {
      return new Response(JSON.stringify({ error: updErr.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await supabaseAdmin
      .from("studio_assets")
      .update({ approval_status: assetStatus })
      .eq("id", request.asset_id);

    let insertedComment = null;
    if (comment && comment.trim()) {
      const { data: commentData, error: commentErr } = await supabaseAdmin
        .from("studio_approval_comments")
        .insert([
          {
            request_id: request.id,
            body: comment.trim(),
            author_name: request.reviewer_name || request.reviewer_email,
            author_email: request.reviewer_email,
            author_role: "reviewer",
          },
        ])
        .select()
        .single();

      if (!commentErr) {
        insertedComment = commentData;
      }
    }

    const reviewerDisplay = request.reviewer_name || request.reviewer_email;

    await supabaseAdmin.from("studio_approval_comments").insert([
      {
        request_id: request.id,
        body: `Review ${action === "approve" ? "approved" : "rejected"} by ${reviewerDisplay}.`,
        author_name: "System",
        author_role: "system",
      },
    ]);

    await supabaseAdmin.from("studio_notifications").insert([
      {
        organization_id: request.organization_id,
        type: action === "approve" ? "review_approved" : "review_rejected",
        title: action === "approve" ? "Asset approved" : "Asset rejected",
        body: `${reviewerDisplay} ${action === "approve" ? "approved" : "rejected"} "${assetTitle}".${comment && comment.trim() ? ` Comment: "${comment.trim().slice(0, 200)}"` : ""}`,
        actor_email: request.reviewer_email,
        actor_name: request.reviewer_name,
        request_id: request.id,
        asset_id: request.asset_id,
      },
    ]);

    let emailResult: { sent: boolean; reason?: string; queued?: boolean } = { sent: false, reason: "no_creator" };
    if (request.created_by && creatorEmail) {
      const decision = await getNotificationDecision(
        supabaseAdmin,
        request.created_by,
        request.organization_id,
        campaignId,
      );

      const subject = action === "approve" ? "Your asset was approved" : "Your asset was rejected";
      const html = `<p><strong>${reviewerDisplay}</strong> ${action === "approve" ? "approved" : "rejected"} your approval request for <em>${assetTitle}</em>.</p>${comment && comment.trim() ? `<blockquote style="border-left:3px solid #ccc;padding-left:12px;margin:12px 0;color:#444;">${comment.trim()}</blockquote>` : ""}<p><a href="${Deno.env.get("STUDIO_URL") || ""}/studio/approvals/${request.id}">View in Studio</a></p>`;

      if (decision.shouldSend) {
        emailResult = await sendEmailNotification(creatorEmail, subject, html);
      } else if (decision.reason?.startsWith("quiet_hours") && decision.quietEnd) {
        const q = await queueDigest(supabaseAdmin, {
          userId: request.created_by,
          orgId: request.organization_id,
          email: creatorEmail,
          type: action === "approve" ? "review_approved" : "review_rejected",
          subject,
          html,
          quietEnd: decision.quietEnd,
          timezoneOffset: decision.timezoneOffset,
          context: { request_id: request.id, asset_id: request.asset_id },
        });
        emailResult = { sent: false, reason: decision.reason, queued: q.queued };
      } else {
        emailResult = { sent: false, reason: decision.reason };
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        status: newStatus,
        comment: insertedComment,
        email: emailResult,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
