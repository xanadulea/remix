// Cloudflare Worker — DeepSeek proxy for AI Study Canvas
// Supports text + images (handwriting recognition via deepseek-flash vision).
// Deploy: wrangler deploy
// Secret: wrangler secret put DEEPSEEK_API_KEY
// Optional var: ALLOWED_ORIGIN (default "*")

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
const DEFAULT_MODEL = "deepseek-flash";  // vision-capable (reads handwriting)
const MAX_TOKENS = 800;
const MAX_MESSAGE_BYTES = 8 * 1024 * 1024;  // 8 MB cap on request body

export default {
  async fetch(request, env) {
    const origin = env.ALLOWED_ORIGIN || "*";
    const corsHeaders = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (request.method !== "POST") {
      return json({ error: "Only POST allowed" }, 405, corsHeaders);
    }
    if (!env.DEEPSEEK_API_KEY) {
      return json({ error: "Worker misconfigured: DEEPSEEK_API_KEY not set" }, 500, corsHeaders);
    }

    // Size guard (base64 images bloat the body)
    const contentLength = parseInt(request.headers.get("content-length") || "0");
    if (contentLength > MAX_MESSAGE_BYTES) {
      return json({ error: "Request too large (max 8 MB)" }, 413, corsHeaders);
    }

    let body;
    try { body = await request.json(); }
    catch { return json({ error: "Invalid JSON" }, 400, corsHeaders); }

    const messages = Array.isArray(body.messages) ? body.messages : null;
    if (!messages || messages.length === 0) {
      return json({ error: "Missing 'messages' array" }, 400, corsHeaders);
    }
    if (messages.length > 20) {
      return json({ error: "Too many messages" }, 400, corsHeaders);
    }

    try {
      const resp = await fetch(DEEPSEEK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${env.DEEPSEEK_API_KEY}`,
        },
        body: JSON.stringify({
          model: body.model || DEFAULT_MODEL,
          messages,
          max_tokens: Math.min(body.max_tokens || MAX_TOKENS, 2000),
        }),
      });

      const data = await resp.json();
      return json(data, resp.status, corsHeaders);
    } catch (e) {
      return json({ error: "Upstream error: " + e.message }, 502, corsHeaders);
    }
  },
};

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}
