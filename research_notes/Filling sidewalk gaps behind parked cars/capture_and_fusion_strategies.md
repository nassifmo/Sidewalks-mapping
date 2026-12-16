# Capture and multi-source strategies to reduce parked-car occlusion of curbs and sidewalks

Scope: ways to *see* the hidden curb and sidewalk instead of guessing it. Context: iPhone Pro (LiDAR + ARKit) on a car roof at 2.5–3 m in Beirut, dense parallel parking, Mapillary (CC BY-SA) and a 12 cm OpenAerialMap orthophoto of the port (2020), drones restricted since March 2026, low budget.

Research note: about 20 searches and fetches. Several key PDFs (Mountain-Plains iPhone report, iOSPointMapper full text, Tamimi 2022 full text) could not be read, so some numbers are missing. See the Gaps sections.

## 1. Multi-pass / multi-temporal capture (different times, different parked cars)

### Takeaway
Parked cars cause most ground occlusion in mobile-mapping data (about 81% of occluded area in one study, with about a quarter of the street ground hidden). Repeat passes help only where parking turnover leaves different spaces empty. Researchers who studied this warn that busy parking stays occupied even when the cars change. Early-morning occupancy can be much lower on commercial streets (30–40% at 8 AM in one US study). I found no study that measures how much occlusion each extra pass removes.

### Cited Findings
- Balado et al. (2020, ISPRS Annals, Vigo and Paris MLS data): cars caused 80.6% of ground occlusions and motorbikes 16.7%. Each car hid on average 11.9 m² of ground, each motorbike 2.3 m². Trees and poles caused negligible ground occlusion. Occlusion detection and labelling accuracy was 99.6%. — [Balado et al. 2020](https://isprs-annals.copernicus.org/articles/VI-4-W1-2020/13/2020/isprs-annals-VI-4-W1-2020-13-2020.pdf)
- Same paper, Table 1: 399.2 m² of 1,474.8 m² of acquired ground was gaps across four datasets (about 27%, my calculation). In the worst dataset, 192.2 of 297.4 m² was gaps (about 65%). — [Balado et al. 2020](https://isprs-annals.copernicus.org/articles/VI-4-W1-2020/13/2020/isprs-annals-VI-4-W1-2020-13-2020.pdf)
- Same paper, on multi-pass capture: multi-temporal MLS removes occlusions from dynamic objects, but parked vehicles "have a static behaviour". Because city parking has high occupancy, "even if the vehicles change, the parking space remains occupied". So repeat passes "do not always ensure that the occluded area is reduced" but do multiply acquisition cost. Its stated purpose is to predict whether repeat passes would help, based on each occluder class's mobility. — [Balado et al. 2020](https://isprs-annals.copernicus.org/articles/VI-4-W1-2020/13/2020/isprs-annals-VI-4-W1-2020-13-2020.pdf)
- Aijazi et al. (2013) fill holes in 3D urban maps in two stages. Multiple views within one pass fill some holes, then scans from different sessions fill the rest. They name parked cars as a cause of hidden road sides and facades. The snippet gave no quantified gain. — [Aijazi et al. 2013, SciTePress](https://www.scitepress.org/Papers/2013/41827/41827.pdf)
- A TU Delft thesis on static vehicle-related ground occlusions in MLS reports that all vehicle occlusions were detected and that the curb (road) direction was correctly extracted in most occluded areas. This is inference across the gap, not observation. — [TU Delft repository](https://repository.tudelft.nl/record/uuid:c7570bac-189a-4f32-aa61-506306657e5b)
- For street imagery, Kotsuka et al. (2015) note that parked vehicles are hard to remove with temporal filtering because they look static across one sequence. They recommend combining multiple image sequences. — [Kotsuka et al. 2015, SciTePress](https://scitepress.org/PublishedPapers/2015/53571/pdf/index.html)
- Parking occupancy by time of day (US cities, as a rough guide only):
  - Arlington VA (2022): mean occupancy at 8 AM was 30% (weekday residential-permit parking) and 40% (unmanaged parking, Clarendon/Virginia Square).
  - Savannah GA: peak use is mid-day (11 AM–3 PM), and the historic core is full by mid-morning.
  - NYC CBD study: more availability in the morning and evening than at midday and in the afternoon.
  - [Arlington on-street study](https://arlingtonva.us/files/sharedassets/public/v/1/transportation/documents/rkk_onstreet_parking_study_other-areas.pdf); [Savannah study](https://savannahga.gov/DocumentCenter/View/8775); [NYC DOT CBD parking study](https://www.nyc.gov/html/dot/downloads/pdf/central-business-district-tolling-program-parking-study.pdf)
- Seattle warns that daily averages hide peaks and valleys. Its occupancy target is 70–85%. — [Seattle 2019 Paid Parking Study](https://seattle.gov/Documents/Departments/SDOT/ParkingProgram/PaidParking/FINAL_2019_PaidParkingStudy_Report.pdf)

### Inferences
- With independent turnover, the curb fraction still hidden after N passes is roughly p^N, where p is the occupancy at each pass time. Examples: p = 0.9 (saturated) gives 81% hidden after 2 passes and 59% after 5. p = 0.4 (early-morning commercial street) gives 16% after 2 passes and 6% after 3. Turnover is not independent in practice: residents and long-term parkers occupy the same spots, so real gains are smaller. This is a model, not a measured result.
- Street type sets the best time. Commercial streets are emptiest early morning, Sundays and holidays (in Beirut, Sunday mornings are likely best). Residential streets are fullest overnight and early morning and emptiest mid-morning on workdays. A Beirut-specific occupancy survey (two or three passes over a sample of streets) would show quickly whether repeat passes pay off.
- Balado's method can be reused directly: label each gap by occluder class to estimate how much a repeat pass could recover. Gaps from moving traffic are recoverable. Gaps from always-occupied parking are not.

### Gaps
- No study found that reports occlusion reduction per extra pass, or the share of curb visible by time of day.
- No parking occupancy data found for Beirut or Lebanon.

## 2. Viewpoint: camera height, oblique vs perpendicular, low cameras

### Takeaway
Raising the sensor mostly shows more of the far sidewalk. It does not show the curb line directly behind a parked car. Geometry puts that curb in shadow unless the sensor is tens of metres high (my calculation below). Oblique views through gaps between cars and pedestrian-side capture work better. In a 2026 test, a cart MMS pushed along the sidewalk was the only platform that kept enough geometry behind parked cars downtown.

### Cited Findings
- Lee et al. (2026, Sensors) compared five mobile LiDAR platforms for sidewalk HD mapping in Seoul and Anyang, with a static Leica RTC360 as reference. Only the cart-mounted MMS (Leica Pegasus Two Ultimate) "consistently" kept enough geometry behind parked vehicles to estimate width and grade in the downtown section, though its point density dropped near parked vehicles. Backpack systems sometimes missed the full cross-section of narrow sidewalks because of body and trajectory occlusion. — [Lee et al. 2026, Sensors 26(5):1480](https://www.mdpi.com/1424-8220/26/5/1480/htm)
- MLS reduces occlusions but does not remove them, because the scanner is limited to the road and follows traffic rules (Balado et al. 2020, introduction). — [Balado et al. 2020](https://isprs-annals.copernicus.org/articles/VI-4-W1-2020/13/2020/isprs-annals-VI-4-W1-2020-13-2020.pdf)
- Leica Pegasus TRK300 mounting: the unit measures 70 × 40 × 49 cm and weighs 14.2 kg. The mount rotates to −30°, 0° and +30°, and a tilt mount (up to 45°) lowers mounting height by 36 cm. Dual scanners improve coverage (up to 1.28 M points/s). The datasheets give no absolute sensor height above the road and no occlusion analysis. — [Leica Pegasus TRK300 datasheet](https://cm.leica-geosystems.com/-/media/files/leicageosystems/products/mobile%20mapping/leica%20pegasus%20trk300%20ds%201030666%20en.ashx); [TRK300 brochure](https://cm.leica-geosystems.com/-/media/files/leicageosystems/products/mobile%20mapping/leica%20pegasus%20trk300%20bro%201030668%20en.ashx)
- The Mountain-Plains Consortium study (Marshall et al., 2024, iPhone LiDAR vs Trimble TX8) tested capture from mid-street instead of the sidewalk. Parked cars and vegetation caused significant data gaps, and the approach works best in unobstructed areas. No numbers were available. — [MPC 24-563 record](https://rosap.ntl.bts.gov/view/dot/87091); [UGPTI report page](https://www.ugpti.org/resources/reports/details.php?id=1265)
- iPhone/iPad LiDAR range is up to about 5 m (Luetzenburg et al. 2021). A roof-mounted phone more than 5 m from the curb gets no LiDAR return there and must rely on photogrammetry or monocular depth. — [Luetzenburg et al. 2021, Scientific Reports](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8593014/)

### Inferences (own geometry, not from a source)
- Assumptions: car roof h ≈ 1.5 m (SUVs and vans 1.7–2.0 m). Sensor in the lane about 2.5 m from the car's street-side edge. Car width about 1.8 m, so the curb is about 4.3–4.6 m from the sensor.
- The ground shadow behind the car ends at x = d_far · H / (H − h):
  - H = 2.75 m: x ≈ 9.5 m, so about 5 m of sidewalk beyond the curb is hidden.
  - H = 4 m (mast): about 2.6 m hidden.
  - H = 6 m: about 1.4 m hidden.
  - Seeing the curb itself (about 0.3 m past the car body) needs H ≥ ~23 m.
- Conclusion: higher sensors (commercial MMS heads sit roughly 2.5–3.5 m above ground on a roof rack, height not confirmed from datasheets) recover the building-side part of wide sidewalks. They do not recover the curb line behind a car. The curb is seen only through gaps between cars, which is what the team already uses.
- Oblique viewing. A forward- or backward-looking sensor sees through a gap of length g only within a narrow angular window. Two oblique views (about ±30–45°) widen the usable part of each gap compared with one perpendicular view. So rotating the phone, or mounting two phones angled forward and backward, should get more curb from the same gaps.
- Low viewpoint. Car ground clearance is about 13–20 cm and curbs are about 12–20 cm high. A sensor at bumper height (about 0.3–0.5 m) can see parts of the curb face and the gutter under some cars, but not the curb top or the sidewalk. I found no study testing low under-car viewing for curbs.
- Best viewpoint is the sidewalk itself: walking capture (section 4) puts the parked cars behind the sensor.

### Gaps
- Published mounting heights for Leica Pegasus, Trimble MX and NavVis vehicle setups were not found in fetched sources.
- No study quantifies curb visibility vs sensor height or vs look angle with parked cars.

## 3. Aerial and overhead imagery and fusion with street data

### Takeaway
Tile2Net segments sidewalks from sub-metre orthophotos with about 83% IoU (precision 0.90, recall 0.92). It matches 91–95% of official sidewalk segments within 4 m. That is good for where the sidewalk is and its topology, not for cm-level width. From above, a car parked at the curb hides the roadway next to the curb, not the sidewalk, so overhead imagery complements street capture well. Lebanon's limits: only the 12 cm port orthophoto (2020) is open, and drones are restricted.

### Cited Findings
- Tile2Net (Hosseini et al. 2023, Computers, Environment and Urban Systems 101:101950):
  - Model: HRNet-W48 + OCR segmentation trained on Cambridge, DC and NYC aerial tiles.
  - Test-set IoU: sidewalk 82.67% (precision 0.90, recall 0.92), crosswalk 75.42%, road 86.04%, mIoU 84.51%.
  - Imagery: needs sub-metre orthorectified imagery and works on tile zoom levels 17–23. Sidewalks are not visible at 3 m/pixel. Best tile size was 1024 × 1024 px.
  - [Hosseini et al. 2023](https://www.evl.uic.edu/documents/ceus_mappingthewalk_miranda.pdf); [NSF PAR record](https://par.nsf.gov/biblio/10493942)
- Tile2Net polygon accuracy:
  - Official polygons detected: 98.92% Cambridge, 98.72% Boston, 84.40% DC, 98.25% NYC.
  - Area-weighted mean area overlap: 85.9%, 77.9%, 73.8% and 87.5%.
  - Network match (within 4 m of the official centroid) for sidewalks: 94.56% Cambridge, 90.78% Boston. Footpaths under trees were much lower (64–69%).
  - [Hosseini et al. 2023](https://www.evl.uic.edu/documents/ceus_mappingthewalk_miranda.pdf)
- Occlusion in Tile2Net: the model was trained on planimetric GIS data in which sidewalks exist regardless of obstructions. It "performed surprisingly well in occluded areas" (shadow, vegetation over curbs), but accuracy is lower under heavy tree cover. — [Hosseini et al. 2023](https://www.evl.uic.edu/documents/ceus_mappingthewalk_miranda.pdf)
- A 2026 paper describes Tile2Net output as a draft network that needs topology repair. Tile2Net can map a whole metro area in hours and has been adopted by municipal agencies. — [Sidewalk Stewards, arXiv 2611.20330](https://arxiv.org/pdf/2611.20330)
- BirdCV-LiDAR (ISPRS Annals 2026) combines bird's-eye imagery with aerial LiDAR. It reports 0.1152 m RMSE for crosswalk width and 84.7% accuracy for slope. This is the closest cm-scale overhead width figure found, but it is for crosswalks and needs aerial LiDAR. — [ISPRS Annals XI-4-2026-303](https://isprs-annals.copernicus.org/articles/XI-4-2026/303/2026/)
- UrbanVGGT (Tan & Zhang, 2026, ISPRS Archives XLIX-B2-2026) estimates sidewalk width from a single street-view image using 3D reconstruction, ground-plane fitting and camera-height scale. On a Washington DC benchmark: MAE 0.252 m, with 95.5% of estimates within 0.50 m. The authors call it a feasibility prototype that needs local ground-truth auditing. — [arXiv 2603.22531](https://arxiv.org/abs/2603.22531)
- I found no published study that fuses orthophotos with street-level data and reports cm-level sidewalk width accuracy. — (search result, no source)

### Inferences
- Pixel arithmetic for the 12 cm port orthophoto: a 2 m sidewalk is about 17 px wide. A ±1–2 px edge error per side gives roughly ±15–35 cm width error. That is similar to UrbanVGGT and much worse than the iPhone where the curb is visible (section 6). Use the orthophoto as a fallback width source and as a check on curb-line position, not as the main source.
- From nadir, a parked car covers the parking lane. The curb edge next to it is often still visible, partly hidden by mirrors, door overhang and the car's shadow. Overhead imagery therefore observes the curb exactly where street capture cannot. Trees, balconies and building lean (in a standard, non-true orthophoto) hide the building side of the sidewalk instead. The two sources are complementary.
- Fusion recipe:
  - Take the curb-line position from the orthophoto or from Tile2Net segmentation (registered to the street data).
  - Take the building-line and frontage position from street capture.
  - Measure width between them, weighting each edge by its source's uncertainty.
- Licensing: Tile2Net weights were trained on US public imagery. Running them on OAM imagery is fine. Google and Esri tiles cannot be used for ML (project constraint).
- Coverage: outside the port area there is no open high-resolution orthophoto of Beirut (as far as the project knows), and drones are restricted. So this strategy is limited to the port pilot unless other open or government imagery turns up.

### Gaps
- Tile2Net's exact ground sampling distance for each zoom level used in training was not confirmed from the paper text.
- No accuracy figures found for sidewalk width (as opposed to polygon overlap) from 5–30 cm orthophotos.

## 4. Walking or cycling capture along the sidewalk (handheld phone, backpack, cart)

### Takeaway
Capturing from the sidewalk removes the parked-car problem, because the cars sit behind or beside the sensor and the curb face is seen from above. Sidewalk-borne LiDAR platforms reached 0.1–4.6 cm width error against TLS in a 2026 study. The cost is walking speed: a few km/h versus 20–30 km/h by car, so walking suits targeted gap-filling, not full coverage. No study gives km/h productivity.

### Cited Findings
- Lee et al. (2026, Sensors), sidewalk width vs TLS (3.090 m):
  - SLAM handheld (CHCNAV RS10): 0.1 cm.
  - SLAM backpack (Map4 SEAMS ME): 3.3 cm.
  - Cart MMS (Pegasus Two Ultimate): 3.6 cm.
  - GNSS/INS backpack (Pegasus Backpack): 3.8 cm.
  - Handheld BLK2GO: 4.6 cm.
  - [Lee et al. 2026](https://www.mdpi.com/1424-8220/26/5/1480/htm)
- Same study, positional RMSE XY/Z:
  - Cart: 4.5/1.2 cm.
  - Backpack: 2.0/2.0 cm.
  - SLAM backpack: 4.2/2.1 cm.
  - BLK2GO: 9.1/7.9 cm (the only platform failing the 95% CI ≤ 10 cm criterion).
  - SLAM handheld: 2.0/0.9 cm.
  - Grade errors were all within 0.3 percentage points.
  - BLK2GO produced incomplete curbs and distorted steps where SLAM drifted in clutter. Routes were about 3.4 km (park) and 1.7 km (downtown). Survey times were not reported.
  - [Lee et al. 2026](https://www.mdpi.com/1424-8220/26/5/1480/htm)
- An industry article (xyht) says walkaround SLAM systems are about 5–10× faster than static scanning, with roughly 1–5 cm accuracy. This is an informal source with no test conditions. — [xyht, walkaround mobile scanning](https://xyht.com/lidarimaging/walkaround-mobile-scanning-part-1)
- iOSPointMapper (arXiv 2512.22392, Dec 2025) does real-time sidewalk and accessibility mapping on LiDAR iPhones and iPads. Sidewalk width errors are larger in complex scenes, but object localization and sidewalk measurement improve "markedly" when only objects within 5 m of the user are kept. Numbers were not retrieved. — [arXiv 2512.22392](https://arxiv.org/pdf/2512.22392)
- Mountain-Plains (Marshall et al., 2024): iPhone 13 Pro LiDAR is generally effective at detecting ADA compliance issues compared with a Trimble TX8, but curb-ramp slope measurements varied. Results were better from the sidewalk than from mid-street. — [MPC 24-563](https://rosap.ntl.bts.gov/view/dot/87091)

### Inferences
- Productivity (estimate, not sourced): at normal walking pace (about 4–5 km/h), one person with a phone covers about 3–4 km of sidewalk per hour of capture. That is one side of the street, so roughly 1.5–2 km of street per hour for both sides. At 20–30 km/h with both sides captured, car capture is about 10× faster. A bicycle or e-scooter on the road edge (about 10–15 km/h) sits in between, but rides beside the parked cars and keeps the occlusion.
- Hybrid plan: car capture everywhere, then send a walker only to blocks where the car pass leaves the curb unseen for more than X% of the length. The car run's confidence layer already flags these blocks. If car capture sees curbs on about 40–60% of blocks, walking the rest is about 0.5× the car-run effort, not 10×.
- The phone's 5 m LiDAR range fits walking capture well: the sidewalk and curb are within 1–4 m.
- ARKit drift over long walks is the main risk (BLK2GO-type SLAM drift seen in Lee et al.). Keep walking segments short (one block) and anchor each segment to the car-run curb positions or the orthophoto.

### Gaps
- No peer-reviewed km/h productivity numbers were found for backpack, handheld or phone sidewalk capture.
- No direct comparison found of iPhone vehicle-mounted vs iPhone walking capture for the same sidewalks.

## 5. Historic street imagery (Mapillary from different dates)

### Takeaway
Combining imagery from several dates (different parked cars, different sequences) is the standard way to remove "static" parked cars from street imagery. I found no study measuring how much curb it recovers. Mapillary's value in Beirut depends on how many dates exist per street. Pedestrian-captured Mapillary sequences, if they exist, are especially useful because they look at the curb from the sidewalk.

### Cited Findings
- Parked vehicles cannot be removed by temporal filtering within one sequence. Multiple image sequences (different capture sessions) are better for building occlusion-free street-view databases (Kotsuka et al. 2015). — [Kotsuka et al. 2015](https://scitepress.org/PublishedPapers/2015/53571/pdf/index.html)
- "Repopulating Street Scenes" (2021) builds an empty "clean plate" of a street by taking the median over timelapse frames, removing cars, pedestrians and bikes with their shadows. This works only where each pixel is unoccluded in most frames. — [arXiv 2103.16183](https://arxiv.org/pdf/2103.16183)
- MagicRoad (2025) removes moving and parked vehicles from multi-view road images by segmentation-guided inpainting before reconstructing the road surface. The hidden part is inpainted (guessed), not observed. — [arXiv 2507.23340](https://arxiv.org/html/2507.23340v1)
- Flores & Belongie (UCSD) use multiple viewpoints to reveal background hidden by pedestrians on sidewalks. — [UCSD PDF](https://vision.ucsd.edu/sites/default/files/publications/pdfs/Removing%20pedestrians%20from%20Google%20Street%20View%20images.pdf)
- Single-image street-view width (UrbanVGGT, 2026) reaches about 25 cm MAE, so Mapillary-derived widths are decimetre-level, not cm-level. — [arXiv 2603.22531](https://arxiv.org/abs/2603.22531)

### Inferences
- Practical use:
  - Query Mapillary for all images within about 10 m of each occluded curb segment, grouped by capture date.
  - Run a car/curb segmentation and keep only frames where the curb pixels in that segment are unoccluded.
  - Use those frames to confirm or locate the curb line. Localize them with SfM (OpenSfM) or by registering to the car-run point cloud, because Mapillary GPS is metre-level.
- What this gives: "curb observed on date X at position Y", with roughly 10–30 cm uncertainty. That is enough to anchor the curb edge where the iPhone LiDAR never saw it, and better than extrapolation.
- Risk: streets change (sidewalk rebuilt, post-2020 port-blast reconstruction). Older dates should be used to locate the curb, not to measure condition.
- CC BY-SA requires attribution and share-alike for derived data.

### Gaps
- Not checked: how many distinct capture dates Mapillary has per street in Beirut, and whether pedestrian (on-sidewalk) sequences exist. This needs a Mapillary API coverage query.
- No study found that quantifies curb recovery from multi-date crowd-sourced imagery.

## 6. iPhone/iPad LiDAR and ARKit outdoor accuracy (cm-level)

### Takeaway
Within its 5 m range, iPhone LiDAR is about ±1 cm on small objects and about ±10 cm on large scenes (Luetzenburg 2021). Relative accuracy of about 3–6 cm has been reported for small objects with the iPhone 13 Pro. Transportation studies are mixed: good for detecting ADA issues, unreliable for ramp slopes, and judged "not ready" for survey-grade pavement mapping. Accuracy drops with range and scene clutter, so the gain comes from getting the phone close to the curb (walking, or the curb-side of the car).

### Cited Findings
- Luetzenburg, Kroon & Bjørk (2021, Scientific Reports 11:22221), iPhone 12 Pro / iPad Pro LiDAR:
  - Objects with side length > 10 cm: absolute accuracy ±1 cm.
  - Coastal cliff scenes up to 130 × 15 × 10 m: ±10 cm.
  - Maximum range about 5 m. No difference between iPad and iPhone sensors.
  - [Luetzenburg et al. 2021](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8593014/)
- Tamimi (2022, Ohio State, ISPRS Archives XLIII-B2-2022) tested the iPhone 13 Pro against a total station, with gimbal and RTK GNSS integration. Search-result snippets cite "3–6 cm accuracy" for smaller objects. The paper stresses that this is relative accuracy and may not equal absolute accuracy. — [Tamimi 2022](https://isprs-archives.copernicus.org/articles/XLIII-B2-2022/303/2022/)
- A US transportation study on pavement mapping concluded that iPhone and iPad LiDAR sensors are not ready for precise and accurate mapping in transportation and surveying. It is older and used earlier devices. — [ROSAP dot/75722](https://rosap.ntl.bts.gov/view/dot/75722/dot_75722_DS1.pdf)
- Marshall et al. (2024, MPC 24-563): iPhone 13 Pro vs Trimble TX8 and field measurements was generally effective for ADA issue detection, but curb-ramp slope measurements were variable. Parked cars and vegetation caused significant gaps when scanning from the street. — [MPC 24-563](https://rosap.ntl.bts.gov/view/dot/87091)
- FHWA (FHWA-HRT-25-014) pocket-LiDAR curb-ramp case study: readings vary substantially with instrument precision, number of measurements, calibration, technique and measurement location. — [FHWA-HRT-25-014](https://highways.dot.gov/sites/fhwa.dot.gov/files//FHWA-HRT-25-014.pdf)
- iOSPointMapper (2025): sidewalk width accuracy improves markedly when restricted to within 5 m of the device. — [arXiv 2512.22392](https://arxiv.org/pdf/2512.22392)

### Inferences
- Expected width accuracy by capture mode for the Beirut setup (estimates combining the above, to be checked against our own DC/Beirut benchmarks):

  | Capture mode | Expected width error |
  |---|---|
  | Curb visible within about 3–5 m of the phone (walking, or curb-side through a gap) | about 2–5 cm |
  | Curb visible but beyond LiDAR range (photogrammetric/monocular depth from the car) | about 10–25 cm |
  | Mapillary single-image | about 25 cm MAE |
  | 12 cm orthophoto | about 15–35 cm |
  | Inferred behind a car with no observation | worse than all of the above |

- Ranking by gain per cost under Lebanon constraints:
  1. Free and already available: angle the phone(s) obliquely forward/back so each gap between cars shows more curb.
  2. Low cost: re-run car capture on Sunday or early morning on commercial streets. Run a small occupancy test first.
  3. Medium cost, highest accuracy: walk one block at a time with the iPhone only where the confidence layer flags a hidden curb.
  4. Free but decimetre-level: use multi-date Mapillary frames to observe the curb line where it was unoccluded in the past.
  5. Port pilot only: use the 12 cm orthophoto / Tile2Net curb line as an overhead constraint.
  6. Not feasible now: drones (permits suspended March 2026). A higher mast also does not reveal the curb behind cars (geometry, section 2).

### Gaps
- Full-text numbers from Tamimi 2022, Marshall et al. 2024 and iOSPointMapper 2025 could not be retrieved (PDF too large or only the abstract was available).
- No study found of a roof-mounted iPhone measuring sidewalk width from a moving car. The project's own DC benchmark is the only evidence for that mode.
