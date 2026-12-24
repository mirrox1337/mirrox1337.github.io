"use strict";
document.documentElement.classList.add("js");
(function () {
  var head = document.querySelector("header"), btn = document.querySelector(".menu-btn"), nav = document.getElementById("meny");
  if (!head || !btn || !nav) return;
  function set(open) { head.classList.toggle("open", open); btn.setAttribute("aria-expanded", open); }
  btn.addEventListener("click", function () { set(!head.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
})();
(function () {
  var bar = document.querySelector(".progress"), head = document.querySelector("header");
  var links = [].slice.call(document.querySelectorAll("header nav a"));
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  function tick() {
    var d = document.documentElement, max = d.scrollHeight - innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? scrollY / max : 0) + ")";
    head.classList.toggle("scrolled", scrollY > 8);
    var cur = -1;
    secs.forEach(function (el, n) { if (el && el.getBoundingClientRect().top <= 120) cur = n; });
    if (max > 0 && scrollY >= max - 2) cur = secs.length - 1;
    links.forEach(function (a, n) { a.classList.toggle("active", n === cur); });
  }
  addEventListener("scroll", tick, { passive: true }); addEventListener("resize", tick); tick();
})();
(function () {
  var list = document.getElementById("tillagg-lista"), btn = document.getElementById("tillagg-knapp");
  if (!list || !btn || list.children.length <= 8) return;
  var small = window.matchMedia ? matchMedia("(max-width: 600px)") : { matches: false };
  function extra() { return list.children.length - (small.matches ? 4 : 8); }
  function set(open) {
    list.classList.toggle("collapsed", !open);
    btn.setAttribute("aria-expanded", open);
    btn.textContent = open ? "Visa färre" : "Visa fler (" + extra() + " till)";
  }
  btn.hidden = false; set(false);
  if (small.addEventListener) small.addEventListener("change", function () { set(btn.getAttribute("aria-expanded") === "true"); });
  btn.addEventListener("click", function () {
    var open = btn.getAttribute("aria-expanded") !== "true";
    set(open);
    if (!open) document.getElementById("tillagg").scrollIntoView();
  });
})();
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll("section h2, section .lead, .card, table, details").forEach(function (el) { el.classList.add("reveal"); io.observe(el); });
}

// Recensioner. Listan i recensioner.json skrivs bara av sidans ägare; ingenting
// som en besökare skickar in publiceras automatiskt. Varje post kontrolleras
// ändå här, och all text sätts med textContent så att den aldrig tolkas som HTML.
(function () {
  var box = document.getElementById("recensioner-lista");
  if (!box || !window.fetch) return;
  var MAX = 60;

  function text(v, max) {
    if (typeof v !== "string") return null;
    v = v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202f\u2066-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim();
    return v.length >= 1 && v.length <= max ? v : null;
  }
  function valid(r) {
    if (!r || typeof r !== "object" || Array.isArray(r)) return null;
    var namn = text(r.namn, 40), txt = text(r.text, 600);
    var bil = r.bil === undefined || r.bil === "" ? "" : text(r.bil, 60);
    var betyg = r.betyg;
    if (namn === null || txt === null || bil === null) return null;
    if (typeof betyg !== "number" || betyg !== Math.floor(betyg) || betyg < 1 || betyg > 5) return null;
    if (typeof r.datum !== "string" || !/^20\d\d-(0[1-9]|1[0-2])$/.test(r.datum)) return null;
    return { namn: namn, bil: bil, betyg: betyg, text: txt, datum: r.datum };
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }
  var MONTHS = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];

  function show(list) {
    box.textContent = "";
    if (!list.length) {
      box.appendChild(el("p", "empty", "Inga recensioner än. Har du varit kund hos oss får du gärna bli den första."));
      return;
    }
    list.forEach(function (r) {
      var card = el("article", "card review");
      var stars = el("div", "stars", "★★★★★".slice(0, r.betyg) + "☆☆☆☆☆".slice(0, 5 - r.betyg));
      stars.setAttribute("role", "img");
      stars.setAttribute("aria-label", "Betyg " + r.betyg + " av 5");
      card.appendChild(stars);
      card.appendChild(el("p", "review-text", r.text));
      var by = el("p", "review-by");
      by.appendChild(el("strong", "", r.namn));
      var parts = r.datum.split("-");
      by.appendChild(document.createTextNode((r.bil ? " · " + r.bil : "") + " · " + MONTHS[parseInt(parts[1], 10) - 1] + " " + parts[0]));
      card.appendChild(by);
      box.appendChild(card);
    });
  }

  fetch("recensioner.json", { cache: "no-cache", credentials: "omit" })
    .then(function (res) { if (!res.ok) throw new Error("status " + res.status); return res.json(); })
    .then(function (data) {
      if (!Array.isArray(data)) throw new Error("fel format");
      show(data.slice(0, MAX).map(valid).filter(Boolean));
    })
    .catch(function () {
      box.textContent = "";
      box.appendChild(el("p", "empty", "Recensionerna kunde inte läsas in just nu."));
    });
})();

// Förfrågan: bygger ett WhatsApp-meddelande av formuläret. Inget skickas
// härifrån; WhatsApp öppnas med texten ifylld och besökaren skickar själv.
(function () {
  var form = document.getElementById("forfragan");
  if (!form) return;
  var err = form.querySelector(".form-error");
  form.hidden = false;

  function clean(v, max) {
    return String(v || "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202f\u2066-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  }
  // "Boka Stag N" leder till formuläret med tjänsten förvald.
  // Utan JavaScript fungerar länkarna som vanliga WhatsApp-länkar.
  Array.prototype.forEach.call(document.querySelectorAll("a[data-tjanst]"), function (a) {
    a.addEventListener("click", function (e) {
      var want = a.getAttribute("data-tjanst"), sel = form.elements.tjanst, i;
      for (i = 0; i < sel.options.length; i++) {
        // Jämför bara siffran, så att det fungerar oavsett om nivån
        // skrivs "Stage 1" eller "Stag 1".
        if (/\d/.test(want) && sel.options[i].value.replace(/\D/g, "") === want.replace(/\D/g, "")) {
          e.preventDefault();
          sel.selectedIndex = i;
          document.getElementById("kontakt").scrollIntoView();
          form.classList.remove("flash");
          void form.offsetWidth;
          form.classList.add("flash");
          form.elements.marke.focus({ preventScroll: true });
          return;
        }
      }
    });
  });

  form.addEventListener("input", function (e) {
    if (e.target && e.target.classList) e.target.classList.remove("bad");
    err.hidden = true;
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = form.elements;
    var marke = clean(f.marke.value, 30), modell = clean(f.modell.value, 40), ar = clean(f.ar.value, 4);
    var motor = clean(f.motor.value, 40), tjanst = clean(f.tjanst.value, 20), text = clean(f.text.value, 500);
    var bad = [];
    if (!marke) bad.push(f.marke);
    if (!modell) bad.push(f.modell);
    if (!/^(19|20)\d\d$/.test(ar)) bad.push(f.ar);
    [f.marke, f.modell, f.ar].forEach(function (el) { el.classList.toggle("bad", bad.indexOf(el) !== -1); });
    if (bad.length) {
      err.textContent = "Fyll i märke, modell och årsmodell (fyra siffror).";
      err.hidden = false;
      bad[0].focus();
      return;
    }
    err.hidden = true;
    var lines = ["Hej! Jag vill ha en förfrågan.", "Bil: " + marke + " " + modell + " " + ar];
    if (motor) lines.push("Motor: " + motor);
    lines.push("Önskar: " + tjanst);
    if (text) lines.push("Meddelande: " + text);
    var url = "https://wa.me/46736863747?text=" + encodeURIComponent(lines.join("\n"));
    // En vanlig länk i stället för window.open: med "noopener" svarar
    // window.open alltid null, så det går inte att se om fliken öppnades.
    var link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
  });
})();

// Den flytande WhatsApp-knappen göms när kontaktdelen syns, så att den
// inte ligger över formuläret.
(function () {
  var fab = document.querySelector(".fab"), k = document.getElementById("kontakt");
  if (!fab || !k || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(function (es) {
    fab.classList.toggle("away", es[0].isIntersecting);
  }, { threshold: 0.15 }).observe(k);
})();
