/* ==========================================================================
   Vita Pure IV: Treatment Finder results page (results.html)
   [REVAMP:ADDED] Reads what the Treatment Finder saved in this browser and shows
   one row per concern, head to toe, each with the matching treatments. "Learn more"
   opens a side panel with the details, the process and Book now.
   Data and matching rules: js/tf-recommendations.js.
   ========================================================================== */
(function () {
  "use strict";

  var V = window.VP_RECOMMEND;
  var main = document.getElementById("main");
  var MAX_AGE_MS = 1000 * 60 * 60 * 24 * 90; // saved results are shown for 90 days

  /* Sample picks for previewing the page: results.html?demo */
  var DEMO = {
    first_name: "Alex", model: "Female",
    selections: [
      { region_id: "face_mid", region: "Midface", concerns: ["Dark Spots", "Rosacea or Redness"] },
      { region_id: "chest", region: "Chest", concerns: ["Sun Damage"] },
      { region_id: "wellness", region: "Overall Wellness", concerns: ["Fatigue or Low Energy"] },
      { region_id: "arms", region: "Arms", concerns: ["Excess Fat", "Sagging Skin"] }
    ]
  };

  var ICON = {
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m6-6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    print: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    length: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7v5l3 3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    downtime: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18h16M6 18v-5a6 6 0 0112 0v5M12 4v3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    sessions: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0114-5.3M20 12a8 8 0 01-14 5.3M18 3v4h-4M6 21v-4h4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>'
  };
  var PROCESS = [["length", "Treatment length"], ["downtime", "Downtime"], ["sessions", "Sessions"]];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function list(items) { // "A", "A and B", "A, B and C"
    return items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }

  function load() {
    if (/[?&]demo\b/.test(location.search)) return DEMO;
    try {
      var d = JSON.parse(localStorage.getItem(V.STORAGE_KEY) || "null");
      if (d && d.v === 1 && d.selections && d.selections.length && Date.now() - d.saved_at < MAX_AGE_MS) return d;
    } catch (err) { /* fall through to the empty state */ }
    return null;
  }

  /* ---------- Empty state ---------- */
  function renderEmpty() {
    main.innerHTML =
      '<section class="rs-empty container">' +
      '<h1 class="section-title">Your treatment plan <em class="accent">starts here</em></h1>' +
      "<p>We couldn’t find your Treatment Finder results in this browser. It takes about two minutes: pick the areas you’d like to improve, and we’ll match them to Vita Pure treatments.</p>" +
      '<div class="rs-actions"><a class="btn btn--gold btn--lg" href="index.html#treatment-finder">Start the Treatment Finder</a>' +
      '<a class="btn btn--outline btn--lg" href="tel:+18044101413">Call or text 804-410-1413</a></div></section>';
  }

  /* ---------- Results ---------- */
  function render(d) {
    var rows = V.recommend(d.selections);
    var areas = [];
    d.selections.forEach(function (s) { if (areas.indexOf(s.region) < 0) areas.push(s.region); });
    var name = (d.first_name || "").trim();

    var html =
      // Wide screens: intro on the left (40%, stays in view), concern rows on the right (60%)
      '<div class="rs-layout container">' +
      '<section class="rs-intro"><div class="rs-intro__inner">' +
      '<p class="rs-intro__kicker">Your personal treatment plan</p>' +
      '<h1 class="rs-intro__title">' + (name ? 'Made for <em class="accent">' + esc(name) + "</em>" : 'Made <em class="accent">for you</em>') + "</h1>" +
      '<p class="rs-intro__lead">Based on what you’d like to improve on your ' + list(areas.map(function (a) { return "<strong>" + esc(a) + "</strong>"; })) +
      ", these are the Vita Pure treatments that fit best, from head to toe.</p>" +
      '<p class="rs-intro__note">Your provider will confirm the right plan for you at your consultation.</p>' +
      '<div class="rs-actions">' +
      '<a class="btn btn--gold btn--lg" href="' + esc(V.BOOK_URL) + '">Book a consultation</a>' +
      '<button type="button" class="btn btn--outline btn--lg rs-print">' + ICON.print + "<span>Print a copy</span></button>" +
      '<a class="rs-restart" href="index.html#treatment-finder">Start over</a>' +
      "</div></div></section>" +
      '<div class="rs-rows">';

    rows.forEach(function (row, i) {
      var n = row.treatments.length;
      html +=
        '<section class="rs-row" aria-labelledby="rs-row-' + i + '">' +
        '<div class="rs-row__intro">' +
        '<h2 class="rs-row__title" id="rs-row-' + i + '">' + esc(row.concern) + "</h2>" +
        '<p class="rs-row__areas">On your ' + esc(list(row.areas)) + "</p>" +
        '<p class="rs-row__count">' + (n === 1 ? "1 treatment" : n + " treatments") + " we recommend</p>" +
        '<div class="rs-row__nav" hidden>' +
        '<button type="button" class="rs-arrow rs-arrow--prev" aria-label="Previous treatments for ' + esc(row.concern) + '">' + ICON.prev + "</button>" +
        '<button type="button" class="rs-arrow rs-arrow--next" aria-label="More treatments for ' + esc(row.concern) + '">' + ICON.next + "</button>" +
        "</div></div>" +
        '<ul class="rs-track" tabindex="-1">';
      row.treatments.forEach(function (id) {
        var t = V.TREATMENTS[id];
        html +=
          '<li class="rs-card">' +
          '<p class="rs-card__group rs-group--' + t.group.toLowerCase() + '">' + esc(t.group) + "</p>" +
          '<h3 class="rs-card__name">' + esc(t.name) + "</h3>" +
          '<p class="rs-card__text">' + esc(t.summary) + "</p>" +
          '<button type="button" class="rs-card__more" data-id="' + id + '" data-concern="' + esc(row.concern) + '">Learn more<span class="visually-hidden"> about ' + esc(t.name) + "</span></button>" +
          "</li>";
      });
      if (!n) html += '<li class="rs-card rs-card--none"><p class="rs-card__text">Our providers will talk you through the options at your consultation.</p></li>';
      html += "</ul></section>";
    });

    html += "</div></div>" + // closes .rs-rows and .rs-layout
      '<section class="rs-cta"><div class="container rs-cta__inner">' +
      '<h2 class="rs-cta__title">Ready to talk it <em class="accent">through?</em></h2>' +
      '<p>Meet face to face with a Vita Pure medical provider. They’ll review your picks, answer your questions and build a plan around your goals.</p>' +
      '<div class="rs-actions"><a class="btn btn--gold btn--lg" href="' + esc(V.BOOK_URL) + '">Book a consultation</a>' +
      '<a class="btn btn--outline-light btn--lg" href="tel:+18044101413">Call or text 804-410-1413</a></div>' +
      "</div></section>" +
      '<dialog class="rs-panel" aria-labelledby="rs-panel-title"></dialog>';

    main.innerHTML = html;
    document.title = (name ? "Made for " + name : "Your treatment plan") + " | Vita Pure IV";

    main.querySelector(".rs-print").addEventListener("click", function () { window.print(); });
    main.querySelectorAll(".rs-row").forEach(initSlider);
    main.addEventListener("click", function (e) {
      var b = e.target.closest(".rs-card__more");
      if (b) openPanel(b.dataset.id, b.dataset.concern, b);
    });
  }

  /* ---------- Slider: native horizontal scroll, with arrows when it overflows ---------- */
  function initSlider(row) {
    var track = row.querySelector(".rs-track");
    var nav = row.querySelector(".rs-row__nav");
    var prev = row.querySelector(".rs-arrow--prev");
    var next = row.querySelector(".rs-arrow--next");
    function update() {
      var max = track.scrollWidth - track.clientWidth;
      nav.hidden = max < 4;
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft > max - 4;
    }
    function step(dir) {
      var card = track.querySelector(".rs-card");
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      track.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    prev.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- Side panel ---------- */
  var lastTrigger = null;
  function openPanel(id, concern, trigger) {
    var t = V.TREATMENTS[id];
    var panel = main.querySelector(".rs-panel");
    var process = PROCESS.filter(function (p) { return t.process[p[0]]; }).map(function (p) {
      return '<div class="rs-process__item">' + ICON[p[0]] + "<dt>" + p[1] + "</dt><dd>" + esc(t.process[p[0]]) + "</dd></div>";
    }).join("");
    var also = t.treats.filter(function (c) { return c !== concern; });

    panel.innerHTML =
      '<div class="rs-panel__bar"><button type="button" class="rs-panel__close">' + ICON.back + "<span>Back to your plan</span></button></div>" +
      '<div class="rs-panel__body">' +
      '<p class="rs-card__group rs-group--' + t.group.toLowerCase() + '">' + esc(t.group) + "</p>" +
      '<h2 class="rs-panel__title" id="rs-panel-title">' + esc(t.name) + "</h2>" +
      '<p class="rs-panel__text">' + esc(t.summary) + "</p>" +
      '<p class="rs-panel__for">Recommended for your concern: <strong>' + esc(concern) + "</strong></p>" +
      (process ? '<h3 class="rs-panel__h">The process</h3><dl class="rs-process">' + process + "</dl>" : "") +
      (also.length ? '<h3 class="rs-panel__h">It also helps with</h3><ul class="rs-chips">' + also.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" : "") +
      '<div class="rs-actions rs-panel__actions">' +
      '<a class="btn btn--gold btn--lg" href="' + esc(V.BOOK_URL) + '">Book now</a>' +
      '<a class="btn btn--outline btn--lg" href="' + esc(t.url) + '" target="_blank" rel="noopener">Full details<span class="visually-hidden"> about ' + esc(t.name) + " (opens in a new tab)</span></a>" +
      "</div></div>";

    lastTrigger = trigger;
    panel.querySelector(".rs-panel__close").addEventListener("click", function () { panel.close(); });
    if (!panel.dataset.ready) {
      panel.dataset.ready = "1";
      panel.addEventListener("click", function (e) { if (e.target === panel) panel.close(); }); // click on the dimmed backdrop
      panel.addEventListener("close", function () {
        document.documentElement.classList.remove("rs-locked");
        if (lastTrigger) lastTrigger.focus();
      });
    }
    document.documentElement.classList.add("rs-locked");
    panel.showModal();
    panel.scrollTop = 0;
    panel.querySelector(".rs-panel__close").focus();
  }

  var data = V && load();
  if (data) render(data); else renderEmpty();
})();
