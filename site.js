"use strict";

// Sidan fungerar utan det här skriptet: menyknappen leder då till menyn i
// sidfoten, alla tilläggstjänster syns och "Boka" öppnar WhatsApp direkt.

/* ---------- Meny ---------- */
(function () {
  var head = document.querySelector("header"), btn = document.querySelector(".menu-btn");
  if (!head || !btn) return;
  btn.setAttribute("role", "button");
  btn.setAttribute("aria-controls", "meny");
  function isOpen() { return head.classList.contains("open"); }
  function set(open) { head.classList.toggle("open", open); btn.setAttribute("aria-expanded", open); }
  set(false);

  btn.addEventListener("click", function (e) { e.preventDefault(); set(!isOpen()); });
  btn.addEventListener("keydown", function (e) {
    if (e.key !== " ") return;
    e.preventDefault();
    if (!e.repeat) set(!isOpen());
  });
  // Ett tryck på en länk, eller var som helst utanför menyn, stänger den. Det
  // sker vid själva klicket och före sidans övriga klick, så att inget hinner
  // flytta sig mellan att man trycker ner och släpper.
  document.addEventListener("click", function (e) {
    if (isOpen() && !btn.contains(e.target) && (e.target.closest("a") || !head.contains(e.target))) set(false);
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) { set(false); btn.focus(); }
  });
  // Likaså när man går vidare ut ur menyn med Tab
  document.addEventListener("focusin", function (e) {
    if (isOpen() && !head.contains(e.target) && e.target.matches(":focus-visible")) set(false);
  });
})();

/* ---------- Läslinjen och markerad del i menyn ---------- */
(function () {
  var bar = document.querySelector(".progress"), head = document.querySelector("header");
  if (!bar || !head) return;
  var links = [].slice.call(document.querySelectorAll("#meny a"));
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  // Var man är: vilken del, och hur långt in i den
  var width = innerWidth, now = null, part = 0;
  function tick() {
    var max = document.documentElement.scrollHeight - innerHeight, cur = -1;
    // Hur stor del som är läst, 0 till 1. Safari låter sidan studsa förbi kanterna.
    var read = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    bar.style.transform = "scaleX(" + (1 - read) + ")";
    head.classList.toggle("scrolled", scrollY > 8);
    secs.forEach(function (el, n) { if (el && el.getBoundingClientRect().top <= 120) cur = n; });
    if (max > 0 && scrollY >= max - 2) cur = secs.length - 1;
    links.forEach(function (a, n) {
      a.classList.toggle("active", n === cur);
      if (n === cur) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
    });
    if (innerWidth !== width) return;
    now = secs[cur];
    if (now) part = (120 - now.getBoundingClientRect().top) / now.offsetHeight;
  }
  addEventListener("scroll", tick, { passive: true });
  // När telefonen vrids eller fönstret ändrar bredd får delarna nya höjder. Då rullar
  // sidan tillbaka till samma ställe, i stället för att visa något helt annat.
  addEventListener("resize", function () {
    if (innerWidth !== width) {
      width = innerWidth;
      if (now) scrollBy({ top: now.getBoundingClientRect().top + part * now.offsetHeight - 120, behavior: "instant" });
    }
    tick();
  });
  // Sidan kan bli längre eller kortare utan att man rullar, till exempel av "Visa fler"
  if (window.ResizeObserver) new ResizeObserver(tick).observe(document.body);
  tick();
})();

// Mjuk rullning slås på först när besökaren rör vid sidan. Annars siktar en
// direktlänk som /#kontakt på en plats som hinner flytta sig under laddningen.
["pointerdown", "keydown"].forEach(function (t) {
  addEventListener(t, function () { document.documentElement.classList.add("smooth"); }, { once: true, capture: true, passive: true });
});

/* ---------- Tilläggstjänster: "Visa fler" ---------- */
(function () {
  var list = document.getElementById("tillagg-lista"), btn = document.getElementById("tillagg-knapp");
  if (!list || !btn) return;
  // Hur många kort som syns från början bestäms av .collapsed i style.css
  function hidden() {
    return [].filter.call(list.children, function (c) { return getComputedStyle(c).display === "none"; });
  }
  function label() {
    var open = btn.getAttribute("aria-expanded") === "true";
    btn.textContent = open ? "Visa färre" : "Visa fler (" + hidden().length + " till)";
  }
  list.classList.add("collapsed");
  if (!hidden().length) return;
  btn.hidden = false;
  label();
  addEventListener("resize", label);
  btn.addEventListener("click", function (e) {
    var open = btn.getAttribute("aria-expanded") !== "true", first = hidden()[0];
    var top = btn.getBoundingClientRect().top;
    list.classList.toggle("collapsed", !open);
    btn.setAttribute("aria-expanded", open);
    label();
    // Vid "Visa fler" fortsätter man vid det första nya kortet. Vid "Visa
    // färre" ligger knappen kvar på samma ställe på skärmen. Ringen runt kortet
    // visas bara när man använder tangentbord (e.detail är 0), även i Safari.
    if (open && first) { first.tabIndex = -1; first.focus({ focusVisible: !e.detail }); }
    if (!open) scrollBy({ top: btn.getBoundingClientRect().top - top, behavior: "instant" });
  });
})();

/* ---------- Delar som tonas in ---------- */
(function () {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll("section h2, section .lead, .card, table, details").forEach(function (el) {
    el.classList.add("reveal");
    io.observe(el);
  });
})();

/* ---------- Recensioner ---------- */
// Listan i recensioner.json skrivs bara av sidans ägare; ingenting som en
// besökare skickar in publiceras automatiskt. Varje recension kontrolleras ändå
// här, och all text sätts med textContent så att den aldrig tolkas som HTML.
// Formatet beskrivs i README.md.
(function () {
  var box = document.getElementById("recensioner-lista");
  if (!box || !window.fetch) return;
  var MAX = 60;
  var MONTHS = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];

  function text(v, max) {
    if (typeof v !== "string") return null;
    v = v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202f\u2066-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim();
    return v.length >= 1 && v.length <= max ? v : null;
  }
  function given(v) { return v !== undefined && v !== null && v !== ""; }

  // Filen skrivs för hand, och ett enda skrivfel gör annars att ingen recension
  // syns. Går den inte att läsa provar vi att laga de vanligaste felen: komma för
  // mycket eller för lite, radbrytning i en text och böjda citattecken.
  function read(raw) {
    var fixed = raw.replace(/[\r\n\t]+/g, " ").replace(/\}\s*\{/g, "},{").replace(/,\s*([\]}])/g, "$1");
    var tries = [raw, fixed, fixed.replace(/[\u201c\u201d\u201e\u2033]/g, '"')];
    for (var i = 0; i < tries.length; i++) {
      try {
        var data = JSON.parse(tries[i]);
        if (i) console.warn("recensioner.json: filen har ett skrivfel (komma, citattecken eller radbrytning). Sidan klarar det, men rätta gärna.");
        return data;
      } catch (e) { /* prova nästa */ }
    }
    throw new Error("skrivfel i filen, oftast ett citattecken inne i en text eller en parentes som saknas");
  }

  // Ger den kontrollerade recensionen, eller en text om vad som är fel med den
  function check(r) {
    if (!r || typeof r !== "object" || Array.isArray(r)) return "den ska stå inom { och }";
    var namn = text(r.namn, 40), txt = text(r.text, 1200), bil = "", datum = "", m;
    if (namn === null) return "namn saknas eller är längre än 40 tecken";
    if (txt === null) return "text saknas eller är längre än 1200 tecken";
    if (given(r.bil)) {
      bil = text(r.bil, 60);
      if (bil === null) return "bil är längre än 60 tecken";
    }
    if (["number", "string"].indexOf(typeof r.betyg) < 0 || !/^[1-5]$/.test(String(r.betyg).trim())) return "betyg ska vara 1, 2, 3, 4 eller 5";
    if (given(r.datum)) {
      m = typeof r.datum === "string" && /^(20\d\d)-(0?[1-9]|1[0-2])(?:-(\d\d?))?$/.exec(r.datum.trim());
      if (!m) return "datum ska skrivas som 2026-05";
      datum = m[1] + "-" + ("0" + m[2]).slice(-2) + (m[3] ? "-" + ("0" + m[3]).slice(-2) : "");
    }
    return { namn: namn, bil: bil, betyg: Number(r.betyg), text: txt, datum: datum };
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }
  function message(txt) {
    box.textContent = "";
    box.appendChild(el("p", "empty", txt));
  }
  function show(list) {
    if (!list.length) return message("Inga recensioner än. Har du varit kund hos oss får du gärna bli den första.");
    box.textContent = "";
    list.forEach(function (r) {
      var card = el("article", "card review");
      var stars = el("div", "stars", "★★★★★".slice(0, r.betyg) + "☆☆☆☆☆".slice(0, 5 - r.betyg));
      stars.setAttribute("role", "img");
      stars.setAttribute("aria-label", "Betyg " + r.betyg + " av 5");
      card.appendChild(stars);
      card.appendChild(el("p", "review-text", r.text));
      var by = el("p", "review-by");
      by.appendChild(el("strong", "", r.namn));
      if (r.bil) by.appendChild(document.createTextNode(" · " + r.bil));
      if (r.datum) by.appendChild(document.createTextNode(" · " + MONTHS[Number(r.datum.slice(5, 7)) - 1] + " " + r.datum.slice(0, 4)));
      card.appendChild(by);
      box.appendChild(card);
    });
  }

  // Den som har valt en del längre ner ska hamna rätt även när recensionerna
  // skjuter ner den, så länge besökaren inte själv har börjat rulla. Vid
  // omladdning och Bakåt minns webbläsaren platsen, och då låter vi den vara.
  var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  var aim = !nav || nav.type === "navigate";
  addEventListener("hashchange", function () { aim = true; });
  ["wheel", "touchmove", "keydown"].forEach(function (t) { addEventListener(t, function () { aim = false; }, { passive: true }); });
  function settle() {
    var target = aim && location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (!target || !(box.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
    target.scrollIntoView({ behavior: "instant" });
    // En gång till i nästa bildruta, om en mjuk rullning redan var på väg
    requestAnimationFrame(function () { if (aim) target.scrollIntoView({ behavior: "instant" }); });
  }

  fetch("recensioner.json", { cache: "no-cache", credentials: "omit" })
    .then(function (res) { if (!res.ok) throw new Error("status " + res.status); return res.text(); })
    .then(function (raw) {
      var data = read(raw);
      if (!Array.isArray(data)) throw new Error("filen ska börja med [ och sluta med ]");
      var ok = [];
      data.forEach(function (r, i) {
        var v = check(r);
        if (typeof v === "string") console.warn("recensioner.json: recension nummer " + (i + 1) + " visas inte, " + v + ".");
        else ok.push(v);
      });
      if (data.length && !ok.length) throw new Error("ingen recension gick att visa");
      // Nyast först. Samma månad: i filens ordning.
      ok.sort(function (a, b) { return a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0; });
      show(ok.slice(0, MAX));
    })
    .catch(function (e) {
      console.warn("recensioner.json kunde inte visas: " + e.message);
      message("Recensionerna kunde inte läsas in just nu.");
    })
    .then(settle);
})();

/* ---------- Förfrågan ---------- */
// Bygger ett WhatsApp-meddelande av formuläret. WhatsApp öppnas med texten
// ifylld, och vi får den först när besökaren trycker på skicka där.
(function () {
  var form = document.getElementById("forfragan");
  if (!form) return;
  var f = form.elements, err = document.getElementById("form-fel"), label = document.getElementById("form-fraga");
  var car = [f.marke, f.modell, f.ar];
  var NAMES = { marke: "märke", modell: "modell", ar: "årsmodell med fyra siffror" };
  // Val där vi måste få veta mer för att kunna svara: rubrik på fältet och ord i felmeddelandet
  var ASK = {
    "Tilläggstjänst": ["Vilken tilläggstjänst?", "vilken tilläggstjänst du vill ha"],
    "Annat": ["Vad gäller det?", "vad det gäller"]
  };

  function clean(v, max) {
    return String(v || "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202f\u2066-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  }
  function cleanLines(v, max) {
    return String(v || "").split(/\r\n?|\n/).map(function (r) { return clean(r, max); }).filter(Boolean).join("\n").slice(0, max);
  }
  function mark(el, bad) {
    el.classList.toggle("bad", bad);
    if (bad) { el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", err.id); }
    else { el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby"); }
    if (!form.querySelector(".bad")) err.hidden = true;
  }
  // En vanlig fråga ("Annat") behöver inte handla om en viss bil
  function needsCar() { return f.tjanst.value !== "Annat"; }
  function update() {
    var ask = ASK[f.tjanst.value];
    label.textContent = ask ? ask[0] : "Meddelande (valfritt)";
    f.text.required = !!ask;
    car.forEach(function (el) { el.required = needsCar(); });
    car.concat(f.text).forEach(function (el) { mark(el, false); });
  }
  update();
  form.hidden = false;
  f.tjanst.addEventListener("change", update);
  form.addEventListener("input", function (e) { if (e.target !== f.tjanst) mark(e.target, false); });

  // Länkar med data-tjanst leder till formuläret med rätt tjänst vald. Nivåerna
  // jämförs på siffran, så att det fungerar oavsett om de skrivs "Stag" eller "Stage".
  function key(s) { return s.replace(/\D/g, "") || s; }
  document.querySelectorAll("a[data-tjanst]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var want = key(a.getAttribute("data-tjanst"));
      var i = [].findIndex.call(f.tjanst.options, function (o) { return key(o.value) === want; });
      if (i < 0) return;
      e.preventDefault();
      f.tjanst.selectedIndex = i;
      update();
      // En egen plats i historiken gör att Bakåt leder tillbaka till där man var
      location.hash = "forfragan";
      form.scrollIntoView({ block: form.offsetHeight + 100 < innerHeight ? "center" : "start" });
      form.classList.remove("flash");
      void form.offsetWidth;
      form.classList.add("flash");
      (needsCar() ? f.marke : f.text).focus({ preventScroll: true });
    });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ask = ASK[f.tjanst.value], bad = [];
    var marke = clean(f.marke.value, 30), modell = clean(f.modell.value, 40), ar = clean(f.ar.value, 4);
    var motor = clean(f.motor.value, 40), text = cleanLines(f.text.value, 500);
    if (needsCar()) {
      if (!marke) bad.push(f.marke);
      if (!modell) bad.push(f.modell);
      if (!/^(19|20)\d\d$/.test(ar)) bad.push(f.ar);
    }
    if (ask && !text) bad.push(f.text);
    car.concat(f.text).forEach(function (el) { mark(el, bad.indexOf(el) !== -1); });
    if (bad.length) {
      var words = bad.map(function (el) { return NAMES[el.name] || ask[1]; }), last = words.pop();
      // Meddelandet läggs precis ovanför det första fältet som är fel
      var row = bad[0].closest("#forfragan > *");
      form.insertBefore(err, row);
      err.textContent = "Fyll i " + (words.length ? words.join(", ") + " och " : "") + last + ".";
      err.hidden = false;
      bad[0].focus({ preventScroll: true });
      if (err.getBoundingClientRect().top < 76 || row.getBoundingClientRect().bottom > innerHeight) err.scrollIntoView();
      return;
    }
    var bil = [marke, modell, ar].filter(Boolean).join(" ");
    var lines = [needsCar() ? "Hej! Jag har en förfrågan." : "Hej! Jag har en fråga."];
    if (bil) lines.push("Bil: " + bil);
    if (motor) lines.push("Motor: " + motor);
    if (needsCar()) lines.push("Önskar: " + clean(f.tjanst.value, 20));
    if (text) lines.push((needsCar() ? "Meddelande: " : "Fråga: ") + text);
    // En vanlig länk i stället för window.open: med "noopener" svarar
    // window.open alltid null, så det går inte att se om fliken öppnades.
    var link = document.createElement("a");
    link.href = "https://wa.me/46736863747?text=" + encodeURIComponent(lines.join("\n"));
    link.target = "_blank";
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
  });
})();

/* ---------- Flytande WhatsApp-knapp ---------- */
// Göms när kontaktdelen syns, så att den inte ligger över formuläret.
(function () {
  var fab = document.querySelector(".fab"), k = document.getElementById("kontakt");
  if (!fab || !k || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(function (es) {
    fab.classList.toggle("away", es[0].isIntersecting);
  }, { threshold: 0.15 }).observe(k);
})();
