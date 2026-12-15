/* ==========================================================================
   Vita Pure IV: Treatment Finder recommendations
   [REVAMP:ADDED] Shared by js/treatment-finder.js (what is sent to GoHighLevel)
   and js/results.js (the "Made for [name]" results page).

   WHERE TO EDIT
     TREATMENTS     one entry per Vita Pure service: name, group, page, summary,
                    process details, the concerns it treats and the body areas it
                    treats. A treatment is recommended for a concern only when
                    BOTH lists match what the visitor picked.
     NURTURE_TAGS   which GoHighLevel tag each concern adds (nurture emails).

   Sources: Vita Pure's own service pages and emsellarva.com, read 2026-12-15.
   Every "treats" and "areas" entry below is something that page says.
   The client must approve these lists before launch (see CHANGES.md).
   Concern names must match CONSULTATION_DATA in js/treatment-finder.js exactly.
   ========================================================================== */
(function () {
  "use strict";

  var SITE = "https://www.vitapureinfusions.com/";
  /* [REVAMP:CHANGED] Consultations are booked in a GoHighLevel calendar (was Boulevard,
     which still handles treatment bookings). The client approves this switch.
     BOOK_URL:  the GHL booking page itself, used in emails (works from any domain).
     BOOK_PAGE: book.html, the same calendar inside the Vita Pure site.
     To change calendars, replace BOOK_URL here, in book.html, then run tools/build-emails.js. */
  var BOOK_URL = "https://app.vitapureinfusions.com/widget/bookings/vita-pure-personal-calendar-pd1anodtt";
  var BOOK_PAGE = "book.html";

  /* Body areas (region ids from CONSULTATION_DATA), in head-to-toe order */
  var HEAD_TO_TOE = ["face_upper", "eyes", "face_mid", "face_lower", "lips_chin", "neck", "chest",
    "arms", "hands", "upper_back", "abdomen", "flanks", "pelvic", "buttocks", "thighs", "legs", "wellness"]; // wellness last
  var FACE = ["face_upper", "eyes", "face_mid", "face_lower", "lips_chin"];
  var FACE_SKIN = ["face_upper", "face_mid", "face_lower"];
  var BODY = ["arms", "hands", "upper_back", "abdomen", "flanks", "buttocks", "thighs", "legs"];
  function all() { return [].concat.apply([], arguments); }

  /* ------------------------------------------------------------------
     TREATMENTS
     group:   Wellness / Face / Body (matches the site menu)
     process: only details the service page states; missing ones are left out
     ------------------------------------------------------------------ */
  var TREATMENTS = {
    iv: {
      name: "IV Therapy", group: "Wellness", url: SITE + "wellness-services/iv-therapy/",
      summary: "Vitamins, minerals and fluids delivered straight into the bloodstream in a private suite. Drips range from hydration and immune support to NAD+ for focus and Recovery & Performance for workouts.",
      process: { length: "45 to 60 minutes", downtime: "None", sessions: "As needed" },
      treats: ["Fatigue or Low Energy", "Dehydration", "Immune Support", "Inflammation", "Athletic Recovery", "Brain Fog", "Hair, Skin & Nail Health", "Weight Loss"],
      areas: ["wellness"]
    },
    shots: {
      name: "Vitamin Shots", group: "Wellness", url: SITE + "wellness-services/vitamin-shots/",
      summary: "Quick injections of B12, Biotin, Vitamin D, Tri-Immune Boost and metabolism blends such as the MIC Skinny Shot, each matched to a specific need.",
      process: { downtime: "None", sessions: "As needed" },
      treats: ["Fatigue or Low Energy", "Immune Support", "Weight Loss", "Hair, Skin & Nail Health", "Low Mood"],
      areas: ["wellness"]
    },
    weight: {
      name: "Medical Weight Loss", group: "Wellness", url: SITE + "semaglutide-in-richmond-virginia/",
      summary: "Semaglutide or tirzepatide programs that quiet food cravings and help you feel full sooner, with weekly injections given and monitored by the Vita Pure medical team.",
      process: { sessions: "Weekly injections, starting with a 3-month Kickstart Program" },
      treats: ["Weight Loss", "Excess Fat"],
      areas: all(["wellness"], ["arms", "upper_back", "abdomen", "flanks", "buttocks", "thighs", "legs"])
    },
    hrt: {
      name: "Hormone Replacement Therapy", group: "Wellness", url: SITE + "bioidentical-hormone-replacement-therapy-in-richmond-va/",
      summary: "Purepell bioidentical hormone pellets, dosed from your own lab results, release hormones steadily for months. No daily pills or creams.",
      process: { downtime: "Minimal", sessions: "3 to 4 pellet insertions a year" },
      treats: ["Hormone Imbalance", "Menopause Symptoms", "Low Libido", "Mood Swings", "Low Mood", "Poor Sleep", "Brain Fog", "Fatigue or Low Energy", "Loss of Muscle Mass", "Weight Loss"],
      areas: ["wellness"]
    },
    inject: {
      name: "Botox & Fillers", group: "Face", url: SITE + "medspa-services/injectables/",
      summary: "BOTOX®, Jeuveau and Xeomin relax the muscles that cause lines. Dermal fillers restore volume and define cheeks, jawline and lips.",
      process: { downtime: "Minimal" },
      treats: ["Fine Lines", "Wrinkles", "Forehead Lines", "Frown Lines (11's)", "Crow's Feet", "Loss of Facial Volume", "Undefined Cheekbones", "Undefined Jawline", "Lip Enhancement", "Thin Lips"],
      areas: FACE
    },
    facials: {
      name: "Facials & Peels", group: "Face", url: SITE + "medspa-services/facial-services/",
      summary: "HydraFacial, DiamondGlow, dermaplaning, microneedling and medical-grade peels such as the VI Peel. Each one is chosen for your skin: clearer pores, brighter tone or smoother texture.",
      process: { sessions: "Depends on the facial or peel" },
      treats: ["Acne", "Acne Scarring", "Clogged Pores", "Large Pores", "Uneven Skin Texture", "Uneven Skin Tone", "Dull Skin", "Hyperpigmentation", "Melasma", "Dark Spots", "Sun Damage", "Fine Lines", "Dry Lips"],
      areas: all(FACE_SKIN, ["lips_chin"])
    },
    rfmn: {
      name: "RF Microneedling", group: "Face", url: SITE + "rf-microneedling-in-richmond-va/",
      summary: "Fine needles and radiofrequency heat rebuild collagen under the surface, smoothing lines, scars and texture and tightening the skin.",
      process: { length: "30 to 60 minutes", downtime: "1 to 3 days", sessions: "3 to 4" },
      treats: ["Fine Lines", "Wrinkles", "Crow's Feet", "Sagging Skin", "Dull Skin", "Large Pores", "Acne Scarring", "Acne", "Sun Damage", "Uneven Skin Texture"],
      areas: all(FACE_SKIN, ["eyes", "neck", "hands"])
    },
    m8: {
      name: "Morpheus8", group: "Face", url: SITE + "morpheus8/",
      summary: "The deepest RF microneedling Vita Pure offers, reaching up to 8mm to tighten loose skin and smooth scars, stretch marks and texture on the face and body.",
      process: { length: "30 to 60 minutes, plus numbing", downtime: "A few days of redness", sessions: "3, spaced 4 to 6 weeks apart" },
      treats: ["Fine Lines", "Wrinkles", "Sagging Skin", "Loose Skin", "Crepey Skin", "Undefined Jawline", "Acne", "Acne Scarring", "Stretch Marks", "Sun Damage", "Uneven Skin Tone", "Uneven Skin Texture"],
      areas: all(FACE_SKIN, ["neck", "arms", "upper_back", "abdomen", "thighs", "buttocks", "legs"]) // the page: acne "anywhere on the body"
    },
    emface: {
      name: "EmFace", group: "Face", url: SITE + "emface-in-richmond-virginia/",
      summary: "A needle-free lift. Paddles on the cheeks and forehead tone the facial muscles and firm the skin at the same time, for a sculpted look without surgery.",
      process: { length: "20 minutes", downtime: "None", sessions: "4, spaced 5 to 10 days apart" },
      treats: ["Wrinkles", "Forehead Lines", "Frown Lines (11's)", "Sagging Skin", "Loss of Facial Volume", "Undefined Cheekbones", "Undefined Jawline", "Lack of Muscle Tone", "Excess Fat"],
      areas: FACE_SKIN
    },
    exface: {
      name: "Exion Face", group: "Face", url: SITE + "exion-face-in-richmond-virginia/",
      summary: "Radiofrequency and ultrasound boost your skin's own hyaluronic acid, collagen and elastin to firm the face, neck and under the chin. Pain-free.",
      process: { length: "8 to 30 minutes", downtime: "Minimal", sessions: "4 or more" },
      treats: ["Fine Lines", "Wrinkles", "Sagging Skin", "Loose Skin Under the Chin"],
      areas: all(FACE_SKIN, ["neck"])
    },
    bbl: {
      name: "BBL HEROic", group: "Face", url: SITE + "bbl-heroic-in-richmond-va/",
      summary: "Pulsed broadband light clears sunspots, freckles, redness and small visible vessels, and evens tone on the face or body. No numbing needed.",
      process: { length: "20 to 30 minutes", downtime: "None to minimal", sessions: "3, about 3 weeks apart" },
      treats: ["Dark Spots", "Sun Damage", "Freckles", "Rosacea or Redness", "Redness", "Broken Capillaries or Spider Veins", "Spider Veins", "Dull Skin", "Uneven Skin Tone", "Uneven Skin Texture", "Fine Lines", "Wrinkles"],
      areas: all(FACE_SKIN, ["neck", "chest"], BODY)
    },
    moxi: {
      name: "MOXI Laser", group: "Face", url: SITE + "moxi-laser-in-richmond-va/",
      summary: "A gentle laser that lifts sun damage and pigment and refreshes tone and texture. Safe for all skin types and all year round.",
      process: { length: "10 to 20 minutes", downtime: "3 to 5 days of light flaking", sessions: "3 to 4, spaced 4 to 6 weeks apart" },
      treats: ["Sun Damage", "Dark Spots", "Hyperpigmentation", "Freckles", "Melasma", "Uneven Skin Tone", "Dull Skin", "Uneven Skin Texture", "Large Pores", "Fine Lines"],
      areas: all(FACE_SKIN, ["neck", "chest", "hands", "arms", "thighs", "legs"])
    },
    halo: {
      name: "HALO TRIBRID Laser", group: "Face", url: SITE + "halo-tribrid-laser-in-richmond-va/",
      summary: "Three laser wavelengths in one session resurface texture, clear pigment and renew collagen deep in the skin, so fewer visits are needed.",
      process: { length: "30 to 60 minutes, plus numbing", downtime: "3 to 5 days of redness and flaking", sessions: "1 to 2" },
      treats: ["Sun Damage", "Dark Spots", "Hyperpigmentation", "Uneven Skin Tone", "Dull Skin", "Fine Lines", "Wrinkles", "Large Pores", "Uneven Skin Texture", "Acne Scarring", "Crepey Skin"],
      areas: all(FACE_SKIN, ["neck", "chest"], BODY)
    },
    clearv: {
      name: "ClearV Vein Laser", group: "Face", url: SITE + "clearv-laser-in-richmond-va/",
      summary: "A precise laser that closes broken capillaries, spider veins and red spots on the face or body, with no needles and little to no downtime.",
      process: { length: "15 to 30 minutes", downtime: "Minimal to none", sessions: "1 to 3, spaced 4 to 6 weeks apart" },
      treats: ["Broken Capillaries or Spider Veins", "Spider Veins", "Red Spots (Cherry Angiomas)", "Rosacea or Redness", "Redness"],
      areas: all(["face_mid", "face_lower", "neck", "chest"], BODY)
    },
    lash: {
      name: "Lashes & Brows", group: "Face", url: SITE + "medspa-services/lashes-brows/",
      summary: "Lash lifts and tints for fuller, curled lashes that last 6 to 8 weeks, plus brow shaping, tinting and waxing.",
      process: { length: "45 to 60 minutes", downtime: "None", sessions: "Every 6 to 8 weeks" },
      treats: ["Short or Thin Lashes", "Thin or Undefined Brows", "Unwanted Brow Hair"],
      areas: ["eyes"]
    },
    exbody: {
      name: "Exion Body", group: "Body", url: SITE + "exion-body-in-richmond-virginia/",
      summary: "Radiofrequency and ultrasound break down stubborn fat and firm loose skin. Patients compare it to a warm stone massage.",
      process: { length: "30 minutes", downtime: "Minimal", sessions: "4 or more" },
      treats: ["Excess Fat", "Excess Fat Under the Buttocks", "Loose Skin", "Sagging Skin", "Lack of Muscle Tone"],
      areas: ["upper_back", "abdomen", "flanks", "buttocks", "thighs", "legs"]
    },
    emtone: {
      name: "Emtone", group: "Body", url: SITE + "cellulite-treatment-in-richmond-virginia/",
      summary: "Heat and pressure together smooth cellulite and firm the skin on the arms, stomach, thighs, love handles and buttocks.",
      process: { length: "2 to 30 minutes, depending on the area", downtime: "None", sessions: "4 to 6" },
      treats: ["Cellulite", "Loose Skin", "Sagging Skin", "Sun Damage", "Uneven Skin Texture"],
      areas: ["arms", "abdomen", "flanks", "thighs", "buttocks"]
    },
    emsella: {
      name: "Emsella", group: "Body", url: "https://emsellarva.com/",
      summary: "You sit fully clothed while thousands of deep pelvic floor contractions strengthen the muscles behind bladder control. Nothing internal.",
      process: { length: "About 28 minutes", downtime: "None", sessions: "Usually 6 over 3 weeks" },
      treats: ["Urinary Incontinence (Bladder Leaks)", "Frequent or Sudden Urge to Urinate", "Weak Pelvic Floor"],
      areas: ["pelvic"]
    },
    lhr: {
      name: "Laser Hair Removal & Waxing", group: "Body", url: SITE + "medspa-services/laser-hair-removal-waxing/",
      summary: "A laser that permanently disables hair follicles with little to no pain, plus waxing for smooth skin for up to six weeks.",
      process: { length: "15 to 60 minutes, depending on the area", downtime: "None", sessions: "Usually 4 to 12" },
      treats: ["Unwanted Hair", "Unwanted Arm Hair", "Unwanted Underarm Hair", "Unwanted Bikini Hair", "Unwanted Lip or Chin Hair", "Unwanted Brow Hair"],
      areas: all(FACE, ["neck", "chest", "pelvic"], BODY)
    }
  };

  /* Display order within a concern: the most targeted treatments first */
  var ORDER = ["clearv", "bbl", "moxi", "halo", "emface", "exface", "inject", "rfmn", "m8", "facials", "lash",
    "exbody", "emtone", "emsella", "lhr", "weight", "hrt", "iv", "shots"];

  /* ------------------------------------------------------------------
     NURTURE_TAGS: concern -> GoHighLevel tag. Sagging skin and muscle tone
     count as aging on the face, neck, chest and hands, and as contouring
     on the body.
     ------------------------------------------------------------------ */
  var NURTURE_TAGS = {
    "tf-aging": ["Fine Lines", "Wrinkles", "Forehead Lines", "Frown Lines (11's)", "Crow's Feet", "Loss of Facial Volume", "Undefined Cheekbones", "Crepey Skin", "Loose Skin Under the Chin"],
    "tf-pigment": ["Hyperpigmentation", "Melasma", "Dark Spots", "Sun Damage", "Freckles", "Uneven Skin Tone"],
    "tf-redness-veins": ["Rosacea or Redness", "Redness", "Broken Capillaries or Spider Veins", "Spider Veins", "Red Spots (Cherry Angiomas)"],
    "tf-acne-texture": ["Acne", "Acne Scarring", "Large Pores", "Clogged Pores", "Uneven Skin Texture", "Dull Skin"],
    "tf-contouring": ["Excess Fat", "Excess Fat Under the Buttocks", "Undefined Jawline", "Loose Skin"],
    "tf-cellulite": ["Cellulite", "Stretch Marks"],
    "tf-weight-loss": ["Weight Loss"],
    "tf-hair-removal": ["Unwanted Hair", "Unwanted Arm Hair", "Unwanted Underarm Hair", "Unwanted Bikini Hair", "Unwanted Lip or Chin Hair"],
    "tf-lashes-brows-lips": ["Short or Thin Lashes", "Thin or Undefined Brows", "Unwanted Brow Hair", "Lip Enhancement", "Thin Lips", "Dry Lips"],
    "tf-pelvic": ["Urinary Incontinence (Bladder Leaks)", "Frequent or Sudden Urge to Urinate", "Weak Pelvic Floor"],
    "tf-hormones": ["Hormone Imbalance", "Menopause Symptoms", "Low Libido", "Mood Swings", "Low Mood", "Poor Sleep", "Loss of Muscle Mass"],
    "tf-wellness-iv": ["Fatigue or Low Energy", "Dehydration", "Immune Support", "Inflammation", "Athletic Recovery", "Brain Fog", "Hair, Skin & Nail Health"]
  };
  var BY_AREA = ["Sagging Skin", "Lack of Muscle Tone"]; // aging on FACE_LIKE areas, contouring elsewhere
  var FACE_LIKE = all(FACE, ["neck", "chest", "hands"]);

  function tagForConcern(concern, regionId) {
    if (BY_AREA.indexOf(concern) > -1) return FACE_LIKE.indexOf(regionId) > -1 ? "tf-aging" : "tf-contouring";
    for (var t in NURTURE_TAGS) if (NURTURE_TAGS[t].indexOf(concern) > -1) return t;
    return null;
  }
  function groupTag(regionId) {
    if (regionId === "wellness") return "tf-wellness";
    return FACE_LIKE.indexOf(regionId) > -1 && regionId !== "chest" && regionId !== "hands" ? "tf-face" : "tf-body";
  }

  /* selections: [{ region_id, region, concerns: [] }]  ->  tag list */
  function tags(selections, model) {
    var out = ["tf-lead"];
    if (/female/i.test(model)) out.push("tf-female"); else if (/male/i.test(model)) out.push("tf-male");
    selections.forEach(function (s) {
      var g = groupTag(s.region_id);
      if (out.indexOf(g) < 0) out.push(g);
      s.concerns.forEach(function (c) {
        var t = tagForConcern(c, s.region_id);
        if (t && out.indexOf(t) < 0) out.push(t);
      });
    });
    return out;
  }

  /* [REVAMP:ADDED] The one follow-up email series a lead gets: the group of the
     first concern they picked (their top priority). GoHighLevel branches on it,
     so nobody gets several series at once. */
  function nurtureTag(selections) {
    for (var i = 0; i < selections.length; i++) {
      for (var j = 0; j < selections[i].concerns.length; j++) {
        var t = tagForConcern(selections[i].concerns[j], selections[i].region_id);
        if (t) return t;
      }
    }
    return "";
  }

  /* selections -> one row per concern, head to toe:
     [{ concern, areas: [labels], treatments: [ids] }] */
  function recommend(selections) {
    var rows = [], byConcern = {};
    selections.slice().sort(function (a, b) {
      return HEAD_TO_TOE.indexOf(a.region_id) - HEAD_TO_TOE.indexOf(b.region_id);
    }).forEach(function (s) {
      s.concerns.forEach(function (c) {
        var row = byConcern[c];
        if (!row) { row = byConcern[c] = { concern: c, areas: [], regionIds: [], treatments: [] }; rows.push(row); }
        if (row.areas.indexOf(s.region) < 0) { row.areas.push(s.region); row.regionIds.push(s.region_id); }
      });
    });
    rows.forEach(function (row) {
      row.treatments = ORDER.filter(function (id) {
        var t = TREATMENTS[id];
        return t.treats.indexOf(row.concern) > -1 && row.regionIds.some(function (r) { return t.areas.indexOf(r) > -1; });
      });
    });
    return rows;
  }

  /* Plain text for the "Treatment Finder Recommendations" field in GoHighLevel */
  function summary(selections) {
    return recommend(selections).map(function (row) {
      return row.concern + " (" + row.areas.join(", ") + "): " +
        (row.treatments.length ? row.treatments.map(function (id) { return TREATMENTS[id].name; }).join(", ") : "Discuss at consultation");
    }).join("\n");
  }

  /* [REVAMP:ADDED] Same list as simple HTML, for the GoHighLevel "your plan" email
     (plain line breaks collapse in email). Concern names come from our own list. */
  function summaryHtml(selections) {
    return recommend(selections).map(function (row) {
      return "<p><strong>" + row.concern + "</strong> (" + row.areas.join(", ") + ")<br>" +
        (row.treatments.length ? row.treatments.map(function (id) { return TREATMENTS[id].name; }).join(", ") : "We’ll discuss options at your consultation") + "</p>";
    }).join("");
  }

  window.VP_RECOMMEND = {
    TREATMENTS: TREATMENTS,
    BOOK_URL: BOOK_URL,
    BOOK_PAGE: BOOK_PAGE,
    STORAGE_KEY: "vitapure-treatment-finder",
    recommend: recommend,
    summary: summary,
    summaryHtml: summaryHtml,
    tags: tags,
    nurtureTag: nurtureTag,
    NURTURE_TAGS: NURTURE_TAGS // read by the client review page (review.html)
  };
})();
