/* SLIP wallet: finds the Solana wallets in the browser (Phantom, Solflare, Backpack) and connects to one. */
window.SlipWallet = (() => {
  const list = () => {
    const w = window, out = [];
    const add = (name, p) => { if (p && !out.some(o => o.p === p)) out.push({ name, p }); };
    add("Phantom", w.phantom && w.phantom.solana && w.phantom.solana.isPhantom ? w.phantom.solana : null);
    add("Solflare", w.solflare && w.solflare.isSolflare ? w.solflare : null);
    add("Backpack", w.backpack && (w.backpack.solana || w.backpack));
    add(w.solana && w.solana.isPhantom ? "Phantom" : "Wallet", w.solana);
    return out.filter(o => typeof o.p.connect === "function");
  };
  const W = { address: null, provider: null, name: null, fns: [] };
  W.available = list;
  W.mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  /** Phantom opens this page inside its own browser, where the wallet exists */
  W.deepLink = () => "https://phantom.app/ul/browse/" + encodeURIComponent(location.href) + "?ref=" + encodeURIComponent(location.origin);
  W.on = f => W.fns.push(f);
  const emit = () => W.fns.forEach(f => f(W.address));
  W.connect = async pick => {
    const l = list(); if (!l.length) throw Object.assign(new Error("No Solana wallet found in this browser."), { code: "none" });
    const w = pick ? l.find(x => x.name === pick) || l[0] : l[0];
    let r;
    try { r = await w.p.connect(); } catch (e) { throw Object.assign(new Error("The connection was cancelled."), { code: "cancel" }); }
    const pk = (r && r.publicKey) || w.p.publicKey; if (!pk) throw new Error("The wallet did not share an address.");
    W.provider = w.p; W.name = w.name; W.address = pk.toString(); emit(); return W.address;
  };
  W.disconnect = async () => { try { W.provider && W.provider.disconnect && await W.provider.disconnect(); } catch (e) {} W.address = null; W.provider = null; emit(); };
  W.short = a => a && a.length > 12 ? a.slice(0, 4) + "…" + a.slice(-4) : (a || "");
  return W;
})();
