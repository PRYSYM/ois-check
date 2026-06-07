/* ois-check landing — zero-dependency vanilla.
   Reuses POOL_DISTINCT / ALIAS_DISTINCT (classic scripts, same arrays the
   @ois/check library ships — enforced by tests/pool-sync.test.js). */
(function () {
  "use strict";
  var SIZE = POOL_DISTINCT.length;
  var BITS_PER = Math.log2(SIZE);

  // ---- theme toggle (prefers-color-scheme by default, remembered on toggle) ----
  var root = document.documentElement;
  try {
    var saved = localStorage.getItem("ois-theme");
    if (saved) root.setAttribute("data-theme", saved);
  } catch (e) {}
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  function paintThemeBtn() {
    var btn = document.getElementById("theme");
    if (btn) btn.textContent = currentTheme() === "dark" ? "☀" : "☾";
  }
  var themeBtn = document.getElementById("theme");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("ois-theme", next); } catch (e) {}
      paintThemeBtn();
    });
    paintThemeBtn();
  }

  // ---- derivation (mirrors @ois/check: sha256 -> uint32 BE per position -> mod size) ----
  function u32(b, o) { return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0; }
  function hex(bytes, n) {
    var s = ""; for (var i = 0; i < n; i++) s += bytes[i].toString(16).padStart(2, "0"); return s;
  }
  async function derive(text, length) {
    var d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
    var idx = []; for (var i = 0; i < length; i++) idx.push(u32(d, i * 4) % SIZE);
    return { idx: idx, hex: hex(d, 12) };
  }
  // domain context normalization (matches inputs.js: trim, lowercase, strip scheme + path)
  function normDomain(s) {
    return s.trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/[/?#].*$/, "");
  }

  function renderSymbols(el, idx, animate) {
    var prev = el._prev || [];
    el.innerHTML = "";
    for (var i = 0; i < idx.length; i++) {
      var s = document.createElement("span");
      s.className = "sym";
      s.textContent = POOL_DISTINCT[idx[i]];
      if (animate && prev[i] !== idx[i]) {
        s.classList.add("flip");
        s.style.animationDelay = (i * 28) + "ms";
      }
      el.appendChild(s);
    }
    el._prev = idx.slice();
  }
  function aliasOf(idx) { return idx.map(function (i) { return ALIAS_DISTINCT[i]; }).join("-"); }

  // ---- hero live widget ----
  var heroIn = document.getElementById("hero-in");
  var heroSym = document.getElementById("hero-sym");
  var heroAlias = document.getElementById("hero-alias");
  var heroHash = document.getElementById("hero-hash");
  var heroBits = document.getElementById("hero-bits");
  var HERO_LEN = 6;
  if (heroBits) heroBits.innerHTML = "<b>" + Math.round(HERO_LEN * BITS_PER) + "</b> bits";

  var token = 0;
  async function heroUpdate() {
    var val = heroIn.value;
    if (!val) {
      heroSym.innerHTML = '<span style="font:400 22px var(--sans);color:var(--faint)">type anything…</span>';
      heroSym._prev = []; heroAlias.textContent = ""; heroHash.innerHTML = ""; return;
    }
    var my = ++token;
    var r = await derive(val, HERO_LEN);
    if (my !== token) return;
    renderSymbols(heroSym, r.idx, true);
    heroAlias.textContent = aliasOf(r.idx);
    heroHash.innerHTML = "<b>sha-256</b> " + r.hex + "…";
  }
  if (heroIn) {
    heroIn.addEventListener("input", heroUpdate);
    heroIn.value = "https://your-bank.example/login";
    heroUpdate();
  }

  // ---- per-card mini derives ----
  async function fillChip(id, text, length) {
    var el = document.getElementById(id);
    if (!el) return;
    var r = await derive(text, length || 6);
    renderSymbols(el, r.idx, false);
  }

  // bank card: real vs lookalike domain, side by side
  (async function bankCard() {
    var real = document.getElementById("bank-real");
    var fake = document.getElementById("bank-fake");
    if (real) renderSymbols(real, (await derive(normDomain("paypal.com"), 6)).idx, false);
    if (fake) renderSymbols(fake, (await derive(normDomain("paypa1.com"), 6)).idx, false);
  })();

  fillChip("chip-download", "openra-release-2.0.tar.gz", 6);
  fillChip("chip-call", "session:alice↔bob:2026-06-07", 6);

  // ---- reveal on scroll ----
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    [].forEach.call(document.querySelectorAll(".reveal"), function (el) { io.observe(el); });
  } else {
    [].forEach.call(document.querySelectorAll(".reveal"), function (el) { el.classList.add("in"); });
  }
})();
