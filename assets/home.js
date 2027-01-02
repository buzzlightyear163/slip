/* SLIP home page: the hero (coin + amount + live card) and the preview / fund / link sheet. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const A = window.SlipApp, W = window.SlipWallet, CFG = A.CFG, S = window.Slip;
  const feeSol = Number(CFG.feeLamports) / 1e9;

  /* ---------- token section: stays quiet until the CA is set ---------- */
  const ca = (CFG.ca || "").trim();
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(ca)) {
    $("#ca").textContent = ca; $("#ca").classList.add("has"); $("#ca-copy").hidden = false; $("#ca-copy").onclick = () => A.copy(ca, "Contract copied");
    const b = $("#buy"); b.classList.remove("off"); b.href = CFG.buy || (ca.endsWith("pump") ? `https://pump.fun/coin/${ca}` : `https://raydium.io/launchpad/token/?mint=${ca}`); b.target = "_blank"; b.rel = "noopener";
  }
  if (CFG.x) { [["#xlink", "hidden"], ["#xli", "hidden"]].forEach(([s]) => { $(s).hidden = false; }); $("#xlink").href = CFG.x; $("#xfoot").href = CFG.x; }

  /* ---------- the hero ---------- */
  const cardData = v => ({ num: v.numText, sym: v.sym, name: v.name || v.sym, usd: v.usdRaw == null ? "" : "~" + v.usd, icon: v.coin && v.coin.icon });
  const hero = SlipCard.mount($("#hero-card"));
  const amt = $("[data-slip=amount]");
  const maxAmt = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--amt")) || 40;
  const fitAmt = () => { const m = maxAmt(); amt.style.fontSize = m + "px"; const a = amt.clientWidth, w = amt.scrollWidth; if (a && w > a) amt.style.fontSize = Math.max(11, Math.floor(m * a / w * .96)) + "px"; };
  const feeText = v => S.isSol(v.coin) ? "Send it like cash. Plus a tiny network fee." : `Send it like cash. + ${feeSol} SOL for network fees.`;
  S.on(v => {
    hero.set(cardData(v)); $("#feeline").textContent = feeText(v); fitAmt();
    $("#field").classList.remove("err"); $("#hero-err").hidden = true;
  });
  S.bindBox($("#box"));

  /* ---------- the showcase: two more slips behind the hero slip, and the whole stage follows the pointer ---------- */
  $$("[data-domain]").forEach(el => { el.textContent = CFG.domain || "slip.fun"; });
  const snap = window.SLIP_SNAPSHOT || [], bySym = s => snap.find(c => (c.symbol || "").replace(/^\$/, "").toUpperCase() === s);
  [["#ghost1", "WIF", "420"], ["#ghost2", "USDC", "250"]].forEach(([sel, sym, n]) => {
    const host = $(sel); if (!host) return; const c = bySym(sym) || {};
    SlipCard.mount(host, { flat: true }).set({ num: n, sym, name: c.name || sym, usd: "", icon: c.icon });
  });
  const heroEl = $(".hero"), show = $("#showcase");
  if (heroEl && show && matchMedia("(hover:hover)").matches && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
    const st3 = () => $("#hero-card .stage3d");
    heroEl.addEventListener("pointermove", e => {
      if (e.target.closest(".boxcol,[data-slip=panel]")) return;
      const r = heroEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      show.style.setProperty("--px", x.toFixed(3)); show.style.setProperty("--py", y.toFixed(3));
      const s3 = st3(); if (s3 && !e.target.closest(".card")) { s3.style.setProperty("--ry", (x * 12).toFixed(2) + "deg"); s3.style.setProperty("--rx", (-y * 9).toFixed(2) + "deg"); s3.style.setProperty("--mx", (50 + x * 80).toFixed(1) + "%"); s3.style.setProperty("--my", (30 + y * 60).toFixed(1) + "%"); }
    });
    heroEl.addEventListener("pointerleave", () => { show.style.setProperty("--px", 0); show.style.setProperty("--py", 0); const s3 = st3(); if (s3) { s3.style.setProperty("--rx", "0deg"); s3.style.setProperty("--ry", "0deg"); } });
  }
  const fw = $(".fw"), field = $("#field"), plist = $("[data-slip=list]");
  function placePanel() {
    if (!$("#box").classList.contains("is-open")) return;
    const r = field.getBoundingClientRect(), below = innerHeight - r.bottom - 16, above = r.top - 16, up = below < 390 && above > below;
    fw.classList.toggle("up", up); plist.style.maxHeight = Math.max(140, Math.min(320, (up ? above : below) - 92)) + "px";
  }
  $("[data-slip=picker]").addEventListener("click", () => setTimeout(placePanel, 0));
  addEventListener("resize", () => { placePanel(); fitAmt(); });
  ["input", "focus", "blur"].forEach(ev => amt.addEventListener(ev, fitAmt));
  if (document.fonts) document.fonts.ready.then(fitAmt);

  /* ---------- the sheet ---------- */
  const sheet = $("#sheet"), go = $("#sh-go"), wl = $("#wl"), err = $("#sh-err");
  $("#sh-x").innerHTML = A.icons.x; $("#tk").innerHTML = A.icons.tick;
  let bub = null, busy = false, lastFocus = null, done = null;
  const setState = s => { sheet.dataset.state = s; $("#sh-title").textContent = s === "done" ? "Your link" : s === "list" ? "Your slips" : "Preview link"; };
  function openSheet(state) {
    lastFocus = document.activeElement; setState(state); document.body.classList.add("sheet-open"); sheet.setAttribute("aria-hidden", "false");
    setTimeout(() => { const f = state === "preview" ? (go.hidden ? $("#sh-x") : go) : $("#sh-x"); f && f.focus({ preventScroll: true }); }, 60);
  }
  function closeSheet() {
    if (busy && !confirm("Your wallet is still working on this. Close anyway? Check Your slips afterwards before trying again.")) return;
    document.body.classList.remove("sheet-open"); sheet.setAttribute("aria-hidden", "true"); lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  $("#sh-x").onclick = closeSheet; $("#scrim").onclick = closeSheet;
  addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("sheet-open")) closeSheet(); });

  const showErr = m => { err.textContent = m; err.hidden = !m; };
  function setBusy(on, label) {
    busy = on; go.classList.toggle("busy", on);
    if (on) go.innerHTML = `<span class="spin"></span>${label}`;
  }

  /* what the receiver will see, and what the sender pays */
  function fillPreview() {
    const v = S.view(); const sol = S.isSol(v.coin);
    if (!bub) bub = SlipCard.mount($("#bub-card"), { flat: true });
    bub.set(cardData(v));
    $("#bub-dom").textContent = location.host; $("#bub-title").textContent = `${v.numText} ${v.sym}`;
    $("#sum-send").innerHTML = `${S.esc(v.numText)} ${S.esc(v.sym)}${v.usdRaw == null ? "" : `<small>~${S.esc(v.usd)}</small>`}`;
    $("#sum-fee").innerHTML = sol ? `Tiny<small>Paid by you</small>` : `${feeSol} SOL<small>Opens their coin account. They keep what is left.</small>`;
    $("#sum-from").hidden = !W.address; $("#sum-from-v").textContent = W.address ? `${W.name} ${A.short(W.address)}` : "";
    showErr("");
    renderAct();
  }

  function renderAct() {
    wl.innerHTML = ""; go.hidden = false; go.onclick = null; go.classList.remove("busy");
    const av = W.available(), v = S.view();
    if (W.address) { go.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SlipArt.linkInner()}</svg>Fund slip`; go.onclick = fund; return; }
    if (!av.length) {
      go.hidden = true;
      wl.innerHTML = `<p class="msg" style="margin:0 0 4px">No Solana wallet found in this browser. You need one to fund a slip.</p>` +
        (W.mobile ? `<a class="cta" href="${W.deepLink()}">Open in Phantom</a>` : `<a class="cta" href="https://phantom.app/download" target="_blank" rel="noopener">Get Phantom</a>`) +
        `<p class="msg" style="margin:6px 0 0;font-size:15px">Already have one? Reload this page after you unlock it.</p>`;
      return;
    }
    if (av.length === 1) { go.textContent = `Connect ${av[0].name}`; go.onclick = () => connect(av[0].name); return; }
    go.hidden = true;
    av.forEach(w => { const b = document.createElement("button"); b.type = "button"; b.className = "cta ghost sm"; b.textContent = `Connect ${w.name}`; b.onclick = () => connect(w.name); wl.appendChild(b); });
  }
  async function connect(name) {
    showErr("");
    try { await W.connect(name); fillPreview(); } catch (e) { showErr(e.code === "cancel" ? "The connection was cancelled." : A.say(e)); }
  }

  async function fund() {
    showErr(""); let rec = null;
    try {
      setBusy(true, "Checking your wallet…");
      const [C, net] = await Promise.all([A.chain(), A.net()]);
      const v = S.view(), coin = v.coin;
      if (!(parseFloat(v.amountStr) > 0)) throw new Error("Enter an amount above zero.");
      const info = await C.mintInfo(net, coin.mint), raw = C.toRaw(v.amountStr, info.decimals);
      const chk = await C.checkSender(net, W.address, info, raw, BigInt(CFG.feeLamports));
      if (!chk.ok) throw new Error(chk.reason);
      const slip = C.newSlip();
      rec = { address: slip.address, secret: slip.secret, mint: coin.mint, sym: v.sym, name: v.name, icon: coin.icon || null, amount: C.toUi(raw, info.decimals), decimals: info.decimals, ts: Date.now(), status: "pending" };
      A.store.add(rec);                                   // saved BEFORE anything is sent, so a closed tab never loses a slip
      setBusy(true, "Confirm in your wallet…");
      const tx = C.buildFundTx(W.address, { slipAddress: slip.address, mint: coin.mint, program: info.program, decimals: info.decimals, rawAmount: raw, feeLamports: BigInt(CFG.feeLamports) });
      const p = C.sendWithWallet(net, W.provider, tx);
      setTimeout(() => { if (busy) go.innerHTML = `<span class="spin"></span>Confirming on Solana…`; }, 3500);
      await p;
      A.store.patch(slip.address, { status: "funded" });
      showDone(rec); refreshMine();
    } catch (e) {
      const m = String((e && e.message) || e);
      if (rec && /reject|cancel|declin|denied/i.test(m + " " + (e && e.code))) { A.store.remove(rec.address); rec = null; }
      showErr(rec ? "We could not confirm that it went through. Check Your slips before you try again. " + A.say(e) : A.say(e));
      refreshMine();
    } finally { setBusy(false); renderAct(); }
  }

  function showDone(rec) {
    done = rec; const l = A.link(rec.address, rec.secret), i = l.indexOf("#");
    $("#d-link").innerHTML = `${S.esc(l.slice(0, i))}<span class="h">#</span><span class="k">${S.esc(l.slice(i + 1))}</span>`;
    $("#d-copy").onclick = () => A.copy(l, "Link copied");
    const sh = $("#d-share"); sh.hidden = !navigator.share; sh.onclick = () => navigator.share({ title: "A slip for you", text: `${S.fmtNum(rec.amount)} ${rec.sym} is waiting for you.`, url: l }).catch(() => {});
    setState("done");
  }
  $("#d-new").onclick = () => { setState("preview"); fillPreview(); };

  /* ---------- Your slips ---------- */
  const mineB = $("#mine-b");
  function refreshMine() { mineB.hidden = !A.store.list().length; }
  mineB.onclick = () => { openList(); };
  const when = t => { const d = (Date.now() - t) / 1000; return d < 90 ? "just now" : d < 5400 ? Math.round(d / 60) + " min ago" : d < 129600 ? Math.round(d / 3600) + " h ago" : new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" }); };
  const chipFor = r => ({ funded: ["Waiting to be opened", ""], pending: ["Checking…", ""], claimed: ["Claimed", "ok"], unfunded: ["Not funded", "bad"] }[r.status] || ["", ""]);
  function drawList() {
    const l = A.store.list(), box = $("#sl-list");
    if (!l.length) { box.innerHTML = `<p class="empty-note">No slips yet. Make one and it shows up here.</p>`; return; }
    box.innerHTML = l.map(r => { const [t, c] = chipFor(r); return `<div class="sl-row" data-a="${S.esc(r.address)}"><div><b>${S.esc(S.fmtNum(r.amount))} ${S.esc(r.sym)}</b><small>${when(r.ts)} · ${S.esc(A.short(r.address))}</small></div><span class="chip ${c}">${t}</span><div class="sl-act"><button class="btn" type="button" data-copy>Copy link</button><a class="btn" href="${S.esc(A.link(r.address, r.secret))}" target="_blank" rel="noopener">Open</a></div></div>`; }).join("");
  }
  async function openList() {
    drawList(); openSheet("list");
    try {
      const [C, net] = await Promise.all([A.chain(), A.net()]);
      for (const r of A.store.list().slice(0, 8)) {
        if (r.status === "claimed" || r.status === "unfunded") continue;
        try {
          const s = await C.readSlip(net, r.address), sol = r.mint === C.NATIVE_MINT;
          const live = sol ? s.lamports > 10000n : !!(s.main && s.main.amount > 0n);
          A.store.patch(r.address, { status: live ? "funded" : (r.status === "pending" && Date.now() - r.ts < 120000 ? "pending" : r.status === "pending" ? "unfunded" : "claimed") });
          drawList();
        } catch (e) { /* leave the old status */ }
      }
    } catch (e) { /* offline: the list still works */ }
  }
  $("#sl-list").addEventListener("click", e => { const b = e.target.closest("[data-copy]"); if (!b) return; const r = A.store.find(b.closest(".sl-row").dataset.a); if (r) A.copy(A.link(r.address, r.secret), "Link copied"); });

  /* ---------- the button in the hero ---------- */
  $("#box").addEventListener("slip:preview", () => {
    const v = S.view();
    if (!(parseFloat(v.amountStr) > 0)) { $("#field").classList.add("err"); $("#hero-err").textContent = "Enter an amount first."; $("#hero-err").hidden = false; amt.focus(); return; }
    A.chain().catch(() => {});                       // start loading the chain code while they read the preview
    W.on(() => { if (document.body.classList.contains("sheet-open") && sheet.dataset.state === "preview" && !busy) fillPreview(); });
    setState("preview"); fillPreview(); openSheet("preview");
  });
  S.on(() => { if (document.body.classList.contains("sheet-open") && sheet.dataset.state === "preview" && !busy) fillPreview(); });

  refreshMine();
  S.init();
})();
