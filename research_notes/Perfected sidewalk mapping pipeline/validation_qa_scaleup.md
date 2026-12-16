# Validation, QA and scale-up of an automatic sidewalk mapping pipeline

Scope: how to prove and maintain ~10 cm sidewalk-width accuracy (iPhone roof video + Mapillary) in Beirut, then scale city/nation-wide on a low budget. Research date: 2026-12-16. Items marked "Inference" are my reasoning from the cited facts, not sourced claims.

## 1. Ground truth: instruments, accuracy, and how many validation points

### Takeaway
A laser distance meter (±1-2 mm) or steel tape is far more accurate than needed for a 10 cm target and is the cheapest, fastest ground truth for width. RTK GNSS (2-9 cm) is only needed to check positional accuracy, not width. Plan on at least 30 checkpoints per reported class (ASPRS minimum), and closer to 100-150 stratified points for a tight MAE confidence interval per confidence class and street type.

### Cited Findings
- Leica DISTO D5/X6 datasheets (2024): accuracy ±1.0 mm in good conditions and ±2.0 mm in bad conditions (bright sun at 30 klux, full temperature range), tested to ISO 16331-1 — [Leica D5 datasheet](https://shop.leica-geosystems.com/sites/default/files/2024-04/Leica%20DISTO%20D5%20data-sheet_2404_V1.11_EN_update.pdf); [Leica ISO norm blog](https://data.leica-geosystems.com/blog/iso-norm-range-and-accuracy)
- Some Leica models are sold with ±1.5 mm accuracy over a 0.05-120 m range — [RS Online listing](https://uk.rs-online.com/web/p/laser-measures/0768458)
- Class I or II steel tapes (Roman-numeral stamp) are good enough as a traceable reference for ISO calibration of laser meters — [Leica DISTO FAQ](https://shop.leica-geosystems.com/measurement-tools/disto/blog/d5-faqs)
- RTK iPhone (Pix4Dcatch + RTK receiver): stayed within 2-9 cm of a total-station benchmark. An uncorrected phone GNSS was off by 76 cm horizontally and 140 cm vertically — [Pix4D surveyor report](https://www.pix4d.com/blog/pix4dcatch-accuracy-report-from-surveyor/)
- ISPRS Annals 2026, RTK smartphone point surveying: 97% of points had error under 10 cm, mean about 3 cm. In GNSS-denied spots, median error was under 20 cm up to 8 m from an RTK fix — [ISPRS Annals XI-1-2026](https://isprs-annals.copernicus.org/articles/XI-1-2026/455/2026/isprs-annals-XI-1-2026-455-2026.pdf)
- A phone's internal GNSS alone is accurate to about 2-5 m — [Strecha et al., ISPRS Annals 2024](https://isprs-annals.copernicus.org/articles/X-4-2024/327/2024/)
- Total stations are used as the "accurate outdoor ground truth" reference for evaluating other positioning systems — [arXiv 2104.14396](https://arxiv.org/pdf/2104.14396)
- The ASPRS Positional Accuracy Standards, Edition 2 (approved Aug 2023; version 2, June 2024), use RMSE as the only accuracy measure. They dropped the 95% confidence figure, require at least 30 checkpoints, and require checkpoint accuracy to be counted in the product's accuracy. Section 7.15 covers small projects where 30 checkpoints aren't feasible — [LIDAR Magazine on ASPRS Ed. 2](https://lidarmag.com/2023/10/06/the-asprs-positional-accuracy-standards-edition-2/); [ASPRS Ed.2 main body](https://www.aagsmo.org/wp-content/uploads/2023/03/ASPRS_PosAcc_Edition2_MainBody.pdf); [ASPRS HLA Oct 2023](https://www.asprs.org/wp-content/uploads/2024/03/October2023_HLA-Positional_Accuracy_Standards.pdf)
- Ai & Tsai (TRR 2016, Atlanta): sidewalk width from mobile LiDAR was checked against field survey at 20 locations. Absolute width error was under 0.15 m (0.5 ft) at all 20 — [Ai & Tsai TRB paper](https://aichengbo.com/wp-content/uploads/2016/04/C-TRB-2016-LiDAR-ADA-Paper.pdf)

### Inferences
- Instrument choice for width: laser meter or tape is about 50-100x more accurate than the 10 cm target, so instrument error can be ignored (ASPRS asks you to state it anyway). RTK is worth it only to check where stations sit (georeferencing), not their width. A total station is overkill on budget and time.
- Time per measurement: I found no published timing. As an estimate, a two-person crew with a laser meter likely takes about 1-2 min per station, plus walking and a geotagged photo. Treat this as an assumption and time the first 20 stations to replace it.
- Sample size for MAE, worked out here (not sourced): if errors are roughly normal with SD σ, then |error| has SD ≈ 0.60σ. The 95% CI half-width of the MAE is ≈ 1.96 × 0.60σ / √n. With σ = 10 cm: n=30 gives ±2.1 cm, n=60 gives ±1.5 cm, n=100 gives ±1.2 cm, n=200 gives ±0.8 cm. To say "MAE ≤ 10 cm" with ±2 cm confidence, you need about 30-40 points per stratum. Errors in the "bridged" and "unreliable" classes are heavy-tailed, so use 60+ points there, or bootstrap the CI.
- Proportion metrics (% within ±10 cm) need more points. The 95% CI half-width is ≈ 1.96 × √(p(1−p)/n), so at p=0.8, n=100 gives ±8 percentage points and n=250 gives ±5.
- Suggested stratification for Beirut: 3 confidence classes (measured / bridged / unreliable) × 3 street types (arterial / collector / local) × 2 capture modes (car / on foot). Sample 10-20 random stations per cell, about 150-250 points in total for a pilot. Draw them at random within each cell (stratified random sampling) so cell estimates can be reweighted to city-wide figures by station counts. Keep a held-out set that is never used for tuning.

### Gaps
- No published time per measurement for tape, laser meter, RTK or total station on sidewalk-width tasks.
- I could not confirm the exact OIML/EU class II tape tolerance at 5 m.
- I did not read whether ASPRS Ed. 2 prescribes stratified checkpoint distribution (Annex C); the 30-point minimum is confirmed.

## 2. Metrics, and the accuracy reported for sidewalk inventories

### Takeaway
Report MAE, RMSE, bias and % within ±10 cm for width. Report completeness, correctness and quality (Wiedemann buffer method) for network and obstacle detection, and agreement / precision / recall for obstacles. Published automated width errors run from under 15 cm (survey-grade LiDAR at hand-picked spots) to about 24 cm mean error (network-level LiDAR plus deep learning). A 10 cm target from a phone camera is ambitious, so frame it per confidence class.

### Cited Findings
- Network-level sidewalk inventory from mobile LiDAR plus deep learning (Transportation Research Part C, ~2021): on 1-2 m sidewalks, width mean error was 0.24 m and slope mean error 0.638° — [ScienceDirect S0968090X20306823](https://www.sciencedirect.com/science/article/abs/pii/S0968090X20306823)
- Ai & Tsai 2016: width absolute error under 0.15 m at 20 field-surveyed locations. The table lists RMSE values, including 0.29 against width, but the labelling is ambiguous in the extracted text — [Ai & Tsai manuscript](https://aichengbo.com/wp-content/uploads/2016/12/J_TRR_2016_LiDARSidewalk_Manuscript.pdf)
- A recent study comparing six mobile LiDAR platforms (backpack, handheld, push-cart) for sidewalk HD mapping (effective width, step height, longitudinal slope) used a reference dataset with planimetric RMSE 0.017-0.049 m and vertical RMSE 0.009-0.014 m — [PubMed 41829444](https://pubmed.ncbi.nlm.nih.gov/41829444/) (search snippet only; full text not read)
- iOSPointMapper (arXiv Dec 2025), a phone-based real-time pedestrian mapper: sidewalk measurement and object localization improve markedly when limited to objects within 5 m, "often below 0.5 meters RMSE" — [arXiv 2512.22392](https://arxiv.org/pdf/2512.22392)
- Massachusetts mobile-LiDAR pedestrian inventory (UMass/MassDOT, Sept 2019): more than 85 miles of sidewalk and 1,297 curb ramps on Route 9, extracted at 7.0 min/mile (sidewalks) and 2.2 min/mile (curb ramps) — [ROSAP dot/61618](https://rosap.ntl.bts.gov/view/dot/61618)
- CMAP (2025): Ecopia imagery-derived sidewalks (2023) "tend to overestimate sidewalk width". LiDAR captures ~300-372 features at high accuracy; imagery products capture ~20 — [CMAP 2025](https://cmap.illinois.gov/news-updates/measuring-sidewalk-accessibility/)
- Wiedemann buffer method (TU München, 1997/98): completeness = matched reference length / total reference length; correctness = matched extracted length / total extracted length; quality combines the two. Optimum is 1. It also reports redundancy and planimetric RMS. Topology needs extra measures such as detour factor and connectivity — [Wiedemann et al. 1998 ISPRS/IEEE](https://www.unibw.de/visual-computing/publikationen-vortraege/publikationen-1/pdf-dateien-publikationen/ieee-1997.pdf/@@download/file/IEEE-1997.pdf); [PIA03 paper](https://www.pia.tum.de/isprs/pia03/pub/pia03_s4p2.pdf); [ISPRS 2019 gap-filling study](https://isprs-archives.copernicus.org/articles/XLII-4-W18/683/2019/isprs-archives-XLII-4-W18-683-2019.pdf)
- Project Sidewalk vs government field data (Askari et al., Urban Science 2025, Seattle and DuPage County): agreement ranged from 75% (pedestrian signals) to 100% (missing sidewalks). For presence of obstacles and surface problems: 90.8% in Seattle and 100% in DuPage. For severity: 81.6% in Seattle and 46.1% in DuPage. Location agreement was ≥75% for all features — [Askari et al. 2025](https://makeabilitylab.cs.washington.edu/media/publications/Askari_ValidatingPedestrianInfrastructureDataHowWellDoStreetViewImageryAuditsCompareToGovernmentFieldData_UrbanSci2025.pdf)
- The same paper cites a review of 8 studies: virtual audits cut total staff auditing time by 14% in 63% of cases. It also cites a random forest that was 88% accurate at classifying curb-ramp locations — [Askari et al. 2025](https://makeabilitylab.cs.washington.edu/media/publications/Askari_ValidatingPedestrianInfrastructureDataHowWellDoStreetViewImageryAuditsCompareToGovernmentFieldData_UrbanSci2025.pdf)
- CMAP cites a 2024 study reporting 93.1% Project Sidewalk label accuracy across 35.9 street-miles — [CMAP 2025](https://cmap.illinois.gov/news-updates/measuring-sidewalk-accessibility/)

### Inferences
- Recommended metric set per stratum: MAE, RMSE, median and 90th-percentile absolute error, bias (mean signed error; tells whether parked cars or curbs push estimates one way), % within ±10 cm and ±20 cm, plus 95% bootstrap CIs. Report network coverage as completeness/correctness within a 1-2 m buffer against a hand-digitised sample of blocks. Report obstacles as precision/recall at the obstacle level.
- Benchmark comparison: survey-grade LiDAR reaches roughly 15-24 cm width error at network level, so a phone-camera pipeline that gets MAE ≤10 cm on "measured" stations would beat published network-level LiDAR results. Expect reviewers to be sceptical; publish the stratified validation.
- "Obstacle presence" is far easier to get right than "severity" (see the 46-82% severity agreement). Keep severity rules explicit and measurable, such as remaining clear width in cm, rather than subjective.

### Gaps
- No commercial vendor (Cyclomedia, Mobileye, Trimble, etc.) published sidewalk-width accuracy numbers that I could verify.
- I could not read the full PubMed six-platform study for per-platform width RMSE.

## 3. Uncertainty, automatic QA and human-in-the-loop review

### Takeaway
Turn the measured / bridged / unreliable flag into calibrated intervals with (geo)conformal prediction, fitted on the stratified ground truth. Use cheap automatic rules (plausibility, along-block continuity, agreement between passes) to send only the doubtful stations to a human. Crowd/expert review tools such as Project Sidewalk reach roughly 90%+ label accuracy, with validation done by agree/disagree votes.

### Cited Findings
- GeoConformal Prediction (Lou, Luo & Meng; Annals of the AAG 2025): a model-agnostic, geographically weighted conformal method. In a housing-price regression it reached 93.67% coverage, against at most 81% for bootstrapping after 2,000 runs (an earlier preprint said 68.33%). Including local features lowers uncertainty where local dependence is strong — [arXiv 2412.08661](https://arxiv.org/html/2412.08661v1)
- Localized Spatial Conformal Prediction (Jiang & Xie, ICML 2026): conditions on spatial neighbourhoods. It keeps finite-sample marginal coverage under spatial exchangeability and gives tighter, more spatially consistent intervals than standard conformal prediction, which assumes i.i.d. data — [PMLR v306](https://proceedings.mlr.press/v306/jiang26at.html); [arXiv 2412.01098](https://arxiv.org/abs/2412.01098v2)
- Project Sidewalk measures label accuracy from validation missions: agree / (agree + disagree) votes. As of March 2023 it had 10,985 users and 757,730 labels. A known weakness is that the same crowd that mislabels also validates — [UW CSE547 report 2023](https://courses.cs.washington.edu/courses/cse547/24sp/old_projects/23wi/Sidewalk_Accessibility.pdf)
- Project Sidewalk scale: 21 cities in 8 countries, over 1 million labels and 693k validations across 11k street-miles — [arXiv 2206.13677](https://arxiv.org/pdf/2206.13677)
- LabelAId (CHI 2024): just-in-time AI feedback inside Project Sidewalk raised label precision by 19.2% in a 34-person between-subjects study, with no loss of labelling speed — [arXiv 2403.09810](https://arxiv.org/pdf/2403.09810)
- ML on Project Sidewalk labels: over 90% precision for 4 of 5 main label types — [UW CSE547 report 2023](https://courses.cs.washington.edu/courses/cse547/24sp/old_projects/23wi/Sidewalk_Accessibility.pdf)
- Mobile-mapping vendors stress real-time QA in the field so crews can spot and fix gaps on the route, avoiding repeat visits — [Hexagon MMS](https://hexagon.com/cs/products/mobile-mapping-systems)

### Inferences
- Conformal recipe: (1) compute residuals on the held-out stratified ground truth; (2) use split conformal per confidence class, i.e. a separate residual quantile for measured, bridged and unreliable; (3) optionally weight residuals by distance (GeoCP) or use neighbourhood quantiles (LSCP) so intervals widen in hard areas such as Hamra versus Achrafieh. Output width ± interval at 90% coverage per station. With 30-60 calibration points per class, the 90% quantile is usable but noisy; recheck coverage on a second held-out set.
- Automatic QA rules (cheap, no ML):
  - plausibility: 0.3 m < width < 8 m, and width < road-edge-to-building distance;
  - continuity: flag stations whose width differs from the block median by more than 30 cm or 25%, unless an obstacle or driveway is detected;
  - agreement between passes: two drives or directions, or car vs Mapillary. Flag if |Δ| > 15 cm. The pass-to-pass SD also estimates precision without any field work;
  - geometry: the sidewalk polygon must not overlap the road or building footprints; flag gaps longer than N m;
  - coverage: % of the block length with "measured" stations; send blocks with under 50% measured to recapture.
- Review queue / active learning: rank stations by interval width × policy importance (school routes, arterials) and send the top 5-10% to review in QGIS. Use a simple accept / correct / reject form with a link to the frame. Feed corrections back as training and calibration data. MapRoulette-style tasking suits cleaning OSM; for a 2-3-person team, a QGIS review layer is simpler.

### Gaps
- No published throughput numbers (tasks/hour) for MapRoulette or custom QGIS sidewalk review were found. Project Sidewalk speed per label was not found either. Measure your own reviewer rate (e.g. stations per hour) during the pilot.
- No paper applies conformal prediction specifically to sidewalk width; the methods above are general spatial regression.

## 4. Data standards, licences and publishing

### Takeaway
Publish sidewalks as `highway=footway` + `footway=sidewalk` lines with `width` in metres (OpenSidewalks v0.3 and OSM convention), plus obstacle points (`barrier=bollard`, trees, poles, etc.). Anything derived from Mapillary may go into OSM, or be published elsewhere as open data under ODbL. Raw Mapillary images are CC BY-SA and need per-photographer attribution.

### Cited Findings
- OpenSidewalks Schema v0.3 (released 2026-01-27): Sidewalk = `highway=footway` + `footway=sidewalk`, mapped as a centreline. Crossing = `footway=crossing`; also traffic islands, steps and pedestrian zones. Curb nodes: `barrier=kerb` with `kerb=raised|rolled|lowered|flush`. Adjacent entities (not part of the network) include bollard, fence, power pole, fire hydrant, bench, manhole, street lamp, waste basket, tree and building. Fields: `width` (numeric, metres), `surface` (enum), `incline` (rise/run). Custom fields must use the `ext:` prefix — [OpenSidewalks-Schema GitHub](https://github.com/OpenSidewalks/OpenSidewalks-Schema)
- OSM: `sidewalk:width` must name a side (`sidewalk:left:width`, `sidewalk:right:width`, `sidewalk:both:width`; the wiki page for the last redirects to Key:sidewalk:width). The wiki notes sidewalk widths "can deviate much more" than other infrastructure — [OSM wiki Key:sidewalk:width](https://wiki.openstreetmap.org/Key:sidewalk:width); [OSM wiki Sidewalk](https://wiki.openstreetmap.org/wiki/Sidewalk)
- Two OSM approaches: `sidewalk=both/left/right` on the street, or separate `highway=footway` + `footway=sidewalk` ways. They are compatible — [OSM Proposal: Sidewalk schema](https://wiki.openstreetmap.org/wiki/Proposal:Sidewalk_schema)
- The US Pedestrian Working Group maintains an OSM pedestrian schema page — [OSM PWG Schema](https://wiki.openstreetmap.org/PWG_Schema)
- Mapillary images are CC BY-SA (since 29 April 2014, previously CC BY-NC); credit the photographer for each image. Derived metadata may be contributed to OSM under the OSMF contributor terms, or published elsewhere if it is public and under ODbL. `source=Mapillary` attribution is appreciated. The CC BY-SA grant doesn't cover site logos or map tiles. Other uses need written permission — [Mapillary help: CC BY-SA](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data); [Mapillary terms](https://mapillary.com/legal); [OSM wiki Mapillary](https://wiki.openstreetmap.org/wiki/Mapillary); [Mapillary 2014 blog](https://blog.mapillary.com/update/2014/03/17/mapillary-goes-creative-commons.html)
- Open-data context: a cited survey found only about 60% of cities had open data portals, and only 34% of those datasets included sidewalks. Crosswalks (19%), sidewalk condition (18%) and curb ramps (17%) were rarer still — [Askari et al. 2025](https://makeabilitylab.cs.washington.edu/media/publications/Askari_ValidatingPedestrianInfrastructureDataHowWellDoStreetViewImageryAuditsCompareToGovernmentFieldData_UrbanSci2025.pdf)

### Inferences
- Licensing plan: keep your own iPhone imagery and derived data under a licence you choose (e.g. ODbL for the vector data, so it is OSM-compatible). For layers that mix in Mapillary-derived measurements, use ODbL to satisfy Mapillary's terms. Do not republish raw Mapillary frames in GitHub. Link to them by image ID instead.
- Schema: store internal attributes (`ext:width_ci_low`, `ext:width_ci_high`, `ext:confidence=measured|bridged|unreliable`, `ext:capture_date`, `ext:source=iphone|mapillary`) in GeoPackage and GeoJSON; export a cleaned OSM-tag subset. Upload to OSM only after local-community discussion and import guidelines (an OSM import needs community review; not researched here).
- Publishing: GitHub with GeoJSON + GeoPackage releases, plus HDX (Humanitarian Data Exchange) or the Lebanese municipal/OpenData platforms (not researched).

### Gaps
- I didn't verify whether the OpenSidewalks schema has dedicated obstacle-on-sidewalk or "clear width" fields beyond `width`.
- Mapillary's current terms (post-Meta) on non-OSM commercial use of derived data were not confirmed beyond the help-centre text.

## 5. Privacy: blurring tools and Lebanese Law 81/2018

### Takeaway
Blur faces and plates before anything leaves the laptop. Meta's open-source EgoBlur (Apache 2.0, about 0.99 recall on benchmarks) is the best free option; Mapillary reports missing about 1 in 1,000. Lebanon's Law 81/2018 treats any identifying information as personal data. It requires a declaration to the Ministry of Economy and Trade unless an exemption applies, and it has no data protection authority. Blurred, non-identifying imagery is the safest posture.

### Cited Findings
- EgoBlur (Meta Project Aria, 2023): face and licence-plate detectors released under Apache 2.0 for research and industry use, in internal use since 2020. Reported average recall is 0.998 on CCV2 (vs RetinaFace 0.998, MediaPipe 0.99). Overall recall is above 90% across Meta's own benchmarks; there is no independent audit — [EgoBlur paper arXiv 2308.13093](https://arxiv.org/pdf/2308.13093v2.pdf); [EgoBlur README](https://raw.githubusercontent.com/facebookresearch/EgoBlur/main/README.md); [Project Aria EgoBlur](https://projectaria.com/tools/egoblur)
- Mapillary (2018, 2019): "on average, we miss just one out of 1,000 identifiable faces and license plates", benchmarked on 2,000 manually annotated street images. It blurs on arrival and deletes originals. Users can add or remove blurs manually. Over-blurring of street signs has been reported — [Mapillary 2018 blog](https://blog.mapillary.com/update/2018/04/19/accurate-privacy-blurring-at-scale.html); [Mapillary 2019 blog](https://blog.mapillary.com/update/2019/09/12/protecting-privacy-better-maps.html); [Mapillary 2014 blog](https://blog.mapillary.com/technology,/update/2014/05/25/privacy-blurring.html)
- A user test of a third-party pre-upload blur tool found that default thresholds (0.3) missed some plates; lowering to 0.1 gave close to 100% detection. Distant faces were less reliable — [Mapillary forum](https://forum.mapillary.com/t/anonymize-blurring-faces-and-license-plates-before-upload/4230)
- Lebanon Law 81/2018 (Electronic Transactions and Personal Data):
  - Personal data is any information that helps identify an individual, directly or indirectly.
  - Data must be collected fairly, for legitimate, specific, explicit purposes, and must not be excessive. Data subjects must be informed, and they have rights of access, correction and objection.
  - Processors must file a declaration with the Ministry of Economy and Trade (MoET). Exemptions include prior consent, public authorities acting within their remit, non-profits dealing with their members, and others.
  - Licences are needed for security, criminal, health, genetic and sexual-life data.
  - There is no data protection authority and no breach-notification duty. The law is silent on transfers abroad. Enforcement is through the courts (Judge of Expedite Matters, public prosecutor).
  — [DLA Piper Data Protection: Lebanon](https://www.dlapiperdataprotection.com/?c=LB&t=law); [UNESCWA Arab Law Project text](https://alp.unescwa.org/legislations/law-81-2018-electronic-transactions-and-personal-data)
- The territorial scope of Law 81's data-protection provisions is unclear, and critics call its data-protection part flawed — [dig.watch summary](https://dig.watch/resource/electronic-transactions-and-personal-data-law-law-no-81-of-lebanon); [Council of Europe study](https://rm.coe.int/3692-1-2-study-pdp-lebanon-coe-108-/1680a1caa2); [Medium: Sanaa Eter](https://medium.com/data-and-society/the-lebanese-e-transaction-law-in-relation-with-personal-data-protection-26e6112322f1)

### Inferences
- Unblurred street video showing faces and plates is plausibly "personal data" under Law 81's broad definition. Blurring at ingest plus deleting raw frames after processing minimises exposure. If raw video must be kept for re-processing, keep it encrypted and offline, and consider filing an MoET declaration, or partner with a municipality or university so that an exemption (public authority or non-profit) may apply. Get a Lebanese lawyer's view; none of the sources address street imagery specifically.
- Pipeline settings: run EgoBlur (or YOLO face/plate models) at a low threshold (~0.1-0.3) because over-blurring is harmless for width measurement. Spot-check 200 random frames per capture day and log the miss rate. Do the measurement on unblurred frames locally only if blur hurts segmentation; otherwise measure on blurred frames.
- Note: Mapillary already blurs server-side, but your own uploads to Mapillary should be pre-blurred too, so raw data never leaves the device unblurred.

### Gaps
- No Lebanese case law or MoET guidance on street-level imagery or mobile mapping was found.
- No independent benchmark of EgoBlur on Middle-East street scenes (e.g. Arabic plates, dense pedestrian scenes).

## 6. Scale-up: capture rate, processing time, staffing and cost

### Takeaway
Vehicle capture covers 50-100+ km/day. The bottleneck is processing, QA and field validation, not driving. Real inventories cost about $12-17 per sidewalk-mile (imagery + crowd + staff hours not costed) up to about $475/mile (contracted LiDAR). PBIC reports $86-826 per road-mile across six cities. Seattle inventoried 2,323 miles with 14 interns in one summer.

### Cited Findings
- Mobile mapping systems on non-urban roads: 50-100 km of road per day, both directions (2008 ISPRS) — [ISPRS Congress 2008 B5-2](https://goobi.tib.eu/viewer/fulltext/856908339/377)
- Danish highways (Getmapping, Leica Pegasus:Two): about 11,000 km captured in 3 months at "hundreds of line km per day". Full delivery, including image anonymisation and LiDAR classification, came within 6 months (vendor case study) — [Leica Geosystems case study](https://leica-geosystems.com/case-studies/reality-capture/maintaining-danish-highways-driving-operational-efficiencies)
- MassDOT/UMass 2019: point-cloud sidewalk extraction at 7.0 min per mile, curb ramps at 2.2 min per mile, over 85 miles — [ROSAP dot/61618](https://rosap.ntl.bts.gov/view/dot/61618)
- Seattle (SDOT) 2017 Sidewalk Condition Assessment: 14 college interns walked May-Aug 2017. They covered 2,323 miles and 34,000+ sidewalk segments, with 156,000+ observations; 95% was done by 24 Aug. Replacement value was over $5.6 billion. Results fed a ~$2M/yr repair-prioritisation budget — [SDOT blog 2017](https://sdotblog.seattle.gov/2017/08/28/seattle-sidewalk-survey-update/); [SDOT Exec Summary 2018](https://seattle.gov/documents/Departments/SDOT/About/SidewalkAssessExecSummary_4_6_2018R5.pdf); [SPAB Oct 2017](https://www.seattle.gov/documents/departments/seattlepedestrianadvisoryboard/1_sidewalk_repair_prioritization_oct112017.pdf)
- PBIC webinar (2023): sidewalk inventories in six cities cost $86-826 per mile of road, depending on inventory type, miles, technology and labour — [PBIC webinar 2023](https://www.pedbikeinfo.org/pdf/Webinar_PBIC_072623.pdf)
- CMAP (2025), Chicago-area ADA self-evaluations:
  - LiDAR: 158 sidewalk-miles, $74,970, 924 staff hours (≈ $474/mile).
  - Manual: 25 miles, $0 direct, 571 h.
  - Manual + Project Sidewalk: 54 miles for $900 with 565 h; 130 miles for $1,500 with 692 h (≈ $12-17/mile direct).
  - The text also states $1,600/mile manual and $64/mile Project Sidewalk, which is inconsistent with the table.
  - Full ADA transition plans averaged $240k (range $120k-449k).
  — [CMAP 2025](https://cmap.illinois.gov/news-updates/measuring-sidewalk-accessibility/)
- Older WSDOT figure: contracted survey-grade mobile LiDAR at about $10,000-15,000 per mile (historical) — [WSDOT LiDAR report 778.1](https://www.wsdot.wa.gov/research/reports/fullreports/778.1.pdf)
- Project Sidewalk is cited as roughly 96% cheaper than field surveyors — [CMAP 2025](https://cmap.illinois.gov/news-updates/measuring-sidewalk-accessibility/)

### Inferences
- Seattle productivity: 2,323 mi / (14 interns × ~70 field days) ≈ 2.4 mi (≈ 3.8 km) per intern-day on foot. A roof-mounted iPhone at urban speeds (Beirut traffic, ~10-20 km/h effective) plausibly covers 30-60 km of street per day, each side counted when lanes allow. That is 10-15x a walking surveyor. This is an estimate, not a source.
- Staff hours dominate cost. CMAP's imagery approaches still needed 565-692 staff hours for 54-130 miles (≈ 5-10 h per mile). An automated pipeline should aim for under 0.5 h/km of human time (review + validation). Track this KPI from the pilot.
- Scale-up sizing (rough, inference): Lebanon has on the order of 20-25k km of roads (not verified here). Urban streets with sidewalks are a fraction of that. At ~40 km/day capture, 1,000 km of urban streets takes ~25 capture days. Processing on one GPU laptop runs at roughly real-time to several times real-time, so it needs a measured benchmark from the Beirut pilot. Field validation at ~150-250 points per city/district is about 2-4 crew-days per city.
- Re-validation: re-sample ~30 stratified points per new city or district, or after any model/camera change, and compare MAE to the pilot. If MAE degrades by >3 cm, recalibrate the conformal intervals before publishing.

### Gaps
- No published processing hours per km for camera-only (non-LiDAR) sidewalk pipelines.
- No national-scale sidewalk inventory cost was found (only city-level).
- No Lebanese road/sidewalk length statistics were checked.
- Seattle's total 2017 assessment cost was not found.
