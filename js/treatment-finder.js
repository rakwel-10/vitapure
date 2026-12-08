/* ==========================================================================
   Vita Pure IV: Treatment Finder (virtual consultation)
   [REVAMP:ADDED] index.html only. Renders inside <div id="treatment-finder">.

   Flow (all inside the section, no page loads until the final redirect):
     intro -> body explorer (front / back / face close-up) -> concern picker
     -> selections summary -> contact form -> POST to GoHighLevel -> redirect.

   WHERE TO EDIT
     1. TF_CONFIG          brand name, avatar, GoHighLevel webhook, thank-you URL
     2. CONSULTATION_DATA  body regions, concern lists, hotspot positions
     3. css/treatment-finder.css  brand colors and fonts (top of file)
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------
     1. SETTINGS
     ------------------------------------------------------------------ */
  var TF_CONFIG = {
    BRAND_NAME: "Vita Pure IV",
    // Shown in a circle on the welcome screen. A square photo of the provider works best.
    PROVIDER_AVATAR_URL: "assets/img/logo.png",
    // GoHighLevel: Automation > Workflows > Trigger "Inbound Webhook" > copy the URL here.
    // While this is not a real URL, the form logs its payload to the browser console and
    // still redirects, so the whole flow can be tested.
    GHL_WEBHOOK_URL: "PASTE_GHL_INBOUND_WEBHOOK_URL_HERE",
    // Where visitors go after submitting. thank-you.html is a mockup page in this repo.
    THANK_YOU_REDIRECT_URL: "thank-you.html",
    PRIVACY_URL: "https://www.vitapureinfusions.com/privacy-policy/",
    REQUEST_TIMEOUT_MS: 8000, // stop waiting for GoHighLevel after this and redirect anyway
    MIN_FILL_MS: 2500 // submissions faster than this after the form appears are treated as bots
  };

  /* ------------------------------------------------------------------
     2. CONSULTATION DATA
     regions:  id -> { label, concerns[] }. Only concerns that Vita Pure's own service
               pages say they treat, for that body area (checked 2026-12-08). Don't add one the clinic can't treat.
     views:    front / back / head. Each hotspot: { region, x, y } with x / y as a percentage
               of the drawing (0-100). A hotspot with zoom: "head" opens the face close-up.
     ------------------------------------------------------------------ */
  var CONSULTATION_DATA = {
    female: {
      label: "Female",
      regions: {
        face_upper: { label: "Upper Face", concerns: ["Fine Lines", "Wrinkles", "Forehead Lines", "Frown Lines (11's)", "Sagging Skin", "Loss of Facial Volume", "Acne", "Acne Scarring", "Uneven Skin Tone", "Uneven Skin Texture", "Large Pores", "Hyperpigmentation", "Melasma", "Dark Spots", "Sun Damage"] },
        eyes: { label: "Eyes, Lashes & Brows", concerns: ["Crow's Feet", "Short or Thin Lashes", "Thin or Undefined Brows", "Unwanted Brow Hair"] },
        face_mid: { label: "Midface", concerns: ["Fine Lines", "Wrinkles", "Sagging Skin", "Loss of Facial Volume", "Undefined Cheekbones", "Lack of Muscle Tone", "Acne", "Acne Scarring", "Uneven Skin Tone", "Uneven Skin Texture", "Large Pores", "Clogged Pores", "Hyperpigmentation", "Melasma", "Dark Spots", "Sun Damage", "Unwanted Hair"] },
        face_lower: { label: "Lower Face", concerns: ["Fine Lines", "Wrinkles", "Sagging Skin", "Undefined Jawline", "Excess Fat", "Loss of Facial Volume", "Acne", "Acne Scarring", "Uneven Skin Tone", "Uneven Skin Texture", "Large Pores", "Clogged Pores", "Hyperpigmentation", "Melasma", "Dark Spots", "Sun Damage", "Unwanted Hair"] },
        lips_chin: { label: "Lips & Chin", concerns: ["Lip Enhancement", "Thin Lips", "Dry Lips", "Unwanted Lip or Chin Hair"] },
        neck: { label: "Neck", concerns: ["Fine Lines", "Wrinkles", "Sagging Skin", "Loose Skin Under the Chin", "Acne", "Acne Scarring", "Uneven Skin Tone", "Uneven Skin Texture", "Large Pores", "Sun Damage", "Unwanted Hair"] },
        wellness: { label: "Overall Wellness", concerns: ["Fatigue or Low Energy", "Weight Loss", "Dehydration", "Hormone Imbalance", "Menopause Symptoms", "Low Libido", "Mood Swings", "Poor Sleep", "Brain Fog", "Immune Support", "Inflammation", "Athletic Recovery", "Hair, Skin & Nail Health"] },
        arms: { label: "Arms", concerns: ["Sagging Skin", "Wrinkles", "Stretch Marks", "Cellulite", "Uneven Skin Tone", "Uneven Skin Texture", "Sun Damage", "Unwanted Arm Hair", "Unwanted Underarm Hair"] },
        hands: { label: "Hands", concerns: ["Fine Lines", "Wrinkles", "Sagging Skin", "Uneven Skin Texture", "Sun Damage", "Unwanted Hair"] },
        abdomen: { label: "Abdomen", concerns: ["Excess Fat", "Weight Loss", "Loose Skin", "Stretch Marks", "Cellulite", "Lack of Muscle Tone", "Wrinkles", "Unwanted Hair"] },
        flanks: { label: "Flanks & Love Handles", concerns: ["Loose Skin", "Cellulite", "Uneven Skin Texture"] },
        pelvic: { label: "Pelvic Floor & Bikini", concerns: ["Urinary Incontinence (Bladder Leaks)", "Frequent or Sudden Urge to Urinate", "Weak Pelvic Floor", "Unwanted Bikini Hair"] },
        upper_back: { label: "Back", concerns: ["Excess Fat", "Sagging Skin", "Wrinkles", "Acne", "Acne Scarring", "Uneven Skin Tone", "Sun Damage", "Unwanted Hair"] },
        buttocks: { label: "Buttocks", concerns: ["Excess Fat Under the Buttocks", "Cellulite", "Sagging Skin", "Stretch Marks", "Uneven Skin Texture", "Unwanted Hair"] },
        thighs: { label: "Thighs", concerns: ["Excess Fat", "Cellulite", "Sagging Skin", "Stretch Marks", "Lack of Muscle Tone", "Uneven Skin Texture", "Sun Damage", "Unwanted Hair"] },
        legs: { label: "Knees & Lower Legs", concerns: ["Excess Fat", "Sagging Skin", "Lack of Muscle Tone", "Unwanted Hair"] }
      },
      views: {
        front: {
          art: "femaleFront",
          hotspots: [
            { region: "head", zoom: "head", x: 50, y: 7 },
            { region: "wellness", x: 50, y: 24 },
            { region: "arms", x: 71, y: 31.5 },
            { region: "hands", x: 74, y: 52 },
            { region: "abdomen", x: 50, y: 35.5 },
            { region: "flanks", x: 35, y: 42.5 },
            { region: "pelvic", x: 50, y: 49.5 },
            { region: "thighs", x: 59, y: 60 },
            { region: "legs", x: 59, y: 79 }
          ]
        },
        back: {
          art: "femaleBack",
          hotspots: [
            { region: "head", zoom: "head", x: 50, y: 7 },
            { region: "upper_back", x: 50, y: 26 },
            { region: "arms", x: 29.5, y: 33 },
            { region: "hands", x: 26, y: 52.5 },
            { region: "flanks", x: 38, y: 44 },
            { region: "buttocks", x: 59, y: 50 },
            { region: "thighs", x: 41, y: 60 },
            { region: "legs", x: 41, y: 79 }
          ]
        },
        head: {
          art: "femaleHead",
          hotspots: [
            { region: "face_upper", x: 50, y: 26 },
            { region: "eyes", x: 65.5, y: 41.7 },
            { region: "face_mid", x: 37, y: 50 },
            { region: "face_lower", x: 68, y: 61 },
            { region: "lips_chin", x: 50, y: 67 },
            { region: "neck", x: 50, y: 82 }
          ]
        }
      }
    },

    male: {
      label: "Male",
      regions: {
        face_upper: { label: "Upper Face", concerns: ["Fine Lines", "Wrinkles", "Forehead Lines", "Frown Lines (11's)", "Crow's Feet", "Sagging Skin", "Loss of Facial Volume", "Acne", "Acne Scarring", "Uneven Skin Tone", "Uneven Skin Texture", "Large Pores", "Hyperpigmentation", "Dark Spots", "Sun Damage"] },
        face_mid: { label: "Midface", concerns: ["Fine Lines", "Wrinkles", "Sagging Skin", "Loss of Facial Volume", "Undefined Cheekbones", "Lack of Muscle Tone", "Acne", "Acne Scarring", "Uneven Skin Tone", "Uneven Skin Texture", "Large Pores", "Clogged Pores", "Hyperpigmentation", "Dark Spots", "Sun Damage", "Unwanted Hair"] },
        face_lower: { label: "Lower Face", concerns: ["Fine Lines", "Wrinkles", "Sagging Skin", "Undefined Jawline", "Excess Fat", "Loss of Facial Volume", "Acne", "Acne Scarring", "Uneven Skin Tone", "Uneven Skin Texture", "Large Pores", "Clogged Pores", "Hyperpigmentation", "Dark Spots", "Sun Damage", "Unwanted Hair"] },
        neck: { label: "Neck", concerns: ["Fine Lines", "Wrinkles", "Sagging Skin", "Loose Skin Under the Chin", "Acne", "Acne Scarring", "Uneven Skin Tone", "Uneven Skin Texture", "Large Pores", "Sun Damage", "Unwanted Hair"] },
        wellness: { label: "Overall Wellness", concerns: ["Fatigue or Low Energy", "Weight Loss", "Dehydration", "Hormone Imbalance", "Low Libido", "Loss of Muscle Mass", "Low Mood", "Poor Sleep", "Brain Fog", "Immune Support", "Inflammation", "Athletic Recovery"] },
        arms: { label: "Arms", concerns: ["Sagging Skin", "Wrinkles", "Stretch Marks", "Uneven Skin Tone", "Uneven Skin Texture", "Sun Damage", "Unwanted Arm Hair", "Unwanted Underarm Hair"] },
        hands: { label: "Hands", concerns: ["Fine Lines", "Wrinkles", "Sagging Skin", "Uneven Skin Texture", "Sun Damage", "Unwanted Hair"] },
        abdomen: { label: "Abdomen", concerns: ["Excess Fat", "Weight Loss", "Loose Skin", "Stretch Marks", "Lack of Muscle Tone", "Wrinkles", "Unwanted Hair"] },
        flanks: { label: "Flanks & Love Handles", concerns: ["Loose Skin", "Cellulite", "Uneven Skin Texture"] },
        upper_back: { label: "Back", concerns: ["Excess Fat", "Sagging Skin", "Wrinkles", "Acne", "Acne Scarring", "Uneven Skin Tone", "Sun Damage", "Unwanted Hair"] },
        buttocks: { label: "Buttocks", concerns: ["Excess Fat Under the Buttocks", "Cellulite", "Sagging Skin", "Stretch Marks", "Uneven Skin Texture", "Unwanted Hair"] },
        thighs: { label: "Thighs", concerns: ["Excess Fat", "Cellulite", "Sagging Skin", "Stretch Marks", "Lack of Muscle Tone", "Uneven Skin Texture", "Sun Damage", "Unwanted Hair"] },
        legs: { label: "Knees & Lower Legs", concerns: ["Excess Fat", "Sagging Skin", "Lack of Muscle Tone", "Unwanted Hair"] }
      },
      views: {
        front: {
          art: "maleFront",
          hotspots: [
            { region: "head", zoom: "head", x: 50, y: 7 },
            { region: "wellness", x: 50, y: 20 },
            { region: "arms", x: 75, y: 37.5 },
            { region: "hands", x: 77, y: 51 },
            { region: "abdomen", x: 50, y: 37 },
            { region: "flanks", x: 35, y: 44.5 },
            { region: "thighs", x: 59, y: 62 },
            { region: "legs", x: 60, y: 80 }
          ]
        },
        back: {
          art: "maleBack",
          hotspots: [
            { region: "head", zoom: "head", x: 50, y: 7 },
            { region: "upper_back", x: 50, y: 25 },
            { region: "arms", x: 25, y: 36 },
            { region: "hands", x: 23, y: 52.5 },
            { region: "flanks", x: 36, y: 44 },
            { region: "buttocks", x: 59, y: 52 },
            { region: "thighs", x: 41, y: 61 },
            { region: "legs", x: 41, y: 80 }
          ]
        },
        head: {
          art: "maleHead",
          hotspots: [
            { region: "face_upper", x: 50, y: 26 },
            { region: "face_mid", x: 37, y: 50 },
            { region: "face_lower", x: 68, y: 61 },
            { region: "neck", x: 50, y: 82 }
          ]
        }
      }
    }
  };

  /* Body figures (inline SVG, no external images). The full-body silhouettes are traced from the
     client-supplied reference (flat peach, no outlines); the back view is the same silhouette mirrored.
     The face close-ups are drawn to match. Colours come from CSS: --tf-skin (via currentColor) and
     --tf-skin-shade (hair in the face view). Hotspot x / y above are percentages of these viewBoxes. */
  var TF_ART = {
  "femaleFront": "<svg viewBox=\"0 0 200 490\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M95.9,6.7C98.6,6.2 101.3,5.6 104.1,6C106.8,6.4 110.2,7.8 112.5,9C114.8,10.2 116.6,11.9 117.9,13.1C119.2,14.2 119.1,13.9 120.2,15.9C121.3,17.9 123.5,18.6 124.3,25.1C125,31.7 124.7,49.8 124.6,55.2C124.6,60.5 124.7,56.5 123.9,57.5C123.2,58.4 122,60.1 120.2,60.8C118.4,61.5 114.8,61.2 113.3,61.6C111.8,62 111.6,61.8 111,63.1C110.3,64.3 109.4,67 109.4,69C109.4,71 110,73.4 111,75C112,76.7 111,76.8 115.6,78.7C120.2,80.6 134.3,84.6 138.7,86.4C143.1,88.3 141.2,88.4 142.2,89.8C143.1,91.1 143.7,91.3 144.3,94.4C145,97.5 145.4,95.9 146.2,108.2C147,120.6 147.7,154.8 149,168.3C150.3,181.7 153.1,182.1 154.1,189C155,196 154.8,201.7 154.6,209.8C154.5,217.9 153.3,228.7 153.1,237.5C152.9,246.3 154.1,257.1 153.5,262.9C152.9,268.7 150.7,269.9 149.4,272.1C148.1,274.3 146.6,275.2 145.6,276C144.6,276.8 144.1,277.2 143.3,276.9C142.5,276.6 141,277.9 140.6,274.4C140.3,270.9 141.1,259.8 141.1,256C141,252.1 140,254.4 140.4,251.3C140.9,248.3 143.5,242.1 143.8,237.5C144,232.9 142.2,226.4 141.8,223.6C141.3,220.9 141.5,221.7 141,221.2C140.5,220.8 139.1,218 138.7,221.1C138.3,224.2 138.9,233.6 138.6,239.8C138.4,246 138.2,247.9 137,258.3C135.8,268.7 132.6,290.2 131.2,302.1C129.8,314.1 129,322.9 128.5,329.8C128.1,336.7 128.2,337.9 128.6,343.7C129,349.4 130.8,356.8 131.1,364.4C131.5,372.1 132.1,378.7 130.6,389.8C129.1,401 124,421.4 122.1,431.4C120.2,441.4 119.7,445.2 119.2,449.8C118.8,454.5 118.3,455.1 119.2,459.1C120.2,463.1 123.8,470.4 124.8,473.8C125.9,477.3 125.6,478.5 125.6,479.9C125.6,481.2 125.3,481.1 124.8,481.7C124.3,482.3 124.5,482.9 122.5,483.3C120.6,483.7 115.6,484 113.3,484C111,483.9 109.8,483.6 108.7,482.9C107.6,482.2 106.9,487.3 106.8,479.9C106.7,472.4 108.1,457.2 108.1,438.3C108.2,419.5 107.1,382.9 107.1,366.8C107.1,350.6 108,350.2 108.1,341.4C108.2,332.5 108.4,324.4 107.8,313.7C107.1,302.9 105.2,290 104.2,276.7C103.2,263.5 102.6,241.4 101.8,234C101,226.5 100.1,231.6 99.4,231.9C98.8,232.1 98.7,227.7 98.1,235.2C97.5,242.7 96.6,264.4 95.6,276.7C94.6,289 92.7,297.1 92,309.1C91.2,321 91.1,339.1 91.2,348.3C91.3,357.5 92.5,358.3 92.8,364.4C93.1,370.6 93,372.1 92.7,385.2C92.4,398.3 91.1,431.8 91.1,442.9C91.1,454.1 92.4,446 92.7,452.2C93,458.3 93.2,474.9 93.1,479.9C93,484.9 93.1,481.5 92.2,482.2C91.3,482.8 90.2,483.6 87.9,483.9C85.7,484.3 80.8,484.3 78.7,484C76.5,483.7 75.8,483.2 75.1,482.2C74.4,481.1 74.2,479.5 74.3,477.5C74.5,475.6 75,473.3 75.9,470.6C76.8,467.9 78.9,464.9 79.6,461.4C80.3,457.9 80.5,454.8 80.1,449.8C79.8,444.8 79.4,441.4 77.5,431.4C75.6,421.4 70.4,401 68.9,389.8C67.4,378.7 68.2,371.8 68.6,364.4C68.9,357.1 70.7,351.8 71.1,346C71.6,340.2 71.9,338.3 71.2,329.8C70.5,321.4 67.8,303.3 66.9,295.2C66.1,287.1 66.9,287.5 66.1,281.4C65.3,275.2 63,267.9 62.1,258.3C61.3,248.7 61.2,230.6 61.1,223.6C60.9,216.7 60.8,220.2 61.2,216.7C61.7,213.3 60.9,211.3 63.6,202.9C66.4,194.4 76.3,176.3 77.7,165.9C79,155.6 73.1,145.1 71.8,140.9C70.4,136.6 70.2,139.3 69.4,140.4C68.7,141.5 68.2,142.1 67.2,147.5C66.2,152.9 63.9,166.7 63.3,172.9C62.7,179 63.7,178.6 63.4,184.4C63.1,190.2 62.2,203.2 61.7,207.5C61.1,211.8 61,207.3 60.2,210C59.5,212.7 57.8,218.7 57.2,223.6C56.5,228.6 56,235.2 56.2,239.8C56.4,244.4 57.7,246 58.2,251.3C58.8,256.7 59.3,268.3 59.5,272.1C59.7,276 59.6,273.8 59.3,274.4C59.1,275.1 58.5,275.7 57.9,276.1C57.3,276.5 56.4,276.8 55.6,276.8C54.8,276.8 54.4,276.9 53.3,275.8C52.2,274.6 49.9,271.6 48.9,269.8C47.9,268 48,276.7 47.4,265.2C46.8,253.7 45.6,213.3 45.4,200.6C45.1,187.9 44.9,194.8 45.9,189C46.8,183.3 49.8,177.9 51,165.9C52.1,154 52.2,129 52.8,117.5C53.5,105.9 54.1,101.3 54.8,96.7C55.6,92.1 56.7,91.4 57.6,89.8C58.4,88.1 58.6,88 60.2,86.9C61.8,85.9 63.3,85 67.1,83.6C71,82.2 79.8,80.2 83.3,78.8C86.8,77.3 86.9,76.9 87.9,74.9C89,72.9 89.5,68.8 89.5,66.7C89.5,64.6 89.7,63.4 87.9,62.4C86.1,61.5 80.8,61.7 78.7,60.9C76.6,60.1 76,61.9 75.4,57.5C74.8,53 74.9,39.8 74.9,34.4C74.9,29 75.2,27.5 75.5,25.1C75.9,22.8 76.1,22.5 77,20.5C78,18.6 79.5,15.5 81.3,13.6C83.1,11.7 85.5,10.1 87.9,8.9C90.3,7.8 93.2,7.2 95.9,6.7ZM129.3,138.2C130.1,138.9 130.7,140.6 131.8,145.2C132.8,149.8 134.8,159 135.5,165.9C136.3,172.9 135.8,180.2 136.3,186.7C136.7,193.3 138.4,202.1 138.4,205.2C138.4,208.3 136.8,205.8 136.4,205.4C135.9,205 136.3,204.8 135.7,202.9C135.1,200.9 134.1,196.7 132.9,193.6C131.6,190.6 130.2,188.6 128.4,184.4C126.7,180.2 122.7,175.4 122.5,168.3C122.3,161.1 126,146.3 127.1,141.3C128.3,136.3 128.5,137.6 129.3,138.2Z\"/></svg>",
  "femaleBack": "<svg viewBox=\"0 0 200 490\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M104.1,6.7C101.4,6.2 98.7,5.6 95.9,6C93.2,6.4 89.8,7.8 87.5,9C85.2,10.2 83.4,11.9 82.1,13.1C80.8,14.2 80.9,13.9 79.8,15.9C78.7,17.9 76.5,18.6 75.7,25.1C75,31.7 75.3,49.8 75.4,55.2C75.4,60.5 75.3,56.5 76.1,57.5C76.8,58.4 78,60.1 79.8,60.8C81.6,61.5 85.2,61.2 86.7,61.6C88.2,62 88.4,61.8 89,63.1C89.7,64.3 90.6,67 90.6,69C90.6,71 90,73.4 89,75C88,76.7 89,76.8 84.4,78.7C79.8,80.6 65.7,84.6 61.3,86.4C56.9,88.3 58.8,88.4 57.8,89.8C56.9,91.1 56.3,91.3 55.7,94.4C55,97.5 54.6,95.9 53.8,108.2C53,120.6 52.3,154.8 51,168.3C49.7,181.7 46.9,182.1 45.9,189C45,196 45.2,201.7 45.4,209.8C45.5,217.9 46.7,228.7 46.9,237.5C47.1,246.3 45.9,257.1 46.5,262.9C47.1,268.7 49.3,269.9 50.6,272.1C51.9,274.3 53.4,275.2 54.4,276C55.4,276.8 55.9,277.2 56.7,276.9C57.5,276.6 59,277.9 59.4,274.4C59.7,270.9 58.9,259.8 58.9,256C59,252.1 60,254.4 59.6,251.3C59.1,248.3 56.5,242.1 56.2,237.5C56,232.9 57.8,226.4 58.2,223.6C58.7,220.9 58.5,221.7 59,221.2C59.5,220.8 60.9,218 61.3,221.1C61.7,224.2 61.1,233.6 61.4,239.8C61.6,246 61.8,247.9 63,258.3C64.2,268.7 67.4,290.2 68.8,302.1C70.2,314.1 71,322.9 71.5,329.8C71.9,336.7 71.8,337.9 71.4,343.7C71,349.4 69.2,356.8 68.9,364.4C68.5,372.1 67.9,378.7 69.4,389.8C70.9,401 76,421.4 77.9,431.4C79.8,441.4 80.3,445.2 80.8,449.8C81.2,454.5 81.7,455.1 80.8,459.1C79.8,463.1 76.2,470.4 75.2,473.8C74.1,477.3 74.4,478.5 74.4,479.9C74.4,481.2 74.7,481.1 75.2,481.7C75.7,482.3 75.5,482.9 77.5,483.3C79.4,483.7 84.4,484 86.7,484C89,483.9 90.2,483.6 91.3,482.9C92.4,482.2 93.1,487.3 93.2,479.9C93.3,472.4 91.9,457.2 91.9,438.3C91.8,419.5 92.9,382.9 92.9,366.8C92.9,350.6 92,350.2 91.9,341.4C91.8,332.5 91.6,324.4 92.2,313.7C92.9,302.9 94.8,290 95.8,276.7C96.8,263.5 97.4,241.4 98.2,234C99,226.5 99.9,231.6 100.6,231.9C101.2,232.1 101.3,227.7 101.9,235.2C102.5,242.7 103.4,264.4 104.4,276.7C105.4,289 107.3,297.1 108,309.1C108.8,321 108.9,339.1 108.8,348.3C108.7,357.5 107.5,358.3 107.2,364.4C106.9,370.6 107,372.1 107.3,385.2C107.6,398.3 108.9,431.8 108.9,442.9C108.9,454.1 107.6,446 107.3,452.2C107,458.3 106.8,474.9 106.9,479.9C107,484.9 106.9,481.5 107.8,482.2C108.7,482.8 109.8,483.6 112.1,483.9C114.3,484.3 119.2,484.3 121.3,484C123.5,483.7 124.2,483.2 124.9,482.2C125.6,481.1 125.8,479.5 125.7,477.5C125.5,475.6 125,473.3 124.1,470.6C123.2,467.9 121.1,464.9 120.4,461.4C119.7,457.9 119.5,454.8 119.9,449.8C120.2,444.8 120.6,441.4 122.5,431.4C124.4,421.4 129.6,401 131.1,389.8C132.6,378.7 131.8,371.8 131.4,364.4C131.1,357.1 129.3,351.8 128.9,346C128.4,340.2 128.1,338.3 128.8,329.8C129.5,321.4 132.2,303.3 133.1,295.2C133.9,287.1 133.1,287.5 133.9,281.4C134.7,275.2 137,267.9 137.9,258.3C138.7,248.7 138.8,230.6 138.9,223.6C139.1,216.7 139.2,220.2 138.8,216.7C138.3,213.3 139.1,211.3 136.4,202.9C133.6,194.4 123.7,176.3 122.3,165.9C121,155.6 126.9,145.1 128.2,140.9C129.6,136.6 129.8,139.3 130.6,140.4C131.3,141.5 131.8,142.1 132.8,147.5C133.8,152.9 136.1,166.7 136.7,172.9C137.3,179 136.3,178.6 136.6,184.4C136.9,190.2 137.8,203.2 138.3,207.5C138.9,211.8 139,207.3 139.8,210C140.5,212.7 142.2,218.7 142.8,223.6C143.5,228.6 144,235.2 143.8,239.8C143.6,244.4 142.3,246 141.8,251.3C141.2,256.7 140.7,268.3 140.5,272.1C140.3,276 140.4,273.8 140.7,274.4C140.9,275.1 141.5,275.7 142.1,276.1C142.7,276.5 143.6,276.8 144.4,276.8C145.2,276.8 145.6,276.9 146.7,275.8C147.8,274.6 150.1,271.6 151.1,269.8C152.1,268 152,276.7 152.6,265.2C153.2,253.7 154.4,213.3 154.6,200.6C154.9,187.9 155.1,194.8 154.1,189C153.2,183.3 150.2,177.9 149,165.9C147.9,154 147.8,129 147.2,117.5C146.5,105.9 145.9,101.3 145.2,96.7C144.4,92.1 143.3,91.4 142.4,89.8C141.6,88.1 141.4,88 139.8,86.9C138.2,85.9 136.7,85 132.9,83.6C129,82.2 120.2,80.2 116.7,78.8C113.2,77.3 113.1,76.9 112.1,74.9C111,72.9 110.5,68.8 110.5,66.7C110.5,64.6 110.3,63.4 112.1,62.4C113.9,61.5 119.2,61.7 121.3,60.9C123.4,60.1 124,61.9 124.6,57.5C125.2,53 125.1,39.8 125.1,34.4C125.1,29 124.8,27.5 124.5,25.1C124.1,22.8 123.9,22.5 123,20.5C122,18.6 120.5,15.5 118.7,13.6C116.9,11.7 114.5,10.1 112.1,8.9C109.7,7.8 106.8,7.2 104.1,6.7ZM70.7,138.2C69.9,138.9 69.3,140.6 68.2,145.2C67.2,149.8 65.2,159 64.5,165.9C63.7,172.9 64.2,180.2 63.7,186.7C63.3,193.3 61.6,202.1 61.6,205.2C61.6,208.3 63.2,205.8 63.6,205.4C64.1,205 63.7,204.8 64.3,202.9C64.9,200.9 65.9,196.7 67.1,193.6C68.4,190.6 69.8,188.6 71.6,184.4C73.3,180.2 77.3,175.4 77.5,168.3C77.7,161.1 74,146.3 72.9,141.3C71.7,136.3 71.5,137.6 70.7,138.2Z\"/></svg>",
  "maleFront": "<svg viewBox=\"0 0 200 490\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M92,7.1C93.8,6.2 93.8,6.1 96.8,6C99.7,5.9 106.9,6.3 109.8,6.6C112.7,7 112.9,7.5 114.1,8.3C115.3,9.1 115.9,9.8 116.9,11.4C117.9,13 119.2,13.6 119.9,17.9C120.7,22.3 122.3,31.7 121.3,37.5C120.3,43.3 115.2,48.3 113.9,52.7C112.5,57 112.9,60.4 113,63.5C113,66.6 113.6,69.6 114.1,71.2C114.7,72.9 114.4,72.2 116.3,73.5C118.2,74.7 122.8,77.2 125.7,78.7C128.5,80.2 130.9,81.4 133.7,82.4C136.4,83.5 140.2,84.1 142.3,84.9C144.5,85.7 145,85.8 146.7,87.3C148.3,88.8 150.9,91.7 152.4,93.9C153.9,96.1 155.1,98.6 155.7,100.4C156.4,102.2 156.2,96.4 156.4,104.8C156.6,113.1 156.6,140.2 156.9,150.3C157.2,160.5 157.4,161.6 158,165.5C158.6,169.5 160,167.3 160.5,174.2C161,181.1 160.8,199.2 161.1,206.8C161.4,214.4 162.2,214.4 162.3,219.8C162.5,225.2 162.5,234.3 162.2,239.3C162,244.4 161.5,247.6 161.1,250.2C160.6,252.8 161.4,252.1 159.7,255C158,257.8 153.2,264.8 151,267.4C148.8,270.1 148.8,269.7 146.7,270.9C144.5,272 139.6,273.2 138,274.1C136.4,275 137.3,274.4 137,276.2C136.7,278 137.2,278.4 136.2,284.9C135.1,291.4 131.6,307 130.7,315.3C129.9,323.6 130.5,329.4 131,334.8C131.5,340.2 133,341.3 133.6,347.8C134.1,354.3 134.7,366.6 134.5,373.9C134.2,381.1 133.6,382.9 132.2,391.2C130.8,399.6 127.1,414 126,423.8C125,433.6 125.1,442.2 125.9,449.8C126.6,457.4 129.9,465 130.6,469.4C131.4,473.7 130.7,474.4 130.5,475.9C130.3,477.4 130.6,477.1 129.3,478.3C128,479.4 125,482.1 122.8,483C120.6,484 118.1,484.1 116.3,484C114.5,483.9 113,483.3 111.9,482.7C110.9,482.2 110.4,481.8 109.8,480.7C109.2,479.6 108.7,477.8 108.5,475.9C108.2,474 108,473 108.2,469.4C108.3,465.8 109.2,458.9 109.3,454.2C109.4,449.5 108.2,444.8 108.6,441.2C109.1,437.5 111.4,436.5 112,432.5C112.6,428.5 112.7,425.2 112.3,417.3C112,409.3 110.5,397 109.7,384.7C109,372.4 108.7,353.6 107.8,343.5C106.9,333.4 104.9,333 104.6,324C104.2,314.9 105.6,298.3 105.7,289.2C105.8,280.2 106.1,279.1 105.4,269.7C104.8,260.3 102.5,239.1 101.7,232.8C101,226.5 101.6,232.1 101.1,232.1C100.6,232.1 99.3,230.2 98.9,232.8C98.4,235.5 98.9,243.3 98.4,248C97.9,252.7 96.6,254.2 96.1,261C95.6,267.9 95.5,278.7 95.6,289.2C95.6,299.7 96.8,314.9 96.5,324C96.2,333 94.5,334.8 93.9,343.5C93.2,352.2 93.2,365.2 92.5,376.1C91.8,386.9 90.1,399.9 89.6,408.6C89.1,417.3 88.9,422.7 89.4,428.1C89.9,433.6 92.1,436.8 92.5,441.2C92.9,445.5 91.5,448.8 91.7,454.2C91.9,459.6 93.4,469.4 93.5,473.7C93.6,478.1 92.7,478.8 92.2,480.2C91.6,481.7 91.3,481.8 90.2,482.4C89.2,483.1 87.3,483.6 85.9,483.8C84.5,484.1 83,484.1 81.6,483.9C80.1,483.6 78.8,483.4 77.3,482.4C75.7,481.4 73.4,479.5 72.3,478.1C71.1,476.6 70.6,475.3 70.3,473.7C70.1,472.1 69.9,472.6 70.7,468.6C71.6,464.6 74.7,454.4 75.4,449.8C76.1,445.3 74.8,444.1 74.8,441.2C74.9,438.3 75.9,437.2 75.7,432.5C75.5,427.8 74.8,418.7 73.8,412.9C72.8,407.2 70.8,402.5 69.9,397.8C69,393.1 69.1,388.4 68.6,384.7C68.1,381.1 66.9,382.2 66.8,376.1C66.6,369.9 67.2,355.4 67.9,347.8C68.5,340.2 70.3,334.8 70.8,330.5C71.3,326.1 71.8,330.5 70.9,321.8C69.9,313.1 66.2,286.2 65.1,278.4C63.9,270.6 64.7,276.3 64.2,275.2C63.7,274.1 63.1,272.3 62,271.8C60.9,271.3 59.4,272.7 57.7,272.3C56,272 53.4,270.9 51.6,269.7C49.8,268.5 48.6,267.5 46.8,265.3C45,263.2 42.2,259.6 40.8,256.7C39.4,253.8 38.9,251.3 38.4,248C37.9,244.7 37.4,249.4 37.7,237.2C37.9,224.9 38.9,187.6 39.7,174.2C40.6,160.8 42.1,165.2 42.8,156.8C43.5,148.5 43.9,132.6 44.1,124.3C44.2,116 43.5,110.9 43.6,106.9C43.6,103 43.3,103.3 44.4,100.4C45.5,97.5 48.7,91.9 50.2,89.6C51.6,87.2 48.8,88.5 53.3,86.4C57.9,84.3 72.2,79.1 77.2,76.8C82.3,74.6 82.2,74.2 83.7,73.1C85.3,72 85.7,71.6 86.3,70C87,68.4 87.5,66.1 87.6,63.5C87.7,61 88.2,59 86.8,54.8C85.4,50.7 80.7,41.9 79.4,38.6C78.1,35.4 78.6,37 78.8,35.3C79,33.7 80.3,31.3 80.6,28.8C80.9,26.3 80.4,22.3 80.7,20.1C80.9,17.9 81.3,17.2 82.2,15.8C83,14.3 84.3,12.7 85.9,11.3C87.5,9.8 90.2,8 92,7.1ZM65.9,141.7C66.7,138.9 65.9,140.5 66.4,140.2C66.8,140 67.9,139.2 68.5,140.1C69.2,141.1 69.8,143.6 70.3,146C70.8,148.4 71.2,151.1 71.5,154.7C71.7,158.3 71.9,163.7 71.6,167.7C71.3,171.7 70.5,174.9 69.6,178.6C68.7,182.2 67.3,184.3 66.2,189.4C65,194.5 63.7,198.4 63,208.9C62.2,219.4 62.1,244.7 61.9,252.3C61.6,259.9 61.8,253.8 61.5,254.5C61.1,255.3 60.9,259 59.9,256.8C58.8,254.6 56.9,245.5 55.3,241.5C53.7,237.5 51.4,236.1 50.4,232.8C49.4,229.6 49.5,224.5 49.4,222C49.3,219.4 48,224.9 49.8,217.6C51.6,210.4 58.2,188.7 60.2,178.6C62.2,168.4 60.7,163 61.7,156.8C62.6,150.7 65.1,144.4 65.9,141.7ZM131.5,141.7C132.3,139 132.5,139 133.7,141.2C134.8,143.3 137,148.4 138.1,154.7C139.1,160.9 138.4,169.5 140,178.6C141.6,187.6 146,201.3 147.8,208.9C149.5,216.5 150,220.5 150.4,224.1C150.7,227.7 150.9,227.4 149.8,230.6C148.7,233.9 144.8,240.4 143.6,243.7C142.4,246.9 142.8,248.8 142.6,250.2C142.4,251.5 142.7,251.2 142.3,251.9C141.9,252.6 140.6,258.8 140.1,254.5C139.5,250.2 139.6,234.3 139.1,226.3C138.6,218.3 137.9,212.9 137.1,206.8C136.2,200.6 135,193.7 134,189.4C133,185.1 131.7,184 130.9,180.7C130,177.5 129.3,173.8 129,169.9C128.6,165.9 128.4,161.6 128.8,156.8C129.2,152.1 130.6,144.3 131.5,141.7Z\"/></svg>",
  "maleBack": "<svg viewBox=\"0 0 200 490\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M108,7.1C106.2,6.2 106.2,6.1 103.2,6C100.3,5.9 93.1,6.3 90.2,6.6C87.3,7 87.1,7.5 85.9,8.3C84.7,9.1 84.1,9.8 83.1,11.4C82.1,13 80.8,13.6 80.1,17.9C79.3,22.3 77.7,31.7 78.7,37.5C79.7,43.3 84.8,48.3 86.1,52.7C87.5,57 87.1,60.4 87,63.5C87,66.6 86.4,69.6 85.9,71.2C85.3,72.9 85.6,72.2 83.7,73.5C81.8,74.7 77.2,77.2 74.3,78.7C71.5,80.2 69.1,81.4 66.3,82.4C63.6,83.5 59.8,84.1 57.7,84.9C55.5,85.7 55,85.8 53.3,87.3C51.7,88.8 49.1,91.7 47.6,93.9C46.1,96.1 44.9,98.6 44.3,100.4C43.6,102.2 43.8,96.4 43.6,104.8C43.4,113.1 43.4,140.2 43.1,150.3C42.8,160.5 42.6,161.6 42,165.5C41.4,169.5 40,167.3 39.5,174.2C39,181.1 39.2,199.2 38.9,206.8C38.6,214.4 37.8,214.4 37.7,219.8C37.5,225.2 37.5,234.3 37.8,239.3C38,244.4 38.5,247.6 38.9,250.2C39.4,252.8 38.6,252.1 40.3,255C42,257.8 46.8,264.8 49,267.4C51.2,270.1 51.2,269.7 53.3,270.9C55.5,272 60.4,273.2 62,274.1C63.6,275 62.7,274.4 63,276.2C63.3,278 62.8,278.4 63.8,284.9C64.9,291.4 68.4,307 69.3,315.3C70.1,323.6 69.5,329.4 69,334.8C68.5,340.2 67,341.3 66.4,347.8C65.9,354.3 65.3,366.6 65.5,373.9C65.8,381.1 66.4,382.9 67.8,391.2C69.2,399.6 72.9,414 74,423.8C75,433.6 74.9,442.2 74.1,449.8C73.4,457.4 70.1,465 69.4,469.4C68.6,473.7 69.3,474.4 69.5,475.9C69.7,477.4 69.4,477.1 70.7,478.3C72,479.4 75,482.1 77.2,483C79.4,484 81.9,484.1 83.7,484C85.5,483.9 87,483.3 88.1,482.7C89.1,482.2 89.6,481.8 90.2,480.7C90.8,479.6 91.3,477.8 91.5,475.9C91.8,474 92,473 91.8,469.4C91.7,465.8 90.8,458.9 90.7,454.2C90.6,449.5 91.8,444.8 91.4,441.2C90.9,437.5 88.6,436.5 88,432.5C87.4,428.5 87.3,425.2 87.7,417.3C88,409.3 89.5,397 90.3,384.7C91,372.4 91.3,353.6 92.2,343.5C93.1,333.4 95.1,333 95.4,324C95.8,314.9 94.4,298.3 94.3,289.2C94.2,280.2 93.9,279.1 94.6,269.7C95.2,260.3 97.5,239.1 98.3,232.8C99,226.5 98.4,232.1 98.9,232.1C99.4,232.1 100.7,230.2 101.1,232.8C101.6,235.5 101.1,243.3 101.6,248C102.1,252.7 103.4,254.2 103.9,261C104.4,267.9 104.5,278.7 104.4,289.2C104.4,299.7 103.2,314.9 103.5,324C103.8,333 105.5,334.8 106.1,343.5C106.8,352.2 106.8,365.2 107.5,376.1C108.2,386.9 109.9,399.9 110.4,408.6C110.9,417.3 111.1,422.7 110.6,428.1C110.1,433.6 107.9,436.8 107.5,441.2C107.1,445.5 108.5,448.8 108.3,454.2C108.1,459.6 106.6,469.4 106.5,473.7C106.4,478.1 107.3,478.8 107.8,480.2C108.4,481.7 108.7,481.8 109.8,482.4C110.8,483.1 112.7,483.6 114.1,483.8C115.5,484.1 117,484.1 118.4,483.9C119.9,483.6 121.2,483.4 122.7,482.4C124.3,481.4 126.6,479.5 127.7,478.1C128.9,476.6 129.4,475.3 129.7,473.7C129.9,472.1 130.1,472.6 129.3,468.6C128.4,464.6 125.3,454.4 124.6,449.8C123.9,445.3 125.2,444.1 125.2,441.2C125.1,438.3 124.1,437.2 124.3,432.5C124.5,427.8 125.2,418.7 126.2,412.9C127.2,407.2 129.2,402.5 130.1,397.8C131,393.1 130.9,388.4 131.4,384.7C131.9,381.1 133.1,382.2 133.2,376.1C133.4,369.9 132.8,355.4 132.1,347.8C131.5,340.2 129.7,334.8 129.2,330.5C128.7,326.1 128.2,330.5 129.1,321.8C130.1,313.1 133.8,286.2 134.9,278.4C136.1,270.6 135.3,276.3 135.8,275.2C136.3,274.1 136.9,272.3 138,271.8C139.1,271.3 140.6,272.7 142.3,272.3C144,272 146.6,270.9 148.4,269.7C150.2,268.5 151.4,267.5 153.2,265.3C155,263.2 157.8,259.6 159.2,256.7C160.6,253.8 161.1,251.3 161.6,248C162.1,244.7 162.6,249.4 162.3,237.2C162.1,224.9 161.1,187.6 160.3,174.2C159.4,160.8 157.9,165.2 157.2,156.8C156.5,148.5 156.1,132.6 155.9,124.3C155.8,116 156.5,110.9 156.4,106.9C156.4,103 156.7,103.3 155.6,100.4C154.5,97.5 151.3,91.9 149.8,89.6C148.4,87.2 151.2,88.5 146.7,86.4C142.1,84.3 127.8,79.1 122.8,76.8C117.7,74.6 117.8,74.2 116.3,73.1C114.7,72 114.3,71.6 113.7,70C113,68.4 112.5,66.1 112.4,63.5C112.3,61 111.8,59 113.2,54.8C114.6,50.7 119.3,41.9 120.6,38.6C121.9,35.4 121.4,37 121.2,35.3C121,33.7 119.7,31.3 119.4,28.8C119.1,26.3 119.6,22.3 119.3,20.1C119.1,17.9 118.7,17.2 117.8,15.8C117,14.3 115.7,12.7 114.1,11.3C112.5,9.8 109.8,8 108,7.1ZM134.1,141.7C133.3,138.9 134.1,140.5 133.6,140.2C133.2,140 132.1,139.2 131.5,140.1C130.8,141.1 130.2,143.6 129.7,146C129.2,148.4 128.8,151.1 128.5,154.7C128.3,158.3 128.1,163.7 128.4,167.7C128.7,171.7 129.5,174.9 130.4,178.6C131.3,182.2 132.7,184.3 133.8,189.4C135,194.5 136.3,198.4 137,208.9C137.8,219.4 137.9,244.7 138.1,252.3C138.4,259.9 138.2,253.8 138.5,254.5C138.9,255.3 139.1,259 140.1,256.8C141.2,254.6 143.1,245.5 144.7,241.5C146.3,237.5 148.6,236.1 149.6,232.8C150.6,229.6 150.5,224.5 150.6,222C150.7,219.4 152,224.9 150.2,217.6C148.4,210.4 141.8,188.7 139.8,178.6C137.8,168.4 139.3,163 138.3,156.8C137.4,150.7 134.9,144.4 134.1,141.7ZM68.5,141.7C67.7,139 67.5,139 66.3,141.2C65.2,143.3 63,148.4 61.9,154.7C60.9,160.9 61.6,169.5 60,178.6C58.4,187.6 54,201.3 52.2,208.9C50.5,216.5 50,220.5 49.6,224.1C49.3,227.7 49.1,227.4 50.2,230.6C51.3,233.9 55.2,240.4 56.4,243.7C57.6,246.9 57.2,248.8 57.4,250.2C57.6,251.5 57.3,251.2 57.7,251.9C58.1,252.6 59.4,258.8 59.9,254.5C60.5,250.2 60.4,234.3 60.9,226.3C61.4,218.3 62.1,212.9 62.9,206.8C63.8,200.6 65,193.7 66,189.4C67,185.1 68.3,184 69.1,180.7C70,177.5 70.7,173.8 71,169.9C71.4,165.9 71.6,161.6 71.2,156.8C70.8,152.1 69.4,144.3 68.5,141.7Z\"/></svg>",
  "femaleHead": "<svg viewBox=\"0 0 200 240\" aria-hidden=\"true\" focusable=\"false\"><path style=\"fill:var(--tf-skin-shade,#ecbf9f)\" d=\"M100.0,26.0 C105.0,26.7 121.3,25.3 130.0,30.0 C138.7,34.7 147.0,43.7 152.0,54.0 C157.0,64.3 158.7,79.0 160.0,92.0 C161.3,105.0 160.7,119.7 160.0,132.0 C159.3,144.3 159.3,159.3 156.0,166.0 C152.7,172.7 144.3,174.7 140.0,172.0 C135.7,169.3 136.7,153.7 130.0,150.0 C123.3,146.3 110.0,150.0 100.0,150.0 C90.0,150.0 76.7,146.3 70.0,150.0 C63.3,153.7 64.3,169.3 60.0,172.0 C55.7,174.7 47.3,172.7 44.0,166.0 C40.7,159.3 40.7,144.3 40.0,132.0 C39.3,119.7 38.7,105.0 40.0,92.0 C41.3,79.0 43.0,64.3 48.0,54.0 C53.0,43.7 61.3,34.7 70.0,30.0 C78.7,25.3 95.0,26.7 100.0,26.0Z\"/><path fill=\"currentColor\" d=\"M76.0,160.0 C76.0,165.0 78.7,182.3 76.0,190.0 C73.3,197.7 68.3,201.3 60.0,206.0 C51.7,210.7 34.7,212.3 26.0,218.0 C17.3,223.7 -19.7,236.3 8.0,240.0 C35.7,243.7 164.3,243.7 192.0,240.0 C219.7,236.3 182.7,223.7 174.0,218.0 C165.3,212.3 148.3,210.7 140.0,206.0 C131.7,201.3 126.7,197.7 124.0,190.0 C121.3,182.3 124.0,165.0 124.0,160.0\"/><ellipse fill=\"currentColor\" cx=\"54\" cy=\"104\" rx=\"8\" ry=\"15\"/><ellipse fill=\"currentColor\" cx=\"146\" cy=\"104\" rx=\"8\" ry=\"15\"/><path fill=\"currentColor\" d=\"M100.0,36.0 C105.0,37.0 122.0,36.3 130.0,42.0 C138.0,47.7 144.7,59.7 148.0,70.0 C151.3,80.3 150.7,93.3 150.0,104.0 C149.3,114.7 147.3,125.0 144.0,134.0 C140.7,143.0 135.3,151.7 130.0,158.0 C124.7,164.3 117.0,169.2 112.0,172.0 C107.0,174.8 104.0,175.0 100.0,175.0 C96.0,175.0 93.0,174.8 88.0,172.0 C83.0,169.2 75.3,164.3 70.0,158.0 C64.7,151.7 59.3,143.0 56.0,134.0 C52.7,125.0 50.7,114.7 50.0,104.0 C49.3,93.3 48.7,80.3 52.0,70.0 C55.3,59.7 62.0,47.7 70.0,42.0 C78.0,36.3 95.0,37.0 100.0,36.0Z\"/></svg>",
  "maleHead": "<svg viewBox=\"0 0 200 240\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M76.0,160.0 C76.0,165.0 78.7,182.3 76.0,190.0 C73.3,197.7 68.3,201.3 60.0,206.0 C51.7,210.7 34.7,212.3 26.0,218.0 C17.3,223.7 -19.7,236.3 8.0,240.0 C35.7,243.7 164.3,243.7 192.0,240.0 C219.7,236.3 182.7,223.7 174.0,218.0 C165.3,212.3 148.3,210.7 140.0,206.0 C131.7,201.3 126.7,197.7 124.0,190.0 C121.3,182.3 124.0,165.0 124.0,160.0\"/><ellipse fill=\"currentColor\" cx=\"54\" cy=\"104\" rx=\"8\" ry=\"15\"/><ellipse fill=\"currentColor\" cx=\"146\" cy=\"104\" rx=\"8\" ry=\"15\"/><path fill=\"currentColor\" d=\"M100.0,36.0 C105.0,37.0 122.0,36.3 130.0,42.0 C138.0,47.7 144.7,59.7 148.0,70.0 C151.3,80.3 150.7,93.3 150.0,104.0 C149.3,114.7 147.3,125.0 144.0,134.0 C140.7,143.0 135.3,151.7 130.0,158.0 C124.7,164.3 117.0,169.2 112.0,172.0 C107.0,174.8 104.0,175.0 100.0,175.0 C96.0,175.0 93.0,174.8 88.0,172.0 C83.0,169.2 75.3,164.3 70.0,158.0 C64.7,151.7 59.3,143.0 56.0,134.0 C52.7,125.0 50.7,114.7 50.0,104.0 C49.3,93.3 48.7,80.3 52.0,70.0 C55.3,59.7 62.0,47.7 70.0,42.0 C78.0,36.3 95.0,37.0 100.0,36.0Z\"/><path style=\"fill:var(--tf-skin-shade,#ecbf9f)\" d=\"M52.0,86.0 C52.0,81.7 49.7,67.7 52.0,60.0 C54.3,52.3 58.0,44.7 66.0,40.0 C74.0,35.3 88.7,32.0 100.0,32.0 C111.3,32.0 126.0,35.3 134.0,40.0 C142.0,44.7 145.7,52.3 148.0,60.0 C150.3,67.7 149.3,85.7 148.0,86.0 C146.7,86.3 145.0,67.7 140.0,62.0 C135.0,56.3 124.7,54.0 118.0,52.0 C111.3,50.0 106.0,50.0 100.0,50.0 C94.0,50.0 88.7,50.0 82.0,52.0 C75.3,54.0 65.0,56.3 60.0,62.0 C55.0,67.7 53.3,82.0 52.0,86.0Z\"/></svg>"
};

  /* ------------------------------------------------------------------
     Icons
     ------------------------------------------------------------------ */
  var ICON = {
    plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    expand: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5L9 7M6.5 13.5h-4v-4M2.5 13.5L7 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    rotL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    rotR: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.5-5.8M20 4v4.5h-4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    info: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 9v5M10 6.2v.1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    trash: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2M6 6l.8 10h6.4L14 6M8.5 9v4.5M11.5 9v4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    close: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    target: '<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="44" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".45"/><circle cx="48" cy="48" r="31" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".7"/><circle cx="48" cy="48" r="18" fill="currentColor" opacity=".18"/><path d="M44 38l16 9-7 2 4 8-3 1.5-4-8-6 5z" fill="currentColor"/></svg>',
    female: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="7.5" r="4.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 12v6M7 15.5h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    male: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="11.5" r="4.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 8l5-5M12.5 3H17v4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  /* ------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------ */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduceMotion.matches ? 0 : ms); }); }
  var BRAND = esc(TF_CONFIG.BRAND_NAME);

  /* ------------------------------------------------------------------
     State
     ------------------------------------------------------------------ */
  var root, stage, figure, figureArt, hotspotLayer, panel, mainEl, formScreen, howtoDlg, switchDlg;
  var state = {
    screen: "intro", // intro | summary | picker | form
    gender: "female",
    view: "front", // front | back | head
    bodyView: "front", // the body view to return to from the face close-up
    active: null, // region id open in the picker
    draft: [], // concerns ticked in the picker
    sel: {}, // region id -> [concerns]
    order: [], // region ids in the order they were first added
    formShownAt: 0
  };

  function data() { return CONSULTATION_DATA[state.gender]; }
  function region(id) { return data().regions[id]; }
  function total() {
    return state.order.reduce(function (n, id) { return n + (state.sel[id] ? state.sel[id].length : 0); }, 0);
  }
  function otherGender() { return state.gender === "female" ? "male" : "female"; }

  /* ------------------------------------------------------------------
     Build the shell once
     ------------------------------------------------------------------ */
  function build() {
    root.innerHTML = "";
    root.classList.add("tf");

    mainEl = el("div", "tf__main");

    // Left: stage
    stage = el("div", "tf__stage");
    figure = el("div", "tf__figure");
    figureArt = el("div", "tf__art");
    hotspotLayer = el("div", "tf__hotspots");
    figure.appendChild(figureArt);
    figure.appendChild(hotspotLayer);
    stage.appendChild(figure);


    var rotL = el("button", "tf__rotate tf__rotate--left", ICON.rotL);
    var rotR = el("button", "tf__rotate tf__rotate--right", ICON.rotR);
    rotL.type = rotR.type = "button";
    rotL.setAttribute("aria-label", "Turn the body around");
    rotR.setAttribute("aria-label", "Turn the body around");
    rotL.addEventListener("click", turn);
    rotR.addEventListener("click", turn);
    stage.appendChild(rotL);
    stage.appendChild(rotR);

    var full = el("button", "tf__fullbody tf-link", ICON.back + "<span>View Full Body</span>");
    full.type = "button";
    full.addEventListener("click", function () { setView(state.bodyView); });
    stage.appendChild(full);

    var links = el("div", "tf__stage-links");
    var how = el("button", "tf-link", ICON.info + "<span>How to Use</span>");
    how.type = "button";
    how.addEventListener("click", function () { openDialog(howtoDlg); });
    var sw = el("button", "tf-link tf__switch", "");
    sw.type = "button";
    sw.addEventListener("click", requestSwitch);
    links.appendChild(how);
    links.appendChild(sw);
    stage.appendChild(links);

    var start = el("button", "tf__start", '<span class="tf__start-icon">' + ICON.target + '</span><span class="tf__start-text">Click to get started!</span>');
    start.type = "button";
    start.addEventListener("click", begin);
    stage.appendChild(start);


    // Right: panel
    panel = el("div", "tf__panel"); // focus moves to each new heading, which announces the change

    mainEl.appendChild(stage);
    mainEl.appendChild(panel);
    root.appendChild(mainEl);

    // Form screen (State 5)
    formScreen = el("div", "tf__form-screen");
    formScreen.hidden = true;
    root.appendChild(formScreen);

    // Dialogs
    howtoDlg = el("dialog", "tf-modal",
      '<button type="button" class="tf-modal__x" aria-label="Close">' + ICON.close + "</button>" +
      '<h3 class="tf-modal__title" id="tf-howto-title">How to use</h3>' +
      '<ol class="tf-modal__list">' +
      "<li>Click a <strong>+</strong> on the body to see the concerns for that area.</li>" +
      "<li>Use the round arrows beside the body to turn it around and see the back.</li>" +
      "<li>Click the icon on the head to zoom in on the face and neck.</li>" +
      "<li>Tick your concerns, then choose <strong>Add to Treatment Plan</strong>.</li>" +
      "<li>When you're done, choose <strong>Finish Consultation</strong> and enter your details.</li>" +
      "</ol>" +
      '<button type="button" class="btn btn--gold tf-modal__ok" data-close>Got it</button>');
    switchDlg = el("dialog", "tf-modal tf-modal--center",
      '<h3 class="tf-modal__title" id="tf-switch-title">Are you sure?</h3>' +
      "<p class=\"tf-modal__text\">If you switch, you'll lose any concerns you've currently chosen.</p>" +
      '<div class="tf-modal__actions">' +
      '<button type="button" class="btn btn--outline" data-close>Go Back</button>' +
      '<button type="button" class="btn btn--gold" data-confirm>Let\'s Switch</button>' +
      "</div>");
    howtoDlg.setAttribute("aria-labelledby", "tf-howto-title");
    switchDlg.setAttribute("aria-labelledby", "tf-switch-title");
    [howtoDlg, switchDlg].forEach(function (d) {
      d.addEventListener("click", function (e) {
        if (e.target.closest("[data-close]") || e.target.closest(".tf-modal__x") || e.target === d) d.close();
      });
      root.appendChild(d);
    });
    switchDlg.querySelector("[data-confirm]").addEventListener("click", function () {
      switchDlg.close();
      doSwitch();
    });

    // Esc in the picker returns to the summary
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.screen === "picker" && !howtoDlg.open && !switchDlg.open) showSummary(true);
    });
  }

  function openDialog(d) {
    if (typeof d.showModal === "function") d.showModal();
    else d.setAttribute("open", "");
  }

  /* ------------------------------------------------------------------
     Stage: figure and hotspots
     ------------------------------------------------------------------ */
  function renderFigure() {
    var v = data().views[state.view];
    figureArt.innerHTML = TF_ART[v.art] || "";
    figure.className = "tf__figure tf__figure--" + (state.view === "head" ? "head" : "body");
    hotspotLayer.innerHTML = "";
    v.hotspots.forEach(function (h) {
      var b = el("button", "tf-hotspot");
      b.type = "button";
      b.style.left = h.x + "%";
      b.style.top = h.y + "%";
      b.dataset.region = h.region;
      if (h.zoom) {
        b.classList.add("tf-hotspot--zoom");
        var faceCount = countFace();
        b.innerHTML = '<span class="tf-hotspot__icon">' + ICON.expand + '</span><span class="tf-hotspot__tip">Face &amp; Neck</span>' +
          (faceCount ? '<span class="tf-hotspot__count">' + faceCount + "</span>" : "");
        b.setAttribute("aria-label", "Zoom in on the face and neck" + (faceCount ? ", " + faceCount + " concerns selected" : ""));
        if (faceCount) b.classList.add("is-filled");
        b.addEventListener("click", function () { setView("head"); });
      } else {
        var r = region(h.region);
        var n = state.sel[h.region] ? state.sel[h.region].length : 0;
        b.innerHTML = '<span class="tf-hotspot__icon">' + (n ? ICON.check : ICON.plus) + '</span><span class="tf-hotspot__tip">' + esc(r.label) + "</span>" +
          (n ? '<span class="tf-hotspot__count">' + n + "</span>" : "");
        b.setAttribute("aria-label", r.label + (n ? ", " + n + " concerns selected" : ""));
        if (n) b.classList.add("is-filled");
        if (state.screen === "picker" && state.active === h.region) b.classList.add("is-active");
        b.addEventListener("click", function () { openPicker(h.region); });
      }
      hotspotLayer.appendChild(b);
    });
    updateStageChrome();
  }

  function countFace() {
    var head = data().views.head;
    return head.hotspots.reduce(function (n, h) { return n + (state.sel[h.region] ? state.sel[h.region].length : 0); }, 0);
  }

  function updateStageChrome() {
    root.dataset.screen = state.screen;
    root.dataset.view = state.view;
    var sw = stage.querySelector(".tf__switch");
    var to = CONSULTATION_DATA[otherGender()].label;
    sw.innerHTML = (otherGender() === "male" ? ICON.male : ICON.female) + "<span>Switch to " + esc(to) + "</span>";
    var locked = state.screen === "intro";
    // Keep the blurred preview out of the tab order until the visitor starts
    stage.querySelectorAll(".tf-hotspot, .tf__rotate, .tf__fullbody, .tf__stage-links button").forEach(function (b) {
      if (locked) b.setAttribute("tabindex", "-1");
      else b.removeAttribute("tabindex");
    });
  }

  function setView(view) {
    if (view === state.view) return;
    if (view !== "head") state.bodyView = view;
    var anim = view === "head" || state.view === "head" ? "is-zooming" : "is-turning";
    figure.classList.add(anim);
    wait(220).then(function () {
      state.view = view;
      if (state.screen === "picker") state.screen = "summary"; // a new view clears any open picker
      renderFigure();
      if (state.screen === "summary") renderSummary();
      figure.classList.remove(anim);
      var first = hotspotLayer.querySelector(".tf-hotspot");
      if (view === "head" && first) first.focus({ preventScroll: true });
    });
  }

  function turn() {
    if (state.view === "head") return;
    setView(state.view === "front" ? "back" : "front");
  }

  function begin() {
    state.screen = "summary";
    renderFigure();
    renderSummary();
    var first = hotspotLayer.querySelector(".tf-hotspot");
    if (first) first.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------
     Panel screens
     ------------------------------------------------------------------ */
  function swapPanel(html, focusSel) {
    panel.innerHTML = html;
    panel.classList.remove("is-in");
    void panel.offsetWidth; // restart the fade
    panel.classList.add("is-in");
    if (focusSel) {
      var f = panel.querySelector(focusSel);
      if (f) f.focus({ preventScroll: true });
    }
  }

  function renderIntro() {
    swapPanel(
      '<div class="tf-intro">' +
      '<h3 class="tf-intro__title">Let’s find the right treatment for you <span aria-hidden="true">👋</span></h3>' +
      '<div class="tf-intro__brand">' +
      '<img class="tf-intro__avatar" src="' + esc(TF_CONFIG.PROVIDER_AVATAR_URL) + '" alt="" />' +
      '<p class="tf-intro__name">' + BRAND + "</p>" +
      '<p class="tf-intro__privacy">Your answers go privately to the ' + BRAND + " team.</p>" +
      "</div>" +
      '<ol class="tf-steps">' +
      '<li class="tf-step"><span class="tf-step__n">01</span><span>Choose an area of the body.</span></li>' +
      '<li class="tf-step"><span class="tf-step__n">02</span><span>Tick the concerns you want to work on.</span></li>' +
      '<li class="tf-step"><span class="tf-step__n">03</span><span>Send us your list, and we’ll suggest treatments that fit.</span></li>' +
      "</ol></div>"
    );
  }

  function showSummary(focus) {
    state.screen = "summary";
    state.active = null;
    renderFigure();
    renderSummary(focus);
  }

  function renderSummary(focus) {
    var n = total();
    var html = '<div class="tf-pane">' +
      '<div class="tf-pane__head">' +
      '<h3 class="tf-pane__title" tabindex="-1">Your Selections (' + n + ")</h3>" +
      (n ? '<button type="button" class="tf-link tf-clear">' + ICON.trash + "<span>Clear All</span></button>" : "") +
      "</div>" +
      '<div class="tf-pane__body">';
    if (!n) {
      html += '<p class="tf-empty">Nothing selected yet.</p>' +
        '<p class="tf-empty tf-empty--soft">Choose a + on the body to see what we can help with.</p>';
    } else {
      state.order.forEach(function (id) {
        var list = state.sel[id];
        if (!list || !list.length) return;
        html += '<section class="tf-group">' +
          '<h4 class="tf-group__title"><button type="button" class="tf-group__edit" data-region="' + id + '">' + esc(region(id).label) + "</button></h4>" +
          '<ul class="tf-tags">' +
          list.map(function (c) {
            return '<li class="tf-tag"><span>' + esc(c) + '</span><button type="button" class="tf-tag__x" data-region="' + id + '" data-concern="' + esc(c) + '" aria-label="Remove ' + esc(c) + '">' + ICON.close + "</button></li>";
          }).join("") +
          "</ul></section>";
      });
    }
    html += "</div>";
    if (n) html += '<div class="tf-pane__foot"><button type="button" class="btn btn--gold btn--lg tf-cta tf-finish">Finish Consultation</button></div>';
    html += "</div>";
    swapPanel(html, focus ? ".tf-pane__title" : null);

    var clear = panel.querySelector(".tf-clear");
    if (clear) clear.addEventListener("click", function () {
      state.sel = {};
      state.order = [];
      showSummary(true);
    });
    panel.querySelectorAll(".tf-tag__x").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.dataset.region;
        state.sel[id] = state.sel[id].filter(function (c) { return c !== b.dataset.concern; });
        if (!state.sel[id].length) {
          delete state.sel[id];
          state.order = state.order.filter(function (x) { return x !== id; });
        }
        renderFigure();
        renderSummary();
        // keep keyboard focus nearby
        var next = panel.querySelector(".tf-tag__x") || panel.querySelector(".tf-pane__title");
        if (next) next.focus({ preventScroll: true });
      });
    });
    panel.querySelectorAll(".tf-group__edit").forEach(function (b) {
      b.addEventListener("click", function () { openPicker(b.dataset.region); });
    });
    var fin = panel.querySelector(".tf-finish");
    if (fin) fin.addEventListener("click", showForm);
  }

  function openPicker(id) {
    // A region that only lives on another view (e.g. Upper Back) is opened from the summary:
    // switch to a view that shows it so the highlighted pin is visible.
    var views = data().views;
    var onView = views[state.view].hotspots.some(function (h) { return h.region === id; });
    if (!onView) {
      var target = ["front", "back", "head"].filter(function (v) {
        return views[v].hotspots.some(function (h) { return h.region === id; });
      })[0];
      if (target) {
        if (target !== "head") state.bodyView = target;
        state.view = target;
      }
    }
    state.screen = "picker";
    state.active = id;
    state.draft = (state.sel[id] || []).slice();
    renderFigure();
    renderPicker();
  }

  function renderPicker() {
    var r = region(state.active);
    var html = '<div class="tf-pane tf-pane--picker">' +
      '<div class="tf-pane__head"><button type="button" class="tf-link tf-back">' + ICON.back + "<span>Your Selections</span></button></div>" +
      '<h3 class="tf-pane__title tf-pane__title--lg" tabindex="-1">' + esc(r.label) + " Concerns</h3>" +
      '<div class="tf-pane__body tf-scroll"><ul class="tf-options" role="group" aria-label="' + esc(r.label) + ' concerns">' +
      r.concerns.map(function (c, i) {
        var on = state.draft.indexOf(c) !== -1;
        return '<li><button type="button" class="tf-option' + (on ? " is-on" : "") + '" aria-pressed="' + on + '" data-i="' + i + '">' +
          '<span class="tf-option__box" aria-hidden="true">' + ICON.check + "</span><span>" + esc(c) + "</span></button></li>";
      }).join("") +
      "</ul></div>" +
      '<div class="tf-pane__foot"><button type="button" class="btn btn--gold btn--lg tf-cta tf-add"></button></div>' +
      "</div>";
    swapPanel(html, ".tf-pane__title");
    updateAddLabel();

    // Fade the bottom of a long list until it has been scrolled to the end
    var scroller = panel.querySelector(".tf-scroll");
    function markMore() {
      scroller.classList.toggle("has-more", scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > 8);
    }
    scroller.addEventListener("scroll", markMore, { passive: true });
    markMore();

    panel.querySelector(".tf-back").addEventListener("click", function () { showSummary(true); });
    panel.querySelectorAll(".tf-option").forEach(function (b) {
      b.addEventListener("click", function () {
        var c = r.concerns[+b.dataset.i];
        var i = state.draft.indexOf(c);
        if (i === -1) state.draft.push(c);
        else state.draft.splice(i, 1);
        var on = i === -1;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", String(on));
        updateAddLabel();
      });
    });
    panel.querySelector(".tf-add").addEventListener("click", saveDraft);
  }

  function updateAddLabel() {
    var b = panel.querySelector(".tf-add");
    if (b) b.textContent = "Add to Treatment Plan (" + state.draft.length + ")";
  }

  function saveDraft() {
    var id = state.active;
    var list = region(id).concerns.filter(function (c) { return state.draft.indexOf(c) !== -1; }); // keep list order
    if (list.length) {
      state.sel[id] = list;
      if (state.order.indexOf(id) === -1) state.order.push(id);
    } else {
      delete state.sel[id];
      state.order = state.order.filter(function (x) { return x !== id; });
    }
    showSummary(true);
  }

  /* ------------------------------------------------------------------
     Female / male switch
     ------------------------------------------------------------------ */
  function requestSwitch() {
    if (total() > 0) openDialog(switchDlg);
    else doSwitch();
  }
  function doSwitch() {
    state.gender = otherGender();
    state.sel = {};
    state.order = [];
    state.view = "front";
    state.bodyView = "front";
    showSummary(false);
    var sw = stage.querySelector(".tf__switch");
    if (sw) sw.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------
     State 5: contact form
     ------------------------------------------------------------------ */
  function showForm() {
    state.screen = "form";
    root.dataset.screen = "form";
    formScreen.innerHTML =
      '<div class="tf-form-wrap">' +
      '<button type="button" class="tf-link tf-form__back">' + ICON.back + "<span>Back to your selections</span></button>" +
      '<h3 class="tf-form__title" tabindex="-1">Almost done! <span aria-hidden="true">🙌</span></h3>' +
      '<p class="tf-form__sub">Tell us how to reach you. Our team will follow up with treatment suggestions for the concerns you picked.</p>' +
      '<p class="tf-form__privacy">Your details go privately to the ' + BRAND + " team.</p>" +
      '<form class="tf-form" novalidate>' +
      field("first_name", "First Name", "text", "First Name", "given-name") +
      field("last_name", "Last Name", "text", "Last Name", "family-name") +
      field("email", "Email", "email", "name@email.com", "email") +
      field("phone", "Phone", "tel", "(___) ___-____", "tel-national") +
      // Honeypot: hidden from people, often filled in by bots
      '<div class="tf-hp" aria-hidden="true"><label>Company<input type="text" name="company" tabindex="-1" autocomplete="off" /></label></div>' +
      '<label class="tf-check"><input type="checkbox" name="newsletter_opt_in" /><span class="tf-check__box" aria-hidden="true">' + ICON.check + "</span><span>Sign up for our newsletter</span></label>" +
      '<label class="tf-check"><input type="checkbox" name="sms_opt_in" /><span class="tf-check__box" aria-hidden="true">' + ICON.check + "</span>" +
      "<span>I agree to receive text messages from " + BRAND + " about my consultation, appointments, and offers. Message and data rates may apply. Reply STOP to opt out.</span></label>" +
      '<p class="tf-fine">By clicking “Get My Results,” you agree that ' + BRAND + " may contact you by email and phone about your consultation. " +
      "If you opted in to text messages, " + BRAND + " may send recurring messages; message frequency varies, message and data rates may apply. " +
      "Reply STOP to opt out or HELP for help at any time. Consent is not a condition of purchase. See our " +
      '<a href="' + esc(TF_CONFIG.PRIVACY_URL) + '" target="_blank" rel="noopener">Privacy Policy</a>.</p>' +
      '<p class="tf-form__error" role="alert" hidden></p>' +
      '<button type="submit" class="btn btn--gold btn--lg tf-cta tf-submit"><span class="tf-submit__label">Get My Results</span><span class="tf-spinner" aria-hidden="true"></span></button>' +
      "</form></div>";

    mainEl.classList.add("is-leaving");
    wait(200).then(function () {
      mainEl.hidden = true;
      mainEl.classList.remove("is-leaving");
      formScreen.hidden = false;
      formScreen.classList.remove("is-in");
      void formScreen.offsetWidth;
      formScreen.classList.add("is-in");
      state.formShownAt = Date.now();
      var top = root.getBoundingClientRect().top + window.scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 0) - 16;
      if (root.getBoundingClientRect().top < 0) window.scrollTo({ top: top, behavior: reduceMotion.matches ? "auto" : "smooth" });
      formScreen.querySelector(".tf-form__title").focus({ preventScroll: true });
    });

    var form = formScreen.querySelector(".tf-form");
    var phone = form.elements.phone;
    phone.addEventListener("input", function () { phone.value = formatPhone(phone.value); });
    formScreen.querySelector(".tf-form__back").addEventListener("click", hideForm);
    form.addEventListener("submit", onSubmit);
  }

  function hideForm() {
    formScreen.hidden = true;
    mainEl.hidden = false;
    showSummary(true);
  }

  function field(name, label, type, ph, ac) {
    return '<div class="tf-field">' +
      '<label for="tf-' + name + '">' + label + ' <span class="tf-req" aria-hidden="true">*</span></label>' +
      '<input id="tf-' + name + '" name="' + name + '" type="' + type + '" placeholder="' + ph + '" autocomplete="' + ac + '" required aria-describedby="tf-' + name + '-err"' +
      (type === "tel" ? ' inputmode="tel"' : "") + " />" +
      '<p class="tf-field__err" id="tf-' + name + '-err" hidden></p></div>';
  }

  function digits(v) {
    var d = String(v).replace(/\D/g, "");
    if (d.length > 10 && d.charAt(0) === "1") d = d.slice(1); // drop a leading US country code (+1)
    return d.slice(0, 10);
  }
  function formatPhone(v) {
    var d = digits(v);
    if (d.length < 4) return d.length ? "(" + d : "";
    if (d.length < 7) return "(" + d.slice(0, 3) + ") " + d.slice(3);
    return "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
  }

  function validate(form) {
    var errors = [];
    function check(name, ok, msg) {
      var input = form.elements[name];
      var err = form.querySelector("#tf-" + name + "-err");
      input.setAttribute("aria-invalid", String(!ok));
      err.hidden = ok;
      err.textContent = ok ? "" : msg;
      if (!ok) errors.push(input);
    }
    check("first_name", form.elements.first_name.value.trim().length > 0, "Enter your first name.");
    check("last_name", form.elements.last_name.value.trim().length > 0, "Enter your last name.");
    check("email", /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.elements.email.value.trim()), "Enter an email address like name@email.com.");
    check("phone", digits(form.elements.phone.value).length === 10, "Enter a 10-digit phone number.");
    if (errors.length) errors[0].focus();
    return !errors.length;
  }

  /* Plain-text summary for ONE GoHighLevel Multi-Line (Text Area) custom field */
  function compileSummary() {
    var lines = ["Model: " + data().label, "Total Concerns Selected: " + total()];
    state.order.forEach(function (id) {
      var list = state.sel[id];
      if (!list || !list.length) return;
      lines.push("", region(id).label + ":");
      list.forEach(function (c) { lines.push("- " + c); });
    });
    return lines.join("\n");
  }

  function buildPayload(form) {
    return {
      first_name: form.elements.first_name.value.trim(),
      last_name: form.elements.last_name.value.trim(),
      email: form.elements.email.value.trim(),
      phone: formatPhone(form.elements.phone.value),
      newsletter_opt_in: form.elements.newsletter_opt_in.checked,
      sms_opt_in: form.elements.sms_opt_in.checked,
      model_selected: data().label,
      total_concerns: total(),
      concerns_summary: compileSummary(),
      selections_raw: state.order.filter(function (id) { return state.sel[id] && state.sel[id].length; }).map(function (id) {
        return { region_id: id, region: region(id).label, concerns: state.sel[id].slice() };
      }),
      source: "Website Treatment Finder",
      page_url: location.href,
      submitted_at: new Date().toISOString()
    };
  }

  /* POST to GoHighLevel. Tries JSON first; if the browser blocks it (CORS), resends as
     form data in no-cors mode, which GoHighLevel also accepts. Never blocks the redirect
     for longer than REQUEST_TIMEOUT_MS. */
  function send(payload) {
    var url = TF_CONFIG.GHL_WEBHOOK_URL;
    if (!/^https:\/\//i.test(url)) {
      if (window.console) console.info("[Treatment Finder] GHL_WEBHOOK_URL is not set. Payload that would be sent:", payload);
      return wait(600);
    }
    var attempt = fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(function () {
      var body = new URLSearchParams();
      Object.keys(payload).forEach(function (k) {
        var v = payload[k];
        body.append(k, typeof v === "object" ? JSON.stringify(v) : String(v));
      });
      return fetch(url, { method: "POST", mode: "no-cors", body: body, keepalive: true });
    });
    var timeout = new Promise(function (r) { setTimeout(r, TF_CONFIG.REQUEST_TIMEOUT_MS); });
    return Promise.race([attempt, timeout]).catch(function () {});
  }

  function onSubmit(e) {
    e.preventDefault();
    var form = e.currentTarget;
    var btn = form.querySelector(".tf-submit");
    if (btn.disabled) return;
    if (!validate(form)) return;

    var isBot = form.elements.company.value !== "" || Date.now() - state.formShownAt < TF_CONFIG.MIN_FILL_MS;
    btn.disabled = true;
    btn.classList.add("is-loading");
    btn.querySelector(".tf-submit__label").textContent = "Sending…";

    (isBot ? wait(600) : send(buildPayload(form))).then(function () {
      window.location.href = TF_CONFIG.THANK_YOU_REDIRECT_URL;
    });
  }

  /* ------------------------------------------------------------------
     Init
     ------------------------------------------------------------------ */
  function init() {
    root = document.getElementById("treatment-finder");
    if (!root) return;
    build();
    renderFigure();
    renderIntro();
    updateStageChrome();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
