import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");

    if (!token) {
      return new Response(JSON.stringify({ error: "Token is required" }), {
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
      .select("*")
      .eq("token", token)
      .maybeSingle();

    if (reqErr) {
      return new Response(JSON.stringify({ error: reqErr.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!request) {
      return new Response(JSON.stringify({ error: "Request not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check expiration
    const isExpired = request.expires_at && new Date(request.expires_at) < new Date();

    // Fetch asset
    const { data: asset } = await supabaseAdmin
      .from("studio_assets")
      .select("id, title, copy_headline, copy_subline, copy_cta, entity_type, template_family, color_mode, image_url, approval_status, format, logo_position, typography_mode, primary_intent, image_role")
      .eq("id", request.asset_id)
      .maybeSingle();

    // Fetch comments
    const { data: comments } = await supabaseAdmin
      .from("studio_approval_comments")
      .select("*")
      .eq("request_id", request.id)
      .order("created_at", { ascending: true });

    // Look up creator profile for display name
    let creatorName = null;
    if (request.created_by) {
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("display_name, full_name")
        .eq("id", request.created_by)
        .maybeSingle();
      creatorName = profile?.display_name || profile?.full_name || null;
    }

    return new Response(
      JSON.stringify({
        request,
        asset,
        comments: comments || [],
        isExpired,
        creator_name: creatorName,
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
