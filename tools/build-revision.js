/* Builds client-revision/data.js: every question in the client questionnaire
   (wellnessrva.com/client-revision), filled with the site's current content.
   Run after any content change, together with the other builders:

     node tools/build-emails.js && node tools/build-review.js && node tools/build-revision.js

   Item fields hold the current values, so the client edits the real text. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

const box = { window: {} };
vm.runInNewContext(read("js/tf-recommendations.js"), box);
const V = box.window.VP_RECOMMEND, T = V.TREATMENTS;
const tf = read("js/treatment-finder.js");
const s0 = tf.indexOf("{", tf.indexOf("var CONSULTATION_DATA ="));
let depth = 0, e0 = s0;
for (; e0 < tf.length; e0++) { if (tf[e0] === "{") depth++; else if (tf[e0] === "}" && --depth === 0) break; }
const DATA = vm.runInNewContext("(" + tf.slice(s0, e0 + 1) + ")");
const EMAILS = JSON.parse(read("api/tf-emails.json"));
const md = read("GHL-EMAILS.md").replace(/\r/g, "");

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const HEAD_TO_TOE = ["face_upper", "eyes", "face_mid", "face_lower", "lips_chin", "neck", "chest",
  "arms", "hands", "upper_back", "abdomen", "flanks", "pelvic", "buttocks", "thighs", "legs", "wellness"];
const GROUP_NAMES = {
  "tf-aging": "Lines, wrinkles and aging skin", "tf-pigment": "Dark spots and uneven tone",
  "tf-redness-veins": "Redness and visible veins", "tf-acne-texture": "Acne, pores and texture",
  "tf-contouring": "Stubborn fat, loose skin and contouring", "tf-cellulite": "Cellulite and stretch marks",
  "tf-weight-loss": "Medical weight loss", "tf-hair-removal": "Unwanted hair",
  "tf-lashes-brows-lips": "Lashes, brows and lips", "tf-pelvic": "Bladder control and pelvic floor",
  "tf-hormones": "Hormones, mood and sleep", "tf-wellness-iv": "Energy, hydration and recovery"
};
const f = (key, label, value, type) => ({ key, label, value: value == null ? "" : String(value), type: type || "text" });
const sections = [];

/* ---------- 1. Booking and email setup ---------- */
sections.push({
  id: "setup", title: "Booking and email setup",
  intro: "How patients book a consultation, and how the follow-up emails are sent.",
  items: [
    { id: "setup-booking", title: "Consultations are booked online in the new calendar",
      body: `<p>Every “Book a consultation” button on the results page and in the emails opens a booking calendar inside the Vita Pure site (<a href="../book.html" target="_blank" rel="noopener">see the booking page</a>). It runs in GoHighLevel, the same system that receives the Treatment Finder leads.</p><p>Treatments are still booked in Boulevard, exactly as today. The two calendars are separate, so consultations and treatments don’t overlap.</p>`,
      fields: [f("note", "What would you like instead?", "", "textarea")] },
    { id: "setup-calendar", title: "The consultation calendar",
      body: `<p>Please check the details patients see when they book. Right now the calendar is named “Vita Pure’s Personal Calendar”, so we suggest a clearer name.</p>`,
      fields: [f("name", "Calendar name patients see", "Free Consultation"), f("length", "Length of a consultation", "30 minutes"),
        f("hours", "Days and hours for consultations", "", "textarea"), f("providers", "Who takes consultations", "", "textarea")] },
    { id: "setup-reminders", title: "Booking confirmation and reminders",
      body: `<p>When someone books, they get a confirmation email right away and a reminder 24 hours before. Reminders cut down on no-shows.</p>`,
      fields: [f("confirmation", "Confirmation message", "Email, sent right after booking"), f("reminders", "Reminders", "Email, 24 hours before"),
        f("texts", "Text message reminders too?", "Only for people who agreed to texts")] },
    { id: "setup-homepage", title: "The homepage “Book now” buttons",
      body: `<p>On the homepage, “Book now” and “Book your visit” still open Boulevard, for booking treatments. Only the consultation buttons use the new calendar.</p>`,
      fields: [f("note", "What should the homepage buttons do?", "", "textarea")] },
    { id: "setup-alert", title: "Who gets the new-lead alert?",
      body: `<p>Each time someone completes the Treatment Finder, an alert email goes out with their name, phone, email, the areas they picked and the treatments recommended, so your team can call them back.</p>`,
      fields: [f("recipients", "Email address(es) for the alert", ""), f("callback", "How soon should the team follow up?", "Within one business day")] },
    { id: "setup-sender", title: "Who the emails come from",
      body: `<p>This is the name and address patients see on the treatment plan email and the follow-up emails. Replies go to this address.</p>`,
      fields: [f("from_name", "From name", "Vita Pure IV"), f("from_email", "From email address", "info@vitapureinfusions.com", "email")] },
    { id: "setup-hours", title: "When the follow-up emails are sent",
      body: `<p>The 3 follow-up emails go out 2, 6 and 12 days after someone completes the Treatment Finder. We suggest sending them only during the day, so nobody gets an email at night.</p>`,
      fields: [f("window", "Sending hours", "9am to 6pm Eastern, every day"), f("timing", "Timing of the 3 emails", "Day 2, day 6 and day 12")] },
    { id: "setup-series", title: "One email series per person",
      body: `<p>Someone who picks several concerns gets only the 3 follow-up emails for the <strong>first</strong> concern they picked, their top priority. This keeps it to 3 emails, not 9 or 12. Every email still invites them to discuss everything at the consultation.</p>`,
      fields: [f("choice", "Your choice", "First concern only (recommended)", "select:First concern only (recommended)|Every group they picked, spaced a week apart"), f("note", "Notes", "", "textarea")] },
    { id: "setup-stop", title: "Stopping the emails once someone books",
      body: `<p>When someone books a consultation online, their follow-up emails stop automatically. If they book <strong>by phone</strong> instead, your front desk adds the tag “tf-booked” to their contact in GoHighLevel, and the emails stop too.</p>`,
      fields: [f("who", "Who at the front desk will add the tag?", ""), f("note", "Notes", "", "textarea")] },
    { id: "setup-cost", title: "A small GoHighLevel charge per lead",
      body: `<p>The connection between the website and GoHighLevel uses a “premium” feature that GoHighLevel bills per use, so each Treatment Finder lead carries a small charge on the GoHighLevel account.</p>`,
      fields: [f("note", "Questions or concerns", "", "textarea")] }
  ]
});

/* ---------- 2. Recommended treatments, one area at a time ---------- */
let n = 0;
sections.push({
  id: "matches", title: "Recommended treatments",
  intro: "For each area of the body: the concerns a visitor can pick, and the treatments their results page then recommends, in order. Each match comes from Vita Pure’s own service pages.",
  items: HEAD_TO_TOE.map(id => {
    const fr = DATA.female.regions[id], mr = DATA.male.regions[id], label = (fr || mr).label;
    const concerns = [];
    [fr, mr].forEach(r => r && r.concerns.forEach(c => { if (!concerns.includes(c)) concerns.push(c); }));
    const rows = concerns.map(c => {
      const who = fr && mr ? (fr.concerns.includes(c) && mr.concerns.includes(c) ? "" : fr.concerns.includes(c) ? " (women)" : " (men)") : fr ? " (women)" : " (men)";
      const rec = V.recommend([{ region_id: id, region: label, concerns: [c] }])[0].treatments.map(t => T[t].name);
      n++;
      return `<tr><td class="cr-num">${n}</td><td>${esc(c)}<span class="cr-soft">${who}</span></td><td>${esc(rec.join(", "))}</td></tr>`;
    }).join("");
    return { id: "area-" + id, title: label,
      body: `<table class="cr-table"><thead><tr><th class="cr-num">#</th><th>Concern</th><th>Treatments we recommend</th></tr></thead><tbody>${rows}</tbody></table>`,
      fields: [f("note", "What should change? Use the numbers, e.g. “#42: also recommend EmFace” or “#43: remove BBL HEROic”.", "", "textarea")] };
  })
});

/* ---------- 3. Treatment descriptions ---------- */
sections.push({
  id: "treatments", title: "Treatment descriptions",
  intro: "Each treatment appears as a card on the results page, and “Learn more” opens these details. Edit the text directly if anything should be worded differently.",
  items: Object.keys(T).map(id => {
    const t = T[id], p = t.process || {};
    return { id: "treatment-" + id, title: t.name,
      body: `<p class="cr-soft">${esc(t.group)} · details taken from <a href="${esc(t.url)}" target="_blank" rel="noopener">its service page</a></p><p>${esc(t.summary)}</p>` +
        `<ul class="cr-facts">${[["Treatment time", p.length], ["Downtime", p.downtime], ["Sessions", p.sessions]].map(x => `<li><span>${x[0]}</span> ${esc(x[1] || "Not shown")}</li>`).join("")}</ul>`,
      fields: [f("summary", "Description", t.summary, "textarea"), f("length", "Treatment time", p.length), f("downtime", "Downtime", p.downtime),
        f("sessions", "Sessions", p.sessions), f("link", "Service page link", t.url)] };
  })
});

/* ---------- 4. Emails ---------- */
const sec2 = md.slice(md.indexOf("## 2."), md.indexOf("## 3."));
const planSubject = sec2.match(/\*\*Subject:\*\* (.+)/)[1].replace(/\{\{contact\.first_name\}\}/g, "[First name]").trim();
const planLines = sec2.split("\n").filter(l => /^>/.test(l)).map(l => l.replace(/^>\s?/, "").trim()).filter(Boolean)
  .map(l => l.replace(/\{\{contact\.first_name\}\}/g, "[First name]").replace(/\{\{inboundWebhookRequest\.recommendations_html\}\}/, "[Their concerns and recommended treatments]").replace(/\*\*\[(.+?)\]\*\*.*$/, "[Button: $1]"));
const plain = html => html.replace(/<\/p>/g, "\n\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "’").trim();
const emailItems = [{
  id: "email-plan", title: "“Your treatment plan” email",
  body: `<p>Sent to everyone right after they complete the Treatment Finder, as a copy of their plan. Text in [brackets] is filled in for each person.</p><div class="cr-mail"><p><strong>Subject:</strong> ${esc(planSubject)}</p>${planLines.map(l => `<p>${esc(l)}</p>`).join("")}</div>`,
  fields: [f("subject", "Subject", planSubject), f("body", "Email text", planLines.join("\n\n"), "textarea-lg")]
}];
Object.keys(EMAILS).forEach((tag, i) => {
  const letter = String.fromCharCode(65 + i), list = EMAILS[tag];
  const parts = list.map((e, k) => {
    const btn = (e.html.match(/>([^<]+)<\/a><\/td><\/tr><\/table>$/) || [])[1] || "";
    const text = plain(e.html.replace(/<table[\s\S]*$/, ""));
    return { k: k + 1, subject: e.subject, text, btn };
  });
  emailItems.push({
    id: "email-" + tag, title: `Follow-up emails, group ${letter}: ${GROUP_NAMES[tag]}`,
    body: `<p>For people whose first concern is in this group: ${esc(V.NURTURE_TAGS[tag].slice(0, 8).join(", "))}${V.NURTURE_TAGS[tag].length > 8 ? "…" : ""}. Each email starts with “Hi [First name],” and ends with the phone number and “The Vita Pure team”.</p>` +
      parts.map(p => `<div class="cr-mail"><p class="cr-soft">Email ${p.k}, day ${[0, 2, 6, 12][p.k]}</p><p><strong>Subject:</strong> ${esc(p.subject)}</p>${p.text.split(/\n\n+/).map(x => `<p>${esc(x)}</p>`).join("")}<p><span class="cr-btn">${esc(p.btn)}</span></p></div>`).join(""),
    fields: parts.flatMap(p => [f(`e${p.k}_subject`, `Email ${p.k}: subject`, p.subject), f(`e${p.k}_text`, `Email ${p.k}: text`, p.text, "textarea"), f(`e${p.k}_button`, `Email ${p.k}: button`, p.btn)])
  });
});
sections.push({ id: "emails", title: "Emails", intro: "The email everyone gets right after the Treatment Finder, then the 3 follow-ups for each of the 12 email groups. Edit the wording directly.", items: emailItems });

/* ---------- 5. Page wording ---------- */
sections.push({
  id: "wording", title: "Page wording",
  intro: "The main sentences on the results page and the booking page.",
  items: [
    { id: "wording-results", title: "Results page (“Made for [name]”)",
      body: `<p><a href="../results.html?demo" target="_blank" rel="noopener">Open a sample results page</a> to see these in place.</p>`,
      fields: [f("kicker", "Small line above the name", "Your personal treatment plan"),
        f("lead", "Sentence under the name", "Based on what you’d like to improve on your [areas], these are the Vita Pure treatments that fit best, from head to toe.", "textarea"),
        f("note", "Provider note", "Your provider will confirm the right plan for you at your consultation."),
        f("cta_title", "Closing section title", "Ready to talk it through?"),
        f("cta_text", "Closing section text", "Meet face to face with a Vita Pure medical provider. They’ll review your picks, answer your questions and build a plan around your goals.", "textarea"),
        f("disclaimer", "Note at the bottom", "These suggestions are based on the concerns you picked and are not a diagnosis. Your provider will confirm the right plan for you at your consultation. Results vary.", "textarea")] },
    { id: "wording-book", title: "Booking page",
      body: `<p><a href="../book.html" target="_blank" rel="noopener">Open the booking page</a>.</p>`,
      fields: [f("title", "Title", "Book your consultation"),
        f("text", "Text under the title", "Meet face to face with a Vita Pure medical provider. They’ll review your goals and the treatments you’re curious about, and build a plan with you.", "textarea")] }
  ]
});

/* ---------- 6. Other decisions ---------- */
sections.push({
  id: "other", title: "A few more decisions",
  intro: "Last questions before launch.",
  items: [
    { id: "other-weightloss", title: "Which page is the main weight loss page?",
      body: `<p>The old “Medical Weight Loss” page (/wellness-services/weight-loss/) now redirects to the homepage, so the website links to the Semaglutide page instead.</p>`,
      fields: [f("url", "Main weight loss page", T.weight.url)] },
    { id: "other-lasers", title: "The four laser treatments",
      body: `<p>The new homepage and the Treatment Finder include BBL HEROic, MOXI, HALO TRIBRID and ClearV. Are all four available to book now?</p>`,
      fields: ["BBL HEROic", "MOXI", "HALO TRIBRID", "ClearV"].map(x => f(x.toLowerCase().replace(/\W+/g, "_"), x, "Available now", "select:Available now|Coming soon|Remove from the site")) },
    { id: "other-moxi", title: "The MOXI photo on the homepage",
      body: `<p><img class="cr-img" src="../assets/img/why-moxi-laser.jpg" alt="The MOXI laser photo used on the homepage" width="1184" height="837" /></p>`,
      fields: [f("note", "What should change?", "", "textarea")] },
    { id: "other-brands", title: "Treatment and product names",
      body: `<p>The site and emails use these names: BOTOX®, Jeuveau, Xeomin, Purepell, Morpheus8, EmFace, Exion, Emtone, Emsella, BBL HEROic, MOXI, HALO TRIBRID, ClearV, HydraFacial, DiamondGlow, VI Peel. Are they all used the way Vita Pure is allowed to advertise them?</p>`,
      fields: [f("note", "Names to change or remove", "", "textarea")] },
    { id: "other-anything", title: "Anything else?",
      body: `<p>Anything else you’d like changed on the homepage, the Treatment Finder, the results page or the emails.</p>`,
      fields: [f("note", "Your notes", "", "textarea-lg")] }
  ]
});

const out = "/* Generated by tools/build-revision.js. Don't edit by hand. */\nwindow.REVISION_DATA = " + JSON.stringify({ version: new Date().toISOString().slice(0, 10), sections }) + ";\n";
fs.mkdirSync(path.join(ROOT, "client-revision"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "client-revision/data.js"), out);
console.log("client-revision/data.js:", sections.map(s => s.title + " " + s.items.length).join(" | "), "|", Math.round(out.length / 1024) + " KB");
