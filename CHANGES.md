# Vita Pure IV homepage revamp: port checklist

For porting this mockup into the WordPress theme. Every section in `index.html` carries a `[REVAMP:…]` or `[KEPT]` comment, and `css/styles.css` uses the same section names.

**Files**
- `index.html`: page markup.
- `css/styles.css`: all styles.
- `js/main.js`: vanilla JS, one function per behavior.
- `js/treatment-finder.js` + `css/treatment-finder.css`: the Treatment Finder (index.html only).
- `results.html` + `js/results.js` + `css/results.css`: the personal results page ("Made for [name]") the Treatment Finder opens after the form. It replaces the old thank-you page. Preview it with sample picks at `results.html?demo`.
- `js/tf-recommendations.js`: which treatments match each concern and body area, and which GoHighLevel tags each concern adds. Loaded by both the Treatment Finder and the results page.
- `assets/img/`: client photos copied from vitapureinfusions.com. Each `<img>` has a `source:` comment with its original upload URL.

## Page order (top to bottom)

| # | Section | Status | Notes |
|---|---------|--------|-------|
| 1 | Announcement bar | KEPT | "$20 off your first IV therapy treatment" → /coupons/ |
| 2 | Header | KEPT + CHANGED | Same utility links and Wellness / Face / Body menu. The **logo moves to the left** and the menu runs on one line (the live site splits it around a centered logo). **Book now** stays in the sticky header. The logo and Home link point at www.vitapureinfusions.com; the live site points them at the wpengine staging domain. Medical Weight Loss is added under Wellness. |
| 3 | Hero | CHANGED | Replaces the 3-slide slider and the "Health, Wellness, and Performance Solutions" block. The headline is the client's **"Explore Your Concerns. Discover Advanced Treatment Solutions."** (was "Come as you are, leave as your best self."). The photo is the client's, converted to `hero-women-900/1600/2400.webp` with a JPG fallback; keep the `<picture>` markup so phones get the small file. The positioning line is **"Wellness and Med Spa Services"** (was "Med Spa and Wellness"). Two buttons: Find your treatment (scrolls to the Treatment Finder) and Book now. |
| 4 | What you're looking to improve | ADDED | Placed directly under the hero. It has 6 concerns, each routed to Wellness, Face, or Body. The group buttons filter the list. Hovering a concern swaps the photo; clicking one scrolls to its tile and highlights it. |
| 4b | Treatment Finder (index.html only) | CHANGED | In index.html the body map is replaced by a virtual consultation that runs entirely in place, with no page loads. See **Treatment Finder** below. index2.html keeps the list version. |
| 5 | Wellness / Face / Body tiles | CHANGED | Replaces the 8 rounded navy cards and the "Med Spa and Wellness Services / View all services" block. The tiles touch edge to edge (`gap: 0`) and have square corners. Each tile reveals its treatment list on hover or focus in a **see-through dark blue panel** (blurred photo behind, white text, gold top rule) on `index.html` desktop. `index2.html` and touch screens keep the light panel with navy text. On touch screens the list is always shown. |
| 6 | Authority banner | ADDED | A linear banner: 4.9 rating (92 reviews), 18+ staff, 50+ combined years, 3,000+ clients. All figures come from the live site. |
| 7 | Why choose Vita Pure | CHANGED | Merges the old 3-icon "Why Choose" row with the "Premier MedSpa" block, next to a MOXI laser treatment photo on `index.html` (was the team photo, which `index2.html` still uses). |
| 8 | Google reviews | CHANGED | Two rows: row 1 moves left, row 2 moves right. It pauses on hover or focus and has a Pause/Play button. It goes static when the visitor has reduced motion turned on. |
| 9 | Resources | KEPT + MOVED | The same 3 blog posts, moved to the bottom. |
| 10 | Closing CTA | CHANGED | Replaces the second contact form. Headline "Your best self starts with one visit", three numbered first-visit steps (book, meet your provider, relax in your suite), Book your visit + call/text, and the two live offers: $20 off first IV and Cherry financing. Uses the live "Why Choose" IV photo. |
| 11 | Footer | KEPT + CHANGED | "HIPPA" is fixed to "HIPAA". Service areas are now plain text; the live links were "#" placeholders, and the Midlothian link was broken. |

## Treatment Finder (index.html, "What you're looking to improve")

**Files:** `js/treatment-finder.js`, `css/treatment-finder.css`, `js/tf-recommendations.js` (load it before `treatment-finder.js`), the `#treatment-finder` mount in index.html, and the results page. Port the mount into the section, enqueue the CSS and JS (the JS is `defer`), and make `results.html` a normal WordPress page (noindex) with `tf-recommendations.js`, `results.js` and `results.css`. Then set `RESULTS_URL` in `TF_CONFIG` to its address.

**Flow.** Every step happens inside the section, so the page never reloads and its height doesn't jump.
1. **Intro:** the figure is blurred behind "Click to get started!", and the panel shows a welcome with 3 steps.
2. **Body explorer:**
   - A + pin sits on each area.
   - The head pin zooms into the face view; "View full body" returns.
   - The ↺ ↻ buttons turn the figure between front and back. Each side is its own drawing: dark blue outlines redrawn from the models the client picked. The artwork is inline SVG (`TF_ART` in `js/treatment-finder.js`); its colors are `--tf-figure-line` and `--tf-figure-fill` in `css/treatment-finder.css`.
   - Below the figure are links for "How to use" and "Switch to Male/Female".
3. **Concern picker:** opens when a pin is clicked. Concerns are ticked, then "Add to Treatment Plan (n)" saves them. Pins with selections fill in and show a count.
4. **Your Selections:**
   - Selections are grouped by area, each with a × tag.
   - "Clear all" and "Finish consultation" are at the end.
   - Switching male/female asks "Are you sure?" first, but only when something is selected.
5. **Lead form:**
   - Fields: first name, last name, email, and phone (auto-formats to (804) 555-1234).
   - An unticked newsletter checkbox.
   - A **separate, unticked SMS consent checkbox**.
   - "Get My Results" saves the first name and picks in the browser (`localStorage`, no contact details), sends the webhook, then opens the results page. If GoHighLevel is slow, the page opens anyway after 8 seconds.
6. **Results page** (`results.html`):
   - "Made for [first name]", the areas picked, Book a consultation, Print a copy, Start over.
   - One row per concern, head to toe, with Overall Wellness last. Each row lists its areas and the matching treatment cards (Wellness / Face / Body label, name, short description, Learn more). Arrows appear when the cards don't all fit.
   - Learn more opens a side panel: the description, "Recommended for your concern", the process (length, downtime, sessions, only where the service page states them), what else it helps with, Book now and a link to the full service page.
   - Visitors who open the page without finishing the finder see a "Start the Treatment Finder" message. Results are kept for 90 days in that browser.
   - Print hides the buttons and shows every card.

**Settings** are at the top of `js/treatment-finder.js`, in `TF_CONFIG`. Colors and sizes are CSS variables at the top of `css/treatment-finder.css`, and they map to the site tokens.

**GoHighLevel setup**
- [ ] **Webhook URL:** create a workflow with an *Inbound Webhook* trigger and paste its URL into `GHL_WEBHOOK_URL`. Until then, submitting logs the payload to the browser console and still redirects.
- [ ] **Results page:** set `RESULTS_URL` to the live results page.
- [ ] **Fields sent:**
  - `first_name`, `last_name`, `email`, `phone`
  - `newsletter_opt_in`, `sms_opt_in`
  - `model_selected`, `total_concerns`
  - `areas`, `concerns_summary`, `recommendations_summary`, `recommendations_html` (same list as HTML, for emails; see GHL-EMAILS.md), `nurture_tag` (the one follow-up series: group of the first concern picked), `tf_followup_1/2/3_subject` + `tf_followup_1/2/3_text` (that series' emails, from js/tf-emails.js; see GHL-SETUP.md), `selections_raw`
  - `tags`: comma-separated, for example `tf-lead,tf-female,tf-face,tf-pigment`
  - `submitted_at`, `source`, `page_url`
- [ ] **Map the fields** (custom contact fields): `concerns_summary` → Treatment Finder Concerns (multi-line), `recommendations_summary` → Treatment Finder Recommendations (multi-line), `areas` → Treatment Finder Areas, `model_selected` → Treatment Finder Model.
- [ ] **Tags:** an *Add Contact Tag* step uses the `tags` field. Every lead gets `tf-lead`, `tf-female` or `tf-male`, and `tf-wellness` / `tf-face` / `tf-body` for the areas picked. Each concern adds one of 12 nurture tags: `tf-aging`, `tf-pigment`, `tf-redness-veins`, `tf-acne-texture`, `tf-contouring`, `tf-cellulite`, `tf-weight-loss`, `tf-hair-removal`, `tf-lashes-brows-lips`, `tf-pelvic`, `tf-hormones`, `tf-wellness-iv` (the mapping is `NURTURE_TAGS` in `js/tf-recommendations.js`). Nurture emails only go to leads who ticked the newsletter box, and texts only to the SMS box.
- [ ] **Treatment matches need the client's sign-off.** `TREATMENTS` in `js/tf-recommendations.js` lists, for each of the 19 services, the concerns it treats and the body areas it treats, taken from Vita Pure's own service pages on 2026-12-15. A treatment is shown for a concern only when both match. Every concern on every area has at least one treatment.
- [ ] **Medical Weight Loss link:** the live `/wellness-services/weight-loss/` page now redirects to the homepage, so the menus and results page link to `/semaglutide-in-richmond-virginia/` instead. Ask the client which page should be the main weight-loss page.
- [ ] **Test submission:** send one real test. The script tries JSON first and falls back to a form-encoded no-cors POST if the browser blocks it (CORS).
- [ ] **Confirm the four laser services are launched:** BBL HEROic, MOXI, HALO TRIBRID and ClearV have live pages but are not in the live menu. They were added to the Face menu and tile (ClearV is also under Body) on both versions. They also support the Chest area and the freckles, redness, vein, red-spot, dull and crepey skin concerns in the Treatment Finder.
- [ ] **MOXI photo:** it comes from the Vita Pure media library but looks AI-edited, and the patient has no visible eye protection. Ask the client to approve it or send a real one.
- [ ] **Concern lists need the client's final sign-off.** They live in `CONSULTATION_DATA` (female: 17 areas, male: 14), one line of text per concern. Each was checked against Vita Pure's live service pages and emsellarva.com on 2026-12-08, and only concerns those pages support for that body area are listed. Left out because the pages don't mention them:
  - **Skin:** tattoo removal, dry or sensitive skin, varicose veins (the ClearV page says to see a vein specialist).
  - **Face and neck:** drooping forehead, smile lines (nasolabial folds), neck bands, dry eyes, under-eye hollows.
  - **Body:** pain management, saddlebags, flat or sagging buttocks, fat or muscle tone on the arms, chest concerns other than skin and veins.
  - **Intimate:** vaginal rejuvenation, laxity, or dryness, painful intercourse, large labia. Pelvic floor is female only, because the pages don't mention treating men.

  Pins are placed as percentages per view (`views` in `CONSULTATION_DATA`). Keep them far enough apart on phones that their 44px tap areas don't overlap.
- [ ] **Spam protection:** the form has a hidden honeypot field and a 2.5-second minimum fill time. Add reCAPTCHA in GHL if spam appears.
- [ ] **Unused photo:** `assets/img/vitapurebody.jpg` (the client photo used by the old body map) is no longer used by index.html.

## Removed from the homepage
- Both **"Let's Discuss Your Treatment Plan!"** forms.
- The "Join the Waitlist" hero button (it pointed to the separate waitlist.vitapuremedspa.com domain).
- The three feature tiles ("Get Hydrated", "Transform Your Look", "Book Now").
- The standalone stats counter (its numbers now live in the authority banner) and the logo_banner image.
- "4100+ pounds of fat lost" is not in the banner. It can come back as a 5th column.

## Open items before launch
- [ ] **Reviews:** connect the live Google reviews feed or widget. The cards are currently the 5 testimonials already on the live homepage, verbatim. Confirm the review count (92).
- [ ] **Wellness and Body tile photos are Unsplash stock placeholders** (free Unsplash License), chosen to show women: a guest in a robe in a spa suite (Wellness) and a provider treating a woman's abdomen (Body). Replace them with the client's own photos when available. The Body photo shows bare skin, so confirm it with the client first: their PDF flagged "too much skin" on the reference site.
- [ ] **Category landing pages:** Wellness, Face, and Body are "#" in the live menu. The tile titles link to /services/ until real pages exist.
- [ ] **Office hours:** not on the live site; add them to the footer if wanted.
- [ ] **Fonts:** Outfit is the live body font and is kept. DM Sans (300, 400) and Instrument Serif (italic for title accents, regular for the tile names) are new, for headings only, matching `index2.html`. Enqueue both in WordPress. In titles, wrap the serif part in `<em class="accent">`.
- [ ] **Hopewell:** does not appear anywhere in this mockup. Also check the theme's footer and widget areas when porting.

## Design notes
- **Colors** come from the live theme: navy `#122947`, gold `#94731c`, and light gold `#c2a557`. White button text needs the darker gold `#8a6a14` to meet AA contrast; the brand gold reaches only 4.44:1.
- **Larger text**, per the client, who found small text hard to read. Body text is 19-20px in regular weight (was 17px light); menus, buttons, and lists are 18px; nothing visible is below 16px. Sizes are set by the `--step-*` variables at the top of `css/styles.css`. Keep the 16px minimum when porting.
- **Full-width layout**, per the client (was a centered 1240px column). The hero, Treatment Finder, Wellness / Face / Body tiles, banners, and closing photo run edge to edge. Other content fills the screen inside one side margin, `--gutter` in `css/styles.css`, and paragraphs keep a readable line length. In WordPress, the page template must be full width, with no theme container or sidebar around it.
- **No rounded corners** anywhere, per the client.
- **Hovers are light**, per the client: gold buttons hover to light gold `#c2a557` with navy text. Exception: the `index.html` tile panels are see-through dark blue with white text (`--tile-panel` in `css/styles.css`).
- **The concern list has no 01–06 numbers**, unlike the reference site. The concerns aren't a sequence; each row carries its Wellness/Face/Body tag instead.
- **Motion is limited** to the hero's load-in and the reviews marquee. Both respect reduced-motion settings.

## index2.html: Figma style variant
`index2.html` has the same layout, content, and JS as `index.html`. It loads `css/theme-figma.css` after `css/styles.css` and takes its look from the Figma file "Vita Pure [C]":
- **Type:** DM Sans, light and tightly tracked, for headings and body. Instrument Serif italic for accent words.
- **Color:** navy `#13294b`, cream `#f7f5f0`, and sand `#efe9e1`. Gold is `#8a6d1f`, or `#7a5f17` for small text. Pill buttons are sky blue `#dce7f7`.
- **Components:**
  - Pill buttons with a round arrow icon.
  - Small tracked-caps section labels with a rule before them.
  - Rounded cards and photos.
  - Reviews on a navy section with glassy cards and faded edges.
  - Gold italic step numbers.
- **Square-tile exception:** the Wellness / Face / Body tiles stay square and gapless, per the client's earlier request.
- **Small markup additions:** button arrow icons, section labels, `<em class="accent">` words in headings, a rating chip in the hero, icons on the "Why choose" points, and a "Claim offer" pill in the announcement bar.
- **Logo:** `logo.png` has a white background, so index2 blends it into the cream with `mix-blend-mode: multiply`. Ask the client for a transparent PNG or an SVG logo.

## Consultation booking (GoHighLevel)
- [ ] **book.html** [REVAMP:ADDED]: the GoHighLevel consultation calendar, embedded. Every "Book a consultation" button on the results page links here; the emails link to the calendar directly (`BOOK_URL` in js/tf-recommendations.js).
- [ ] Treatments are still booked in Boulevard (homepage "Book Now" buttons unchanged). Client to approve the switch for consultations.
- [ ] Before launch: rename the calendar in GHL (patients currently see "Vita Pure's Personal Calendar"), or swap in a dedicated consultation calendar: change the iframe src in book.html and `BOOK_URL`, then run `node tools/build-emails.js`.
- [ ] GHL workflow goal: appointment booked in that calendar ends the follow-up emails (see GHL-SETUP.md step 5).

## Security (wellnessrva.com) and favicon
- [ ] **Favicon** [REVAMP:ADDED]: the live site's VP monogram (favicons.png, 48px). The larger phone icons are enlarged from it and look a little soft; ask the client for a larger original (512px or a vector) to replace them. `favicon.ico`, `assets/favicon/*`, `site.webmanifest`, link tags in each page's head. WordPress already uses this icon, so nothing changes there.
- [ ] **404.html** [REVAMP:ADDED]: page-not-found page.
- [ ] **api/lead.php** [REVAMP:ADDED]: the Treatment Finder posts here, not to GoHighLevel directly. It checks origin, blocks bots (honeypot + 3-second minimum), rate-limits (5/hour, 10/day per visitor), validates and strips HTML, adds the follow-up emails from `api/tf-emails.json` (built by tools/build-emails.js), adds the shared secret `tf_key`, and forwards to the GHL webhook. The webhook URL and key come from GitHub secrets `TF_GHL_WEBHOOK_URL` and `TF_PROXY_KEY`, written to `api/config.php` at deploy (never in git). WordPress: keep this file (any PHP host) and confirm the domain is in `$ALLOWED`.
- [ ] **.htaccess**: https only, security headers (HSTS, CSP, nosniff, frame and referrer policies), no folder listings, blocks SEO/AI scrapers and attack tools, answers "not found" to WordPress/admin probes and hidden or config files, allows POST only to api/lead.php. In WordPress, use the host's or a security plugin's equivalents; the CSP must also allow the WordPress theme's own sources.
- [ ] Recommended: make the GitHub repository **private** (it holds client notes and email drafts), and turn on two-factor sign-in for GitHub, cPanel and GoHighLevel.

## Client review questionnaire (wellnessrva.com/client-revision/)
Not part of the WordPress port; mockup-site only.
- `client-revision/`: one question at a time. The client chooses "Looks good" or "Request a change" and edits the prefilled text. Answers autosave in their browser; "Send my answers" posts to `api/revision.php`.
- Questions and current content are generated: after changing emails, treatments or matches, run `node tools/build-emails.js && node tools/build-review.js && node tools/build-revision.js`.
- `api/revision.php` stores each submission in `api/_data/revisions/` (closed to browsers; same origin, honeypot and rate-limit checks as lead.php). Read them with `curl -H "X-Review-Key: <TF_PROXY_KEY>" https://wellnessrva.com/api/revisions.php`.
