/* Client review questionnaire (wellnessrva.com/client-revision).
   One question at a time: "Looks good" or "Request a change" (edit the prefilled text).
   Answers autosave to this browser (localStorage). "Send my answers" posts them to
   ../api/revision.php, which stores them on the server. Questions come from data.js. */
(function () {
  "use strict";

  var DATA = window.REVISION_DATA;
  var STORE = "vp-client-revision-v1";
  var ENDPOINT = "../api/revision.php";
  var main = document.getElementById("cr-main");
  var navList = document.getElementById("cr-sections");
  var bar = document.getElementById("cr-progress");
  var savedEl = document.getElementById("cr-saved");
  if (!DATA || !main) return;

  /* ---------- steps ---------- */
  var steps = [{ type: "welcome" }];
  var items = [];
  DATA.sections.forEach(function (s) {
    s.items.forEach(function (it) {
      it.section = s;
      items.push(it);
      steps.push({ type: "item", item: it });
    });
  });
  steps.push({ type: "summary" });
  steps.push({ type: "done" });
  var SUMMARY = steps.length - 2, DONE = steps.length - 1;

  /* ---------- state ---------- */
  var state = { name: "", email: "", pos: 0, answers: {}, submittedAt: "" };
  try {
    var saved = JSON.parse(localStorage.getItem(STORE) || "null");
    if (saved && typeof saved === "object") {
      state.name = saved.name || "";
      state.email = saved.email || "";
      state.answers = saved.answers || {};
      state.pos = Math.min(Math.max(+saved.pos || 0, 0), SUMMARY);
      state.submittedAt = saved.submittedAt || "";
    }
  } catch (e) { /* private mode: answers live only in this tab */ }

  var openForm = false; // is the "request a change" form open on the current item
  var startedAt = Date.now();

  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify(state));
      savedEl.textContent = "Saved on this device";
    } catch (e) {
      savedEl.textContent = "Couldn't save on this device. Finish in one sitting, or send your answers so far.";
    }
  }

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function answer(id) { return state.answers[id] || null; }
  function isAnswered(id) { var a = answer(id); return !!(a && (a.status === "approved" || a.status === "changed")); }
  function sectionCounts(s) {
    var done = 0;
    s.items.forEach(function (it) { if (isAnswered(it.id)) done++; });
    return { done: done, total: s.items.length };
  }
  function totalDone() { return items.filter(function (it) { return isAnswered(it.id); }).length; }
  function stepOf(itemId) {
    for (var i = 0; i < steps.length; i++) if (steps[i].item && steps[i].item.id === itemId) return i;
    return 1;
  }
  function itemNumber(it) { return items.indexOf(it) + 1; }
  function hasNoteField(it) { return it.fields.some(function (f) { return f.key === "note"; }); }

  /* the edits for one item: fields that differ from the current text, plus the note */
  function changesFor(it) {
    var a = answer(it.id);
    if (!a || a.status !== "changed") return [];
    var out = [];
    it.fields.forEach(function (f) {
      var v = (a.values && a.values[f.key] != null) ? a.values[f.key] : f.value;
      if (String(v).trim() !== String(f.value).trim()) out.push({ key: f.key, label: f.label, from: f.value, to: v });
    });
    if (a.note && a.note.trim()) out.push({ key: "_note", label: "Note", from: "", to: a.note });
    return out;
  }

  /* ---------- render ---------- */
  function go(pos, opts) {
    state.pos = Math.min(Math.max(pos, 0), steps.length - 1);
    openForm = !!(opts && opts.openForm);
    if (state.pos !== DONE) save();
    render();
    window.scrollTo(0, 0);
    var h = main.querySelector("h1, h2");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  }

  function render() {
    var step = steps[state.pos];
    bar.style.width = Math.round((totalDone() / items.length) * 100) + "%";
    renderNav();
    if (step.type === "welcome") main.innerHTML = welcomeHtml();
    else if (step.type === "item") main.innerHTML = itemHtml(step.item);
    else if (step.type === "summary") main.innerHTML = summaryHtml();
    else main.innerHTML = doneHtml();
  }

  function renderNav() {
    var current = steps[state.pos];
    navList.innerHTML = DATA.sections.map(function (s) {
      var c = sectionCounts(s);
      var here = current.item && current.item.section === s;
      return '<li><button type="button" data-section="' + esc(s.id) + '"' + (here ? ' aria-current="true"' : "") + ">" +
        "<span>" + esc(s.title) + "</span>" +
        '<span class="cr-count' + (c.done === c.total ? " is-done" : "") + '">' + c.done + " of " + c.total + "</span></button></li>";
    }).join("") +
      '<li><button type="button" data-summary="1"' + (current.type === "summary" ? ' aria-current="true"' : "") +
      "><span>Review and send</span></button></li>";
  }

  function welcomeHtml() {
    var started = totalDone() > 0;
    return '<p class="cr-meta"><span>Vita Pure IV website</span></p>' +
      "<h1>Please review your new website</h1>" +
      '<div class="cr-body">' +
      "<p>This goes through everything on the new Treatment Finder that needs your OK, one question at a time: how consultations are booked, which treatments match each concern, the treatment details and the emails patients receive.</p>" +
      "<p>For each one, choose <strong>Looks good</strong>, or <strong>Request a change</strong> and edit the text right there. You can skip anything and come back to it. Your answers save on this device as you go, so you can stop and continue later.</p>" +
      '<p class="cr-soft">' + items.length + " questions in " + DATA.sections.length + " sections. At the end you’ll see everything on one page before you send it.</p>" +
      "</div>" +
      '<form class="cr-form" id="cr-welcome" novalidate>' +
      '<div class="cr-field"><label for="cr-name">Your name</label><input id="cr-name" name="name" autocomplete="name" required value="' + esc(state.name) + '" /></div>' +
      '<div class="cr-field"><label for="cr-email">Your email (optional, in case we have a question)</label><input id="cr-email" name="email" type="email" autocomplete="email" value="' + esc(state.email) + '" /></div>' +
      '<p class="cr-msg is-error" id="cr-welcome-err" hidden>Please enter your name so we know who sent the answers.</p>' +
      '<div class="cr-actions"><button class="btn btn--gold" type="submit">' + (started ? "Continue where I left off" : "Start the review") + "</button>" +
      (started ? '<button class="btn" type="button" data-go="' + SUMMARY + '">See all my answers</button>' : "") +
      "</div></form>";
  }

  function fieldHtml(it, f, a) {
    var id = "f-" + it.id + "-" + f.key;
    var v = (a && a.values && a.values[f.key] != null) ? a.values[f.key] : f.value;
    var control;
    if (f.type.indexOf("select:") === 0) {
      var opts = f.type.slice(7).split("|");
      control = '<select id="' + id + '" data-key="' + esc(f.key) + '">' + opts.map(function (o) {
        return "<option" + (o === v ? " selected" : "") + ">" + esc(o) + "</option>";
      }).join("") + "</select>";
    } else if (f.type === "textarea" || f.type === "textarea-lg") {
      control = '<textarea id="' + id + '" data-key="' + esc(f.key) + '"' + (f.type === "textarea-lg" ? ' class="is-lg"' : "") + ">" + esc(v) + "</textarea>";
    } else {
      control = '<input id="' + id + '" data-key="' + esc(f.key) + '" type="' + (f.type === "email" ? "email" : "text") + '" value="' + esc(v) + '" />';
    }
    return '<div class="cr-field"><label for="' + id + '">' + esc(f.label) + "</label>" + control + "</div>";
  }

  function itemHtml(it) {
    var a = answer(it.id);
    var n = itemNumber(it);
    var s = it.section;
    var firstInSection = s.items[0] === it;
    var html = '<p class="cr-meta"><strong>' + esc(s.title) + "</strong><span>Question " + n + " of " + items.length + "</span></p>";
    if (firstInSection && s.intro) html += '<p class="cr-soft" style="margin:.5rem 0 0">' + esc(s.intro) + "</p>";
    html += '<h2 class="cr-q">' + esc(it.title) + "</h2>";
    html += '<div class="cr-body">' + it.body + "</div>";

    if (a && a.status === "approved") html += '<p class="cr-status is-approved">You said this looks good.</p>';
    if (a && a.status === "changed") html += '<p class="cr-status is-changed">You asked for a change. Your edits are below.</p>';

    if (openForm || (a && a.status === "changed")) {
      html += '<form class="cr-form" id="cr-change" novalidate><h3>Your changes</h3>' +
        '<p class="cr-soft" style="margin:0">Edit anything below. We’ve filled in what’s on the site now.</p>' +
        it.fields.map(function (f) { return fieldHtml(it, f, a); }).join("");
      if (!hasNoteField(it)) {
        html += '<div class="cr-field"><label for="f-' + it.id + '-_note">Anything else we should know? (optional)</label>' +
          '<textarea id="f-' + it.id + '-_note" data-key="_note">' + esc(a && a.note) + "</textarea></div>";
      }
      html += '<p class="cr-msg is-error" id="cr-change-err" hidden>Nothing has changed yet. Edit the text above or write a note, or choose “Looks good”.</p>' +
        '<div class="cr-actions"><button class="btn btn--gold" type="submit">Save my change and continue</button>' +
        '<button class="btn" type="button" data-act="approve">It looks good after all</button>' +
        (a && a.status === "changed" ? '<button class="btn btn--link" type="button" data-act="reset">Undo my changes</button>' : "") +
        "</div></form>";
    } else {
      html += '<div class="cr-actions"><button class="btn btn--gold" type="button" data-act="approve">Looks good</button>' +
        '<button class="btn" type="button" data-act="change">Request a change</button></div>';
    }

    var rest = s.items.filter(function (x) { return !isAnswered(x.id); }).length;
    html += '<div class="cr-foot"><div>' +
      '<button class="btn btn--link" type="button" data-go="' + (state.pos - 1) + '">Back</button>' +
      '<button class="btn btn--link" type="button" data-act="skip">Skip for now</button>' +
      '<button class="btn btn--link" type="button" data-go="' + SUMMARY + '">See all my answers</button></div>' +
      (rest > 1 ? '<button class="btn btn--link" type="button" data-act="approve-rest">Approve the ' + rest + " unanswered questions in this section</button>" : "") +
      "</div>";
    return html;
  }

  function summaryHtml() {
    var done = totalDone(), left = items.length - done;
    var changed = items.filter(function (it) { var a = answer(it.id); return a && a.status === "changed"; }).length;
    var html = '<p class="cr-meta"><span>Last step</span></p><h1>Review and send your answers</h1>' +
      '<div class="cr-body"><p>You approved ' + (done - changed) + ", asked for " + changed + " change" + (changed === 1 ? "" : "s") +
      (left ? ", and haven’t answered " + left + " yet" : "") + ". " +
      (left ? "You can send now and answer the rest later, or use Edit to go back to any question." : "Use Edit to go back to any question.") + "</p></div>";
    if (state.submittedAt) html += '<p class="cr-msg is-ok">You sent your answers on ' + esc(state.submittedAt) + ". If you’ve changed anything since, send again and we’ll use the newest version.</p>";

    html += '<div class="cr-sum">';
    DATA.sections.forEach(function (s) {
      html += "<h2>" + esc(s.title) + "</h2><ul>";
      s.items.forEach(function (it) {
        var a = answer(it.id);
        var st = a && a.status === "approved" ? ["is-approved", "Looks good"] : a && a.status === "changed" ? ["is-changed", "Change requested"] : ["is-open", "Not answered"];
        html += "<li><span>" + esc(it.title) + '</span><span class="cr-chip ' + st[0] + '">' + st[1] + "</span>" +
          '<button class="btn btn--link" type="button" data-go="' + stepOf(it.id) + '">Edit<span class="visually-hidden"> ' + esc(it.title) + "</span></button>";
        var ch = changesFor(it);
        if (ch.length) html += '<div class="cr-changes">' + ch.map(function (c) { return "<strong>" + esc(c.label) + ":</strong> " + esc(c.to); }).join("\n") + "</div>";
        html += "</li>";
      });
      html += "</ul>";
    });
    html += "</div>";

    html += '<form class="cr-form" id="cr-send" novalidate>' +
      '<div class="cr-hp" aria-hidden="true"><label for="cr-company">Company</label><input id="cr-company" name="company" tabindex="-1" autocomplete="off" /></div>' +
      '<p class="cr-msg is-error" id="cr-send-err" hidden></p>' +
      '<div class="cr-actions"><button class="btn btn--gold" type="submit" id="cr-send-btn">' + (state.submittedAt ? "Send my updated answers" : "Send my answers") + "</button>" +
      '<button class="btn" type="button" data-act="print">Print or save as PDF</button></div></form>';
    return html;
  }

  function doneHtml() {
    return '<p class="cr-meta"><span>Sent</span></p><h1>Thank you' + (state.name ? ", " + esc(state.name.split(" ")[0]) : "") + "</h1>" +
      '<div class="cr-body"><p>Your answers were sent. We’ll update the website and the emails, and let you know when they’re ready to look at.</p>' +
      "<p>Your answers stay saved on this device. If you think of something else, come back to this page, change it and send again.</p></div>" +
      '<div class="cr-actions"><button class="btn" type="button" data-go="' + SUMMARY + '">See my answers</button></div>';
  }

  /* ---------- actions ---------- */
  function readForm(it) {
    var values = {}, note = "";
    main.querySelectorAll("#cr-change [data-key]").forEach(function (el) {
      if (el.getAttribute("data-key") === "_note") note = el.value;
      else values[el.getAttribute("data-key")] = el.value;
    });
    return { values: values, note: note };
  }

  function nextStep() {
    // go to the next unanswered question after this one, or the summary
    for (var i = state.pos + 1; i < SUMMARY; i++) if (!isAnswered(steps[i].item.id)) return i;
    return SUMMARY;
  }

  main.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    var goTo = btn.getAttribute("data-go");
    if (goTo != null) { go(+goTo); return; }
    var act = btn.getAttribute("data-act");
    var step = steps[state.pos];
    var it = step.item;
    if (act === "approve" && it) {
      state.answers[it.id] = { status: "approved" };
      go(nextStep());
    } else if (act === "change" && it) {
      openForm = true;
      render();
      var first = main.querySelector("#cr-change [data-key]");
      if (first) first.focus();
    } else if (act === "reset" && it) {
      delete state.answers[it.id];
      go(state.pos);
    } else if (act === "skip") {
      go(state.pos + 1);
    } else if (act === "approve-rest" && it) {
      it.section.items.forEach(function (x) { if (!isAnswered(x.id)) state.answers[x.id] = { status: "approved" }; });
      var last = it.section.items[it.section.items.length - 1];
      state.pos = stepOf(last.id);
      go(nextStep());
    } else if (act === "print") {
      window.print();
    }
  });

  main.addEventListener("submit", function (e) {
    e.preventDefault();
    var form = e.target;
    if (form.id === "cr-welcome") {
      var name = form.name.value.trim();
      if (!name) { document.getElementById("cr-welcome-err").hidden = false; form.name.focus(); return; }
      state.name = name;
      state.email = form.email.value.trim();
      var firstOpen = items.filter(function (it) { return !isAnswered(it.id); })[0];
      go(firstOpen ? stepOf(firstOpen.id) : SUMMARY);
    } else if (form.id === "cr-change") {
      var it = steps[state.pos].item;
      var r = readForm(it);
      var differs = it.fields.some(function (f) { return String(r.values[f.key]).trim() !== String(f.value).trim(); });
      if (!differs && !r.note.trim()) {
        var err = document.getElementById("cr-change-err");
        err.hidden = false;
        return;
      }
      state.answers[it.id] = { status: "changed", values: r.values, note: r.note };
      go(nextStep());
    } else if (form.id === "cr-send") {
      send(form);
    }
  });

  // keep edits in a half-finished change form while typing
  main.addEventListener("input", function (e) {
    if (!e.target.closest("#cr-change")) return;
    var it = steps[state.pos].item;
    var a = answer(it.id);
    if (a && a.status === "changed") {
      var r = readForm(it);
      a.values = r.values;
      a.note = r.note;
      save();
    }
  });

  navList.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    if (btn.getAttribute("data-summary")) { go(SUMMARY); return; }
    var s = DATA.sections.filter(function (x) { return x.id === btn.getAttribute("data-section"); })[0];
    if (!s) return;
    var open = s.items.filter(function (it) { return !isAnswered(it.id); })[0] || s.items[0];
    go(stepOf(open.id));
  });

  function send(form) {
    var err = document.getElementById("cr-send-err");
    var btn = document.getElementById("cr-send-btn");
    err.hidden = true;
    if (!state.name) { go(0); return; }
    var payload = {
      name: state.name,
      email: state.email,
      version: DATA.version,
      company: form.company.value,
      fill_ms: Date.now() - startedAt,
      answers: items.map(function (it) {
        var a = answer(it.id);
        return {
          section: it.section.title,
          id: it.id,
          question: it.title,
          status: a ? a.status : "not answered",
          changes: changesFor(it)
        };
      })
    };
    if (location.protocol === "file:") {
      console.log("[client-revision] would send", payload);
      err.textContent = "Opened from a file, so nothing was sent. Open the page on wellnessrva.com to send.";
      err.hidden = false;
      return;
    }
    btn.disabled = true;
    btn.textContent = "Sending…";
    fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (j) { return { ok: res.ok && j.ok, status: res.status }; }); })
      .then(function (r) {
        if (!r.ok) throw r;
        state.submittedAt = new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
        save();
        go(DONE);
      })
      .catch(function (r) {
        btn.disabled = false;
        btn.textContent = state.submittedAt ? "Send my updated answers" : "Send my answers";
        err.textContent = r && r.status === 429
          ? "Too many sends in a short time. Please wait an hour and try again. Your answers are saved."
          : "Your answers couldn’t be sent. Check your internet connection and try again. Your answers are saved on this device.";
        err.hidden = false;
        err.focus && err.setAttribute("tabindex", "-1");
        err.focus();
      });
  }

  // fill_ms only matters for the first visit; returning visitors have been here a while
  if (totalDone() > 0) startedAt -= 60000;
  render();
})();
