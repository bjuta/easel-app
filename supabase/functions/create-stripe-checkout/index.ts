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
    const testKey = Deno.env.get("STRIPE_TEST_SECRET_KEY");
    const liveKey = Deno.env.get("STRIPE_LIVE_SECRET_KEY");
    const legacyKey = Deno.env.get("STRIPE_SECRET_KEY");

    const hasTest = !!(testKey && testKey.startsWith("sk_test_"));
    const hasLive = !!(liveKey && liveKey.startsWith("sk_live_"));
    const hasLegacy = !!(legacyKey && (legacyKey.startsWith("sk_test_") || legacyKey.startsWith("sk_live_")));

    // If legacy key exists, map it to test mode for backward compat
    const resolved: Record<string, boolean> = {};
    if (hasTest) resolved.test = true;
    if (hasLive) resolved.live = true;
    if (hasLegacy && !hasTest && !hasLive) {
      resolved[legacyKey.startsWith("sk_live_") ? "live" : "test"] = true;
    }

    const anyConfigured = hasTest || hasLive || hasLegacy;

    return new Response(
      JSON.stringify({
        provider: "stripe",
        configured: anyConfigured,
        keys: {
          test: hasTest || (hasLegacy && legacyKey?.startsWith("sk_test_")),
          live: hasLive || (hasLegacy && legacyKey?.startsWith("sk_live_")),
        },
        message: anyConfigured
          ? "Stripe keys detected in Supabase secrets"
          : "No Stripe secret keys found. Add STRIPE_TEST_SECRET_KEY and/or STRIPE_LIVE_SECRET_KEY to Supabase Edge Function secrets.",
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

  const PLAN_PRICES: Record<string, Record<string, number>> = {
    creator: { monthly: 1900, annual: 19000 },
    team: { monthly: 4900, annual: 49000 },
    enterprise: { monthly: 12900, annual: 129000 },
  };

  const PLAN_NAMES: Record<string, string> = {
    creator: "Easel Creator",
    team: "Easel Team",
    enterprise: "Easel Enterprise",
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

  const { provider = "stripe", plan, billing, customerEmail, successUrl, cancelUrl, orderId, mode = "test" } = payload;

  if (provider !== "stripe") {
    return new Response(JSON.stringify({ error: `Provider "${provider}" is not yet supported` }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!plan || !billing || !PLAN_PRICES[plan]?.[billing]) {
    return new Response(JSON.stringify({ error: "Invalid plan or billing cycle" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Resolve the correct secret key based on mode
  let stripeKey: string | undefined;
  if (mode === "live") {
    stripeKey = Deno.env.get("STRIPE_LIVE_SECRET_KEY") || Deno.env.get("STRIPE_SECRET_KEY");
  } else {
    stripeKey = Deno.env.get("STRIPE_TEST_SECRET_KEY") || Deno.env.get("STRIPE_SECRET_KEY");
  }

  if (!stripeKey) {
    return new Response(
      JSON.stringify({
        error: `Stripe ${mode} mode is not configured`,
        detail: `Set STRIPE_${mode.toUpperCase()}_SECRET_KEY (or STRIPE_SECRET_KEY for backward compat) in Supabase Edge Function secrets.`,
      }),
      {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  const amount = PLAN_PRICES[plan][billing];
  const planName = PLAN_NAMES[plan];
  const periodLabel = billing === "annual" ? "Annual" : "Monthly";

  try {
    const sessionRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Stripe-Version": "2024-06-20",
      },
      body: new URLSearchParams({
        "mode": "payment",
        "payment_method_types[]": "card",
        "line_items[0][price_data][currency]": "usd",
        "line_items[0][price_data][product_data][name]": `${planName} \u2014 ${periodLabel}`,
        "line_items[0][price_data][unit_amount]": String(amount),
        "line_items[0][quantity]": "1",
        "success_url": successUrl,
        "cancel_url": cancelUrl,
        ...(customerEmail ? { "customer_email": customerEmail } : {}),
        ...(orderId ? { "metadata[order_id]": String(orderId) } : {}),
        "metadata[plan]": plan,
        "metadata[billing]": billing,
        "metadata[mode]": mode,
      }),
    });

    const sessionData = await sessionRes.json();

    if (!sessionRes.ok || !sessionData.url) {
      return new Response(
        JSON.stringify({ error: sessionData.error?.message || "Failed to create checkout session" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    return new Response(
      JSON.stringify({
        url: sessionData.url,
        sessionId: sessionData.id,
        provider: "stripe",
        mode,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Unexpected error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
