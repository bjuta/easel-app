import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

serve(async (req) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { provider, url, payload, headers: customHeaders } = await req.json();

    if (!url) {
      return new Response(
        JSON.stringify({ error: "Webhook URL is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let body: string;
    let outgoingHeaders: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (provider === "slack") {
      const slackPayload = {
        text: payload.text || "Easel workflow notification",
        blocks: payload.blocks || [
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: payload.text || "Easel workflow notification",
            },
          },
          {
            type: "context",
            elements: [
              {
                type: "mrkdwn",
                text: `*Easel Studio* · ${new Date().toLocaleString()}`,
              },
            ],
          },
        ],
      };
      body = JSON.stringify(slackPayload);
    } else if (provider === "discord") {
      const discordPayload = {
        content: payload.text || "Easel workflow notification",
        embeds: payload.embeds || [
          {
            title: payload.title || "Easel Workflow",
            description: payload.text || "A workflow rule was triggered.",
            color: 0xf59e0b,
            timestamp: new Date().toISOString(),
          },
        ],
      };
      body = JSON.stringify(discordPayload);
    } else {
      // Custom provider
      body = JSON.stringify(payload);
      if (customHeaders && typeof customHeaders === "object") {
        outgoingHeaders = { ...outgoingHeaders, ...customHeaders };
      }
    }

    const response = await fetch(url, {
      method: "POST",
      headers: outgoingHeaders,
      body,
    });

    const responseText = await response.text();

    return new Response(
      JSON.stringify({
        success: response.ok,
        status: response.status,
        statusText: response.statusText,
        response: responseText,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({ error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
