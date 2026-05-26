import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface DigestItem {
  id: number;
  recipient_email: string;
  type: string;
  subject: string;
  html_body: string;
  context: Record<string, unknown>;
  created_at: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Simple cron secret gate — optional
  const cronSecret = Deno.env.get("DIGEST_CRON_SECRET");
  if (cronSecret) {
    const auth = req.headers.get("authorization") || "";
    if (!auth.includes(cronSecret)) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

  const now = new Date().toISOString();

  // Fetch queued items whose scheduled_at has passed
  const { data: rows, error } = await supabaseAdmin
    .from("studio_email_digest_queue")
    .select("id, recipient_email, type, subject, html_body, context, created_at")
    .is("sent_at", null)
    .lte("scheduled_at", now)
    .order("created_at", { ascending: true })
    .limit(200);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const items = (rows || []) as DigestItem[];
  if (items.length === 0) {
    return new Response(JSON.stringify({ processed: 0 }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Group by recipient
  const byRecipient: Record<string, DigestItem[]> = {};
  for (const item of items) {
    if (!byRecipient[item.recipient_email]) byRecipient[item.recipient_email] = [];
    byRecipient[item.recipient_email].push(item);
  }

  const resendKey = Deno.env.get("RESEND_API_KEY");
  const sentIds: number[] = [];
  const failedIds: { id: number; reason: string }[] = [];

  for (const [email, group] of Object.entries(byRecipient)) {
    // Detect if this is a single-item welcome email — send with its own subject
    const isSingleWelcome = group.length === 1 && group[0].type === "welcome";

    let batchedHtml: string;
    let subject: string;

    if (isSingleWelcome) {
      const item = group[0];
      const orgName = (item.context?.org_name as string) || "your workspace";
      const recentAssetId = item.context?.recent_asset_id as string | undefined;
      const recentAssetTitle = item.context?.recent_asset_title as string | undefined;
      const studioUrl = Deno.env.get("STUDIO_URL") || "";

      batchedHtml = `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;color:#111;">`;
      batchedHtml += `<div style="background:#1a1a1a;color:#fff;padding:28px 32px;border-radius:8px 8px 0 0;text-align:center;">`;
      batchedHtml += `<h1 style="font-size:22px;font-weight:600;margin:0;font-family:Georgia,serif;letter-spacing:-0.3px;">Welcome to Easel</h1>`;
      batchedHtml += `<p style="font-size:13px;color:#aaa;margin:8px 0 0 0;">Your studio is fully set up</p>`;
      batchedHtml += `</div>`;

      batchedHtml += `<div style="padding:32px;background:#fff;border:1px solid #eaeaea;border-top:none;border-radius:0 0 8px 8px;">`;

      batchedHtml += `<p style="font-size:15px;line-height:1.6;color:#444;margin:0 0 20px 0;">`;
      batchedHtml += `Hi there — your <strong style="color:#111;">${orgName}</strong> workspace is configured and ready to go. You have created your organization, connected a content source, and built your first brand asset.`;
      batchedHtml += `</p>`;

      if (recentAssetId) {
        batchedHtml += `<div style="background:#fafaf8;border:1px solid #eaeaea;border-radius:8px;padding:20px;margin-bottom:24px;">`;
        batchedHtml += `<p style="font-size:12px;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin:0 0 8px 0;">Most recent asset</p>`;
        batchedHtml += `<p style="font-size:15px;font-weight:500;color:#111;margin:0 0 12px 0;">${recentAssetTitle || "Untitled asset"}</p>`;
        batchedHtml += `<a href="${studioUrl}/studio/editor?asset=${recentAssetId}" style="display:inline-block;padding:10px 20px;background:#1a1a1a;color:#fff;text-decoration:none;border-radius:6px;font-size:13px;font-weight:500;">Continue editing</a>`;
        batchedHtml += `</div>`;
      }

      batchedHtml += `<div style="margin-bottom:24px;">`;
      batchedHtml += `<p style="font-size:13px;color:#666;margin:0 0 12px 0;font-weight:500;">Quick links</p>`;
      batchedHtml += `<div style="display:flex;gap:8px;flex-wrap:wrap;">`;
      batchedHtml += `<a href="${studioUrl}/studio/editor" style="display:inline-block;padding:10px 18px;background:#f5f5f5;color:#333;text-decoration:none;border-radius:6px;font-size:12px;font-weight:500;border:1px solid #eaeaea;">New asset</a>`;
      batchedHtml += `<a href="${studioUrl}/studio/library" style="display:inline-block;padding:10px 18px;background:#f5f5f5;color:#333;text-decoration:none;border-radius:6px;font-size:12px;font-weight:500;border:1px solid #eaeaea;">Library</a>`;
      batchedHtml += `<a href="${studioUrl}/studio/brand-config" style="display:inline-block;padding:10px 18px;background:#f5f5f5;color:#333;text-decoration:none;border-radius:6px;font-size:12px;font-weight:500;border:1px solid #eaeaea;">Brand config</a>`;
      batchedHtml += `</div>`;
      batchedHtml += `</div>`;

      batchedHtml += `<a href="${studioUrl}/studio" style="display:block;text-align:center;padding:12px 24px;background:#1a1a1a;color:#fff;text-decoration:none;border-radius:6px;font-size:13px;font-weight:500;">Open Studio</a>`;

      batchedHtml += `<p style="font-size:12px;color:#999;margin-top:24px;text-align:center;">Questions? Reply to this email or reach out to support.</p>`;
      batchedHtml += `</div>`;
      batchedHtml += `</div>`;

      subject = item.subject;
    } else {
      // Standard batched digest
      batchedHtml = `<div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;color:#111;">`;
      batchedHtml += `<h2 style="font-size:18px;font-weight:600;margin-bottom:16px;">Easel Studio — Pending Notifications</h2>`;
      batchedHtml += `<p style="font-size:13px;color:#666;margin-bottom:20px;">You received ${group.length} notification${group.length > 1 ? "s" : ""} while your quiet hours were active.</p>`;

      for (const item of group) {
        batchedHtml += `<div style="border:1px solid #eaeaea;border-radius:8px;padding:16px;margin-bottom:12px;background:#fafaf8;">`;
        batchedHtml += `<div style="font-size:12px;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">${item.type.replace(/_/g, " ")}</div>`;
        batchedHtml += `<div style="font-size:14px;font-weight:500;margin-bottom:8px;">${item.subject}</div>`;
        batchedHtml += `<div style="font-size:13px;line-height:1.5;color:#444;">${item.html_body}</div>`;
        batchedHtml += `</div>`;
      }

      batchedHtml += `<p style="font-size:12px;color:#999;margin-top:20px;">These emails were held until the end of your quiet hours window.</p>`;
      batchedHtml += `</div>`;

      subject = `Easel Studio — ${group.length} Pending Notification${group.length > 1 ? "s" : ""}`;
    }

    if (!resendKey) {
      // Mark as failed — no key
      for (const item of group) {
        failedIds.push({ id: item.id, reason: "No RESEND_API_KEY configured" });
      }
      continue;
    }

    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Easel Studio <studio@notifications.easelmode.com>",
          to: email,
          subject,
          html: batchedHtml,
        }),
      });

      if (res.ok) {
        for (const item of group) {
          sentIds.push(item.id);
        }
      } else {
        const reason = `Resend error: ${res.status}`;
        for (const item of group) {
          failedIds.push({ id: item.id, reason });
        }
      }
    } catch (err) {
      for (const item of group) {
        failedIds.push({ id: item.id, reason: err.message || "Network error" });
      }
    }
  }

  // Mark sent
  if (sentIds.length > 0) {
    const { error: updErr } = await supabaseAdmin
      .from("studio_email_digest_queue")
      .update({ sent_at: new Date().toISOString() })
      .in("id", sentIds);
    if (updErr) {
      console.error("Failed to mark sent:", updErr.message);
    }
  }

  // Mark failed
  for (const f of failedIds) {
    const { error: updErr } = await supabaseAdmin
      .from("studio_email_digest_queue")
      .update({ error_message: f.reason })
      .eq("id", f.id);
    if (updErr) {
      console.error("Failed to mark failed:", updErr.message);
    }
  }

  return new Response(
    JSON.stringify({
      processed: items.length,
      sent: sentIds.length,
      failed: failedIds.length,
      batchedRecipients: Object.keys(byRecipient).length,
    }),
    { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
});
