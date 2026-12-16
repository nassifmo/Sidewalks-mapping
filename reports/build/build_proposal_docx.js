// Builds the supervisor proposal as a plain black-and-white Word document.
const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, BorderStyle, LevelFormat, AlignmentType, Footer, PageNumber,
} = require("docx");

const FONT = "Arial";
const BLACK = "000000";
const out = process.argv[2] || "proposal.docx";

// ---------- helpers
const runs = (text) => {
  // "**bold**" segments become bold runs
  return text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((s) =>
    s.startsWith("**") ? new TextRun({ text: s.slice(2, -2), bold: true }) : new TextRun(s));
};
const P = (text, opts = {}) => new Paragraph({ children: runs(text), spacing: { after: 120 }, ...opts });
const H1 = (text) => new Paragraph({ text, heading: HeadingLevel.HEADING_1 });
const H2 = (text) => new Paragraph({ text, heading: HeadingLevel.HEADING_2 });
const bullet = (text) => new Paragraph({ children: runs(text), numbering: { reference: "bullets", level: 0 }, spacing: { after: 60 } });
// Numbered lists use fixed numbers (not Word auto-numbering), so counts never restart when the file is
// opened in Word, Google Docs or LibreOffice. A list object keeps its count across several calls.
const numbered = (items, list) => items.map((t) => new Paragraph({
  children: [new TextRun(`${++list.n}.\t`), ...runs(t)],
  tabStops: [{ type: "left", position: 720 }],
  indent: { left: 720, hanging: 360 }, spacing: { after: 60 } }));
const newList = () => ({ n: 0 });

const border = { style: BorderStyle.SINGLE, size: 4, color: BLACK };
const borders = { top: border, bottom: border, left: border, right: border };
const TABLE_W = 9026; // A4 text width with 1-inch margins (DXA)
const table = (header, rows, widths) => {
  const cell = (text, w, bold) => new TableCell({
    borders, width: { size: w, type: WidthType.DXA },
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ children: [new TextRun({ text, bold })] })],
  });
  return new Table({
    width: { size: TABLE_W, type: WidthType.DXA }, columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: header.map((h, i) => cell(h, widths[i], true)) }),
      ...rows.map((r) => new TableRow({ children: r.map((c, i) => cell(c, widths[i], false)) })),
    ],
  });
};
const gap = () => new Paragraph({ children: [], spacing: { after: 120 } });

// ---------- content
// ---------- content
const body = [];
body.push(new Paragraph({ children: [new TextRun({ text: "Proposal: Automatic Sidewalk Mapping for Lebanon, Starting with Beirut", bold: true, size: 36 })], spacing: { after: 120 } }));
body.push(P("Steps, expected results and accuracy"));
body.push(P("Prepared by [Your name] for [Supervisor name], 16 December 2026", { spacing: { after: 240 } }));

body.push(H1("1. Purpose"));
body.push(P("This proposal sets out how to map Lebanon's sidewalks automatically, starting with a Beirut pilot. For each sidewalk we measure the width and locate the objects on it, with their distance from the curb. I am asking you to approve the steps and to support a one-day equipment test."));

body.push(H1("2. Where we are now"));
body.push(bullet("An automatic pipeline already measures sidewalk width from free Mapillary street photos."));
body.push(bullet("On the Washington DC benchmark, photos taken on foot reach 0.47 m average error (73 % within 0.5 m). Photos taken from cars reach only 1.34 m."));
body.push(bullet("The main cause is scale: the AI misjudges the camera height, so every width is off by the same factor. A 2026 study in the same city cut its error from 1.57 m to 0.25 m by using a known camera height."));
body.push(bullet("A Beirut pilot has already produced about 2,300 width measurements, viewable in QGIS."));

body.push(H1("3. Proposed approach"));
body.push(bullet("Mount an iPhone Pro on a car roof, 2.5 m above the road, facing the sidewalk."));
body.push(bullet("Tape-measure the camera height. This removes the scale problem."));
body.push(bullet("Use the phone's motion tracking and LiDAR to place every frame in metres."));
body.push(bullet("Machine learning finds things (edges, objects, faces). Geometry measures them."));
body.push(bullet("Fill curbs hidden by parked cars with the guided curve below."));
body.push(H2("Curbs hidden by parked cars: the guided curve"));
body.push(P("A curb follows the road, so the visible curb on either side of a parked car shows where it runs behind it. Published methods that bridge single cars this way reach about 5–6 cm error (Liu et al. 2022; Zhao et al. 2021). We will:"));
body.push(...numbered([
  "Use the visible curb in gaps, driveways and corners as fixed points.",
  "Use lines above or beside the cars as guides: the wall line, lane paint, the outer sides of parked cars, and rows of trees or poles.",
  "Fit one smooth curve per block (Gaussian-process regression). It gives each slice its own ± error, which grows with gap length.",
  "Learn how smoothly Beirut curbs bend from fully visible stretches.",
  "Flag places where the curb may change behind a car (driveways, parking ramps, bus bays, corner extensions) and widen their error.",
], newList()));
body.push(P("Expected error (estimate): 5–8 cm across one car, 8–15 cm across 6–20 m, 7–10 cm as a block average."));
body.push(P("**Risk note:** the method is custom-built. Its parts are published, but no paper has tested this combination, so its accuracy stays an estimate until side test 6 (section 6) and the Phase 8 check points measure it."));
body.push(P("**Backup plan,** used only if validation shows the guided curve is not accurate enough, because it costs more time:"));
body.push(...numbered([
  "Count parked cars on sample streets at different hours.",
  "Drive the same streets several times at the emptiest hours, and combine the passes.",
  "Use older Mapillary photos where the curb was visible on another date.",
  "Walk the blocks that stay hidden, measuring with the same phone.",
], newList()));

body.push(H1("4. Expected accuracy"));
body.push(P("Estimates from published studies and our own geometry. Validation (Phase 8) will measure the real values."));
body.push(table(["Measure", "Today", "Expected"], [
  ["Width, where both edges are seen", "0.47 m (on foot), 1.34 m (car)", "5–10 cm"],
  ["Width, block average with parked cars", "Not measured", "7–10 cm"],
  ["Clear walking width", "Not computed", "10–15 cm"],
  ["Object detection (poles and others)", "25 % precision, 10 % recall", "70–85 %"],
  ["Object distance from curb", "Mostly unknown", "3–8 cm within 5 m, 5–15 cm beyond"],
  ["Map position", "5–10 m", "1–3 m (5–20 cm with RTK GPS)"],
], [3400, 2813, 2813]));
body.push(gap());

body.push(H1("5. The steps"));
body.push(P("Steps that use machine learning are marked **[ML]**."));
const phases = [
  ["Phase 1: Setup", [
    "Get an iPhone Pro (12 Pro or newer) with the Stray Scanner recording app.",
    "Build a 2.5 m roof pole with a vibration-damped clamp.",
    "Buy a laser distance meter.",
    "Install the pipeline and EgoBlur (face and plate blurring) on the laptop.",
    "Request access to LEB-CORS for centimetre GPS (section 13).",
  ]],
  ["Phase 2: Calibrate", [
    "Point the phone at the sidewalk, in portrait, tilted 30° down.",
    "Tape-measure the camera height.",
    "Calibrate the camera with a checkerboard.",
    "Lock focus at 4–5 m and set a 1/1000 s shutter.",
  ]],
  ["Phase 3: Test the rig (one day)", [
    "Drive a 200 m loop three times and measure how far each loop misses closing.",
    "Laser-measure 10 widths on the loop and compare them with the rig's.",
    "Start the campaign only if the rig passes.",
  ]],
  ["Phase 4: Capture", [
    "Drive in the lane nearest the sidewalk at 15–20 km/h.",
    "Capture each side of the street from its own side.",
    "Record in the morning or late afternoon.",
  ]],
  ["Phase 5: Process", [
    "**[ML]** Blur faces and number plates.",
    "Join GPS to each frame and combine it with phone tracking into one track.",
    "**[ML]** Label road, curb, sidewalk, wall and cars in each frame, and sharpen the sidewalk edges.",
    "Fit the road surface from LiDAR.",
    "Check scale three ways: tape height, phone tracking and LiDAR.",
    "**[ML]** Estimate depth beyond 5 m with MoGe-2, corrected with LiDAR and the camera height.",
    "Combine several frames to measure distant points.",
    "Merge all frames of a block into one map, marking hidden areas as \"unknown\".",
  ]],
  ["Phase 6: Measure width", [
    "Find the curb from its height step.",
    "Fill the hidden curb with the guided curve, giving each filled slice its own ± error.",
    "Flag possible curb changes behind cars.",
    "Find the wall above the parked cars and cut it with the sidewalk surface to get the back edge.",
    "Measure the width every 1–2 m, labelled measured or filled.",
    "**[ML]** Give each slice a confidence rating.",
  ]],
  ["Phase 7: Objects", [
    "**[ML]** Pre-label 300–800 Beirut frames with SAM 3, then have a person check and fix them.",
    "**[ML]** Fine-tune an object detector on them.",
    "**[ML]** Detect poles, trees, bins, generators, vendor carts and parked motorbikes.",
    "Place each object with LiDAR or several frames, merging repeat sightings.",
    "Measure each object's width and distance from the curb, and tag it permanent or temporary.",
    "Compute the clear walking width every 1 m and flag widths below 0.9, 1.2 and 1.8 m.",
  ]],
  ["Phase 8: Validate", [
    "Laser-measure width and clear width at about 150 random stations.",
    "Laser-measure about 100 object positions.",
    "Count every object on 20 block faces.",
    "Compare with the pipeline and report the average error and the share within 10 cm.",
  ]],
  ["Phase 9: Improve", [
    "**[ML]** Turn each confidence rating into a ±cm range.",
    "Send the riskiest 5–10 % of stations for human review, and feed corrections back as training data.",
    "**[ML]** Let the model pick the next frames to label.",
    "**[ML]** Retrain the segmentation model on Beirut frames.",
    "Tune the guided curve from the validation results.",
    "Re-run and re-check.",
  ]],
  ["Phase 10: Publish", [
    "Export sidewalks in the OpenSidewalks format, and objects as points with their curb distance.",
    "Release the data under an open licence (ODbL), crediting Mapillary where its photos were used.",
    "Track human hours per km, then extend to new areas (section 15).",
  ]],
];
const stepsList = newList();
for (const [title, items] of phases) {
  body.push(H2(title));
  body.push(...numbered(items, stepsList));
}

body.push(H1("6. Side tests"));
body.push(...numbered([
  "Tracking with LiDAR off, because of a reported iOS drift bug.",
  "LiDAR range in full sun.",
  "A 2-hour heat test.",
  "A blur check on 50 frames.",
  "A blind re-measure of 10 % of validation stations.",
  "Hide stretches of visible curb, re-fill them with the guided curve, and measure the error against gap length.",
  "A comparison of depth models on DC: MoGe-2, VGGT and UniDepthV2.",
], newList()));

body.push(H1("7. Precautions"));
body.push(bullet("**Equipment:** one fixed iOS version with automatic updates off; the phone shaded, with air flowing behind it; a power bank."));
body.push(bullet("**Safety:** check the route for low cables and balconies; tether the pole and check the tether before every drive; the driver never touches the phone; hazard lights when driving slowly; stop at once if the pole moves; high-visibility vests on the sidewalk."));
body.push(bullet("**Data and privacy:** name every recording clearly; back up twice a day; blur before anything leaves the laptop; keep raw video encrypted and delete it after processing; declare data processing under Law 81/2018 unless an exemption applies; talk to the local OpenStreetMap community before any data import."));

body.push(H1("8. Where machine learning is used"));
body.push(P("**Used to find things:** blurring faces and plates (EgoBlur), depth beyond LiDAR range (MoGe-2), labelling road, curb, sidewalk, wall and cars (Mask2Former, retrained on Beirut), sharpening edges (SegFix or SAM), pre-labelling frames so people only correct them (SAM 3), detecting objects, rating confidence, and choosing the next frames to label."));
body.push(P("**Deliberately not used to measure:**"));
body.push(bullet("Scale. It comes from the tape-measured height, phone tracking and LiDAR."));
body.push(bullet("Hidden curbs. The guided curve fills them, because no AI image fill-in method has been shown to place a hidden curb accurately."));
body.push(bullet("The width itself. It is computed from the two edges."));

body.push(H1("9. What we will have at the end"));
body.push(bullet("**Sidewalk map:** every sidewalk on both sides of each street, with a width every 1–2 m (labelled measured or filled, each with its own ± error), curb height, and blocks we could not measure marked, not guessed."));
body.push(bullet("**Objects map:** every pole, tree, bin, generator, vendor cart, parked motorbike and parked car on the sidewalk, with its type, distance from the curb, width, and whether it is permanent or temporary."));
body.push(bullet("**Walkability:** clear walking width every 1 m (for permanent objects only, and for everything seen), the narrowest point on each block, flags below 0.9, 1.2 and 1.8 m, and how much of each street is blocked by parked cars or vendors."));
body.push(bullet("**Proof of accuracy:** about 150 laser-measured check points, the measured average error and object precision and recall, in a validation report."));
body.push(bullet("**New findings:** how much a car-roof iPhone's tracking drifts, and how accurate the guided curve is across gaps of different lengths."));
body.push(bullet("**Repeatable pipeline:** code on GitHub that turns a drive into these maps, Beirut-trained segmentation and detection models, a capture manual, test plan and checklists, and the cost in human hours per km."));
body.push(bullet("**Open data:** OpenSidewalks export ready for apps and OpenStreetMap, with faces and plates blurred, under an open licence for the municipality and researchers."));
body.push(bullet("**Uses:** show where sidewalks are too narrow or blocked, rank streets for repair or enforcement, and compare neighbourhoods fairly."));

body.push(H1("10. Limits"));
body.push(bullet("Long hidden gaps and possible curb changes behind cars carry wider error ranges."));
body.push(bullet("Pavement condition (cracks, broken tiles) is not covered unless added later."));
body.push(bullet("Map positions stay at about 1–3 m without LEB-CORS or a $220 GPS receiver. Widths are not affected."));

body.push(H1("11. Open risks"));
body.push(table(["Risk", "How we test it", "Fallback"], [
  ["Phone tracking may fail on a roof mount", "Drive a 200 m loop three times; measure the closing error", "Stiffer mount, or capture on foot"],
  ["A reported iOS bug may cause drift", "Repeat the loop with LiDAR off", "Use an older iOS version"],
  ["Phone overheating", "Two-hour run in the morning", "Capture before 11:00 or after 16:00"],
  ["LEB-CORS access unknown", "Send a formal request now", "Own base receiver, or skip; widths do not need it"],
  ["Guided curve is custom-built, not fully backed by a paper", "Side test 6 and the 150 field check points", "Backup plan in section 3"],
], [3000, 3326, 2700]));
body.push(gap());

body.push(H1("12. Reducing the iPhone risks"));
body.push(P("Most open risks come from the iPhone: roof tracking, the iOS drift bug, heat, short LiDAR range in sun, limited exposure control and poor GPS. Three options reduce them, cheapest first. Prices are approximate and will be checked before buying."));
body.push(H2("Option A: Harden the iPhone (about $50–100, or $270 with a GPS receiver)"));
body.push(bullet("Pin one iOS version for the whole campaign."));
body.push(bullet("Add a white sunshade and a small fan, swap batteries instead of charging, and capture before 11:00 or after 16:00."));
body.push(bullet("Add a $220 RTK GPS receiver to fix positioning."));
body.push(H2("Option B: Stereo depth camera (about $500)"));
body.push(bullet("A camera such as the ZED 2i measures depth with two lenses to about 15–20 m, in sun. It is weatherproof and runs on our laptop's NVIDIA GPU."));
body.push(bullet("It does not fix tracking: in the one published car test, the ZED 2 drifted where the iPhone did not."));
body.push(H2("Option C: Car LiDAR plus a camera (about $750 plus a camera)"));
body.push(bullet("A scanner such as the Livox Mid-360 measures in 3D to about 40 m in full sun, to about ±2 cm."));
body.push(bullet("Free software proven on vehicles (FAST-LIO2) tracks the car from the laser and a built-in motion sensor."));
body.push(bullet("Curb steps and walls are measured directly in 3D: no depth guessing and no scale problem."));
body.push(bullet("An action camera, or the iPhone used only as a camera, supplies images for labelling and detection."));
body.push(bullet("Adds: 12 V power from the car, a laptop in the car, a one-time LiDAR-to-camera calibration, some Linux setup and a tilted mount."));
body.push(H2("Comparison"));
body.push(table(["Risk", "A: Hardened iPhone", "B: Stereo camera", "C: LiDAR + camera"], [
  ["Tracking on the roof", "Still a risk", "Still a risk", "Removed"],
  ["iOS drift bug", "Still a risk", "Removed", "Removed"],
  ["Heat", "Reduced", "Removed", "Mostly removed"],
  ["Depth range in sun", "Still a risk", "Removed", "Removed"],
  ["Blur and exposure", "Still a risk", "Removed", "Removed"],
  ["GPS position", "Removed (with receiver)", "Needs receiver", "Needs receiver"],
  ["Approximate cost", "$270", "$500 + receiver", "$750 + camera + receiver"],
  ["Setup effort", "Low", "Medium", "Highest"],
], [2600, 2142, 2142, 2142]));
body.push(gap());
body.push(P("**None of the options** stops parked cars hiding the curb (the guided curve fills it in every option) or settles LEB-CORS access (widths do not need it)."));
body.push(P("**Effect on accuracy (estimates):** Option A gives about 5–10 cm on measured stretches and 7–10 cm per block, if the rig test passes. Option C gives about 3–6 cm and 6–9 cm, leaving the filled sections behind parked cars as almost the only limit."));
body.push(H2("Recommendation"));
body.push(...numbered([
  "Run the one-day rig test with the iPhone first. It costs almost nothing.",
  "If tracking, heat and range pass, stay with Option A.",
  "If tracking or range fails, move to Option C, keeping the iPhone as the camera.",
  "Skip Option B: it does not fix tracking, the biggest unknown.",
], newList()));

body.push(H1("13. Two terms explained"));
body.push(P("**LEB-CORS:** Lebanon's network of 13 GPS reference stations, run by the Lebanese Army's Directorate of Geographic Affairs. Its corrections improve GPS from about 5–10 m to about 3 cm. It affects only where sidewalks sit on the map, not widths or object distances. Access terms are unknown, so we will request access formally."));
body.push(P("**Law 81/2018:** Lebanon's Law on Electronic Transactions and Personal Data. Anything that can identify a person is personal data, and processing it normally requires a declaration to the Ministry of Economy and Trade unless an exemption applies. Our videos show faces and number plates, hence the privacy precautions in section 7. The university should confirm whether we must declare."));

body.push(H1("14. What I am asking for"));
body.push(...numbered([
  "Approval of the steps in this proposal.",
  "Approval to run the one-day rig test.",
  "A small equipment budget: roof pole and clamp, laser distance meter, and optionally a $220 GPS receiver.",
  "Approval in principle for Option C (about $750 plus a camera), used only if the iPhone fails the rig test.",
  "Help with a university letter for the LEB-CORS access request.",
  "Advice on the Law 81/2018 declaration, or whether a university exemption applies.",
  "Time for about 150 field check measurements during validation.",
], newList()));

body.push(H1("15. Extending to all of Lebanon"));
body.push(P("Nothing in the method is specific to Beirut: Law 81/2018 applies nationwide, LEB-CORS has stations across the country, and the rig works on any drivable street."));
body.push(P("**Order of work:** the Beirut pilot, then the other large cities (Tripoli, Saida, Jounieh, Zahle, Tyre), then towns, then villages, where many roads have no sidewalk."));
body.push(H2("Steps for each new area"));
body.push(...numbered([
  "Check where sidewalks exist (OpenStreetMap streets, Mapillary photos), and record roads without one as \"no sidewalk\" instead of forcing a width.",
  "Drive the area with the same rig and settings.",
  "Laser-measure 30 check stations per district. If the error rises, label 50–100 local frames and retrain.",
  "Add local object types to the detector when needed.",
  "Use LEB-CORS where it has coverage, or our own base receiver elsewhere.",
  "Publish each area as soon as it passes its check.",
], newList()));
body.push(H2("What changes outside Beirut"));
body.push(bullet("Villages and mountain roads often have no sidewalk or curb."));
body.push(bullet("Steep streets are handled: the ground surface is already fitted every 5–10 m."));
body.push(bullet("Paving, curb stones and objects differ, hence the check in each district."));
body.push(bullet("Mapillary photos are sparse outside large cities, so our own capture matters more."));
body.push(bullet("Heat, for example in the Bekaa, makes morning and late-afternoon capture more important."));
body.push(bullet("Without mobile internet for live LEB-CORS corrections, positions are corrected afterwards."));
body.push(H2("Scale and partners"));
body.push(bullet("One car team captures about 30–60 km of street side per day, with two passes per street, one per side."));
body.push(bullet("The target is under 0.5 human hours per km, measured in the pilot. Several teams can work in parallel from the same manual and checklists."));
body.push(bullet("Partners: municipalities, universities in other cities, the Directorate of Geographic Affairs (LEB-CORS) and the OpenStreetMap Lebanon community."));

// ---------- document
const doc = new Document({
  creator: "[Your name]",
  title: "Proposal: Automatic Sidewalk Mapping for Lebanon, Starting with Beirut",
  styles: {
    default: { document: { run: { font: FONT, size: 22, color: BLACK } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 28, bold: true, color: BLACK },
        paragraph: { spacing: { before: 300, after: 120 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: BLACK },
        paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "numbers", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ],
  },
  sections: [{
    properties: { page: { margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT] })] })] }) },
    children: body,
  }],
});
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(out, buf); console.log("wrote", out); });
