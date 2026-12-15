/* Builds ready-to-paste HTML emails for GoHighLevel from GHL-EMAILS.md:
     emails/00-plan.html               the "Your treatment plan" email
     emails/A1-tf-aging.html ...       3 follow-up emails per group (A-L)
     emails/index.html                 preview of all of them with subjects

   Run from the project folder after editing GHL-EMAILS.md:
     node tools/build-emails.js
   Not deployed (emails/ and tools/ are excluded from the upload). */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "emails");
const md = fs.readFileSync(path.join(ROOT, "GHL-EMAILS.md"), "utf8").replace(/\r/g, "");

const box = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "js/tf-recommendations.js"), "utf8"), box);
const V = box.window.VP_RECOMMEND, T = V.TREATMENTS, BOOK = V.BOOK_URL;
const TAGS = Object.keys(V.NURTURE_TAGS);

/* Where each button goes. "Book…" always opens online booking. */
const LABEL_URL = {
  "Ask about ClearV": T.clearv.url, "Ask about EmFace": T.emface.url, "Ask about Emsella": T.emsella.url,
  "Learn about Emsella": T.emsella.url, "Ask about Emtone": T.emtone.url, "Ask about MOXI": T.moxi.url,
  "Ask about Morpheus8": T.m8.url, "Ask about RF Microneedling": T.rfmn.url, "Ask about body contouring": T.exbody.url,
  "Ask about hormone pellets": T.hrt.url, "Learn about HRT": T.hrt.url, "Ask about laser hair removal": T.lhr.url,
  "Ask about lip filler": T.inject.url, "Learn about the program": T.weight.url, "See IV drips": T.iv.url,
  "See vitamin shots": T.shots.url
};
const OPTIONS_URL = { // "See your options", per group
  "tf-aging": T.inject.url, "tf-pigment": T.moxi.url, "tf-redness-veins": T.clearv.url,
  "tf-acne-texture": T.facials.url, "tf-contouring": T.exbody.url, "tf-weight-loss": T.shots.url, "tf-hair-removal": T.lhr.url
};
function buttonUrl(label, tag) {
  if (/^Book/.test(label)) return BOOK;
  if (label === "See your options") return OPTIONS_URL[tag] || BOOK;
  if (LABEL_URL[label]) return LABEL_URL[label];
  throw new Error("No link for button: " + label);
}

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const RECS = "%%RECOMMENDATIONS%%";
function text(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/’|'/g, "’"); // typographic apostrophes
}

/* ---------- One email as table-based HTML (works in Gmail, Outlook, Apple Mail) ---------- */
const F = "font-family:Arial,Helvetica,sans-serif;";
function emailHtml({ subject, preview, paras, button }) {
  const body = paras.map(p => /^%%RAW%%/.test(p)
    ? `<tr><td style="padding:0 0 8px;${F}font-size:17px;line-height:1.6;color:#122947;">${p.slice(7)}</td></tr>`
    : p === RECS
    ? `<tr><td style="padding:4px 0 16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f4f7;border-left:3px solid #94731c;"><tr><td style="padding:16px 20px;${F}font-size:17px;line-height:1.55;color:#122947;">{{inboundWebhookRequest.recommendations_html}}</td></tr></table></td></tr>`
    : `<tr><td style="padding:0 0 16px;${F}font-size:17px;line-height:1.6;color:#122947;">${text(p).replace(/\{\{contact\.first_name\}\}/g, "{{contact.first_name}}")}</td></tr>`).join("");
  const btn = button ? `<tr><td style="padding:8px 0 24px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#8a6a14;"><a href="${esc(button.url)}" target="_blank" style="display:inline-block;padding:15px 28px;${F}font-size:17px;font-weight:bold;color:#ffffff;text-decoration:none;">${esc(button.label)}</a></td></tr></table></td></tr>` : "";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f2f4f7;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f4f7;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-top:3px solid #94731c;">
<tr><td style="padding:28px 36px 8px;"><a href="https://www.vitapureinfusions.com/" target="_blank"><img src="https://www.vitapureinfusions.com/wp-content/uploads/2024/04/logo.png" width="160" alt="Vita Pure IV" style="display:block;width:160px;height:auto;border:0;"></a></td></tr>
<tr><td style="padding:20px 36px 4px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${body}${btn}
<tr><td style="padding:0 0 4px;${F}font-size:17px;line-height:1.6;color:#122947;">Questions? Call or text us at <a href="tel:+18044101413" style="color:#122947;">804-410-1413</a>.</td></tr>
<tr><td style="padding:0 0 28px;${F}font-size:17px;line-height:1.6;color:#122947;">The Vita Pure team</td></tr>
</table></td></tr>
<tr><td style="padding:20px 36px 28px;border-top:1px solid #dde3ea;${F}font-size:14px;line-height:1.5;color:#4a5a70;">Vita Pure IV · 7110 Forest Ave, Suite 100, Richmond, VA 23226 · 804-410-1413<br>You’re receiving this because you used the Treatment Finder on our website.</td></tr>
</table></td></tr></table>
</body></html>
`;
}

/* ---------- Parse the plan email (section 2) ---------- */
const sec2 = md.slice(md.indexOf("## 2."), md.indexOf("## 3."));
const plan = {
  subject: sec2.match(/\*\*Subject:\*\* (.+)/)[1].trim(),
  preview: sec2.match(/\*\*Preview text:\*\* (.+)/)[1].trim(),
  paras: [], button: null
};
sec2.split("\n").filter(l => /^>/.test(l)).map(l => l.replace(/^>\s?/, "").trim()).filter(Boolean).forEach(l => {
  const b = l.match(/^\*{0,2}\[(.+?)\]/);
  if (b) plan.button = { label: b[1], url: buttonUrl(b[1]) };
  else if (/recommendations_html/.test(l)) plan.paras.push(RECS);
  else if (!/^The Vita Pure team$/.test(l)) plan.paras.push(l);
});
// The closing lines are in the template; drop the duplicate phone line but keep the team follow-up note
plan.paras = plan.paras.map(p => p.replace(/^Prefer to talk first\? Call or text us at 804-410-1413\. /, ""));

/* ---------- Parse the follow-up emails (section 3) ---------- */
const sec3 = md.slice(md.indexOf("### tf-aging"), md.indexOf("## For the client"));
const series = [];
sec3.split(/^### /m).filter(Boolean).forEach(block => {
  const tag = block.match(/^(tf-[\w-]+)/)[1];
  const name = block.split("\n")[0].replace(/^tf-[\w-]+:\s*/, "");
  const letter = String.fromCharCode(65 + TAGS.indexOf(tag));
  block.split(/^\*\*Email (\d)\*\*.*$/m).slice(1).reduce((acc, part, i, arr) => {
    if (i % 2 === 0) acc.push({ n: part, body: arr[i + 1] });
    return acc;
  }, []).forEach(({ n, body }) => {
    const subject = body.match(/^Subject: (.+)$/m)[1].trim();
    const lines = body.split("\n").filter(l => /^>/.test(l)).map(l => l.replace(/^>\s?/, "").trim()).filter(Boolean);
    const paras = [], btnLine = lines.find(l => /^\[/.test(l));
    lines.filter(l => !/^\[/.test(l)).forEach(l => paras.push(l));
    const label = btnLine.match(/^\[(.+?)\]/)[1];
    // Greeting on its own line reads better: "Hi {{first}}, you told us…" -> "Hi {{first}}," + rest
    if (/^Hi \{\{contact\.first_name\}\}, /.test(paras[0])) {
      const rest = paras[0].replace(/^Hi \{\{contact\.first_name\}\}, /, "");
      paras.splice(0, 1, "Hi {{contact.first_name}},", rest.charAt(0).toUpperCase() + rest.slice(1));
    } else paras.unshift("Hi {{contact.first_name}},");
    const firstSentence = paras[1].replace(/\{\{[^}]+\}\}/g, "").split(/(?<=[.?!])\s/)[0];
    series.push({ tag, name, letter, n, subject, preview: firstSentence, paras, button: { label, url: buttonUrl(label, tag) } });
  });
});
if (series.length !== 36) throw new Error("Expected 36 follow-up emails, found " + series.length);

/* ---------- Write files ---------- */
fs.mkdirSync(OUT, { recursive: true });
fs.readdirSync(OUT).filter(f => f.endsWith(".html")).forEach(f => fs.unlinkSync(path.join(OUT, f)));
fs.writeFileSync(path.join(OUT, "00-plan.html"), emailHtml(plan));
series.forEach(e => { e.file = `${e.letter}${e.n}-${e.tag}.html`; fs.writeFileSync(path.join(OUT, e.file), emailHtml(e)); });

const rows = [{ file: "00-plan.html", letter: "", n: "", tag: "everyone", name: "Sent right after they submit", subject: plan.subject, preview: plan.preview, when: "Right away" }]
  .concat(series.map(e => ({ ...e, when: ["", "Day 2", "Day 6", "Day 12"][e.n] })));
fs.writeFileSync(path.join(OUT, "index.html"), `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Treatment Finder emails for GoHighLevel</title>
<style>body{font:17px/1.5 Arial,sans-serif;color:#122947;margin:0;padding:24px;background:#f2f4f7}table{border-collapse:collapse;width:100%;background:#fff}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #dde3ea;vertical-align:top}th{background:#122947;color:#fff}h1{font-weight:400}iframe{width:640px;height:760px;border:1px solid #dde3ea;background:#fff}.grid{display:flex;gap:24px;align-items:flex-start}.list{flex:1;min-width:0}</style></head>
<body><h1>Treatment Finder emails for GoHighLevel</h1>
<p>Click a row to preview. In GHL: Send Email → Design → Code editor (or "Paste HTML"), paste the whole file, then set the subject and preview text from this table. See GHL-SETUP.md.</p>
<div class="grid"><div class="list"><table><thead><tr><th>File</th><th>Group</th><th>When</th><th>Subject</th><th>Preview text</th></tr></thead><tbody>
${rows.map(r => `<tr><td><a href="${r.file}" target="pv">${r.file}</a></td><td>${r.letter ? r.letter + ": " : ""}${esc(r.tag)}<br><small>${esc(r.name)}</small></td><td>${r.when}</td><td>${esc(r.subject)}</td><td>${esc(r.preview)}</td></tr>`).join("\n")}
</tbody></table></div><iframe name="pv" src="00-plan.html" title="Email preview"></iframe></div></body></html>
`);
/* ---------- Easy setup: the website sends each lead's 3 follow-ups ----------
   js/tf-emails.js holds, per group, the subject and body (HTML) of each follow-up.
   The website puts them in tf_followup_N_subject / tf_followup_N_text; GHL saves
   them to contact fields, and 3 generic templates (emails/followup-N.html) show them. */
const P = `margin:0 0 16px;${F}font-size:17px;line-height:1.6;color:#122947;`;
const fragment = e => e.paras.slice(1).map(p => `<p style="${P}">${text(p)}</p>`).join("") +
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 16px;"><tr><td style="background:#8a6a14;"><a href="${esc(e.button.url)}" target="_blank" style="display:inline-block;padding:15px 28px;${F}font-size:17px;font-weight:bold;color:#ffffff;text-decoration:none;">${esc(e.button.label)}</a></td></tr></table>`;
const data = {};
series.forEach(e => { (data[e.tag] = data[e.tag] || [])[e.n - 1] = { subject: e.subject, html: fragment(e) }; });
fs.writeFileSync(path.join(ROOT, "js/tf-emails.js"),
  "/* [REVAMP:ADDED] Generated by tools/build-emails.js from GHL-EMAILS.md. Don't edit by hand.\n" +
  "   The 3 follow-up emails for each email group. js/treatment-finder.js sends the lead's set\n" +
  "   to GoHighLevel (tf_followup_1_subject, tf_followup_1_text, ...), which emails them at day 2, 6 and 12. */\n" +
  "window.VP_EMAILS = " + JSON.stringify(data, null, 1) + ";\n");
[1, 2, 3].forEach(n => fs.writeFileSync(path.join(OUT, `followup-${n}.html`), emailHtml({
  subject: `{{contact.tf_followup_${n}_subject}}`, preview: "",
  paras: ["Hi {{contact.first_name}},", `%%RAW%%{{contact.tf_followup_${n}_text}}`], button: null
})));
console.log("emails/ written: 1 plan email +", series.length, "follow-up emails + index.html");
