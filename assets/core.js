/* SLIP core: shared by all three worlds. No libraries.
   Holds the picked coin + amount, loads coins from Jupiter (with a built-in snapshot as fallback),
   searches, prices, and turns the state into the strings the slip shows. */
(() => {
  const CFG = Object.assign({ api: "https://lite-api.jup.ag", domain: "slip.fun", targetUsd: 25, feeSol: 0.005, defaultMint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" }, window.SLIP_CONFIG || {});
  const WSOL = "So11111111111111111111111111111111111111112";
  const MINT = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sym = s => { s = String(s || "").replace(/^\$/, "").trim(); return /[a-z][A-Z]/.test(s) ? s : s.toUpperCase(); };
  const norm = t => ({ mint: t.id || t.mint, symbol: sym(t.symbol), name: t.name || "", decimals: t.decimals ?? 6, price: t.usdPrice ?? t.price ?? null, icon: t.icon || null });
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  const S = { coins: [], coin: null, amountStr: "", touched: false, live: false, cfg: CFG, esc };
  const known = new Map();
  const fns = [];
  const emit = () => fns.forEach(f => f(S.view()));
  S.on = f => { fns.push(f); };

  /* ---------- network: cached, one call at a time, never faster than ~1/second ---------- */
  let last = 0;
  async function api(path) {
    const wait = Math.max(0, last + 900 - Date.now()); last = Date.now() + wait; if (wait) await sleep(wait);
    const r = await fetch(CFG.api + path); if (!r.ok) throw new Error("HTTP " + r.status); return r.json();
  }
  function cached(key, ttl, fn) {
    try { const c = JSON.parse(sessionStorage.getItem(key) || "null"); if (c && Date.now() - c.t < ttl) return Promise.resolve(c.v); } catch (e) {}
    return fn().then(v => { try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v })); } catch (e) {} return v; });
  }
  const remember = c => { if (c && c.mint && c.price != null) known.set(c.mint, c); return c; };

  /* ---------- numbers ---------- */
  const trim = (v, dec) => { let s = v.toFixed(Math.min(dec, 12)); if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, ""); return s || "0"; };
  function niceAmount(c) {
    if (!c || !c.price) return "1";
    let v = CFG.targetUsd / c.price; const mag = Math.pow(10, Math.floor(Math.log10(v)) - 1);
    v = Math.round(v / mag) * mag; return trim(v, c.decimals);
  }
  const group = i => i.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  function fmtNum(str) {
    const [i, f] = String(str || "0").split("."); const ii = group((i || "0").replace(/^0+(?=\d)/, ""));
    return f !== undefined ? ii + "." + f : ii;
  }
  function fmtUsd(v) {
    if (v == null || !isFinite(v)) return "n/a";
    if (v > 0 && v < 0.01) return "<$0.01";
    return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtPrice(p) {
    if (p == null) return "";
    if (p >= 1000) return "$" + Math.round(p).toLocaleString("en-US");
    if (p >= 1) return "$" + p.toFixed(2);
    if (p >= 0.01) return "$" + p.toFixed(3);
    const z = Math.max(0, -Math.floor(Math.log10(p))); return "$" + p.toFixed(Math.min(z + 2, 10));
  }
  const bars = seed => { let h = hash(seed) || 1; const out = []; for (let i = 0; i < 34; i++) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; out.push(1 + (h % 3)); } return out; };

  /* ---------- the view the worlds draw ---------- */
  S.view = () => {
    const c = S.coin || {}; const n = parseFloat(S.amountStr || "0") || 0; const usd = c.price != null ? n * c.price : null;
    const id = hash("slip:" + (c.mint || "")).toString(36).toUpperCase().padStart(8, "0").slice(0, 8);
    return { coin: c, amountStr: S.amountStr, num: n, numText: fmtNum(S.amountStr || "0"), sym: c.symbol || "", name: c.name || "", usd: fmtUsd(usd), usdRaw: usd, id: id.slice(0, 4) + "-" + id.slice(4), bars: bars(c.mint || "x"), domain: CFG.domain, fee: CFG.feeSol };
  };

  /* ---------- picking + typing ---------- */
  S.select = c => {
    if (!c) return; remember(c); S.coin = c;
    S.amountStr = niceAmount(c); S.touched = false; emit();
  };
  S.setAmount = raw => {
    let s = String(raw).replace(/,/g, "").replace(/[^\d.]/g, ""); const p = s.indexOf(".");
    if (p >= 0) s = s.slice(0, p + 1) + s.slice(p + 1).replace(/\./g, "");
    const dec = (S.coin && S.coin.decimals) ?? 6; if (p >= 0) s = s.slice(0, p + 1 + dec);
    s = s.slice(0, 20); S.amountStr = s; S.touched = true; emit(); return s;
  };

  /* ---------- search: instant on the loaded list, Jupiter for the rest ---------- */
  S.local = q => {
    q = (q || "").trim().toLowerCase();
    return S.coins.filter(c => !q || c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.mint.toLowerCase() === q).slice(0, 40);
  };
  S.remote = async q => {
    q = (q || "").trim(); if (q.length < 2 && !MINT.test(q)) return [];
    try {
      const j = await cached("slip:q:" + q.toLowerCase(), 600000, () => api("/tokens/v2/search?query=" + encodeURIComponent(q)));
      return (Array.isArray(j) ? j : []).map(norm).filter(c => c.mint && c.price != null).map(remember).slice(0, 20);
    } catch (e) { return []; }
  };

  /* ---------- boot ---------- */
  S.init = async () => {
    S.coins = window.SLIP_SNAPSHOT.map(norm); S.coins.forEach(remember);
    const first = S.coins.find(c => c.mint === CFG.defaultMint) || S.coins[0];
    S.select(first);
    try {
      const [a, b] = await Promise.all([
        cached("slip:trend", 300000, () => api("/tokens/v2/toptrending/24h?limit=25")),
        cached("slip:traded", 300000, () => api("/tokens/v2/toptraded/24h?limit=25"))
      ]);
      const seen = new Set(), out = [];
      [...S.coins, ...[].concat(a, b).map(norm)].forEach(c => { if (c.mint && c.price != null && !seen.has(c.mint)) { seen.add(c.mint); out.push(c); } });
      out.forEach(remember); S.coins = out.slice(0, 60); S.live = true;
      const fresh = known.get(S.coin.mint); if (fresh) { S.coin = fresh; if (!S.touched) S.amountStr = niceAmount(fresh); }
      emit();
    } catch (e) { /* stay on the snapshot */ }
  };

  /* ---------- small helpers for the worlds ---------- */
  S.ico = c => {
    const ini = esc((c.symbol || "?").replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "?");
    const img = c.icon ? `<img src="${esc(c.icon)}" alt="" referrerpolicy="no-referrer">` : "";
    return `<span class="ico" style="--h:${hash(c.mint || "") % 360}"><i>${ini}</i>${img}</span>`;
  };
  S.rows = list => list.map(c => `<button type="button" class="pk-row" role="option" data-mint="${esc(c.mint)}">${S.ico(c)}<span class="pk-t"><b>${esc(c.symbol)}</b><small>${esc(c.name)}</small></span><span class="pk-p">${fmtPrice(c.price)}</span></button>`).join("");
  S.barsSvg = (b, h = 100) => { let x = 0; const r = b.map((w, i) => { const out = i % 2 === 0 ? `<rect x="${x}" y="0" width="${w}" height="${h}"/>` : ""; x += w; return out; }).join(""); return `<svg viewBox="0 0 ${x} ${h}" preserveAspectRatio="none" aria-hidden="true">${r}</svg>`; };
  /* shrink a number until it fits its box: el = the number, box = what it must fit in, maxPx = starting size */
  S.fit = (el, box, maxPx, minPx = 14) => {
    if (!el || !box) return; el.style.fontSize = maxPx + "px";
    const avail = box.clientWidth; if (!avail) return; const w = el.scrollWidth;
    if (w > avail) el.style.fontSize = Math.max(minPx, Math.floor(maxPx * avail / w * 0.985)) + "px";
  };
  S.$ = (sel, root = document) => root.querySelector(sel);
  S.$$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- the box: coin picker + amount. Same behaviour in every world, each world styles it. ---------- */
  S.bindBox = (box, onUpdate) => {
    const btn = S.$("[data-slip=picker]", box), panel = S.$("[data-slip=panel]", box), q = S.$("[data-slip=search]", box), list = S.$("[data-slip=list]", box), amt = S.$("[data-slip=amount]", box);
    const cta = S.$("[data-slip=cta]", box);
    let timer = null, query = "";
    const draw = extra => {
      const base = S.local(query), seen = new Set(base.map(c => c.mint)); const all = base.concat((extra || []).filter(c => !seen.has(c.mint)));
      list.innerHTML = all.length ? S.rows(all) : `<div class="pk-empty">No coin found. Paste a contract address to look it up.</div>`;
    };
    const open = o => { box.classList.toggle("is-open", o); btn.setAttribute("aria-expanded", o); if (o) { query = ""; q.value = ""; draw(); setTimeout(() => q.focus(), 30); } };
    btn.addEventListener("click", e => { e.stopPropagation(); open(!box.classList.contains("is-open")); });
    document.addEventListener("click", e => { if (box.classList.contains("is-open") && !panel.contains(e.target) && !btn.contains(e.target)) open(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") open(false); });
    q.addEventListener("input", () => { query = q.value; draw(); clearTimeout(timer); timer = setTimeout(async () => { const mine = query; const r = await S.remote(mine); if (mine === query) draw(r); }, 380); });
    list.addEventListener("click", e => { const b = e.target.closest(".pk-row"); if (!b) return; const c = known.get(b.dataset.mint) || S.coins.find(x => x.mint === b.dataset.mint); S.select(c); open(false); amt.focus(); amt.select(); });
    amt.addEventListener("input", () => { amt.value = S.setAmount(amt.value); });
    amt.addEventListener("blur", () => { amt.value = fmtNum(S.amountStr); });
    amt.addEventListener("focus", () => { amt.value = S.amountStr; });
    if (cta) cta.addEventListener("click", () => box.dispatchEvent(new CustomEvent("slip:preview", { bubbles: true })));
    S.on(v => {
      btn.innerHTML = `${S.ico(v.coin)}<span class="pk-t"><b>${esc(v.sym)}</b><small>${esc(v.name)}</small></span><svg class="chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      if (document.activeElement !== amt) amt.value = fmtNum(v.amountStr);
      S.$$("[data-slip=usd]", box).forEach(e => e.textContent = v.usdRaw == null ? "" : "~" + v.usd);
      if (onUpdate) onUpdate(v);
    });
  };

  S.fmtNum = fmtNum; S.fmtUsd = fmtUsd; S.WSOL = WSOL; S.norm = norm; S.remember = remember; S.known = known;
  S.isSol = c => !!c && c.mint === WSOL;
  /* coin logos: show the picture once it has loaded, keep the letters if it fails (no inline handlers, the page allows none) */
  document.addEventListener("load", e => { const i = e.target; if (i && i.tagName === "IMG" && i.parentNode && i.parentNode.classList && i.parentNode.classList.contains("ico")) i.parentNode.classList.add("ok"); }, true);
  document.addEventListener("error", e => { const i = e.target; if (i && i.tagName === "IMG" && i.parentNode && i.parentNode.classList && i.parentNode.classList.contains("ico")) i.remove(); }, true);
  window.Slip = S;
})();
