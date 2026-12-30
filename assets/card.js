/* SLIP card: the slip as a component. Used in the hero, in the preview sheet and on the claim page. */
window.SlipCard = (() => {
  const A = window.SlipArt;
  let uid = 0;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ini = s => esc(String(s || "?").replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "?");
  const TICK = `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

  function mount(host, opts = {}) {
    const id = "k" + (++uid) + "-";
    host.innerHTML = `<div class="stage3d${opts.flat ? " flat" : ""}"><div class="cwrap"><div class="card" role="img" aria-label="Your slip">
<svg class="art guil" viewBox="0 0 1000 680" preserveAspectRatio="none" fill="none" stroke="#fff" stroke-width=".95" aria-hidden="true">${A.guilInner()}</svg>
<svg class="art" viewBox="0 0 1000 680" preserveAspectRatio="none" aria-hidden="true">${A.slabsInner(id)}</svg>
<i class="rim"></i>
<div class="cin">
<div class="c-top"><div class="c-brand"><svg viewBox="0 0 60 48" aria-hidden="true">${A.markInner()}</svg>slip</div><svg class="c-link" viewBox="0 0 24 24" aria-hidden="true">${A.linkInner()}</svg></div>
<div class="c-numbox"><span class="c-num"></span></div>
<div class="c-rule"></div>
<div class="c-bot"><div class="c-coin"><span class="ic"></span><span><b></b><small></small></span></div><svg class="c-slash" viewBox="0 0 62 24" aria-hidden="true">${A.slashInner()}</svg></div>
</div></div></div></div>`;
    const st = host.querySelector(".stage3d"), cw = host.querySelector(".cwrap"), card = host.querySelector(".card"),
      box = host.querySelector(".c-numbox"), num = host.querySelector(".c-num"), ic = host.querySelector(".ic"),
      nm = host.querySelector(".c-coin b"), sm = host.querySelector(".c-coin small");
    let last = null;
    const fit = () => {
      const max = cw.clientWidth * .128, avail = box.clientWidth; if (!avail) return;
      num.style.fontSize = max + "px"; const w = num.scrollWidth;
      if (w > avail) num.style.fontSize = Math.max(18, Math.floor(max * avail / w * .985)) + "px";
    };
    function set(v) {
      last = v; const state = v.state || "ok";
      card.classList.toggle("is-wait", state === "wait");
      if (state === "claimed") {
        num.textContent = "Claimed";
        ic.innerHTML = `<span class="ico tick">${TICK}</span>`; nm.textContent = "Nothing left"; sm.textContent = "This slip is empty";
      } else {
        num.innerHTML = state === "wait" ? "&nbsp;" : `${esc(v.num)} ${esc(v.sym)}`;
        const img = v.icon ? `<img src="${esc(v.icon)}" alt="" referrerpolicy="no-referrer">` : "";
        ic.innerHTML = state === "wait" ? `<span class="ico"><i>&nbsp;</i></span>` : `<span class="ico"><i>${ini(v.sym)}</i>${img}</span>`;
        nm.textContent = state === "wait" ? "" : (v.name || v.sym || ""); sm.textContent = state === "wait" ? "" : (v.usd || "");
      }
      fit();
    }
    new ResizeObserver(fit).observe(cw);
    if (document.fonts) document.fonts.ready.then(fit);
    if (!opts.flat && matchMedia("(hover:hover)").matches && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
      st.addEventListener("pointermove", e => {
        const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.classList.add("live");
        st.style.setProperty("--ry", ((x - .5) * 14).toFixed(2) + "deg"); st.style.setProperty("--rx", ((.5 - y) * 10).toFixed(2) + "deg");
        st.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); st.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
      st.addEventListener("pointerleave", () => { card.classList.remove("live"); ["--rx", "--ry"].forEach(k => st.style.setProperty(k, "0deg")); st.style.setProperty("--mx", "40%"); st.style.setProperty("--my", "18%"); });
    }
    return { set, fit, el: card, get last() { return last; } };
  }
  return { mount, esc };
})();
