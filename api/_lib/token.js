// Coin name, logo and price from Jupiter. Cached in memory; the card still works if Jupiter does not answer.
const JUP = () => process.env.JUP_API || "https://lite-api.jup.ag";
const cache = new Map();

async function tokenInfo(mint) {
  const hit = cache.get(mint); if (hit && Date.now() - hit.t < 5 * 60 * 1000) return hit.v;
  let v = null;
  try {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 3500);
    const r = await fetch(`${JUP()}/tokens/v2/search?query=${encodeURIComponent(mint)}`, { signal: c.signal, headers: { accept: "application/json" } });
    clearTimeout(t);
    if (r.ok) {
      const j = await r.json(), x = (Array.isArray(j) ? j : []).find(y => (y.id || y.mint) === mint);
      if (x) v = { mint, symbol: String(x.symbol || "").replace(/^\$/, "") || null, name: x.name || null, decimals: x.decimals ?? null, icon: x.icon || null, price: x.usdPrice ?? x.price ?? null };
    }
  } catch (e) { /* fall through */ }
  if (v || !hit) cache.set(mint, { t: Date.now(), v });
  return v || (hit && hit.v) || null;
}
module.exports = { tokenInfo };
