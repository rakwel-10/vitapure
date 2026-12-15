# GoHighLevel setup: Treatment Finder emails

Everything happens in one workflow, **WellnessRVA - Treatment Finder Leads**. The finished workflow looks like this:

```
Inbound webhook (from wellnessrva.com)
→ Create or update contact            (done)
→ Add Treatment Finder tags           (done: dynamic, Inbound Webhook Trigger › tags)
→ Notify clinic team                  (done; recipient = you for now)
→ Send Email: "Your treatment plan"   (new: emails/00-plan.html)
→ If/Else on nurture_tag              (new: 12 branches, A-L)
     each branch: Wait 2 days → Email 1 → Wait 4 days → Email 2 → Wait 6 days → Email 3
Goal: tag "tf-booked" added → leaves the workflow (no more follow-ups)
```

The website decides which branch a lead takes. It sends `nurture_tag`, the email group of the **first concern they picked**, so each person gets one series, not several.

## 0. Before you start
1. **Create one tag:** `tf-booked` (Settings › Tags, in the "WellnessRVA - Treatment Finder" category). The front desk adds it to a contact when that person books. It stops the follow-up emails.
2. **Refresh the sample data:** open the **Inbound webhook** trigger → **Fetch Sample Requests**, pick the newest test lead (it contains `nurture_tag`), then **Save trigger**. Without this, `nurture_tag` won't appear in the menus.
3. **Check the sender:** Settings › Email Services should have a sending domain for Vita Pure (for example mail.vitapureinfusions.com). Ideally emails come from a Vita Pure address, not a generic one.

## 1. The "Your treatment plan" email
1. Click **+** under "Notify clinic team" → **Send Email**.
2. **Action name:** `Email: Your treatment plan`
3. **From name:** `Vita Pure IV` · **From email:** the clinic address, e.g. info@vitapureinfusions.com
4. **Subject:** `Your Vita Pure treatment plan, ` then insert **Contact › First Name** with the tag icon.
5. **Preview text:** `The treatments that fit what you'd like to improve, saved for you.`
6. **Message:** switch the editor to **Code / HTML** (in the builder: "Design" → "Code editor", or the `</>` button). Open `emails/00-plan.html` in VS Code, select all, copy, and paste.
7. In the pasted email, find `{{inboundWebhookRequest.recommendations_html}}` in the grey box. If GHL marks it as an error, delete it and insert **Inbound Webhook Trigger › recommendations_html** with the tag icon at the same spot.
8. **Save action.**

## 2. The follow-up branches
1. Click **+** under the plan email → **If/Else**. Name it `Which follow-up series?`
2. Add **12 branches**. For each one:
   - **Branch name:** the letter and group, e.g. `A - aging`
   - **Condition:** Inbound Webhook Trigger › **nurture_tag** · **is** · the tag, e.g. `tf-aging`
3. Leave the **None** branch (no concern group) empty. Those leads still got the plan email.

| Branch | nurture_tag | Email files |
|---|---|---|
| A | tf-aging | A1, A2, A3 |
| B | tf-pigment | B1, B2, B3 |
| C | tf-redness-veins | C1, C2, C3 |
| D | tf-acne-texture | D1, D2, D3 |
| E | tf-contouring | E1, E2, E3 |
| F | tf-cellulite | F1, F2, F3 |
| G | tf-weight-loss | G1, G2, G3 |
| H | tf-hair-removal | H1, H2, H3 |
| I | tf-lashes-brows-lips | I1, I2, I3 |
| J | tf-pelvic | J1, J2, J3 |
| K | tf-hormones | K1, K2, K3 |
| L | tf-wellness-iv | L1, L2, L3 |

4. In each branch add, in order:
   - **Wait** 2 days → **Send Email** (file …1)
   - **Wait** 4 days → **Send Email** (file …2)
   - **Wait** 6 days → **Send Email** (file …3)

   For each Send Email, paste the HTML file the same way as in step 1. Copy the **subject** and **preview text** from `emails/index.html` (open it in a browser; it lists all 37 with previews).
5. **Shortcut:** build branch A completely, then use **Copy / Duplicate** on its steps for the other branches, and swap the email contents.

## 3. Stop when someone books
1. In the workflow, **+** → **Goal Event** (it can sit at the end, or use the workflow's goal setting).
2. **Goal:** Contact tag **added** = `tf-booked`.
3. **If the goal is met:** End this workflow.

Tell the front desk: when a Treatment Finder lead books, add the tag **tf-booked** to their contact.

## 4. Test, then go live
1. **Publish** the workflow.
2. Ask me for a test lead, or fill in the finder on wellnessrva.com with **your own email** (picking Dark Spots first, for example).
3. Check:
   - the plan email arrives, and the treatment list shows as clean lines (no `<p>` codes)
   - the contact is in branch B in the workflow's **Enrollment history**, waiting 2 days
4. To check the follow-ups without waiting: temporarily set branch B's first Wait to 1 minute, test, then set it back to 2 days.
5. Delete the test contacts.

## If GHL's AI builder can do the skeleton
You can paste this into the workflow AI assistant to create the empty structure, then paste in the emails:

> In the workflow "WellnessRVA - Treatment Finder Leads", after the step "Notify clinic team", add a Send Email step named "Email: Your treatment plan". After it add an If/Else step named "Which follow-up series?" that branches on the Inbound Webhook Trigger field nurture_tag, with 12 branches where nurture_tag is exactly: tf-aging, tf-pigment, tf-redness-veins, tf-acne-texture, tf-contouring, tf-cellulite, tf-weight-loss, tf-hair-removal, tf-lashes-brows-lips, tf-pelvic, tf-hormones, tf-wellness-iv. In every branch add: Wait 2 days, Send Email, Wait 4 days, Send Email, Wait 6 days, Send Email. Leave the email contents empty. Add a goal event: contact tag added "tf-booked" ends the workflow. Do not publish.
