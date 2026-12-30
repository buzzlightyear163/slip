/* SLIP claim page: shows what is in the slip and moves it to the wallet the receiver picks.
   The key comes from the # part of the link. It stays in this browser and signs the move; nothing is sent to us. */
(() => {
  const $ = s => document.querySelector(s);
  const A = window.SlipApp, W = window.SlipWallet, CFG = A.CFG;
  const addr = decodeURIComponent(location.pathname.replace(/^\/+/, "").split("/")[0] || "");
  const secret = decodeURIComponent(location.hash.replace(/^#/, "")).trim();
  const card = SlipCard.mount($("#claim-card"), { flat: false });
  const h1 = $("#c-h1"), sub = $("#c-sub"), panel = $("#panel"), fine = $("#c-fine");
  const esc = SlipCard.esc, short = A.short;
  let C = null, net = null, slip = null, view = null, mine = null, busy = false, fresh = null;

  const group = i => i.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fmtNum = s => { const [i, f] = String(s).split("."); return f !== undefined ? group(i) + "." + f : group(i); };
  const fmtUsd = v => v == null || !isFinite(v) ? "" : v > 0 && v < .01 ? "<$0.01" : "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const head = (a, b) => { h1.innerHTML = a; sub.textContent = b || ""; };
  const say = (html) => { panel.innerHTML = html; };
  const explorer = sig => `${CFG.explorer}/tx/${sig}`;

  async function tokenMeta(mint) {
    try { const r = await fetch("/api/token?mint=" + encodeURIComponent(mint)); if (r.ok) return await r.json(); } catch (e) {}
    return { mint };
  }

  async function load() {
    busy = false; card.set({ state: "wait" }); head("Opening<br>your slip…", "");
    say("");
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr)) { card.set({ state: "claimed" }); head("This link<br>is damaged.", "It does not hold a slip. Ask the sender for the link again."); say(`<a class="cta ghost" href="/">Make your own slip</a>`); return; }
    mine = A.store.find(addr);
    try {
      [C, net] = await Promise.all([A.chain(), A.net()]);
      if (secret) { try { slip = C.openSlip(addr, secret); } catch (e) { slip = null; view = { bad: e.message }; } }
      const st = await C.readSlip(net, addr);
      const sol = !st.main && st.lamports >= C.MIN_SOL_SLIP;
      if (!st.main && !sol) { view = Object.assign(view || {}, { empty: true }); return showEmpty(); }
      const mint = st.main ? st.main.mint : C.NATIVE_MINT;
      const [info, meta] = await Promise.all([C.mintInfo(net, mint), tokenMeta(mint)]);
      const raw = st.main ? st.main.amount : st.lamports - C.TX_FEE;
      const ui = C.toUi(raw, info.decimals), price = meta.price != null ? meta.price : null;
      const symbol = (meta.symbol || (info.native ? "SOL" : mint.slice(0, 4).toUpperCase()));
      view = Object.assign(view || {}, { mint, ui, raw, decimals: info.decimals, symbol, name: meta.name || (info.native ? "Solana" : short(mint)), icon: meta.icon || null, usd: price != null ? "~" + fmtUsd(parseFloat(ui) * price) : "" });
      card.set({ state: "ok", num: fmtNum(ui), sym: view.symbol, name: view.name, usd: view.usd, icon: view.icon });
      showReady();
    } catch (e) {
      card.set({ state: "wait" });
      head("Can't reach<br>Solana.", "Nothing is lost. The coins stay in the slip.");
      say(`<button class="cta" id="retry" type="button">Try again</button>`); $("#retry").onclick = load;
    }
  }

  function showEmpty() {
    card.set({ state: "claimed" });
    head("Already<br>claimed.", "This slip is empty. Someone opened it, or it was never filled.");
    say(`<a class="cta" href="/">Make your own slip</a>`);
    fine.hidden = true;
  }

  function showReady() {
    fine.hidden = false;
    const amt = `${fmtNum(view.ui)} ${view.symbol}`;
    if (view.bad || !slip) {
      head("The key<br>is missing.", "This link is cut short: the part after the # is gone, so it can't be opened. Ask the sender for the full link.");
      say(`<a class="cta ghost" href="/">Make your own slip</a>`); return;
    }
    if (mine) head("This is<br>your slip.", `${amt} is still inside. Nobody has opened it. Open it into your own wallet to take it back.`);
    else head("You got<br>a bag.", `${amt} is waiting for you. Pick where it should land.`);
    drawChoices();
  }

  function drawChoices() {
    const av = W.available(), has = av.length > 0;
    const use = mine ? "Take it back" : "Open it";
    let h = "";
    if (W.address) h += `<button class="cta" id="go-w" type="button">${use} into ${esc(W.name)} ${esc(short(W.address))}</button><button class="cta ghost sm" id="other" type="button">Use a different wallet</button>`;
    else if (has) h += `<button class="cta" id="conn" type="button">Connect ${av.length === 1 ? esc(av[0].name) : "wallet"}</button>`;
    else h += `<button class="cta" id="newb" type="button">Make me a wallet</button>`;
    h += `<div class="or">${has || W.address ? "or" : "I already have a wallet"}</div>`;
    h += `<div class="addr"><input id="addr-in" type="text" placeholder="Paste a Solana address" autocomplete="off" spellcheck="false" aria-label="Your Solana address"><button class="btn pri" id="addr-go" type="button">${mine ? "Take it back" : "Open"}</button></div>`;
    h += `<p class="cta-note" id="perr" hidden></p>`;
    if (has || W.address) h += `<button class="how" id="newb2" type="button" style="margin-top:20px;color:var(--deep);font-size:16px;font-weight:600">I don't have a wallet. Make me one.</button>`;
    say(h);
    const on = (id, f) => { const e = $(id); if (e) e.onclick = f; };
    on("#conn", async () => { try { await W.connect(av.length === 1 ? av[0].name : null); drawChoices(); } catch (e) { perr(e.code === "cancel" ? "The connection was cancelled." : A.say(e)); } });
    on("#go-w", () => claim(W.address, null));
    on("#other", async () => { await W.disconnect(); drawChoices(); });
    on("#newb", showNewWallet); on("#newb2", showNewWallet);
    on("#addr-go", () => { const v = $("#addr-in").value.trim(); if (!C.isAddress(v)) return perr("That is not a Solana address. It is 32 to 44 letters and numbers."); if (v === addr) return perr("That is the slip's own address. Use your wallet's address."); claim(v, null); });
    const inp = $("#addr-in"); inp && inp.addEventListener("keydown", e => { if (e.key === "Enter") $("#addr-go").click(); });
  }
  const perr = m => { const e = $("#perr"); if (e) { e.textContent = m; e.hidden = !m; } };

  /* a new wallet, made right here. The key is shown once and must be saved before the coins move. */
  function showNewWallet() {
    fresh = C.newWallet();
    head("Your new<br>wallet.", "It is made in your browser and only you have its key. Save the key first. Then the coins move.");
    say(`<div class="keybox"><h4>Save your key</h4><p>This key is your wallet. Anyone with it can take your coins, and nobody can recover it for you.</p>
<div class="secret" id="sec">${esc(fresh.secret)}</div>
<div class="row"><button class="btn" id="k-copy" type="button">Copy key</button><button class="btn" id="k-dl" type="button">Download backup</button></div>
<label><input type="checkbox" id="k-ok"> <span>I saved my key somewhere safe. I know it can't be recovered.</span></label></div>
<button class="cta" id="k-go" type="button" disabled style="margin-top:18px">${mine ? "Take it back" : "Open"} into my new wallet</button>
<button class="how" id="k-back" type="button" style="margin-top:18px;color:var(--deep);font-size:16px;font-weight:600">Back</button><p class="cta-note" id="perr" hidden></p>`);
    $("#k-copy").onclick = () => A.copy(fresh.secret, "Key copied");
    $("#k-dl").onclick = () => {
      const t = `SLIP wallet backup\n\nAddress:\n${fresh.address}\n\nPrivate key (keep it secret, it opens the wallet):\n${fresh.secret}\n\nTo use it: open Phantom, Solflare or Backpack, choose Add wallet, then Import private key, and paste the key above.\nAnyone who has this key can take everything in the wallet. Nobody can recover it for you.\n`;
      const b = new Blob([t], { type: "text/plain" }), u = URL.createObjectURL(b), a = document.createElement("a");
      a.href = u; a.download = `slip-wallet-${fresh.address.slice(0, 4)}.txt`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    };
    $("#k-ok").onchange = e => { $("#k-go").disabled = !e.target.checked; };
    $("#k-go").onclick = () => claim(fresh.address, fresh.secret);
    $("#k-back").onclick = () => { fresh = null; showReady(); };
  }

  async function claim(dest, newKey) {
    if (busy) return; busy = true;
    head("Moving<br>your coins…", "Keep this page open. It takes a few seconds.");
    say(`<button class="cta busy" type="button"><span class="spin"></span>Working…</button>`);
    card.el.classList.add("is-wait");
    try {
      const r = await C.claimSlip(net, slip, dest, { onStep: s => { if (s.step === "sol") sub.textContent = "Almost done. Adding a little SOL for fees."; } });
      card.el.classList.remove("is-wait");
      card.set({ state: "claimed" });
      mine && A.store.patch(addr, { status: "claimed" });
      done(dest, newKey, r);
    } catch (e) {
      busy = false; card.el.classList.remove("is-wait");
      const m = A.say(e);
      head("That didn't<br>go through.", "Nothing is lost. The coins are still in the slip. You can try again.");
      say(`<p class="msg bad" style="margin:0 0 16px">${esc(m)}</p><button class="cta" id="again" type="button">Try again</button>`);
      $("#again").onclick = () => claim(dest, newKey);
    }
  }

  function done(dest, newKey, r) {
    busy = false; fine.hidden = true;
    const where = newKey ? "your new wallet" : short(dest);
    head("It's<br>yours.", `${fmtNum(view.ui)} ${view.symbol} is in ${where}.`);
    const links = r.signatures.map((s, i) => `<a href="${esc(explorer(s))}" target="_blank" rel="noopener">${r.signatures.length > 1 ? "Receipt " + (i + 1) + " on Solscan" : "See the receipt on Solscan"}</a>`).join("");
    let nxt = newKey
      ? `<div class="nxt"><b>Next: see it in a wallet app.</b><br>Open Phantom, Solflare or Backpack, choose Add wallet, then Import private key, and paste the key you saved. Your address is <b>${esc(short(dest))}</b>. A little SOL came along to cover your first fees.</div>`
      : `<div class="nxt">A little SOL for fees came along with it.</div>`;
    say(`<div class="res"><div class="tx">${links}</div>${nxt}</div><a class="cta ghost" href="/" style="margin-top:22px">Slip someone a bag</a>`);
    /* the key has done its job: remove it from the address bar so it is not left in history or on screen */
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
  }

  W.on(() => { if (view && view.ui && !busy && !fresh && slip) drawChoices(); });
  load();
})();
