// POST /api/rpc : a thin pass-through to Solana so the browser never needs an RPC key.
// Only the calls the site needs are allowed, and only from this site's own pages.
const { upstream, ALLOW } = require("./_lib/rpc");

module.exports = async (req, res) => {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") { res.statusCode = 405; return res.end("POST only"); }
  const origin = req.headers.origin;
  if (origin) { try { if (new URL(origin).host !== req.headers.host) { res.statusCode = 403; return res.end("forbidden"); } } catch (e) { res.statusCode = 403; return res.end("forbidden"); } }
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
  const items = Array.isArray(body) ? body : [body];
  if (!body || items.length > 8 || items.some(x => !x || typeof x.method !== "string" || !ALLOW.has(x.method) || !Array.isArray(x.params || []))) { res.statusCode = 400; return res.end(JSON.stringify({ error: "method not allowed" })); }
  try {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
    const r = await fetch(upstream(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: c.signal });
    clearTimeout(t);
    res.statusCode = r.status; res.setHeader("content-type", "application/json"); res.end(await r.text());
  } catch (e) { res.statusCode = 502; res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ error: "Solana did not answer" })); }
};
