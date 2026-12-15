# WellnessRVA Treatment Finder: GoHighLevel emails (draft)

Draft for review. Nothing here is live until it is pasted into GoHighLevel and the workflows are published.

**How to insert the personal details.** In GHL's email editor, use the custom values button (the tag or `{{ }}` icon):
- `{{contact.first_name}}`: Contact > First Name
- `{{inboundWebhookRequest.…}}`: Inbound Webhook Trigger > the field name

If GHL shows a slightly different code after you pick a value from the menu, use what GHL shows.

Every email below:
- comes from **Vita Pure IV** and replies to the clinic inbox
- ends with the clinic footer: Vita Pure IV · 7110 Forest Ave, Suite 100, Richmond, VA 23226 · 804-410-1413, plus GHL's unsubscribe link

Booking link (GoHighLevel consultation calendar), used by every **Book** button:
`https://app.vitapureinfusions.com/widget/bookings/vita-pure-personal-calendar-pd1anodtt`

---

## 1. Team notification
Workflow: **WellnessRVA - Treatment Finder Leads**, step "Notify clinic team" (Send Internal Notification > Email).

**To:** the front desk or clinic inbox (the client to confirm who)
**Subject:** New Treatment Finder lead: {{contact.first_name}} {{contact.last_name}}

> New lead from the website Treatment Finder. Please call or text within one business day.
>
> **Name:** {{contact.first_name}} {{contact.last_name}}
> **Phone:** {{contact.phone}}
> **Email:** {{contact.email}}
> **Model picked:** {{inboundWebhookRequest.model_selected}}
> **Areas:** {{inboundWebhookRequest.areas}}
> **Newsletter opt-in:** {{inboundWebhookRequest.newsletter_opt_in}} · **SMS opt-in:** {{inboundWebhookRequest.sms_opt_in}}
>
> **What they'd like to improve and what the website recommended:**
> {{inboundWebhookRequest.recommendations_summary}}
>
> The full list is also on the contact record, in the Treatment Finder fields.

---

## 2. "Your treatment plan" email to the lead
Same workflow. Add **Send Email** after "Add Treatment Finder tags", with no wait.

This replies to the lead's own request, so it goes to everyone, whether or not they ticked an opt-in.

**Subject:** Your Vita Pure treatment plan, {{contact.first_name}}
**Preview text:** The treatments that fit what you'd like to improve, saved for you.

> Hi {{contact.first_name}},
>
> Thank you for using the Vita Pure Treatment Finder. Here is the plan you just built, so you can come back to it anytime.
>
> {{inboundWebhookRequest.recommendations_html}}
>
> These are starting points, not a diagnosis. At your consultation, a Vita Pure medical provider meets with you face to face, reviews your goals and confirms the right plan for you.
>
> **[Book a consultation]** (the Boulevard link)
>
> Prefer to talk first? Call or text us at 804-410-1413. Someone from our team will also reach out soon.
>
> The Vita Pure team

**Test check:** send the test lead and look at the email. If the treatment list shows `<p>` or `<br>` as text instead of formatting, switch it to `{{inboundWebhookRequest.recommendations_summary}}`, which is plain text with one concern per line, and tell me.

---

## 3. Nurture series (one per concern tag)

### How it's set up in GHL (decided; the client can still change it)
- **One series per lead:** only the group of the **first concern they picked**, their top priority. The website sends it as `nurture_tag`, e.g. `tf-pigment`. Every concern tag is still added to the contact, so you can segment later.
- **Who gets it:** every Treatment Finder lead. The form's fine print says Vita Pure may email them "about your consultation and the treatments you picked", and every email has an unsubscribe link. The newsletter checkbox is kept for the general newsletter.
- **Where it lives:** in the same workflow, "WellnessRVA - Treatment Finder Leads". The website sends the lead's 3 follow-ups (`tf_followup_1_subject`, `tf_followup_1_text`, … built from this file by tools/build-emails.js into js/tf-emails.js). GHL saves them on the contact and sends them: Wait 2 days → Follow-up 1 → Wait 4 days → Follow-up 2 → Wait 6 days → Follow-up 3. To change wording, edit this file and run `node tools/build-emails.js`.
- **Stop rule:** the team adds the tag **tf-booked** when the person books, and a workflow Goal ends the series. Bookings happen in Boulevard, which GHL can't see.
- Step-by-step setup: GHL-SETUP.md. Email templates to paste: emails/00-plan.html and emails/followup-1/2/3.html.

Each email is short on purpose: one idea and one button. Every treatment named is one that Vita Pure's own service page says treats that concern.

---

### tf-aging: lines, wrinkles, volume, sagging or crepey skin
**Email 1** (day 2)
Subject: Why lines show up, and what actually helps
> Hi {{contact.first_name}}, you told us you'd like to soften signs of aging. Lines form two ways: from muscles that crease the skin over and over, and from collagen that thins with time. That's why the best plans often combine two approaches. BOTOX® and similar injectables relax the muscles behind forehead lines, frown lines and crow's feet. Collagen treatments such as RF Microneedling, Morpheus8, Exion Face and the HALO TRIBRID laser rebuild firmness from underneath.
> [See your options] → book link

**Email 2** (day 6)
Subject: Lifted, without needles or surgery
> If you'd rather skip injections, EmFace may be a fit. Paddles on the cheeks and forehead tone the facial muscles and firm the skin in the same session, for a sculpted look with no needles and no surgery. For loose skin under the chin and on the neck, Exion Face uses radiofrequency and ultrasound and is pain-free.
> [Ask about EmFace] → book link

**Email 3** (day 12)
Subject: Your provider will build the plan with you
> Every face ages differently, so there's no one-size plan. At your consultation, a Vita Pure medical provider looks at your skin, listens to what bothers you most, and recommends the treatments and order that make sense for you. You'll leave with a clear plan, and no pressure.
> [Book a consultation] · Call or text 804-410-1413

### tf-pigment: dark spots, sun damage, melasma, uneven tone
**Email 1**
Subject: Where dark spots come from
> Hi {{contact.first_name}}, most dark spots and uneven tone come from sun exposure that adds up over years, plus hormones in the case of melasma. The good news: pigment is one of the most treatable skin concerns. At Vita Pure, BBL HEROic, the MOXI laser and the HALO TRIBRID laser all target it, and medical-grade peels help too.
> [See your options]

**Email 2**
Subject: MOXI: the gentle laser you can do any season
> The MOXI laser lifts sun damage and pigment and refreshes tone and texture. It's safe for all skin types and can be done all year round, so you don't have to wait for winter to start.
> [Ask about MOXI]

**Email 3**
Subject: Let's find the right fit for your skin
> Your skin type and the kind of pigment decide which treatment works best. A Vita Pure provider will look at your skin in person and recommend the right option, or a combination.
> [Book a consultation] · 804-410-1413

### tf-redness-veins: redness, rosacea, spider veins, red spots
**Email 1**
Subject: Redness and tiny veins can be treated
> Hi {{contact.first_name}}, broken capillaries, spider veins, red spots and flushing are small blood vessels showing through the skin. Light and laser treatments can close them. Vita Pure offers ClearV, a precise vein laser, and BBL HEROic, which also evens out overall redness.
> [See your options]

**Email 2**
Subject: ClearV: no needles, little to no downtime
> ClearV closes broken capillaries, spider veins and red spots on the face or body, with no needles and little to no downtime. Most people go straight back to their day.
> [Ask about ClearV]

**Email 3**
Subject: A quick look is all it takes
> Your provider will look at the redness or veins in person and tell you which treatment fits and how many visits to expect.
> [Book a consultation] · 804-410-1413

### tf-acne-texture: acne, scarring, pores, dull or uneven texture
**Email 1**
Subject: Clearer, smoother skin starts here
> Hi {{contact.first_name}}, breakouts, scarring, large pores and rough texture each call for a different approach. Facials and medical-grade peels, such as HydraFacial, DiamondGlow and the VI Peel, clear pores and brighten the skin. RF Microneedling and Morpheus8 rebuild collagen to smooth acne scars.
> [See your options]

**Email 2**
Subject: What RF Microneedling actually does
> Fine needles and radiofrequency heat reach below the surface and prompt your skin to make new collagen. Over a series of sessions, scars, pores and texture look smoother and the skin feels firmer.
> [Ask about RF Microneedling]

**Email 3**
Subject: Your skin, your plan
> Acne-prone skin needs a plan that won't cause flare-ups. A Vita Pure provider will look at your skin and build the right mix of treatments with you.
> [Book a consultation] · 804-410-1413

### tf-contouring: stubborn fat, loose skin, jawline, muscle tone
**Email 1**
Subject: Firmer, more defined, no surgery
> Hi {{contact.first_name}}, stubborn areas often hold on even with good habits. Exion Body uses radiofrequency and ultrasound to break down stubborn fat and firm loose skin. Patients compare it to a warm stone massage. For the jawline and lower face, EmFace and Morpheus8 add definition.
> [See your options]

**Email 2**
Subject: Tightening loose skin
> Loose skin needs collagen, not just fat loss. Morpheus8 reaches up to 8mm deep to tighten skin on the face and body, and Exion Body firms as it works.
> [Ask about body contouring]

**Email 3**
Subject: Let's map out your areas
> Your provider will look at each area with you and suggest the treatment, or combination, that gets you closest to your goal.
> [Book a consultation] · 804-410-1413

### tf-cellulite: cellulite and stretch marks
**Email 1**
Subject: Smoother skin on the areas you care about
> Hi {{contact.first_name}}, cellulite is very common and isn't about fitness. It comes from how skin and the tissue underneath are structured. Emtone uses heat and pressure together to smooth cellulite and firm the skin on the arms, stomach, thighs, love handles and buttocks.
> [Ask about Emtone]

**Email 2**
Subject: And for stretch marks
> Stretch marks respond to collagen-building treatment. Morpheus8 reaches deep into the skin to smooth stretch marks and texture on the body.
> [Ask about Morpheus8]

**Email 3**
Subject: A plan for your areas
> Your provider will recommend the right treatment, or combination, for your areas, and how many sessions to expect.
> [Book a consultation] · 804-410-1413

### tf-weight-loss: medical weight loss
**Email 1**
Subject: Weight loss with medical support
> Hi {{contact.first_name}}, Vita Pure's medical weight loss programs use semaglutide or tirzepatide. They quiet food cravings and help you feel full sooner, and the Vita Pure medical team gives and monitors your weekly injections.
> [Learn about the program] → the semaglutide page

**Email 2**
Subject: Support beyond the injection
> Many patients add vitamin shots such as the MIC Skinny Shot, or IV therapy for energy and hydration while they're losing weight. Your provider can talk you through what fits.
> [See your options]

**Email 3**
Subject: Is it right for you?
> Weight loss medication isn't for everyone. Your provider will review your health history and goals with you at a consultation and give you an honest answer.
> [Book a consultation] · 804-410-1413

### tf-hair-removal: unwanted hair
**Email 1**
Subject: Done with shaving?
> Hi {{contact.first_name}}, laser hair removal permanently disables hair follicles, with little to no pain. It works on the face, underarms, bikini area, arms, legs and more.
> [Ask about laser hair removal]

**Email 2**
Subject: Why it takes a few sessions
> Hair grows in cycles, and the laser works on hairs in their growing phase. A short series of sessions catches every follicle. Need smooth skin sooner? Waxing keeps it smooth for up to six weeks.
> [See your options]

**Email 3**
Subject: Let's plan your sessions
> Your provider will check your skin and hair type and lay out how many sessions you'll need.
> [Book a consultation] · 804-410-1413

### tf-lashes-brows-lips: lashes, brows and lips
**Email 1**
Subject: Wake up with lashes and brows done
> Hi {{contact.first_name}}, a lash lift and tint gives fuller, curled lashes that last 6 to 8 weeks, with no extensions to look after. Brow shaping, tinting and waxing frame the face.
> [Book lashes and brows]

**Email 2**
Subject: Fuller, natural-looking lips
> Dermal fillers add shape and volume to thin lips, and the goal is always a natural look. For dry lips, a facial treatment can help too.
> [Ask about lip filler]

**Email 3**
Subject: A small change, a big difference
> Not sure where to start? Your provider will talk through what you'd like to change and suggest the simplest way to get there.
> [Book a consultation] · 804-410-1413

### tf-pelvic: bladder control and pelvic floor
**Email 1**
Subject: Bladder leaks are common, and treatable
> Hi {{contact.first_name}}, leaks when you laugh, sneeze or exercise, or a sudden urge to go, often come from a weakened pelvic floor. Emsella strengthens those muscles while you sit, fully clothed. Nothing is internal.
> [Learn about Emsella] → emsellarva.com

**Email 2**
Subject: What an Emsella session is like
> You sit on the Emsella chair while it creates thousands of deep pelvic floor contractions, like a workout you couldn't do on your own. You stay dressed and go back to your day afterwards.
> [Ask about Emsella]

**Email 3**
Subject: A private conversation
> We know this can be hard to bring up. Your consultation is private, and your provider will answer your questions plainly.
> [Book a consultation] · 804-410-1413

### tf-hormones: hormones, menopause, mood, sleep, libido
**Email 1**
Subject: When your hormones feel off
> Hi {{contact.first_name}}, low energy, poor sleep, mood swings, low libido and menopause symptoms often trace back to hormones. Vita Pure offers bioidentical hormone pellets (Purepell), dosed from your own lab results.
> [Learn about HRT]

**Email 2**
Subject: Steady, not up and down
> Pellets release hormones steadily for months, so there are no daily pills or creams to remember. Your provider adjusts your dose based on follow-up labs.
> [Ask about hormone pellets]

**Email 3**
Subject: It starts with your labs
> Your plan starts with a consultation and lab work, so your treatment is based on your numbers, not guesswork.
> [Book a consultation] · 804-410-1413

### tf-wellness-iv: energy, hydration, immunity, recovery, focus
**Email 1**
Subject: Feel like yourself again
> Hi {{contact.first_name}}, IV therapy delivers vitamins, minerals and fluids straight into the bloodstream while you relax in a private suite. Drips range from hydration and immune support to NAD+ for focus and Recovery & Performance for workouts.
> [See IV drips]

**Email 2**
Subject: Short on time? Try a vitamin shot
> Vitamin shots such as B12, Biotin, Vitamin D and the Tri-Immune Boost take just a few minutes. Each one is matched to a specific need.
> [See vitamin shots]

**Email 3**
Subject: Find the right drip for you
> Not sure which drip fits? Your provider will ask about your energy, sleep and goals and recommend one, or build a plan.
> [Book now] · 804-410-1413

---

## For the client to approve
1. Who receives the team notification.
2. The wording of the plan email and each nurture email.
3. Several concerns per lead: set to the first concern picked only. Change if they prefer every series, spaced out.
4. Stop rule: the team adds the tf-booked tag when someone books.
5. Brand names (BOTOX®, Purepell, MOXI, HALO TRIBRID, Morpheus8 and so on): check they match how Vita Pure is allowed to advertise them.
