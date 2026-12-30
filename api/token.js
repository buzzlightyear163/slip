// GET /api/token?mint=... : the coin's name, logo and price for the claim page.
const { tokenInfo } = require("./_lib/token");
module.exports = async (req, res) => {
  const mint = String((req.query && req.query.mint) || "");
  res.setHeader("content-type", "application/json");
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) { res.statusCode = 400; return res.end("{}"); }
  const v = await tokenInfo(mint);
  res.setHeader("cache-control", "public, s-maxage=60, stale-while-revalidate=600");
  res.end(JSON.stringify(v || { mint }));
};
