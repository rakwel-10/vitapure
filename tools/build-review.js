/* Builds review.html: the page the client uses to approve the Treatment Finder
   matches, email groups and emails. Run from the project folder after any change
   to js/tf-recommendations.js, js/treatment-finder.js or GHL-EMAILS.md:

     node tools/build-review.js

   Not deployed itself (tools/ is excluded); review.html is. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

/* ---------- Data from the live scripts ---------- */
const box = { window: {} };
vm.runInNewContext(read("js/tf-recommendations.js"), box);
const V = box.window.VP_RECOMMEND;

const tf = read("js/treatment-finder.js");
const start = tf.indexOf("{", tf.indexOf("var CONSULTATION_DATA ="));
let depth = 0, end = start;
for (; end < tf.length; end++) { if (tf[end] === "{") depth++; else if (tf[end] === "}" && --depth === 0) break; }
const DATA = vm.runInNewContext("(" + tf.slice(start, end + 1) + ")");

const HEAD_TO_TOE = ["face_upper", "eyes", "face_mid", "face_lower", "lips_chin", "neck", "chest",
  "arms", "hands", "upper_back", "abdomen", "flanks", "pelvic", "buttocks", "thighs", "legs", "wellness"];

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tName = id => V.TREATMENTS[id].name;

/* ---------- 1. Matches: every area and concern, as the visitor sees them ---------- */
let n = 0;
const areaBlocks = HEAD_TO_TOE.map(id => {
  const f = DATA.female.regions[id], m = DATA.male.regions[id];
  const label = (f || m).label;
  const concerns = [];
  [f, m].forEach(r => r && r.concerns.forEach(c => { if (!concerns.includes(c)) concerns.push(c); }));
  const rows = concerns.map(c => {
    const who = f && m ? (f.concerns.includes(c) && m.concerns.includes(c) ? "" : f.concerns.includes(c) ? " (women)" : " (men)")
      : f ? " (women)" : " (men)";
    const rec = V.recommend([{ region_id: id, region: label, concerns: [c] }])[0].treatments;
    n++;
    return `<tr><td class="num">${n}</td><td>${esc(c)}<span class="who">${who}</span></td><td>${rec.length ? rec.map(r => esc(tName(r))).join(", ") : '<em class="none">None. The page says "we’ll discuss options at your consultation"</em>'}</td></tr>`;
  }).join("");
  return `<section class="area" id="area-${id}"><h3>${esc(label)}</h3><table><thead><tr><th class="num">#</th><th>Concern the visitor picks</th><th>Treatments we recommend, in this order</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}).join("");

/* ---------- 2. Treatment cards (what the "Learn more" panel shows) ---------- */
const order = Object.keys(V.TREATMENTS);
const cards = order.map(id => {
  const t = V.TREATMENTS[id], p = t.process || {};
  const proc = [["Treatment time", p.length], ["Downtime", p.downtime], ["Sessions", p.sessions]]
    .filter(x => x[1]).map(x => `<li><span>${x[0]}</span> ${esc(x[1])}</li>`).join("");
  return `<article class="tcard"><p class="grp">${esc(t.group)}</p><h3>${esc(t.name)}</h3><p>${esc(t.summary)}</p>${proc ? `<ul class="proc">${proc}</ul>` : ""}<p class="src">Details from <a href="${esc(t.url)}" target="_blank" rel="noopener">its service page</a></p></article>`;
}).join("");

/* ---------- 3. Email groups ---------- */
const GROUP_NAMES = {
  "tf-aging": "Lines, wrinkles and aging skin", "tf-pigment": "Dark spots and uneven tone",
  "tf-redness-veins": "Redness and visible veins", "tf-acne-texture": "Acne, pores and texture",
  "tf-contouring": "Stubborn fat, loose skin and contouring", "tf-cellulite": "Cellulite and stretch marks",
  "tf-weight-loss": "Medical weight loss", "tf-hair-removal": "Unwanted hair",
  "tf-lashes-brows-lips": "Lashes, brows and lips", "tf-pelvic": "Bladder control and pelvic floor",
  "tf-hormones": "Hormones, mood and sleep", "tf-wellness-iv": "Energy, hydration and recovery"
};
const groups = Object.keys(V.NURTURE_TAGS).map((tag, i) => {
  let list = V.NURTURE_TAGS[tag].slice();
  if (tag === "tf-aging") list.push("Sagging Skin and Lack of Muscle Tone (face, neck, chest or hands)");
  if (tag === "tf-contouring") list.push("Sagging Skin and Lack of Muscle Tone (body)");
  return `<tr><td class="num">${String.fromCharCode(65 + i)}</td><td><strong>${esc(GROUP_NAMES[tag] || tag)}</strong></td><td>${esc(list.join(", "))}</td></tr>`;
}).join("");

/* ---------- 4. Emails, from GHL-EMAILS.md ---------- */
const md = read("GHL-EMAILS.md");
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
  .replace(/`([^`]+)`/g, "$1")
  .replace(/ ?\(the Boulevard link\)/g, "")
  .replace(/\{\{contact\.first_name\}\}/g, '<span class="merge">[First name]</span>')
  .replace(/\{\{contact\.last_name\}\}/g, '<span class="merge">[Last name]</span>')
  .replace(/\{\{contact\.(\w+)\}\}/g, '<span class="merge">[$1]</span>')
  .replace(/\{\{inboundWebhookRequest\.recommendations_html\}\}/g, '<span class="merge block">[Their concerns and recommended treatments, one per line]</span>')
  .replace(/\{\{inboundWebhookRequest\.(\w+)\}\}/g, (m, k) => `<span class="merge">[${k.replace(/_/g, " ")}]</span>`);
function mdToHtml(src) {
  const out = []; let quote = [], list = [];
  const flush = () => {
    if (quote.length) { out.push('<div class="mail">' + quote.map(l => l ? `<p>${inline(l)}</p>` : "").join("") + "</div>"); quote = []; }
    if (list.length) { out.push("<ul>" + list.map(l => `<li>${inline(l)}</li>`).join("") + "</ul>"); list = []; }
  };
  src.split(/\r?\n/).forEach(line => {
    if (/^>\s?/.test(line)) { if (list.length) flush(); quote.push(line.replace(/^>\s?/, "")); return; }
    if (/^\s*-\s+/.test(line)) { if (quote.length) flush(); list.push(line.replace(/^\s*-\s+/, "")); return; }
    flush();
    if (/^### /.test(line)) out.push(`<h4>${inline(line.slice(4))}</h4>`);
    else if (/^---\s*$/.test(line) || !line.trim()) return;
    else out.push(`<p>${inline(line)}</p>`);
  });
  flush();
  return out.join("\n");
}
const section = (from, to) => { const a = md.indexOf(from), b = to ? md.indexOf(to) : md.length; return md.slice(a, b).split(/\r?\n/).slice(1).join("\n"); };
const planEmail = mdToHtml(section("## 2.", "## 3.").replace(/^[\s\S]*?(\*\*Subject)/, "$1").replace(/\*\*Test check[\s\S]*$/, ""));
const nurture = mdToHtml(md.slice(md.indexOf("### tf-aging"), md.indexOf("## For the client"))
  .replace(/^### (tf-[\w-]+): (.+)$/gm, (m, t, d) => `### Group ${String.fromCharCode(65 + Object.keys(V.NURTURE_TAGS).indexOf(t))}: ${GROUP_NAMES[t] || t}`)
  .replace(/\s*(→|· ).*$/gm, "")
  .replace(/^\*\*Email (\d)\*\*.*$/gm, "**Email $1**"));

/* ---------- Page ---------- */
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Treatment Finder: review and approve | Vita Pure IV</title>
<link rel="icon" href="favicon.ico" sizes="32x32" />
<link rel="icon" href="assets/favicon/favicon-48.png" type="image/png" sizes="48x48" />
<link rel="apple-touch-icon" href="assets/favicon/apple-touch-icon.png" />
<!-- Generated by tools/build-review.js from js/tf-recommendations.js, js/treatment-finder.js
     and GHL-EMAILS.md. Don't edit by hand; edit those files and run the script again. -->
<meta name="robots" content="noindex, nofollow" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300..500&family=Outfit:wght@300;400;500;600&display=swap" rel="stylesheet" />
<style>
:root { --navy:#122947; --gold:#94731c; --gold-ink:#8a6a14; --mist:#f2f4f7; --line:#dde3ea; --soft:#4a5a70; --green:#1f6b5a; }
* { box-sizing: border-box; }
body { margin: 0; font: 400 18px/1.6 Outfit, system-ui, sans-serif; color: var(--navy); background: #fff; }
a { color: var(--navy); text-underline-offset: .2em; }
a:hover { color: var(--gold-ink); }
.wrap { max-width: 1080px; margin: 0 auto; padding: 0 clamp(1.25rem, 4vw, 3rem); }
header.top { border-bottom: 1px solid var(--line); }
header.top .wrap { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 84px; }
header.top img { width: 160px; height: auto; display: block; }
h1, h2, h3, h4 { font-family: "DM Sans", system-ui, sans-serif; font-weight: 400; line-height: 1.15; margin: 0; }
h1 { font-weight: 300; font-size: clamp(2.25rem, 1.6rem + 2.4vw, 3.5rem); letter-spacing: -.025em; }
h2 { font-size: clamp(1.75rem, 1.4rem + 1.2vw, 2.375rem); letter-spacing: -.015em; }
h3 { font-size: 1.375rem; }
h4 { font-size: 1.25rem; margin-top: 2.25rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }
.intro { background: var(--mist); border-bottom: 1px solid var(--line); padding: clamp(2.5rem, 5vw, 4rem) 0; }
.intro p { max-width: 46rem; color: var(--soft); margin: 1rem 0 0; }
.intro ol { max-width: 46rem; color: var(--soft); padding-left: 1.4rem; margin: 1rem 0 0; }
.intro ol li { margin-top: .35rem; }
.links { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 1.5rem; }
.btn { display: inline-block; padding: .8rem 1.4rem; border: 1px solid var(--navy); text-decoration: none; font-weight: 500; }
.btn--gold { background: var(--gold-ink); border-color: var(--gold-ink); color: #fff; }
.btn--gold:hover { background: var(--navy); border-color: var(--navy); color: #fff; }
nav.toc { padding: 1.5rem 0; border-bottom: 1px solid var(--line); }
nav.toc ol { display: flex; flex-wrap: wrap; gap: .5rem 2rem; margin: 0; padding: 0; list-style: none; }
nav.toc li { counter-increment: toc; }
nav.toc li::before { content: counter(toc) ". "; color: var(--gold-ink); font-weight: 500; }
section.part { padding: clamp(2.5rem, 5vw, 4rem) 0; border-bottom: 1px solid var(--line); }
section.part > .wrap > p { max-width: 46rem; color: var(--soft); }
.area { margin-top: 2.25rem; }
.area h3 { padding-bottom: .5rem; border-bottom: 3px solid var(--navy); }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; vertical-align: top; padding: .7rem .75rem; border-bottom: 1px solid var(--line); }
th { font-weight: 500; color: var(--soft); background: var(--mist); }
td.num, th.num { width: 3.5rem; color: var(--gold-ink); font-weight: 500; }
td:nth-child(2) { width: 34%; }
.who { color: var(--soft); }
.none { color: var(--soft); }
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.25rem; margin-top: 2rem; }
.tcard { border: 1px solid var(--line); border-top: 3px solid var(--navy); padding: 1.5rem; }
.tcard .grp { display: inline-block; margin: 0; padding: .1rem .6rem; border: 1px solid currentColor; font-size: 17px; font-weight: 500; }
.tcard h3 { margin-top: .9rem; }
.tcard p { color: var(--soft); margin: .6rem 0 0; }
.proc { list-style: none; padding: 0; margin: 1rem 0 0; border-top: 1px solid var(--line); }
.proc li { padding: .45rem 0; border-bottom: 1px solid var(--line); }
.proc span { display: inline-block; min-width: 8.5rem; color: var(--soft); }
.tcard .src { font-size: 17px; }
.mail { border-left: 3px solid var(--gold); background: var(--mist); padding: .75rem 1.25rem; margin: .75rem 0 1.25rem; max-width: 46rem; }
.mail p { margin: .6rem 0; }
.merge { background: #fff4d6; padding: 0 .25rem; color: var(--navy); }
.merge.block { display: inline-block; margin: .25rem 0; }
.qs { counter-reset: q; list-style: none; padding: 0; max-width: 46rem; }
.qs li { counter-increment: q; position: relative; padding: 1rem 0 1rem 3rem; border-bottom: 1px solid var(--line); }
.qs li::before { content: counter(q); position: absolute; left: 0; top: .9rem; width: 2rem; height: 2rem; display: grid; place-items: center; background: var(--navy); color: #fff; font-weight: 500; }
footer { padding: 2rem 0; color: var(--soft); font-size: 17px; }
:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }
@media (max-width: 640px) { td:nth-child(2) { width: auto; } th.num, td.num { width: 2.5rem; padding-inline: .4rem; } }
@media print { nav.toc, .links { display: none; } .area, .tcard { break-inside: avoid; } body { font-size: 12pt; } }
</style>
</head>
<body>
<header class="top"><div class="wrap"><a href="index.html"><img src="assets/img/logo.png" alt="Vita Pure IV home" width="160" height="41" /></a><span>Review copy, not public</span></div></header>

<main>
<section class="intro"><div class="wrap">
  <h1>Treatment Finder: review and approve</h1>
  <p>This page collects everything that needs your approval before the Treatment Finder goes live: which treatments the website recommends for each concern, the treatment descriptions, the email groups and the emails themselves.</p>
  <ol>
    <li>Try it yourself first: pick a few concerns on the homepage and fill in the form with your own details.</li>
    <li>Then read each part below. Every line has a number or letter.</li>
    <li>Reply with only what should change, for example: <em>“#42: also recommend EmFace”</em> or <em>“Group C, email 2: remove the last sentence.”</em> Anything you don’t mention, we treat as approved.</li>
  </ol>
  <div class="links">
    <a class="btn btn--gold" href="index.html#treatment-finder">Try the Treatment Finder</a>
    <a class="btn" href="results.html?demo">See a sample results page</a>
  </div>
</div></section>

<nav class="toc" aria-label="Parts of this review"><div class="wrap"><ol>
  <li><a href="#matches">Recommended treatments</a></li>
  <li><a href="#treatments">Treatment descriptions</a></li>
  <li><a href="#groups">Email groups</a></li>
  <li><a href="#emails">Emails</a></li>
  <li><a href="#questions">Your decisions</a></li>
</ol></div></nav>

<section class="part" id="matches"><div class="wrap">
  <h2>1. Recommended treatments for each concern</h2>
  <p>A visitor taps an area of the body, then picks what they’d like to improve there. These are the treatments their results page then recommends, in the order shown. Each match comes from Vita Pure’s own service pages: a treatment is listed only if its page says it treats that concern on that area.</p>
  <p>Please check: is anything recommended that you wouldn’t offer for that concern? Is anything missing? Should the order change?</p>
  ${areaBlocks}
</div></section>

<section class="part" id="treatments"><div class="wrap">
  <h2>2. Treatment descriptions</h2>
  <p>Each treatment appears as a card on the results page. “Learn more” opens these details. Please check the wording, the treatment time, downtime and number of sessions.</p>
  <div class="cards">${cards}</div>
</div></section>

<section class="part" id="groups"><div class="wrap">
  <h2>3. Email groups</h2>
  <p>Each concern belongs to one email group. A visitor gets the 3 follow-up emails (part 4) for the group of the <strong>first</strong> concern they picked, their top priority, so nobody gets several series at once. Every email has an unsubscribe link, and the form’s fine print tells them Vita Pure may email them about their consultation and the treatments they picked.</p>
  <table><thead><tr><th class="num">#</th><th>Group</th><th>Concerns that put someone in it</th></tr></thead><tbody>${groups}</tbody></table>
</div></section>

<section class="part" id="emails"><div class="wrap">
  <h2>4. Emails</h2>
  <p>Highlighted text in [brackets] is filled in with each person’s details. Every email ends with your address, phone number and an unsubscribe link, and every button goes to online booking.</p>
  <h3 style="margin-top:2rem">The “Your treatment plan” email</h3>
  <p style="color:var(--soft)">Sent to everyone right after they submit the Treatment Finder, as a copy of their plan.</p>
  ${planEmail}
  <h3 style="margin-top:3rem">Follow-up emails, by group</h3>
  <p style="color:var(--soft)">Email 1 is sent 2 days after they submit, email 2 at day 6 and email 3 at day 12. When someone books a consultation, the emails stop automatically.</p>
  ${nurture}
</div></section>

<section class="part" id="questions"><div class="wrap">
  <h2>5. Your decisions</h2>
  <ol class="qs">
    <li><strong>Who should get the new-lead alert?</strong> Each Treatment Finder lead sends an email alert with the person’s details and picks. Which inbox or staff member should it go to?</li>
    <li><strong>One email series per person.</strong> Someone who picks 4 concerns gets only the emails for the first concern they picked. We set it up this way so nobody is overwhelmed. Tell us if you’d rather send every group’s emails, spaced a week apart.</li>
    <li><strong>Consultations booked in GoHighLevel.</strong> Every “Book a consultation” button on the results page and in the emails now opens a GoHighLevel calendar (<a href="book.html">see the booking page</a>). Treatments are still booked in Boulevard as today. Please confirm: the consultation length (30 minutes), the hours and which providers take consultations, the confirmation and reminder messages, and the calendar’s name as patients see it.</li>
    <li><strong>Stopping emails after booking.</strong> When someone books a consultation in the calendar, their follow-up emails stop automatically. If someone books by phone instead, your front desk adds the tag “tf-booked” to their contact so the emails stop too. Does that work for your team?</li>
    <li><strong>Which page is the main weight loss page?</strong> The old “Medical Weight Loss” page now redirects to the homepage, so the website links to the Semaglutide page instead. Is that right?</li>
    <li><strong>The four laser treatments.</strong> Are BBL HEROic, MOXI, HALO TRIBRID and ClearV all available to book now? And is the MOXI photo on the homepage approved?</li>
    <li><strong>Brand names.</strong> Do the treatment and product names (BOTOX®, Purepell, Morpheus8 and the laser names) match how Vita Pure is allowed to advertise them?</li>
  </ol>
</div></section>
</main>

<footer><div class="wrap">Vita Pure IV · 7110 Forest Ave, Suite 100, Richmond, VA 23226 · 804-410-1413</div></footer>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, "review.html"), html);
console.log("review.html written:", n, "area/concern lines,", order.length, "treatments,", Object.keys(V.NURTURE_TAGS).length, "groups");
