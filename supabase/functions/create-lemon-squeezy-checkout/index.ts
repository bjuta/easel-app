import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // ── GET: Health / status check ─────────────────────────────────────────
  if (req.method === "GET") {
    const apiKey = Deno.env.get("LEMON_SQUEEZY_API_KEY");
    const storeId = Deno.env.get("LEMON_SQUEEZY_STORE_ID");
    const configured = !!(apiKey && storeId);

    // Check variant IDs
    const variants = [
      "LEMON_SQUEEZY_CREATOR_MONTHLY_VARIANT_ID",
      "LEMON_SQUEEZY_CREATOR_ANNUAL_VARIANT_ID",
      "LEMON_SQUEEZY_TEAM_MONTHLY_VARIANT_ID",
      "LEMON_SQUEEZY_TEAM_ANNUAL_VARIANT_ID",
      "LEMON_SQUEEZY_ENTERPRISE_MONTHLY_VARIANT_ID",
      "LEMON_SQUEEZY_ENTERPRISE_ANNUAL_VARIANT_ID",
    ];

    const missingVariants: string[] = [];
    for (const v of variants) {
      if (!Deno.env.get(v)) missingVariants.push(v);
    }

    return new Response(
      JSON.stringify({
        provider: "lemon_squeezy",
        configured,
        store_id: configured,
        api_key: !!apiKey,
        variant_mappings: missingVariants.length === 0,
        missing_variants: missingVariants,
        message: configured
          ? missingVariants.length === 0
            ? "Lemon Squeezy is fully configured"
            : `Store connected. Missing variant mappings: ${missingVariants.join(", ")}`
          : "No Lemon Squeezy credentials found. Add LEMON_SQUEEZY_API_KEY and LEMON_SQUEEZY_STORE_ID to Supabase Edge Function secrets.",
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  // ── POST: Create checkout session ────────────────────────────────────────
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  interface CheckoutPayload {
    provider?: string;
    plan: "creator" | "team" | "enterprise";
    billing: "monthly" | "annual";
    customerEmail?: string;
    successUrl: string;
    cancelUrl: string;
    orderId?: number;
    mode?: "test" | "live";
  }

  const VARIANT_SECRET_MAP: Record<string, Record<string, string>> = {
    creator: {
      monthly: "LEMON_SQUEEZY_CREATOR_MONTHLY_VARIANT_ID",
      annual: "LEMON_SQUEEZY_CREATOR_ANNUAL_VARIANT_ID",
    },
    team: {
      monthly: "LEMON_SQUEEZY_TEAM_MONTHLY_VARIANT_ID",
      annual: "LEMON_SQUEEZY_TEAM_ANNUAL_VARIANT_ID",
    },
    enterprise: {
      monthly: "LEMON_SQUEEZY_ENTERPRISE_MONTHLY_VARIANT_ID",
      annual: "LEMON_SQUEEZY_ENTERPRISE_ANNUAL_VARIANT_ID",
    },
  };

  let payload: CheckoutPayload;
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const { provider = "lemon_squeezy", plan, billing, customerEmail, successUrl, cancelUrl, orderId } = payload;

  if (provider !== "lemon_squeezy") {
    return new Response(
      JSON.stringify({ error: `Provider "${provider}" is not supported by this endpoint` }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  if (!plan || !billing) {
    return new Response(
      JSON.stringify({ error: "Invalid plan or billing cycle" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const apiKey = Deno.env.get("LEMON_SQUEEZY_API_KEY");
  const storeId = Deno.env.get("LEMON_SQUEEZY_STORE_ID");

  if (!apiKey || !storeId) {
    return new Response(
      JSON.stringify({
        error: "Lemon Squeezy is not configured",
        detail: "Set LEMON_SQUEEZY_API_KEY and LEMON_SQUEEZY_STORE_ID in Supabase Edge Function secrets.",
      }),
      { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const variantSecret = VARIANT_SECRET_MAP[plan]?.[billing];
  const variantId = variantSecret ? Deno.env.get(variantSecret) : null;

  if (!variantId) {
    return new Response(
      JSON.stringify({
        error: `Variant mapping not found for ${plan}/${billing}`,
        detail: `Set ${variantSecret} in Supabase Edge Function secrets. Create the product variants in your Lemon Squeezy dashboard first.`,
      }),
      { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const PLAN_NAMES: Record<string, string> = {
    creator: "Easel Creator",
    team: "Easel Team",
    enterprise: "Easel Enterprise",
  };

  const planName = PLAN_NAMES[plan];
  const periodLabel = billing === "annual" ? "Annual" : "Monthly";

  try {
    const checkoutBody = {
      data: {
        type: "checkouts",
        attributes: {
          store_id: Number(storeId),
          variant_id: Number(variantId),
          custom_price: null,
          product_options: {
            name: `${planName} \u2014 ${periodLabel}`,
            description: `Easel subscription plan: ${planName} (${periodLabel})`,
            redirect_url: successUrl,
            receipt_button_text: "Return to Easel",
            receipt_thank_you_note: "Thank you for subscribing to Easel!",
          },
          checkout_options: {
            embed: false,
            media: false,
            logo: true,
            desc: true,
            discount: true,
            subscription_preview: true,
            button_color: "#000000",
          },
          checkout_data: {
            email: customerEmail || undefined,
            custom: {
              plan,
              billing,
              order_id: orderId ? String(orderId) : undefined,
            },
          },
          expires_at: null,
        },
      },
    };

    const lsRes = await fetch("https://api.lemonsqueezy.com/v1/checkouts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/vnd.api+json",
        "Content-Type": "application/vnd.api+json",
      },
      body: JSON.stringify(checkoutBody),
    });

    const lsData = await lsRes.json();

    if (!lsRes.ok || !lsData?.data?.attributes?.url) {
      return new Response(
        JSON.stringify({
          error: lsData.errors?.[0]?.detail || "Failed to create Lemon Squeezy checkout",
          detail: lsData,
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({
        url: lsData.data.attributes.url,
        sessionId: lsData.data.id,
        provider: "lemon_squeezy",
        mode: "live",
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Unexpected error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
