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
const body = [];
body.push(new Paragraph({ children: [new TextRun({ text: "Proposal: Automatic Sidewalk Mapping for Lebanon, Starting with Beirut", bold: true, size: 36 })], spacing: { after: 120 } }));
body.push(P("Steps, expected results and accuracy"));
body.push(P("Prepared by: [Your name]"));
body.push(P("For: [Supervisor name]"));
body.push(P("Date: 16 December 2026", { spacing: { after: 240 } }));

body.push(H1("1. Purpose"));
body.push(P("This proposal sets out the full process for mapping Lebanon's sidewalks automatically, starting with a pilot in Beirut and then extending to the rest of the country. The goal is to measure each sidewalk's width and to locate the objects on it, with each object's distance from the curb. I am asking for your approval of the steps and for support with a one-day test of the equipment."));

body.push(H1("2. Where we are now"));
body.push(bullet("An automatic pipeline already measures sidewalk width from free street photos (Mapillary)."));
body.push(bullet("On the Washington DC benchmark, photos taken on foot reach 0.47 m average error, with 73 % of locations within 0.5 m."));
body.push(bullet("Photos taken from cars reach only 1.34 m average error."));
body.push(bullet("The main cause is scale: the AI misjudges the camera height, so every width is off by the same factor."));
body.push(bullet("A 2026 study on the same city confirms this. Without a known camera height its error was 1.57 m. With it, the error fell to 0.25 m."));
body.push(bullet("A Beirut pilot has already produced about 2,300 width measurements, viewable in QGIS."));

body.push(H1("3. Proposed approach"));
body.push(bullet("Mount an iPhone Pro on a car roof, 2.5 m above the road, facing the sidewalk."));
body.push(bullet("Tape-measure the camera height. This removes the scale problem from the start."));
body.push(bullet("Use the phone's own motion tracking and LiDAR to place every frame in metres."));
body.push(bullet("Machine learning finds things: edges, objects, faces. Geometry measures them."));
body.push(bullet("Where parked cars hide the curb, fill it with the guided-curve method below."));
body.push(H2("Filling curbs hidden by parked cars: the guided-curve method"));
body.push(P("A curb follows the road, so the visible curb before and after a parked car shows where it runs behind it. Published methods that bridge single parked cars this way reach about 5–6 cm error (Liu et al. 2022; Zhao et al. 2021). We will:"));
body.push(...numbered([
  "Use the visible curb in gaps, driveways and corners as fixed points.",
  "Add lines visible above or beside the cars as guides: the wall line, lane paint, the outer sides of the parked cars and rows of trees or poles.",
  "Fit one smooth curve per block (Gaussian-process regression). It follows the curb's direction at both ends and gives each slice its own ± error, which grows with gap length.",
  "Learn how smoothly Beirut curbs bend from stretches where the curb is fully visible.",
  "Flag places where the curb may change behind a car (driveways, parking ramps, bus bays, corner extensions) and give them a wider error range.",
], newList()));
body.push(P("Expected error (estimate): 5–8 cm across one car, 8–15 cm across 6–20 m, about 7–10 cm as a block average."));
body.push(P("**Risk note:** this method is custom-built by us. Its parts come from published work, but no paper has tested this exact combination. Its accuracy is therefore an estimate until our own validation measures it (section 6, side test 6, and the 150 check points in Phase 8)."));
body.push(P("**Backup plan:** if validation shows the guided curve is not accurate enough, we add these extra steps:"));
body.push(...numbered([
  "Count parked cars on sample streets at different hours.",
  "Drive the same streets several times, at the hours with the fewest parked cars.",
  "Combine all passes, so each pass reveals curb the others missed.",
  "Use older Mapillary photos where the curb was visible on another date.",
  "Walk the blocks that stay hidden, measuring with the same phone.",
], newList()));
body.push(P("These cost more time, so they are used only if the guided curve fails."));

body.push(H1("4. Expected accuracy"));
body.push(P("These are estimates based on published studies and our own geometry. The validation phase will measure the real values."));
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
    "Get an iPhone Pro (12 Pro or newer).",
    "Install the Stray Scanner recording app.",
    "Build a roof pole that holds the phone 2.5 m up.",
    "Fit a vibration-damped clamp.",
    "Buy a laser distance meter.",
    "Install the pipeline on the laptop.",
    "Install EgoBlur for blurring faces and plates.",
    "Request access to LEB-CORS, the Army's correction network for centimetre GPS.",
  ]],
  ["Phase 2: Calibrate", [
    "Face the phone toward the sidewalk.",
    "Hold it in portrait, tilted 30° down.",
    "Tape-measure the camera height.",
    "Calibrate the camera with a checkerboard.",
    "Lock focus at 4–5 m.",
    "Set a fast shutter (1/1000 s).",
  ]],
  ["Phase 3: Test the rig (one day)", [
    "Drive a 200 m loop three times.",
    "Measure how far each loop misses closing.",
    "Laser-measure 10 widths on the loop.",
    "Compare them with the rig's widths.",
    "Start the campaign only if the rig passes.",
  ]],
  ["Phase 4: Capture", [
    "Drive in the lane nearest the sidewalk.",
    "Keep to 15–20 km/h.",
    "Capture each side of the street from its own side.",
    "Record in the morning or late afternoon.",
  ]],
  ["Phase 5: Process", [
    "**[ML]** Blur faces and number plates.",
    "Join GPS to each frame.",
    "Combine phone tracking and GPS into one track.",
    "**[ML]** Label road, curb, sidewalk, wall and cars in each frame.",
    "**[ML]** Sharpen the sidewalk edges.",
    "Fit the road surface from LiDAR.",
    "Check scale three ways: tape height, phone tracking and LiDAR.",
    "**[ML]** Estimate depth beyond 5 m with MoGe-2.",
    "Correct that depth with LiDAR and the camera height.",
    "Combine several frames to measure distant points.",
    "Merge all frames of a block into one map.",
    "Mark hidden areas as \"unknown\".",
  ]],
  ["Phase 6: Measure width", [
    "Find the curb from its height step.",
    "Fit one smooth curb line per block, guided by the wall, lane paint and parked-car lines.",
    "Fill the hidden curb from that line.",
    "Give each filled slice its own ± error.",
    "Find the wall above the parked cars.",
    "Cut the wall with the sidewalk surface to get the back edge.",
    "Measure the width every 1–2 m.",
    "Label each slice: measured or filled.",
    "**[ML]** Give each slice a confidence rating.",
    "Flag possible curb changes behind cars.",
  ]],
  ["Phase 7: Objects", [
    "**[ML]** Pre-label 300–800 Beirut frames with SAM 3.",
    "Have a person check and fix the labels.",
    "**[ML]** Fine-tune an object detector on them.",
    "**[ML]** Detect poles, trees, bins, generators, vendor carts and parked motorbikes.",
    "Place each object with LiDAR or several frames.",
    "Merge the same object seen in many frames.",
    "Measure each object's distance from the curb.",
    "Measure each object's width.",
    "Tag objects as permanent or temporary.",
    "Compute the clear walking width every 1 m.",
    "Flag widths below 0.9, 1.2 and 1.8 m.",
  ]],
  ["Phase 8: Validate", [
    "Pick about 150 stations at random.",
    "Laser-measure their width and clear width.",
    "Laser-measure about 100 object positions.",
    "Count every object on 20 block faces.",
    "Compare everything with the pipeline's output.",
    "Report the average error and the share within 10 cm.",
  ]],
  ["Phase 9: Improve", [
    "**[ML]** Turn each confidence rating into a ±cm range.",
    "Send the riskiest 5–10 % of stations for human review.",
    "Feed every correction back as training data.",
    "**[ML]** Let the model pick the next frames to label.",
    "**[ML]** Retrain the segmentation model on Beirut frames.",
    "Tune the guided curve from the validation results.",
    "Re-run and re-check.",
  ]],
  ["Phase 10: Publish and scale", [
    "Export sidewalks in the OpenSidewalks format.",
    "Publish objects as points with their curb distance.",
    "Release the data under an open licence (ODbL).",
    "Credit Mapillary where its photos were used.",
    "Re-check 30 stations in each new district.",
    "Track human hours per km.",
    "Scale up to 30–60 km of capture per day.",
  ]],
];
const stepsList = newList();
for (const [title, items] of phases) {
  body.push(H2(title));
  body.push(...numbered(items, stepsList));
}

body.push(H1("6. Side tests"));
body.push(...numbered([
  "Test tracking with LiDAR off, because of a reported iOS drift bug.",
  "Test how far LiDAR reaches in full sun.",
  "Run a 2-hour heat test.",
  "Check 50 frames for blur.",
  "Re-measure 10 % of validation stations blind.",
  "Hide stretches of visible curb, re-fill them with the guided curve, and measure the error against gap length.",
  "Compare depth models on DC: MoGe-2, VGGT and UniDepthV2.",
], newList()));

body.push(H1("7. Precautions"));
body.push(H2("Equipment"));
body.push(...numbered([
  "Use one fixed iOS version.",
  "Turn off automatic iOS updates.",
  "Keep the phone shaded.",
  "Leave air flowing behind it.",
  "Carry a power bank.",
], newList()));
body.push(H2("Safety"));
body.push(...numbered([
  "Check the route for low cables and balconies.",
  "Tether the pole to the car.",
  "Check the tether before every drive.",
  "The driver never touches the phone.",
  "Use hazard lights when driving slowly.",
  "Stop at once if the pole moves.",
  "Wear high-visibility vests on the sidewalk.",
], newList()));
body.push(H2("Data and privacy"));
body.push(...numbered([
  "Name every recording clearly.",
  "Back up twice a day.",
  "Blur before anything leaves the laptop.",
  "Keep raw video encrypted.",
  "Delete raw video after processing.",
  "Declare data processing under Lebanese Law 81/2018, unless an exemption applies.",
  "Talk to the local OpenStreetMap community before any data import.",
], newList()));

body.push(H1("8. Where machine learning is used"));
body.push(H2("Used to find things"));
body.push(bullet("Blurring faces and number plates (EgoBlur)."));
body.push(bullet("Depth beyond LiDAR range (MoGe-2), corrected by LiDAR and camera height."));
body.push(bullet("Labelling road, curb, sidewalk, wall and cars (Mask2Former, retrained on Beirut)."));
body.push(bullet("Sharpening edges (SegFix or SAM)."));
body.push(bullet("Pre-labelling frames so people only correct them (SAM 3)."));
body.push(bullet("Detecting street objects (a fine-tuned detector)."));
body.push(bullet("Rating confidence and turning it into error ranges."));
body.push(bullet("Choosing the next frames worth labelling."));
body.push(H2("Deliberately not used"));
body.push(bullet("Scale. It comes from the tape-measured height, phone tracking and LiDAR."));
body.push(bullet("Hidden curbs. They are filled with the guided curve, not by AI image fill-in. No AI fill-in method has been shown to place a hidden curb accurately."));
body.push(bullet("The width itself. It is computed from the two edges."));

body.push(H1("9. What we will have at the end"));
body.push(H2("Sidewalk map"));
body.push(bullet("Every sidewalk as a line, both sides of each street."));
body.push(bullet("A width every 1–2 m, labelled measured or filled, each with its own ± error range."));
body.push(bullet("Curb height along each sidewalk."));
body.push(bullet("Blocks we could not measure clearly marked, not guessed."));
body.push(H2("Objects map"));
body.push(bullet("Every pole, tree, bin, generator, vendor cart, parked motorbike and parked car on the sidewalk, as a point."));
body.push(bullet("For each object: type, distance from the curb, width, and whether it is permanent or temporary."));
body.push(H2("Walkability results"));
body.push(bullet("Clear walking width every 1 m, for permanent objects only and for everything seen."));
body.push(bullet("The narrowest point on each block."));
body.push(bullet("Flags where clear width falls below 0.9, 1.2 and 1.8 m."));
body.push(bullet("How much of each street is blocked by parked cars or vendors."));
body.push(H2("Proof of accuracy"));
body.push(bullet("About 150 laser-measured check points."));
body.push(bullet("Measured average error, object precision and recall."));
body.push(bullet("A validation report with all numbers and methods."));
body.push(H2("New findings"));
body.push(bullet("How much a car-roof iPhone's tracking drifts."));
body.push(bullet("How accurate the guided curve is across hidden gaps of different lengths."));
body.push(H2("A repeatable pipeline"));
body.push(bullet("Code on GitHub that turns a drive into these maps."));
body.push(bullet("A segmentation model and an object detector trained on Beirut."));
body.push(bullet("A capture manual, test plan and checklists."));
body.push(bullet("The cost in human hours per km, for budgeting scale-up."));
body.push(H2("Open data"));
body.push(bullet("Export in the OpenSidewalks format, ready for apps and OpenStreetMap."));
body.push(bullet("Faces and number plates blurred."));
body.push(bullet("Released under an open licence for the municipality and researchers."));
body.push(H2("What it lets us do"));
body.push(bullet("Show exactly where sidewalks are too narrow or blocked, with numbers."));
body.push(bullet("Rank streets for repair or enforcement."));
body.push(bullet("Compare neighbourhoods fairly."));
body.push(bullet("Extend the method to other Lebanese cities."));

body.push(H1("10. Limits"));
body.push(bullet("Long hidden gaps and places where the curb may change behind a car carry wider error ranges."));
body.push(bullet("Pavement condition (cracks, broken tiles) is not covered unless added later."));
body.push(bullet("Map positions stay at about 1–3 m unless we get LEB-CORS access or a $220 GPS receiver. Widths are not affected."));

body.push(H1("11. Open risks"));
body.push(table(["Risk", "How we test it", "Fallback"], [
  ["Phone tracking may fail on a roof mount", "Drive a 200 m loop three times and measure the closing error", "Stiffer mount, or capture on foot"],
  ["A reported iOS bug may cause drift", "Repeat the loop with LiDAR off", "Use an older iOS version"],
  ["Phone overheating", "Two-hour run in the morning", "Capture before 11:00 or after 16:00"],
  ["LEB-CORS access unknown", "Send a formal request now", "Own base receiver, or skip; widths do not need it"],
  ["Guided-curve method is custom-built and not fully backed by a paper", "Hide visible curb, re-fill it and measure the error; check against the 150 field points", "Backup plan: repeat passes at low-parking hours, older Mapillary photos, and walking the hidden blocks"],
], [3000, 3326, 2700]));
body.push(gap());

body.push(H1("12. Reducing the iPhone risks"));
body.push(P("Most of the open risks come from the iPhone: tracking on a roof, an iOS drift bug, overheating, short LiDAR range in sun, limited exposure control and poor GPS. A phone cannot be made risk-free, but most of these risks can be removed by changing what does the measuring. There are three options, from cheapest to most robust. Prices are approximate and will be checked before buying."));
body.push(H2("Option A: Keep the iPhone and harden it (about $50–100)"));
body.push(bullet("Pin one iOS version and never update it during a campaign."));
body.push(bullet("Add a white sunshade and a small fan, and swap batteries instead of charging."));
body.push(bullet("Capture before 11:00 and after 16:00."));
body.push(bullet("Add a $220 RTK GPS receiver to fix positioning."));
body.push(bullet("Removes: GPS, and most of the heat risk."));
body.push(bullet("Leaves: tracking on the roof, the iOS bug, LiDAR range and exposure control."));
body.push(H2("Option B: Use a stereo depth camera instead (about $500)"));
body.push(bullet("A stereo camera such as the ZED 2i measures depth with two lenses, out to about 15–20 m, outdoors and in sun."));
body.push(bullet("It is weatherproof and runs on our laptop's NVIDIA GPU."));
body.push(bullet("Removes: LiDAR range, heat, the iOS bug and exposure control."));
body.push(bullet("Leaves: tracking. In the one published car test, the ZED 2 drifted where the iPhone did not."));
body.push(H2("Option C: Use a small car LiDAR plus a camera (about $750 plus a camera)"));
body.push(bullet("A scanner such as the Livox Mid-360 measures in 3D out to about 40 m, in full sun, to about ±2 cm."));
body.push(bullet("Free open-source software (FAST-LIO2) tracks the car from the laser and a built-in motion sensor. It is proven on vehicles."));
body.push(bullet("Curb steps and walls are measured directly in 3D, so there is no depth guessing and no scale problem."));
body.push(bullet("An action camera, or the iPhone used only as a camera, supplies images for labelling and object detection."));
body.push(bullet("Removes: tracking on the roof, the iOS bug, depth range, scale and most heat risk."));
body.push(bullet("Adds: 12 V power from the car, a laptop in the car, a one-time LiDAR-to-camera calibration, some Linux setup, and a tilted mount."));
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
body.push(H2("What none of them fix"));
body.push(bullet("Parked cars still hide the curb from any sensor on the car. The guided curve fills these sections in every option."));
body.push(bullet("LEB-CORS access is still unknown. Widths do not need it."));
body.push(H2("Effect on accuracy (estimates)"));
body.push(bullet("Option A: about 5–10 cm on measured stretches and 7–10 cm per block, if the rig test passes."));
body.push(bullet("Option C: about 3–6 cm on measured stretches and 6–9 cm per block. Filled sections behind parked cars become almost the only limit."));
body.push(H2("Recommendation"));
body.push(...numbered([
  "Run the one-day rig test with the iPhone first. It costs almost nothing.",
  "If tracking, heat and range pass, stay with Option A.",
  "If tracking or range fails, move to Option C, keeping the iPhone as the camera.",
  "Skip Option B, because it does not fix tracking, the biggest unknown.",
], newList()));

body.push(H1("13. Two terms explained"));
body.push(H2("LEB-CORS"));
body.push(P("Lebanon's national network of GPS reference stations, run by the Lebanese Army's Directorate of Geographic Affairs (13 stations). It sends corrections that improve GPS from about 5–10 m to about 3 cm. It only affects where sidewalks sit on the map, not widths or object distances. Access terms are unknown, so we will request access formally. Without it, we can use our own base receiver or skip it."));
body.push(H2("Law 81/2018"));
body.push(P("Lebanon's Law on Electronic Transactions and Personal Data. It treats any information that can identify a person as personal data. Processing it normally requires a declaration to the Ministry of Economy and Trade, unless an exemption applies. Our videos show faces and number plates, so we blur them, keep raw video encrypted and delete it after processing. The university should confirm whether we must declare or whether an exemption applies."));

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
body.push(P("Nothing in the method is specific to Beirut. Law 81/2018 applies nationwide, LEB-CORS has stations across the country, and the rig works on any street that can be driven. Beirut is the pilot, not the limit."));
body.push(H2("Order of work"));
body.push(...numbered([
  "Finish and validate the Beirut pilot.",
  "Extend to the other large cities, such as Tripoli, Saida, Jounieh, Zahle and Tyre.",
  "Extend to towns.",
  "Extend to villages last, where many roads have no sidewalk.",
], newList()));
body.push(H2("Steps for each new area"));
body.push(...numbered([
  "Check where sidewalks exist, using OpenStreetMap streets and Mapillary photos.",
  "Record roads with no sidewalk as \"no sidewalk\", instead of forcing a width.",
  "Drive the area with the same rig and settings.",
  "Laser-measure 30 check stations in each new district.",
  "If the error rises, label 50–100 local frames and retrain the models.",
  "Add local object types to the detector when needed.",
  "Use LEB-CORS where it has coverage, or our own base receiver elsewhere.",
  "Publish each area as soon as it passes its check.",
], newList()));
body.push(H2("What changes outside Beirut"));
body.push(bullet("Villages and mountain roads often have no sidewalk or curb."));
body.push(bullet("Steep streets need the ground surface fitted locally, which the method already does every 5–10 m."));
body.push(bullet("Paving, curb stones and street objects differ, so each district gets its own check."));
body.push(bullet("Mapillary photos are sparse outside large cities, so the iPhone capture matters more."));
body.push(bullet("Heat, for example in the Bekaa, makes morning and late-afternoon capture more important."));
body.push(bullet("Mobile internet is needed for live LEB-CORS corrections; without it, positions are corrected afterwards."));
body.push(H2("Scale and partners"));
body.push(bullet("One car team captures about 30–60 km of street side per day."));
body.push(bullet("Each street needs two passes, one per side."));
body.push(bullet("The target is under 0.5 human hours per km, measured during the pilot."));
body.push(bullet("Several teams can work in parallel, using the same capture manual and checklists."));
body.push(bullet("Useful partners: municipalities, universities in other cities, the Directorate of Geographic Affairs for LEB-CORS, and the OpenStreetMap Lebanon community."));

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
