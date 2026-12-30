// Talks to Solana. SOLANA_RPC (a Helius/Triton URL) is set on Vercel; the public node is the fallback.
const upstream = () => process.env.SOLANA_RPC || "https://api.mainnet-beta.solana.com";

// the only calls the site makes. Everything else is refused.
const ALLOW = new Set(["getBalance", "getAccountInfo", "getMultipleAccounts", "getTokenAccountsByOwner", "getTokenAccountBalance", "getLatestBlockhash", "getBlockHeight", "getSignatureStatuses", "getMinimumBalanceForRentExemption", "sendTransaction", "simulateTransaction"]);

async function call(method, params, ms = 7000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(upstream(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: c.signal });
    if (!r.ok) throw new Error("rpc " + r.status);
    const j = await r.json(); if (j.error) throw new Error(j.error.message || "rpc error"); return j.result;
  } finally { clearTimeout(t); }
}
module.exports = { upstream, ALLOW, call };
