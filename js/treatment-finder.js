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
     regions:  id -> { label, concerns[] }. Concern wording is a draft for the client to approve.
     views:    front / back / head. Each hotspot: { region, x, y } with x / y as a percentage
               of the drawing (0-100). A hotspot with zoom: "head" opens the face close-up.
     ------------------------------------------------------------------ */
  var CONSULTATION_DATA = {
    female: {
      label: "Female",
      regions: {
        face_upper: { label: "Upper Face", concerns: ["Forehead Lines", "Frown Lines Between the Brows", "Drooping Brows", "Uneven Skin Texture"] },
        eyes: { label: "Eyes & Lashes", concerns: ["Crow's Feet", "Under-Eye Hollows", "Thin or Sparse Lashes", "Thin or Uneven Brows"] },
        face_mid: { label: "Mid Face", concerns: ["Loss of Facial Volume", "Acne", "Acne Scarring", "Large Pores", "Pigmentation & Dark Spots", "Dull or Dehydrated Skin"] },
        face_lower: { label: "Lower Face & Jawline", concerns: ["Jowls & Sagging Skin", "Smile Lines", "Loss of Jawline Definition", "Unwanted Facial Hair"] },
        lips_chin: { label: "Lips & Chin", concerns: ["Thin Lips", "Lip Lines", "Undefined Chin", "Upper Lip or Chin Hair"] },
        neck: { label: "Neck & Décolleté", concerns: ["Neck Lines", "Loose or Crepey Skin", "Sun Damage", "Double Chin"] },
        wellness: { label: "Overall Wellness", concerns: ["Low Energy & Fatigue", "Dehydration", "Hormone Imbalance", "Weight Management", "Immune Support", "Recovery After Illness, Travel or Events"] },
        arms: { label: "Arms", concerns: ["Loose or Crepey Skin", "Stubborn Fat", "Lack of Muscle Tone", "Unwanted Underarm Hair", "Unwanted Arm Hair"] },
        abdomen: { label: "Abdomen", concerns: ["Stubborn Belly Fat", "Loose Skin", "Lack of Core Muscle Tone", "Stretch Marks", "Weight Loss"] },
        flanks: { label: "Flanks", concerns: ["Love Handles / Muffin Top", "Stubborn Fat", "Loose Skin"] },
        pelvic: { label: "Pelvic Floor & Bikini", concerns: ["Bladder Leaks", "Weak Pelvic Floor", "Unwanted Bikini Hair"] },
        upper_back: { label: "Upper Back", concerns: ["Bra-Line Fat", "Back Acne", "Unwanted Back Hair"] },
        buttocks: { label: "Buttocks", concerns: ["Cellulite", "Lack of Lift or Tone", "Stubborn Fat"] },
        thighs: { label: "Thighs", concerns: ["Cellulite", "Stubborn Fat", "Loose Skin", "Lack of Muscle Tone", "Unwanted Hair"] },
        legs: { label: "Lower Legs", concerns: ["Unwanted Leg Hair", "Lack of Muscle Tone"] }
      },
      views: {
        front: {
          art: "femaleFront",
          hotspots: [
            { region: "head", zoom: "head", x: 50, y: 5.5 },
            { region: "wellness", x: 50, y: 23.5 },
            { region: "arms", x: 80, y: 34.7 },
            { region: "abdomen", x: 50, y: 40 },
            { region: "flanks", x: 62, y: 48 },
            { region: "pelvic", x: 50, y: 54.5 },
            { region: "thighs", x: 58, y: 65 },
            { region: "legs", x: 57.5, y: 84 }
          ]
        },
        back: {
          art: "femaleBack",
          hotspots: [
            { region: "head", zoom: "head", x: 50, y: 5.5 },
            { region: "upper_back", x: 50, y: 27 },
            { region: "arms", x: 23, y: 34 },
            { region: "flanks", x: 61, y: 45 },
            { region: "buttocks", x: 58, y: 56 },
            { region: "thighs", x: 43, y: 67 },
            { region: "legs", x: 43, y: 84 }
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
        face_upper: { label: "Upper Face", concerns: ["Forehead Lines", "Frown Lines Between the Brows", "Crow's Feet", "Uneven Skin Texture"] },
        face_mid: { label: "Mid Face", concerns: ["Acne", "Acne Scarring", "Large Pores", "Dark Spots & Sun Damage", "Loss of Facial Volume", "Dull or Tired Skin"] },
        face_lower: { label: "Lower Face & Jawline", concerns: ["Loss of Jawline Definition", "Jowls & Sagging Skin", "Razor Bumps & Ingrown Hairs", "Unwanted Cheek Hair"] },
        neck: { label: "Neck", concerns: ["Neck Lines", "Loose Skin", "Double Chin", "Unwanted Neck Hair"] },
        wellness: { label: "Overall Wellness", concerns: ["Low Energy & Fatigue", "Low Testosterone / Hormone Imbalance", "Dehydration", "Weight Management", "Recovery & Performance", "Immune Support"] },
        chest: { label: "Chest", concerns: ["Stubborn Chest Fat", "Lack of Muscle Tone", "Unwanted Chest Hair"] },
        arms: { label: "Arms", concerns: ["Lack of Muscle Tone", "Stubborn Fat", "Unwanted Arm Hair"] },
        abdomen: { label: "Abdomen", concerns: ["Stubborn Belly Fat", "Loose Skin", "Lack of Core Muscle Tone", "Weight Loss"] },
        flanks: { label: "Flanks", concerns: ["Love Handles", "Stubborn Fat"] },
        pelvic: { label: "Pelvic Floor", concerns: ["Bladder Leaks", "Weak Pelvic Floor"] },
        upper_back: { label: "Upper Back", concerns: ["Unwanted Back Hair", "Back Acne", "Stubborn Fat"] },
        buttocks: { label: "Buttocks", concerns: ["Lack of Tone", "Stubborn Fat"] },
        thighs: { label: "Thighs", concerns: ["Stubborn Fat", "Lack of Muscle Tone", "Unwanted Hair"] },
        legs: { label: "Lower Legs", concerns: ["Unwanted Leg Hair", "Lack of Muscle Tone"] }
      },
      views: {
        front: {
          art: "maleFront",
          hotspots: [
            { region: "head", zoom: "head", x: 50, y: 5.5 },
            { region: "wellness", x: 50, y: 22.9 },
            { region: "chest", x: 61, y: 29.6 },
            { region: "arms", x: 80.5, y: 36.7 },
            { region: "abdomen", x: 50, y: 41 },
            { region: "flanks", x: 63, y: 46 },
            { region: "pelvic", x: 50, y: 54.5 },
            { region: "thighs", x: 58, y: 65 },
            { region: "legs", x: 57.5, y: 84 }
          ]
        },
        back: {
          art: "maleBack",
          hotspots: [
            { region: "head", zoom: "head", x: 50, y: 5.5 },
            { region: "upper_back", x: 50, y: 26 },
            { region: "arms", x: 19.5, y: 36 },
            { region: "flanks", x: 63, y: 46 },
            { region: "buttocks", x: 58, y: 56 },
            { region: "thighs", x: 43, y: 67 },
            { region: "legs", x: 43, y: 84 }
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

  /* Line-art figures (inline SVG, no external images). Generated drawings; colour comes
     from CSS (currentColor). Hotspot x / y above are percentages of these viewBoxes. */
  var TF_ART = {
  "femaleFront": "<svg viewBox=\"0 0 200 490\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M100.0,18.0 C102.2,18.5 109.5,18.7 113.0,21.0 C116.5,23.3 119.3,27.5 121.0,32.0 C122.7,36.5 123.0,42.7 123.0,48.0 C123.0,53.3 121.0,58.3 121.0,64.0 C121.0,69.7 122.0,75.3 123.0,82.0 C124.0,88.7 127.7,99.2 127.0,104.0 C126.3,108.8 121.7,112.2 119.0,111.0 C116.3,109.8 114.2,100.0 111.0,97.0 C107.8,94.0 103.7,93.0 100.0,93.0 C96.3,93.0 92.2,94.0 89.0,97.0 C85.8,100.0 83.7,109.8 81.0,111.0 C78.3,112.2 73.7,108.8 73.0,104.0 C72.3,99.2 76.0,88.7 77.0,82.0 C78.0,75.3 79.0,69.7 79.0,64.0 C79.0,58.3 77.0,53.3 77.0,48.0 C77.0,42.7 77.3,36.5 79.0,32.0 C80.7,27.5 83.5,23.3 87.0,21.0 C90.5,18.7 97.8,18.5 100.0,18.0Z\"/><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M107.0,64.0 C107.2,66.0 107.0,72.3 108.0,76.0 C109.0,79.7 109.7,83.5 113.0,86.0 C116.3,88.5 122.8,89.3 128.0,91.0 C133.2,92.7 139.8,93.7 144.0,96.0 C148.2,98.3 150.8,100.8 153.0,105.0 C155.2,109.2 155.8,114.2 157.0,121.0 C158.2,127.8 158.8,137.5 160.0,146.0 C161.2,154.5 162.7,163.3 164.0,172.0 C165.3,180.7 166.7,189.7 168.0,198.0 C169.3,206.3 170.8,214.7 172.0,222.0 C173.2,229.3 174.2,236.7 175.0,242.0 C175.8,247.3 176.3,250.3 177.0,254.0 C177.7,257.7 179.0,260.3 179.0,264.0 C179.0,267.7 178.3,273.3 177.0,276.0 C175.7,278.7 172.8,281.0 171.0,280.0 C169.2,279.0 167.2,273.7 166.0,270.0 C164.8,266.3 165.0,263.0 164.0,258.0 C163.0,253.0 161.5,247.3 160.0,240.0 C158.5,232.7 156.7,222.3 155.0,214.0 C153.3,205.7 151.5,198.0 150.0,190.0 C148.5,182.0 147.5,174.7 146.0,166.0 C144.5,157.3 141.7,140.7 141.0,138.0 C140.3,135.3 142.3,145.5 142.0,150.0 C141.7,154.5 140.8,159.2 139.0,165.0 C137.2,170.8 133.3,178.3 131.0,185.0 C128.7,191.7 125.7,198.7 125.0,205.0 C124.3,211.3 125.5,217.0 127.0,223.0 C128.5,229.0 132.0,235.0 134.0,241.0 C136.0,247.0 138.0,252.3 139.0,259.0 C140.0,265.7 140.3,272.7 140.0,281.0 C139.7,289.3 138.3,299.7 137.0,309.0 C135.7,318.3 133.7,328.2 132.0,337.0 C130.3,345.8 127.7,353.5 127.0,362.0 C126.3,370.5 128.0,379.0 128.0,388.0 C128.0,397.0 128.0,406.3 127.0,416.0 C126.0,425.7 123.3,438.3 122.0,446.0 C120.7,453.7 118.7,457.7 119.0,462.0 C119.3,466.3 123.5,469.0 124.0,472.0 C124.5,475.0 125.0,478.7 122.0,480.0 C119.0,481.3 109.0,482.3 106.0,480.0 C103.0,477.7 104.2,471.7 104.0,466.0 C103.8,460.3 105.0,454.3 105.0,446.0 C105.0,437.7 104.0,425.7 104.0,416.0 C104.0,406.3 104.8,397.0 105.0,388.0 C105.2,379.0 105.2,370.7 105.0,362.0 C104.8,353.3 104.3,345.3 104.0,336.0 C103.7,326.7 103.7,313.7 103.0,306.0 C102.3,298.3 101.0,290.0 100.0,290.0 C99.0,290.0 97.7,298.3 97.0,306.0 C96.3,313.7 96.3,326.7 96.0,336.0 C95.7,345.3 95.2,353.3 95.0,362.0 C94.8,370.7 94.8,379.0 95.0,388.0 C95.2,397.0 96.0,406.3 96.0,416.0 C96.0,425.7 95.0,437.7 95.0,446.0 C95.0,454.3 96.2,460.3 96.0,466.0 C95.8,471.7 97.0,477.7 94.0,480.0 C91.0,482.3 81.0,481.3 78.0,480.0 C75.0,478.7 75.5,475.0 76.0,472.0 C76.5,469.0 80.7,466.3 81.0,462.0 C81.3,457.7 79.3,453.7 78.0,446.0 C76.7,438.3 74.0,425.7 73.0,416.0 C72.0,406.3 72.0,397.0 72.0,388.0 C72.0,379.0 73.7,370.5 73.0,362.0 C72.3,353.5 69.7,345.8 68.0,337.0 C66.3,328.2 64.3,318.3 63.0,309.0 C61.7,299.7 60.3,289.3 60.0,281.0 C59.7,272.7 60.0,265.7 61.0,259.0 C62.0,252.3 64.0,247.0 66.0,241.0 C68.0,235.0 71.5,229.0 73.0,223.0 C74.5,217.0 75.7,211.3 75.0,205.0 C74.3,198.7 71.3,191.7 69.0,185.0 C66.7,178.3 62.8,170.8 61.0,165.0 C59.2,159.2 58.3,154.5 58.0,150.0 C57.7,145.5 59.7,135.3 59.0,138.0 C58.3,140.7 55.5,157.3 54.0,166.0 C52.5,174.7 51.5,182.0 50.0,190.0 C48.5,198.0 46.7,205.7 45.0,214.0 C43.3,222.3 41.5,232.7 40.0,240.0 C38.5,247.3 37.0,253.0 36.0,258.0 C35.0,263.0 35.2,266.3 34.0,270.0 C32.8,273.7 30.8,279.0 29.0,280.0 C27.2,281.0 24.3,278.7 23.0,276.0 C21.7,273.3 21.0,267.7 21.0,264.0 C21.0,260.3 22.3,257.7 23.0,254.0 C23.7,250.3 24.2,247.3 25.0,242.0 C25.8,236.7 26.8,229.3 28.0,222.0 C29.2,214.7 30.7,206.3 32.0,198.0 C33.3,189.7 34.7,180.7 36.0,172.0 C37.3,163.3 38.8,154.5 40.0,146.0 C41.2,137.5 41.8,127.8 43.0,121.0 C44.2,114.2 44.8,109.2 47.0,105.0 C49.2,100.8 51.8,98.3 56.0,96.0 C60.2,93.7 66.8,92.7 72.0,91.0 C77.2,89.3 83.7,88.5 87.0,86.0 C90.3,83.5 91.0,79.7 92.0,76.0 C93.0,72.3 92.8,66.0 93.0,64.0Z\"/><ellipse fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" cx=\"100\" cy=\"45\" rx=\"16.5\" ry=\"21\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.1\" stroke-linecap=\"round\" opacity=\".55\" d=\"M86,93 Q93,97 100,96 Q107,97 114,93 M85,150 Q92,158 99,152 M115,150 Q108,158 101,152 M100,214 v3 M100,262 q0,10 0,26 M118,360 q5,4 10,0 M82,360 q-5,4 -10,0\"/></svg>",
  "femaleBack": "<svg viewBox=\"0 0 200 490\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M107.0,64.0 C107.2,66.0 107.0,72.3 108.0,76.0 C109.0,79.7 109.7,83.5 113.0,86.0 C116.3,88.5 122.8,89.3 128.0,91.0 C133.2,92.7 139.8,93.7 144.0,96.0 C148.2,98.3 150.8,100.8 153.0,105.0 C155.2,109.2 155.8,114.2 157.0,121.0 C158.2,127.8 158.8,137.5 160.0,146.0 C161.2,154.5 162.7,163.3 164.0,172.0 C165.3,180.7 166.7,189.7 168.0,198.0 C169.3,206.3 170.8,214.7 172.0,222.0 C173.2,229.3 174.2,236.7 175.0,242.0 C175.8,247.3 176.3,250.3 177.0,254.0 C177.7,257.7 179.0,260.3 179.0,264.0 C179.0,267.7 178.3,273.3 177.0,276.0 C175.7,278.7 172.8,281.0 171.0,280.0 C169.2,279.0 167.2,273.7 166.0,270.0 C164.8,266.3 165.0,263.0 164.0,258.0 C163.0,253.0 161.5,247.3 160.0,240.0 C158.5,232.7 156.7,222.3 155.0,214.0 C153.3,205.7 151.5,198.0 150.0,190.0 C148.5,182.0 147.5,174.7 146.0,166.0 C144.5,157.3 141.7,140.7 141.0,138.0 C140.3,135.3 142.3,145.5 142.0,150.0 C141.7,154.5 140.8,159.2 139.0,165.0 C137.2,170.8 133.3,178.3 131.0,185.0 C128.7,191.7 125.7,198.7 125.0,205.0 C124.3,211.3 125.5,217.0 127.0,223.0 C128.5,229.0 132.0,235.0 134.0,241.0 C136.0,247.0 138.0,252.3 139.0,259.0 C140.0,265.7 140.3,272.7 140.0,281.0 C139.7,289.3 138.3,299.7 137.0,309.0 C135.7,318.3 133.7,328.2 132.0,337.0 C130.3,345.8 127.7,353.5 127.0,362.0 C126.3,370.5 128.0,379.0 128.0,388.0 C128.0,397.0 128.0,406.3 127.0,416.0 C126.0,425.7 123.3,438.3 122.0,446.0 C120.7,453.7 118.7,457.7 119.0,462.0 C119.3,466.3 123.5,469.0 124.0,472.0 C124.5,475.0 125.0,478.7 122.0,480.0 C119.0,481.3 109.0,482.3 106.0,480.0 C103.0,477.7 104.2,471.7 104.0,466.0 C103.8,460.3 105.0,454.3 105.0,446.0 C105.0,437.7 104.0,425.7 104.0,416.0 C104.0,406.3 104.8,397.0 105.0,388.0 C105.2,379.0 105.2,370.7 105.0,362.0 C104.8,353.3 104.3,345.3 104.0,336.0 C103.7,326.7 103.7,313.7 103.0,306.0 C102.3,298.3 101.0,290.0 100.0,290.0 C99.0,290.0 97.7,298.3 97.0,306.0 C96.3,313.7 96.3,326.7 96.0,336.0 C95.7,345.3 95.2,353.3 95.0,362.0 C94.8,370.7 94.8,379.0 95.0,388.0 C95.2,397.0 96.0,406.3 96.0,416.0 C96.0,425.7 95.0,437.7 95.0,446.0 C95.0,454.3 96.2,460.3 96.0,466.0 C95.8,471.7 97.0,477.7 94.0,480.0 C91.0,482.3 81.0,481.3 78.0,480.0 C75.0,478.7 75.5,475.0 76.0,472.0 C76.5,469.0 80.7,466.3 81.0,462.0 C81.3,457.7 79.3,453.7 78.0,446.0 C76.7,438.3 74.0,425.7 73.0,416.0 C72.0,406.3 72.0,397.0 72.0,388.0 C72.0,379.0 73.7,370.5 73.0,362.0 C72.3,353.5 69.7,345.8 68.0,337.0 C66.3,328.2 64.3,318.3 63.0,309.0 C61.7,299.7 60.3,289.3 60.0,281.0 C59.7,272.7 60.0,265.7 61.0,259.0 C62.0,252.3 64.0,247.0 66.0,241.0 C68.0,235.0 71.5,229.0 73.0,223.0 C74.5,217.0 75.7,211.3 75.0,205.0 C74.3,198.7 71.3,191.7 69.0,185.0 C66.7,178.3 62.8,170.8 61.0,165.0 C59.2,159.2 58.3,154.5 58.0,150.0 C57.7,145.5 59.7,135.3 59.0,138.0 C58.3,140.7 55.5,157.3 54.0,166.0 C52.5,174.7 51.5,182.0 50.0,190.0 C48.5,198.0 46.7,205.7 45.0,214.0 C43.3,222.3 41.5,232.7 40.0,240.0 C38.5,247.3 37.0,253.0 36.0,258.0 C35.0,263.0 35.2,266.3 34.0,270.0 C32.8,273.7 30.8,279.0 29.0,280.0 C27.2,281.0 24.3,278.7 23.0,276.0 C21.7,273.3 21.0,267.7 21.0,264.0 C21.0,260.3 22.3,257.7 23.0,254.0 C23.7,250.3 24.2,247.3 25.0,242.0 C25.8,236.7 26.8,229.3 28.0,222.0 C29.2,214.7 30.7,206.3 32.0,198.0 C33.3,189.7 34.7,180.7 36.0,172.0 C37.3,163.3 38.8,154.5 40.0,146.0 C41.2,137.5 41.8,127.8 43.0,121.0 C44.2,114.2 44.8,109.2 47.0,105.0 C49.2,100.8 51.8,98.3 56.0,96.0 C60.2,93.7 66.8,92.7 72.0,91.0 C77.2,89.3 83.7,88.5 87.0,86.0 C90.3,83.5 91.0,79.7 92.0,76.0 C93.0,72.3 92.8,66.0 93.0,64.0Z\"/><ellipse fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" cx=\"100\" cy=\"45\" rx=\"16.5\" ry=\"21\"/><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M100.0,19.0 C102.3,19.5 110.3,19.5 114.0,22.0 C117.7,24.5 120.3,29.3 122.0,34.0 C123.7,38.7 123.8,44.3 124.0,50.0 C124.2,55.7 122.8,62.0 123.0,68.0 C123.2,74.0 124.2,79.3 125.0,86.0 C125.8,92.7 129.2,103.3 128.0,108.0 C126.8,112.7 122.7,112.7 118.0,114.0 C113.3,115.3 106.0,116.0 100.0,116.0 C94.0,116.0 86.7,115.3 82.0,114.0 C77.3,112.7 73.2,112.7 72.0,108.0 C70.8,103.3 74.2,92.7 75.0,86.0 C75.8,79.3 76.8,74.0 77.0,68.0 C77.2,62.0 75.8,55.7 76.0,50.0 C76.2,44.3 76.3,38.7 78.0,34.0 C79.7,29.3 82.3,24.5 86.0,22.0 C89.7,19.5 97.7,19.5 100.0,19.0Z\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.1\" stroke-linecap=\"round\" opacity=\".55\" d=\"M100,120 V236 M82,132 q8,12 2,26 M118,132 q-8,12 -2,26 M100,262 q14,16 30,8 M100,262 q-14,16 -30,8 M100,240 V262 M118,360 q5,4 10,0 M82,360 q-5,4 -10,0\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.1\" stroke-linecap=\"round\" opacity=\".55\" d=\"M92,40 q-4,30 -6,62 M108,40 q4,30 6,62 M100,34 v74\"/></svg>",
  "maleFront": "<svg viewBox=\"0 0 200 490\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M110.0,64.0 C110.2,66.3 109.7,74.3 111.0,78.0 C112.3,81.7 114.2,84.0 118.0,86.0 C121.8,88.0 128.7,88.5 134.0,90.0 C139.3,91.5 145.7,92.5 150.0,95.0 C154.3,97.5 157.7,100.5 160.0,105.0 C162.3,109.5 162.8,114.8 164.0,122.0 C165.2,129.2 166.0,139.3 167.0,148.0 C168.0,156.7 169.0,165.3 170.0,174.0 C171.0,182.7 172.0,192.0 173.0,200.0 C174.0,208.0 175.2,215.0 176.0,222.0 C176.8,229.0 177.3,236.7 178.0,242.0 C178.7,247.3 179.3,250.0 180.0,254.0 C180.7,258.0 182.0,262.0 182.0,266.0 C182.0,270.0 181.5,275.3 180.0,278.0 C178.5,280.7 175.0,283.3 173.0,282.0 C171.0,280.7 169.0,274.3 168.0,270.0 C167.0,265.7 167.8,261.7 167.0,256.0 C166.2,250.3 164.5,243.3 163.0,236.0 C161.5,228.7 159.7,220.0 158.0,212.0 C156.3,204.0 154.5,196.0 153.0,188.0 C151.5,180.0 150.3,172.7 149.0,164.0 C147.7,155.3 145.5,138.3 145.0,136.0 C144.5,133.7 146.3,144.3 146.0,150.0 C145.7,155.7 144.5,163.3 143.0,170.0 C141.5,176.7 138.5,183.7 137.0,190.0 C135.5,196.3 134.5,202.3 134.0,208.0 C133.5,213.7 133.5,218.3 134.0,224.0 C134.5,229.7 136.3,235.7 137.0,242.0 C137.7,248.3 138.0,255.0 138.0,262.0 C138.0,269.0 137.7,276.0 137.0,284.0 C136.3,292.0 135.3,301.0 134.0,310.0 C132.7,319.0 130.3,329.3 129.0,338.0 C127.7,346.7 126.3,353.7 126.0,362.0 C125.7,370.3 127.0,379.0 127.0,388.0 C127.0,397.0 127.0,406.3 126.0,416.0 C125.0,425.7 122.2,438.3 121.0,446.0 C119.8,453.7 118.2,457.7 119.0,462.0 C119.8,466.3 125.2,469.0 126.0,472.0 C126.8,475.0 127.3,478.7 124.0,480.0 C120.7,481.3 109.3,482.3 106.0,480.0 C102.7,477.7 104.2,471.7 104.0,466.0 C103.8,460.3 105.0,454.3 105.0,446.0 C105.0,437.7 104.0,425.7 104.0,416.0 C104.0,406.3 104.8,397.0 105.0,388.0 C105.2,379.0 105.2,370.7 105.0,362.0 C104.8,353.3 104.3,345.3 104.0,336.0 C103.7,326.7 103.7,313.3 103.0,306.0 C102.3,298.7 101.0,292.0 100.0,292.0 C99.0,292.0 97.7,298.7 97.0,306.0 C96.3,313.3 96.3,326.7 96.0,336.0 C95.7,345.3 95.2,353.3 95.0,362.0 C94.8,370.7 94.8,379.0 95.0,388.0 C95.2,397.0 96.0,406.3 96.0,416.0 C96.0,425.7 95.0,437.7 95.0,446.0 C95.0,454.3 96.2,460.3 96.0,466.0 C95.8,471.7 97.3,477.7 94.0,480.0 C90.7,482.3 79.3,481.3 76.0,480.0 C72.7,478.7 73.2,475.0 74.0,472.0 C74.8,469.0 80.2,466.3 81.0,462.0 C81.8,457.7 80.2,453.7 79.0,446.0 C77.8,438.3 75.0,425.7 74.0,416.0 C73.0,406.3 73.0,397.0 73.0,388.0 C73.0,379.0 74.3,370.3 74.0,362.0 C73.7,353.7 72.3,346.7 71.0,338.0 C69.7,329.3 67.3,319.0 66.0,310.0 C64.7,301.0 63.7,292.0 63.0,284.0 C62.3,276.0 62.0,269.0 62.0,262.0 C62.0,255.0 62.3,248.3 63.0,242.0 C63.7,235.7 65.5,229.7 66.0,224.0 C66.5,218.3 66.5,213.7 66.0,208.0 C65.5,202.3 64.5,196.3 63.0,190.0 C61.5,183.7 58.5,176.7 57.0,170.0 C55.5,163.3 54.3,155.7 54.0,150.0 C53.7,144.3 55.5,133.7 55.0,136.0 C54.5,138.3 52.3,155.3 51.0,164.0 C49.7,172.7 48.5,180.0 47.0,188.0 C45.5,196.0 43.7,204.0 42.0,212.0 C40.3,220.0 38.5,228.7 37.0,236.0 C35.5,243.3 33.8,250.3 33.0,256.0 C32.2,261.7 33.0,265.7 32.0,270.0 C31.0,274.3 29.0,280.7 27.0,282.0 C25.0,283.3 21.5,280.7 20.0,278.0 C18.5,275.3 18.0,270.0 18.0,266.0 C18.0,262.0 19.3,258.0 20.0,254.0 C20.7,250.0 21.3,247.3 22.0,242.0 C22.7,236.7 23.2,229.0 24.0,222.0 C24.8,215.0 26.0,208.0 27.0,200.0 C28.0,192.0 29.0,182.7 30.0,174.0 C31.0,165.3 32.0,156.7 33.0,148.0 C34.0,139.3 34.8,129.2 36.0,122.0 C37.2,114.8 37.7,109.5 40.0,105.0 C42.3,100.5 45.7,97.5 50.0,95.0 C54.3,92.5 60.7,91.5 66.0,90.0 C71.3,88.5 78.2,88.0 82.0,86.0 C85.8,84.0 87.7,81.7 89.0,78.0 C90.3,74.3 89.8,66.3 90.0,64.0Z\"/><ellipse fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" cx=\"100\" cy=\"44\" rx=\"17.5\" ry=\"22\"/><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M82.0,47.0 C82.0,44.5 80.7,36.2 82.0,32.0 C83.3,27.8 87.0,24.2 90.0,22.0 C93.0,19.8 96.7,19.0 100.0,19.0 C103.3,19.0 107.0,19.8 110.0,22.0 C113.0,24.2 116.7,27.8 118.0,32.0 C119.3,36.2 118.5,46.3 118.0,47.0 C117.5,47.7 118.0,38.5 115.0,36.0 C112.0,33.5 105.0,32.0 100.0,32.0 C95.0,32.0 88.0,33.5 85.0,36.0 C82.0,38.5 82.5,45.2 82.0,47.0Z\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.1\" stroke-linecap=\"round\" opacity=\".55\" d=\"M84,92 Q92,97 100,96 Q108,97 116,92 M100,124 V168 M80,150 Q90,158 100,152 M120,150 Q110,158 100,152 M100,212 v3 M100,262 q0,10 0,28 M118,360 q5,4 10,0 M82,360 q-5,4 -10,0\"/></svg>",
  "maleBack": "<svg viewBox=\"0 0 200 490\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M110.0,64.0 C110.2,66.3 109.7,74.3 111.0,78.0 C112.3,81.7 114.2,84.0 118.0,86.0 C121.8,88.0 128.7,88.5 134.0,90.0 C139.3,91.5 145.7,92.5 150.0,95.0 C154.3,97.5 157.7,100.5 160.0,105.0 C162.3,109.5 162.8,114.8 164.0,122.0 C165.2,129.2 166.0,139.3 167.0,148.0 C168.0,156.7 169.0,165.3 170.0,174.0 C171.0,182.7 172.0,192.0 173.0,200.0 C174.0,208.0 175.2,215.0 176.0,222.0 C176.8,229.0 177.3,236.7 178.0,242.0 C178.7,247.3 179.3,250.0 180.0,254.0 C180.7,258.0 182.0,262.0 182.0,266.0 C182.0,270.0 181.5,275.3 180.0,278.0 C178.5,280.7 175.0,283.3 173.0,282.0 C171.0,280.7 169.0,274.3 168.0,270.0 C167.0,265.7 167.8,261.7 167.0,256.0 C166.2,250.3 164.5,243.3 163.0,236.0 C161.5,228.7 159.7,220.0 158.0,212.0 C156.3,204.0 154.5,196.0 153.0,188.0 C151.5,180.0 150.3,172.7 149.0,164.0 C147.7,155.3 145.5,138.3 145.0,136.0 C144.5,133.7 146.3,144.3 146.0,150.0 C145.7,155.7 144.5,163.3 143.0,170.0 C141.5,176.7 138.5,183.7 137.0,190.0 C135.5,196.3 134.5,202.3 134.0,208.0 C133.5,213.7 133.5,218.3 134.0,224.0 C134.5,229.7 136.3,235.7 137.0,242.0 C137.7,248.3 138.0,255.0 138.0,262.0 C138.0,269.0 137.7,276.0 137.0,284.0 C136.3,292.0 135.3,301.0 134.0,310.0 C132.7,319.0 130.3,329.3 129.0,338.0 C127.7,346.7 126.3,353.7 126.0,362.0 C125.7,370.3 127.0,379.0 127.0,388.0 C127.0,397.0 127.0,406.3 126.0,416.0 C125.0,425.7 122.2,438.3 121.0,446.0 C119.8,453.7 118.2,457.7 119.0,462.0 C119.8,466.3 125.2,469.0 126.0,472.0 C126.8,475.0 127.3,478.7 124.0,480.0 C120.7,481.3 109.3,482.3 106.0,480.0 C102.7,477.7 104.2,471.7 104.0,466.0 C103.8,460.3 105.0,454.3 105.0,446.0 C105.0,437.7 104.0,425.7 104.0,416.0 C104.0,406.3 104.8,397.0 105.0,388.0 C105.2,379.0 105.2,370.7 105.0,362.0 C104.8,353.3 104.3,345.3 104.0,336.0 C103.7,326.7 103.7,313.3 103.0,306.0 C102.3,298.7 101.0,292.0 100.0,292.0 C99.0,292.0 97.7,298.7 97.0,306.0 C96.3,313.3 96.3,326.7 96.0,336.0 C95.7,345.3 95.2,353.3 95.0,362.0 C94.8,370.7 94.8,379.0 95.0,388.0 C95.2,397.0 96.0,406.3 96.0,416.0 C96.0,425.7 95.0,437.7 95.0,446.0 C95.0,454.3 96.2,460.3 96.0,466.0 C95.8,471.7 97.3,477.7 94.0,480.0 C90.7,482.3 79.3,481.3 76.0,480.0 C72.7,478.7 73.2,475.0 74.0,472.0 C74.8,469.0 80.2,466.3 81.0,462.0 C81.8,457.7 80.2,453.7 79.0,446.0 C77.8,438.3 75.0,425.7 74.0,416.0 C73.0,406.3 73.0,397.0 73.0,388.0 C73.0,379.0 74.3,370.3 74.0,362.0 C73.7,353.7 72.3,346.7 71.0,338.0 C69.7,329.3 67.3,319.0 66.0,310.0 C64.7,301.0 63.7,292.0 63.0,284.0 C62.3,276.0 62.0,269.0 62.0,262.0 C62.0,255.0 62.3,248.3 63.0,242.0 C63.7,235.7 65.5,229.7 66.0,224.0 C66.5,218.3 66.5,213.7 66.0,208.0 C65.5,202.3 64.5,196.3 63.0,190.0 C61.5,183.7 58.5,176.7 57.0,170.0 C55.5,163.3 54.3,155.7 54.0,150.0 C53.7,144.3 55.5,133.7 55.0,136.0 C54.5,138.3 52.3,155.3 51.0,164.0 C49.7,172.7 48.5,180.0 47.0,188.0 C45.5,196.0 43.7,204.0 42.0,212.0 C40.3,220.0 38.5,228.7 37.0,236.0 C35.5,243.3 33.8,250.3 33.0,256.0 C32.2,261.7 33.0,265.7 32.0,270.0 C31.0,274.3 29.0,280.7 27.0,282.0 C25.0,283.3 21.5,280.7 20.0,278.0 C18.5,275.3 18.0,270.0 18.0,266.0 C18.0,262.0 19.3,258.0 20.0,254.0 C20.7,250.0 21.3,247.3 22.0,242.0 C22.7,236.7 23.2,229.0 24.0,222.0 C24.8,215.0 26.0,208.0 27.0,200.0 C28.0,192.0 29.0,182.7 30.0,174.0 C31.0,165.3 32.0,156.7 33.0,148.0 C34.0,139.3 34.8,129.2 36.0,122.0 C37.2,114.8 37.7,109.5 40.0,105.0 C42.3,100.5 45.7,97.5 50.0,95.0 C54.3,92.5 60.7,91.5 66.0,90.0 C71.3,88.5 78.2,88.0 82.0,86.0 C85.8,84.0 87.7,81.7 89.0,78.0 C90.3,74.3 89.8,66.3 90.0,64.0Z\"/><ellipse fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" cx=\"100\" cy=\"44\" rx=\"17.5\" ry=\"22\"/><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M82.0,48.0 C81.8,45.3 79.7,36.3 81.0,32.0 C82.3,27.7 86.8,24.2 90.0,22.0 C93.2,19.8 96.7,19.0 100.0,19.0 C103.3,19.0 106.8,19.8 110.0,22.0 C113.2,24.2 117.7,27.7 119.0,32.0 C120.3,36.3 118.5,43.7 118.0,48.0 C117.5,52.3 119.0,55.7 116.0,58.0 C113.0,60.3 105.3,62.0 100.0,62.0 C94.7,62.0 87.0,60.3 84.0,58.0 C81.0,55.7 82.3,49.7 82.0,48.0Z\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.1\" stroke-linecap=\"round\" opacity=\".55\" d=\"M100,108 V240 M80,128 q10,14 2,30 M120,128 q-10,14 -2,30 M100,264 q15,16 32,8 M100,264 q-15,16 -32,8 M100,242 V264 M118,360 q5,4 10,0 M82,360 q-5,4 -10,0\"/></svg>",
  "femaleHead": "<svg viewBox=\"0 0 200 240\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M100.0,26.0 C105.0,27.0 121.7,26.7 130.0,32.0 C138.3,37.3 145.7,47.3 150.0,58.0 C154.3,68.7 155.3,82.3 156.0,96.0 C156.7,109.7 153.3,124.3 154.0,140.0 C154.7,155.7 160.7,178.0 160.0,190.0 C159.3,202.0 154.7,211.0 150.0,212.0 C145.3,213.0 136.3,206.3 132.0,196.0 C127.7,185.7 129.3,154.3 124.0,150.0 C118.7,145.7 108.0,170.0 100.0,170.0 C92.0,170.0 81.3,145.7 76.0,150.0 C70.7,154.3 72.3,185.7 68.0,196.0 C63.7,206.3 54.7,213.0 50.0,212.0 C45.3,211.0 40.7,202.0 40.0,190.0 C39.3,178.0 45.3,155.7 46.0,140.0 C46.7,124.3 43.3,109.7 44.0,96.0 C44.7,82.3 45.7,68.7 50.0,58.0 C54.3,47.3 61.7,37.3 70.0,32.0 C78.3,26.7 95.0,27.0 100.0,26.0Z\"/><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M76.0,160.0 C76.0,165.0 78.7,182.3 76.0,190.0 C73.3,197.7 68.3,201.3 60.0,206.0 C51.7,210.7 34.7,212.3 26.0,218.0 C17.3,223.7 -19.7,236.3 8.0,240.0 C35.7,243.7 164.3,243.7 192.0,240.0 C219.7,236.3 182.7,223.7 174.0,218.0 C165.3,212.3 148.3,210.7 140.0,206.0 C131.7,201.3 126.7,197.7 124.0,190.0 C121.3,182.3 124.0,165.0 124.0,160.0\"/><ellipse fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" cx=\"54\" cy=\"104\" rx=\"8\" ry=\"15\"/><ellipse fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" cx=\"146\" cy=\"104\" rx=\"8\" ry=\"15\"/><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M100.0,36.0 C105.0,37.0 122.0,36.3 130.0,42.0 C138.0,47.7 144.7,59.7 148.0,70.0 C151.3,80.3 150.7,93.3 150.0,104.0 C149.3,114.7 147.3,125.0 144.0,134.0 C140.7,143.0 135.3,151.7 130.0,158.0 C124.7,164.3 117.0,169.2 112.0,172.0 C107.0,174.8 104.0,175.0 100.0,175.0 C96.0,175.0 93.0,174.8 88.0,172.0 C83.0,169.2 75.3,164.3 70.0,158.0 C64.7,151.7 59.3,143.0 56.0,134.0 C52.7,125.0 50.7,114.7 50.0,104.0 C49.3,93.3 48.7,80.3 52.0,70.0 C55.3,59.7 62.0,47.7 70.0,42.0 C78.0,36.3 95.0,37.0 100.0,36.0Z\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" d=\"M100.0,36.0 C96.7,36.7 86.3,36.7 80.0,40.0 C73.7,43.3 66.3,49.7 62.0,56.0 C57.7,62.3 55.3,74.3 54.0,78.0\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" d=\"M100.0,36.0 C103.7,37.0 115.3,38.0 122.0,42.0 C128.7,46.0 135.8,53.3 140.0,60.0 C144.2,66.7 145.8,78.3 147.0,82.0\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M71,89 Q80,84 91,87 M109,87 Q120,84 129,89 M73,101 Q81,106 89,101 M111,101 Q119,106 127,101 M97,124 Q100,127 104,124 M88,145 Q94,141 100,143 Q106,141 112,145 M88,145 Q100,153 112,145\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.1\" stroke-linecap=\"round\" opacity=\".55\" d=\"M88,206 Q100,212 112,206\"/></svg>",
  "maleHead": "<svg viewBox=\"0 0 200 240\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M76.0,160.0 C76.0,165.0 78.7,182.3 76.0,190.0 C73.3,197.7 68.3,201.3 60.0,206.0 C51.7,210.7 34.7,212.3 26.0,218.0 C17.3,223.7 -19.7,236.3 8.0,240.0 C35.7,243.7 164.3,243.7 192.0,240.0 C219.7,236.3 182.7,223.7 174.0,218.0 C165.3,212.3 148.3,210.7 140.0,206.0 C131.7,201.3 126.7,197.7 124.0,190.0 C121.3,182.3 124.0,165.0 124.0,160.0\"/><ellipse fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" cx=\"54\" cy=\"104\" rx=\"8\" ry=\"15\"/><ellipse fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" cx=\"146\" cy=\"104\" rx=\"8\" ry=\"15\"/><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M100.0,36.0 C105.0,37.0 122.0,36.3 130.0,42.0 C138.0,47.7 144.7,59.7 148.0,70.0 C151.3,80.3 150.7,93.3 150.0,104.0 C149.3,114.7 147.3,125.0 144.0,134.0 C140.7,143.0 135.3,151.7 130.0,158.0 C124.7,164.3 117.0,169.2 112.0,172.0 C107.0,174.8 104.0,175.0 100.0,175.0 C96.0,175.0 93.0,174.8 88.0,172.0 C83.0,169.2 75.3,164.3 70.0,158.0 C64.7,151.7 59.3,143.0 56.0,134.0 C52.7,125.0 50.7,114.7 50.0,104.0 C49.3,93.3 48.7,80.3 52.0,70.0 C55.3,59.7 62.0,47.7 70.0,42.0 C78.0,36.3 95.0,37.0 100.0,36.0Z\"/><path fill=\"#fff\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\" d=\"M52.0,86.0 C52.0,81.7 49.7,67.7 52.0,60.0 C54.3,52.3 58.0,44.7 66.0,40.0 C74.0,35.3 88.7,32.0 100.0,32.0 C111.3,32.0 126.0,35.3 134.0,40.0 C142.0,44.7 145.7,52.3 148.0,60.0 C150.3,67.7 149.3,85.7 148.0,86.0 C146.7,86.3 145.0,67.7 140.0,62.0 C135.0,56.3 124.7,54.0 118.0,52.0 C111.3,50.0 106.0,50.0 100.0,50.0 C94.0,50.0 88.7,50.0 82.0,52.0 C75.3,54.0 65.0,56.3 60.0,62.0 C55.0,67.7 53.3,82.0 52.0,86.0Z\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M71,89 Q80,84 91,87 M109,87 Q120,84 129,89 M73,101 Q81,106 89,101 M111,101 Q119,106 127,101 M97,124 Q100,127 104,124 M88,145 Q94,141 100,143 Q106,141 112,145 M88,145 Q100,153 112,145\"/><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.1\" stroke-linecap=\"round\" opacity=\".55\" d=\"M88,206 Q100,212 112,206\"/></svg>"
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
      '<h3 class="tf-intro__title">Welcome to your virtual consultation! <span aria-hidden="true">👋</span></h3>' +
      '<div class="tf-intro__brand">' +
      '<img class="tf-intro__avatar" src="' + esc(TF_CONFIG.PROVIDER_AVATAR_URL) + '" alt="" />' +
      '<p class="tf-intro__name">' + BRAND + "</p>" +
      '<p class="tf-intro__privacy">All virtual submissions are confidential and will only be shared with your ' + BRAND + " Provider.</p>" +
      "</div>" +
      '<ol class="tf-steps">' +
      '<li class="tf-step"><span class="tf-step__n">01</span><span>Click on body parts to view concerns.</span></li>' +
      '<li class="tf-step"><span class="tf-step__n">02</span><span>Select your concerns.</span></li>' +
      '<li class="tf-step"><span class="tf-step__n">03</span><span>Submit &amp; receive your personalized treatment recommendations.</span></li>' +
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
      html += '<p class="tf-empty">You haven\'t selected any concerns.</p>' +
        '<p class="tf-empty tf-empty--soft">Start your virtual consultation by clicking on a body part on the model.</p>';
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
      '<p class="tf-form__sub">Enter your contact information to instantly receive your customized virtual consultation!</p>' +
      '<p class="tf-form__privacy">All of your information will be kept private and only shared with your ' + BRAND + " provider.</p>" +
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
