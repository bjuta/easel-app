import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ── Encryption helpers using Web Crypto API ─────────────────────────────

const ENC_PREFIX = "enc:v1:";

async function getCryptoKey(secret: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  // Derive a 256-bit key using SHA-256
  const hash = await crypto.subtle.digest("SHA-256", keyData);
  return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function encryptValue(plaintext: string, secret: string): Promise<string> {
  if (!plaintext || !secret) return plaintext;
  const key = await getCryptoKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoder = new TextEncoder();
  const data = encoder.encode(plaintext);
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data);
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);
  const base64 = btoa(String.fromCharCode(...combined));
  return `${ENC_PREFIX}${base64}`;
}

async function decryptValue(ciphertext: string, secret: string): Promise<string> {
  if (!ciphertext || !ciphertext.startsWith(ENC_PREFIX) || !secret) return ciphertext;
  const base64 = ciphertext.slice(ENC_PREFIX.length);
  const binary = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const iv = binary.slice(0, 12);
  const data = binary.slice(12);
  const key = await getCryptoKey(secret);
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}

function getEncryptionSecret(): string {
  // Prefer a dedicated secret; fall back to service role key for backwards compat.
  // In production, set AI_KEY_ENCRYPTION_SECRET in Supabase Edge Function secrets.
  return Deno.env.get("AI_KEY_ENCRYPTION_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { action, organization_id, openai_api_key, anthropic_api_key, default_provider } = body;

    if (!organization_id) {
      return new Response(
        JSON.stringify({ error: "organization_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const secret = getEncryptionSecret();

    if (action === "save") {
      // Encrypt keys before storing
      const encryptedOpenAI = openai_api_key ? await encryptValue(openai_api_key, secret) : null;
      const encryptedAnthropic = anthropic_api_key ? await encryptValue(anthropic_api_key, secret) : null;

      const payload = {
        organization_id,
        openai_api_key: encryptedOpenAI,
        anthropic_api_key: encryptedAnthropic,
        default_provider: default_provider || "openai",
      };

      const { data: existing } = await supabase
        .from("studio_ai_settings")
        .select("id")
        .eq("organization_id", organization_id)
        .maybeSingle();

      let result;
      if (existing) {
        result = await supabase
          .from("studio_ai_settings")
          .update(payload)
          .eq("id", existing.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from("studio_ai_settings")
          .insert([payload])
          .select()
          .single();
      }

      if (result.error) {
        return new Response(
          JSON.stringify({ error: result.error.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ success: true, id: result.data.id }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "load") {
      const { data, error } = await supabase
        .from("studio_ai_settings")
        .select("*")
        .eq("organization_id", organization_id)
        .maybeSingle();

      if (error) {
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!data) {
        return new Response(
          JSON.stringify({ data: null }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Decrypt keys before returning
      const decryptedOpenAI = data.openai_api_key
        ? await decryptValue(data.openai_api_key, secret)
        : "";
      const decryptedAnthropic = data.anthropic_api_key
        ? await decryptValue(data.anthropic_api_key, secret)
        : "";

      return new Response(
        JSON.stringify({
          data: {
            id: data.id,
            organization_id: data.organization_id,
            openai_api_key: decryptedOpenAI,
            anthropic_api_key: decryptedAnthropic,
            default_provider: data.default_provider,
            created_at: data.created_at,
            updated_at: data.updated_at,
          },
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action. Use 'save' or 'load'." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({ error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
