// What does a slip hold right now? Read straight from the chain, no database.
const { call } = require("./rpc");
const TOKEN = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", TOKEN22 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const SOL = "So11111111111111111111111111111111111111112", MIN_SOL_SLIP = 895880n, TX_FEE = 5000n;

async function slipState(address, ms = 7000) {
  const [bal, a, b] = await Promise.all([
    call("getBalance", [address, { commitment: "confirmed" }], ms),
    call("getTokenAccountsByOwner", [address, { programId: TOKEN }, { encoding: "jsonParsed", commitment: "confirmed" }], ms),
    call("getTokenAccountsByOwner", [address, { programId: TOKEN22 }, { encoding: "jsonParsed", commitment: "confirmed" }], ms)
  ]);
  const lamports = BigInt(bal.value ?? bal);
  const tokens = [...a.value, ...b.value].map(x => { const i = x.account.data.parsed.info; return { mint: i.mint, amount: BigInt(i.tokenAmount.amount), decimals: i.tokenAmount.decimals }; }).filter(t => t.amount > 0n).sort((p, q) => (p.amount < q.amount ? 1 : -1));
  if (tokens[0]) return { kind: "token", mint: tokens[0].mint, amount: tokens[0].amount, decimals: tokens[0].decimals, lamports };
  if (lamports >= MIN_SOL_SLIP) return { kind: "sol", mint: SOL, amount: lamports - TX_FEE, decimals: 9, lamports };
  return { kind: "empty", lamports };
}
const toUi = (raw, d) => { let s = BigInt(raw).toString().padStart(d + 1, "0"); const i = s.slice(0, s.length - d), f = s.slice(s.length - d).replace(/0+$/, ""); return f ? i + "." + f : i; };
const group = i => i.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const fmtNum = str => { const [i, f] = String(str).split("."); return f !== undefined ? group(i) + "." + f : group(i); };
const fmtUsd = v => v == null || !isFinite(v) ? "" : v > 0 && v < 0.01 ? "<$0.01" : "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const isAddr = s => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(String(s || ""));
module.exports = { slipState, toUi, fmtNum, fmtUsd, isAddr, SOL };
