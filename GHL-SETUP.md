# GoHighLevel setup: Treatment Finder emails (short version)

The website sends each lead's own 3 follow-up emails (subject and text) along with the lead. GHL saves them on the contact and sends them with 3 identical email steps. There are no branches, and nothing to update in GHL when the wording changes: the wording lives in GHL-EMAILS.md and the website.

```
Inbound webhook (from wellnessrva.com)
→ Create or update contact      (+ 6 new fields: the 3 follow-ups)
→ Add Treatment Finder tags     (done)
→ Notify clinic team            (done)
→ Email: Your treatment plan    (emails/00-plan.html)
→ Wait 2 days → Email: Follow-up 1   (emails/followup-1.html)
→ Wait 4 days → Email: Follow-up 2   (emails/followup-2.html)
→ Wait 6 days → Email: Follow-up 3   (emails/followup-3.html)
Goal: tag "tf-booked" added → workflow ends (online bookings get the tag from a small "Consultation booked" workflow; phone bookings are tagged by the front desk)
```

## Step 1: create the 6 fields and the tag (5 minutes, by hand)
The AI builder may not be able to create custom fields, so do this first.

**Settings › Custom Fields › Add Field** (Contact, in the same folder as the other Treatment Finder fields). Use these exact names:

| Field name | Type |
|---|---|
| TF Followup 1 Subject | Single line |
| TF Followup 1 Text | Multi line |
| TF Followup 2 Subject | Single line |
| TF Followup 2 Text | Multi line |
| TF Followup 3 Subject | Single line |
| TF Followup 3 Text | Multi line |

After saving, check each field's **key**. It should look like `contact.tf_followup_1_subject`. If GHL made it different, tell me and I'll match the templates.

**Settings › Tags:** create `tf-booked`.

**Workflow:** open the Inbound webhook trigger → **Fetch Sample Requests** → pick the newest test lead (it includes `tf_followup_1_subject` etc.) → **Save trigger**.

## Step 2: paste this into the GHL AI workflow builder

> Update the workflow "WellnessRVA - Treatment Finder Leads". Do not remove or change the existing steps.
>
> 1. In the existing "Create or update contact" step, also map these Inbound Webhook fields to contact custom fields: tf_followup_1_subject → TF Followup 1 Subject, tf_followup_1_text → TF Followup 1 Text, tf_followup_2_subject → TF Followup 2 Subject, tf_followup_2_text → TF Followup 2 Text, tf_followup_3_subject → TF Followup 3 Subject, tf_followup_3_text → TF Followup 3 Text.
> 2. After the step "Notify clinic team", add these steps in this order:
>    - Send Email named "Email: Your treatment plan", subject "Your Vita Pure treatment plan, {{contact.first_name}}"
>    - Wait 2 days
>    - Send Email named "Email: Follow-up 1", subject {{contact.tf_followup_1_subject}}
>    - Wait 4 days
>    - Send Email named "Email: Follow-up 2", subject {{contact.tf_followup_2_subject}}
>    - Wait 6 days
>    - Send Email named "Email: Follow-up 3", subject {{contact.tf_followup_3_subject}}
> 3. Add a goal event: when the contact tag "tf-booked" is added, end the workflow.
> 4. Leave the email bodies empty; I will paste them in. Keep the workflow in draft.

## Step 3: paste the 4 email bodies (10 minutes)
For each Send Email step: open it → switch the editor to **Code / HTML** (Design → Code editor, or the `</>` button) → paste the whole file → **Save action**.

| Step | File to paste | Preview text |
|---|---|---|
| Email: Your treatment plan | emails/00-plan.html | The treatments that fit what you'd like to improve, saved for you. |
| Email: Follow-up 1 | emails/followup-1.html | (leave empty) |
| Email: Follow-up 2 | emails/followup-2.html | (leave empty) |
| Email: Follow-up 3 | emails/followup-3.html | (leave empty) |

Open each file in VS Code, press Ctrl+A, Ctrl+C, and paste.

Also set **From name** `Vita Pure IV` and **From email** the clinic address (e.g. info@vitapureinfusions.com), the same for all four.

If GHL marks a `{{ }}` value in the pasted code as an error, delete it and insert the same value with the tag icon:
- Plan email: `{{inboundWebhookRequest.recommendations_html}}` → Inbound Webhook Trigger › recommendations_html
- Follow-ups: `{{contact.tf_followup_1_text}}` → Contact › TF Followup 1 Text (2 and 3 the same way)

## Step 4: test
1. **Publish.**
2. Fill in the finder on wellnessrva.com with **your own email**, or ask me for a test lead.
3. Check the plan email: the treatment list should be clean lines, not `<p>` codes.
4. To see follow-up 1 without waiting 2 days: set the first Wait to 1 minute, test, then set it back to 2 days.
5. If the follow-up shows `<p style=...>` codes instead of formatted text, send me a screenshot. I'll switch the follow-ups to plain text.
6. Delete the test contacts. Their names start with "Test Lead".

## Step 5: stop the emails when someone books (calendar)
GHL allows only **one goal per workflow**, so the main workflow keeps a single goal: tag **tf-booked** added → end. Online bookings add that tag automatically through a second, tiny workflow:

> Create a workflow named "WellnessRVA - Consultation booked". Trigger: Customer Booked Appointment, filtered to the calendar "Vita Pure's Personal Calendar". Action: Add contact tag "tf-booked". Nothing else.

Check that the trigger shows the right calendar and the tag is picked from the list (not typed), then publish. Keep the tf-booked goal as the **last step** of the main workflow, after Follow-up 3.

Tell the front desk: if a Treatment Finder lead books **by phone**, add the tag **tf-booked** to their contact. Online bookings are tagged automatically.

---

*The longer version (12 branches, 36 separate emails) is no longer needed. The individual files in emails/ (A1…L3) stay as previews for the client's review.*

## Security: only accept leads from the website
The form no longer posts to GoHighLevel directly. It posts to the site's own script (api/lead.php), which:
- blocks bots
- limits each visitor to 5 submissions an hour
- checks the fields
- adds the follow-up emails on the server

It also adds a secret value, `tf_key`, to every lead. Two settings switch this on:

1. **GitHub** (repo › Settings › Secrets and variables › Actions › New repository secret):
   - `TF_PROXY_KEY`: the key Claude gave you in chat (never put it in a file in this repo)
   - `TF_GHL_WEBHOOK_URL`: the Inbound Webhook URL from the workflow trigger
   Then tell Claude to redeploy (or re-run the latest "Deploy to GoDaddy" run).
2. **GHL** › workflow: right under the Inbound webhook trigger, an **If/Else** step named "Check website key": **Match** = Inbound Webhook Trigger › `tf_key` **is** the same key → all the existing steps. **None** → END. (This GHL account has no filter option on the webhook trigger, so the If/Else does the job.) Done 2026-12-15.

From then on, anything sent straight to the webhook address without the key goes down the None branch and ends: no contact, no emails. (Each such request still counts as one premium-trigger run.)

If the webhook address ever leaks or spam gets through: in GHL create a new Inbound Webhook trigger (new URL), update the `TF_GHL_WEBHOOK_URL` secret, redeploy, and pick a new mapping reference.
