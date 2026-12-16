# Geometric and model-based completion of curbs / sidewalk edges hidden by parked cars

Scope: methods from mobile laser scanning (MLS), mobile mapping and road-boundary extraction that estimate a hidden curb, road boundary or sidewalk edge from its visible parts plus geometric priors. Our setup for comparison: iPhone Pro (LiDAR + ARKit VIO) on a car roof at 2.5-3 m, Beirut, dense parallel parking. We already fit a straight line per photo and plan a robust smooth curve per block.

## Q1. How do MLS / mobile-mapping papers extract curbs and road boundaries when parked cars occlude them?

### Takeaway
There are four families: (a) graph or least-cost-path linking of curb candidates with "virtual nodes" across empty areas; (b) rule-based segment linking with straight lines, Bezier curves or B-splines, gated by gap length, curvature and occluder evidence; (c) recursive tracking (Kalman filter on a polynomial curb model) that predicts through short occlusions; (d) learned completion (CNN/GAN inpainting of a 2D boundary raster, or point-cloud scene completion). Nearly all report completeness/correctness over whole datasets. Almost none report error inside the bridged sections alone.

### Cited Findings
**(a) Energy + least-cost path with virtual nodes (Xu, Wang, Zheng, arXiv 2016, "Road Curb Extraction from Mobile LiDAR Point Clouds")**
- Two steps: (1) an energy function built from voxel eigenvalues picks curb candidates (top 20% energy); (2) a least cost path model (LCPM) links the candidates into continuous curbs. Data term is 0 for candidate voxels and penaltyD for non-candidate voxels. Empty space with no voxels is filled with "virtual nodes" that cost penaltyV. A smoothness term uses penaltyS times the Euclidean distance between nodes. The search is limited to the principal direction of the candidates — [Xu et al. 2016, arXiv 1610.04673](https://arxiv.org/pdf/1610.04673)
- Occlusions by cars or pedestrians hold no points, so they are bridged through virtual nodes with a large penalty. A small occlusion is crossed by the optimal path. For a large occlusion the authors empirically conclude there is no curb when the share of candidate points falls below 0.04 — [Xu et al. 2016](https://arxiv.org/pdf/1610.04673)
- Missing curbs along straight roads are completed from neighbouring information. At intersections they "can only use a fixed curve based on the prior knowledge" to link curbs — [Xu et al. 2016](https://arxiv.org/pdf/1610.04673)
- Overall result: completeness 78.62% and correctness 83.29% at a 0.4 m distance parameter. Tested on a residential area (16.7 GB, 300 M points, many parked cars) and an urban area (20 M points) — [Xu et al. 2016](https://arxiv.org/pdf/1610.04673)

**(b) Rule-based segment linking**
- Zhao, Yan and Meng (Remote Sensing, 2021): curb candidates come from intensity (Otsu), elevation and slope filters on pseudo scan lines. RBNN clustering removes pseudo-boundary points from cars and people. Gaps are then reconnected with quadratic Bezier curves: straight lines for collinear gaps, curve fitting for non-collinear ones — [Zhao et al. 2021, Remote Sensing 13(12):2407](https://mdpi.com/2072-4292/13/12/2407)
- Results at a 0.5 m buffer: completeness 99.2% (left) / 99.8% (right), correctness 99.6% / 99.7%. Right-edge horizontal RMSE 0.060 m, vertical RMSE 0.014 m, maximum deviation about 0.1 m. Missed curb length was 0.8% / 0.2%, mainly from parked cars and objects above the curb. False extractions (0.4% / 0.3%) came from car undersides and stairs. Kumar et al.'s method reached only 65.4% completeness and 63.8% correctness on the same data — [Zhao et al. 2021](https://mdpi.com/2072-4292/13/12/2407)
- Google patent US9870437 (filed 2014, granted 2018; Pope and Stamos), "detecting and modeling curb curves in complex urban scenes":
  - It decides whether to join successive curb curves by comparing the endpoint distance D with lane width LW. D < LW makes a connection more likely. D > 2xLW makes it less likely. Gaps above about 6xLW may be rejected outright.
  - A B-spline is fitted across the gap, and the link is refused if its maximum curvature exceeds a threshold. Endpoint normals are also compared with the normal of the gap-closing line — [US9870437](https://patents.google.com/patent/US9870437)
- The same patent gives an occluder-evidence test. It counts vertical obstacles in front of the candidate connecting curve (between sensor and gap) and behind it, normalised by the number of scanlines (Pfront, Pback in 0-1):
  - High Pfront with low Pback means occluders such as parked cars hide the curb, so connect.
  - High Pback with low Pfront means a real break, such as a garage entrance, so do not connect.
  - Both low means open space, such as a turn, so do not connect.
  - No numeric thresholds and no confidence score for bridged sections are given — [US9870437](https://patents.google.com/patent/US9870437)

**(c) Kalman-filter tracking**
- CurbScan (CMU, ITSC 2020) tracks curbs with Kalman-filter prediction. The tracker was extended to "overcome missing detections due to temporary occlusions", fuses lateral distances from ultrasonic sensors, and uses camera+LiDAR obstacle detection to drop false curb points on obstacles. It reports >90% accuracy within 4.5-22 m on KITTI and 0-14 m on their own data, at about 10 ms per frame — [CurbScan, arXiv 2010.04837](https://arxiv.org/pdf/2010.04837.pdf); [CMU RI page](https://www.ri.cmu.edu/publications/curbscan-curb-detection-and-tracking-using-multi-sensor-fusion)
- MathWorks reference implementation: fit a 2nd-degree polynomial to curb points and update its parameters with a Kalman filter using a constant-velocity model. Tracking halts at road segments without curbs and restarts after them — [MathWorks curb detection example](https://www.mathworks.com/help/pointcloud/ug/curb-detection-in-lidar-point-cloud.html)
- Suleymanov, Kunze and Newman (ITSC 2019) project LiDAR to bird's-eye-view images, train networks to infer both visible and occluded road boundaries, then filter and track the curb segments over time. Quantitative results were not in the abstract I retrieved — [arXiv 1907.05375](https://arxiv.org/abs/1907.05375)

**(d) Learned completion**
- Wen et al. (ISPRS J., 2019) first extract MLS road boundaries and remove erroneous segments, then fill gaps with a CNN, then refine with centrelines derived from taxi GPS trajectories — [Wen et al. 2019 (Waterloo copy)](https://uwaterloo.ca/geospatial-intelligence/sites/default/files/uploads/files/2019-wen-etal-isprs.pdf) (the PDF was too large to fetch; method summary from search abstract)
- BoundaryNet (Ma et al., IEEE T-ITS, 2021) runs in stages:
  1. Curb-based extraction guided by the vehicle trajectory.
  2. U-Net denoising of boundary lines.
  3. CNN completion in 2D, inspired by line-drawing inpainting.
  4. A conditional DCGAN refinement that uses road centrelines from 50 cm satellite imagery.
  - Policy: regular and large gaps are filled, but "connection areas" such as driveway or bikeway junctions are deliberately left open — [Ma et al. 2021, BoundaryNet](https://uwaterloo.ca/geospatial-intelligence/sites/default/files/uploads/documents/2021-ma-etal-tits-boundarynet.pdf)
- BoundaryNet completion results:
  - Precision 89.89% / 96.06%, recall 91.40% / 92.23% and quality 82.88% / 88.86% on the HCIP and CRR datasets.
  - Averages: BoundaryNet precision 92.98%, recall 91.82%, quality 85.87%. Wen et al. on the same data: 91.03%, 89.82%, 83.56%.
  - Input boundaries were only 59% complete, yet recall still rose substantially.
  - On Paris-Lille-3D: precision 89.31%, recall 87.65%, quality 84.89%; recall rose by 29.33% — [BoundaryNet](https://uwaterloo.ca/geospatial-intelligence/sites/default/files/uploads/documents/2021-ma-etal-tits-boundarynet.pdf)
- BoundaryNet positional check after refinement (buffer-overlay statistics on part of CRR): miscoding (share of completed boundary outside the reference buffer) was 3.98% for "large gaps" and 4.55% for irregular structures at a 3 cm buffer. It dropped to 0% at 5 cm for large gaps and 0% at 7 cm for irregular structures. The authors say ground truth on curves is hard to annotate, so curved-section performance is underestimated — [BoundaryNet](https://uwaterloo.ca/geospatial-intelligence/sites/default/files/uploads/documents/2021-ma-etal-tits-boundarynet.pdf)
- BoundaryNet's own caveat: fences, low curbs and parapets make the curb-based extractor struggle. They suggest more scans from other directions — [BoundaryNet](https://uwaterloo.ca/geospatial-intelligence/sites/default/files/uploads/documents/2021-ma-etal-tits-boundarynet.pdf)
- SGC-Net (Feng et al., arXiv 2407.08290, 2024) targets gaps on roads, sidewalks and curbs from roadside parked vehicles. Training data is made by placing virtual vehicle models along road boundaries and ray-casting occluded scenes, then an end-to-end Scene Gap Completion Network fills them — [arXiv 2407.08290](https://export.arxiv.org/pdf/2407.08290) (full PDF too large to fetch; numbers not retrieved)

**Trajectory as a guide**
- Sui et al. (Open Geosciences, 2021) estimate the scanner ground trajectory from point density and slope and use it to guide boundary tracking. A search snippet says that with short occlusion length, the neighbouring boundary points keep the extracted boundary points correct and complete — [Sui et al. 2021](https://www.degruyterbrill.com/document/doi/10.1515/geo-2020-0264/html) (full text returned HTTP 405; snippet only); [ResearchGate entry](https://www.researchgate.net/publication/352299831_Extraction_of_road_boundary_from_MLS_data_using_laser_scanner_ground_trajectory)

### Inferences
- The method closest to our plan (robust smooth curve per block) is family (b): Bezier/B-spline bridging gated by gap length and curvature. The Google Pfront/Pback test is directly usable. We know where parked cars are (LiDAR/segmentation), so a gap with a car in front and a wall or sidewalk behind is a "bridge" gap. A gap with nothing in front is probably a real break (driveway, corner, alley), not an occluded curb.
- The Xu et al. least-cost-path model is a cheap global alternative to greedy linking. Its rule "too few candidates means no curb" is a usable quality gate.
- Learned completion (BoundaryNet, Wen) needs MLS-density training data and satellite centrelines. Its gains over rule-based linking are modest (about 2 points of precision and recall). It is not worth it for a pilot.

### Gaps
- No paper I found reports positional error restricted to the bridged (occluded) sections, broken down by gap length. Completeness/correctness are dataset-wide.
- SGC-Net's quantitative results and the Suleymanov et al. occluded-vs-visible results could not be retrieved; the PDFs were too large or not fetched.

## Q2. What geometric priors are used?

### Takeaway
The priors that appear in the literature are: local road direction (from the trajectory, from curb segments on either side of the gap, or from parked-car orientation); parked-vehicle geometry (dimensions, outer long edge of the bounding box lies on the curb side); lane width as the scale for gap gating; road centrelines from GPS traces or satellite imagery; building footprints (OSM, cadastre) for sidewalk labelling; and design standards. I found no paper that uses a fixed "car outer body plus curb gap" offset as a curb estimate, or OSM/lane-line offsets with reported curb accuracy.

### Cited Findings
- Liu et al. (Automation in Construction, 2022) use prior vehicle geometry of length 3-6 m, width 1.5-3 m, height 1.3-2.5 m and length/width ratio 1.5-3. From it they build an α-shape that separates true ground occlusions from empty non-ground areas, and they bound occlusion width by the vehicle bounding-box diagonal (max about 6.7 m) — [Liu et al. 2022](https://www.gdmc.nl/publications/2022/AiC_VehicleGroundOcculsionsMLS.pdf)
- Their curb-direction step works as follows (pure point-cloud operation):
  1. Take a 1 m buffer around the occlusion and rasterise it to a mean-elevation map.
  2. Mark cells with a height jump above 3 cm as curb candidates.
  3. Identify the vehicle bounding box's long edge closest to the occlusion centre as the curb-side ("outer") edge. The vehicle usually sits slightly towards the road centreline relative to its occlusion.
  4. Choose the curb areas nearest each vertex of that edge.
  5. Connect the two curb-area centres to get the local curb (road) direction — [Liu et al. 2022](https://www.gdmc.nl/publications/2022/AiC_VehicleGroundOcculsionsMLS.pdf)
- They report that a badly segmented vehicle box, or a car not parked parallel to the road, did not affect the curb-direction result. Failures happened in highly variable areas and at data-tile edges — [Liu et al. 2022](https://www.gdmc.nl/publications/2022/AiC_VehicleGroundOcculsionsMLS.pdf)
- Lane width as the scale for linking curb segments (D < LW likely, > 2xLW unlikely, > 6xLW reject). Lane width can be set per region — [US9870437](https://patents.google.com/patent/US9870437)
- Road centrelines as a completion prior: taxi GPS trajectories in Wen et al. 2019 ([Waterloo PDF](https://uwaterloo.ca/geospatial-intelligence/sites/default/files/uploads/files/2019-wen-etal-isprs.pdf)). Satellite-derived centrelines (D-LinkNet plus morphological thinning on 50 cm Google imagery) in BoundaryNet. For its ground truth, BoundaryNet added missing boundary points manually "based on the road design standards and actual road conditions" — [BoundaryNet](https://uwaterloo.ca/geospatial-intelligence/sites/default/files/uploads/documents/2021-ma-etal-tits-boundarynet.pdf)
- Xu et al. 2016 restrict the least-cost-path search to the principal direction of the candidate points (a local straightness prior). At intersections they use a fixed prior curve — [Xu et al. 2016](https://arxiv.org/pdf/1610.04673)
- Treccani et al. (ISPRS Archives, 2021) label sidewalk vs road using topological relations, including the OSM building footprint. OSM sometimes has missing buildings, and they suggest cadastre or topographic data instead. Errors were concentrated at corners and where parked cars occlude. They propose morphological gap closing (Balado et al. 2020) as the fix — [Treccani et al. 2021](https://isprs-archives.copernicus.org/articles/XLIII-B4-2021/243/2021/isprs-archives-XLIII-B4-2021-243-2021.pdf)
- Amsterdam (Pinhão et al., 2022) take full sidewalk width from the municipal topographic polygons (BGT) and use car-mounted LiDAR only for obstacles (0-2 m above the sidewalk). They note that BGT is incomplete or inaccurate for some objects. No width accuracy figures were found — [arXiv 2211.04108](https://arxiv.org/pdf/2211.04108); [openresearch.amsterdam](https://openresearch.amsterdam/en/page/89378/determining-accessible-sidewalk-width-by-extracting-obstacle)
- SD-map and OSM priors are used in autonomous-driving online mapping to improve occluded regions (e.g. arXiv 2408.01471, 2507.01397). OSM serves as a coarse road-skeleton prior in lane-level HD mapping (arXiv 2107.10972). None gives cm-level curb accuracy — [arXiv 2408.01471](https://ar5iv.labs.arxiv.org/html/2408.01471); [arXiv 2507.01397](https://arxiv.org/pdf/2507.01397); [arXiv 2107.10972](https://arxiv.org/pdf/2107.10972.pdf)

### Inferences
- For Beirut, the strongest cheap priors are: (1) local curb direction from visible curb pieces at both ends of the car row, as in Liu et al.; (2) the line of parked-car outer (curb-side) bounding-box edges or wheel contacts, which is parallel to the curb with a small offset. We could calibrate that offset on blocks where both are visible. This is our inference; no paper reports it as a direct estimator. (3) Building-facade lines, which run roughly parallel to the curb in a dense city.
- OSM in Lebanon is likely too coarse for cm-level offsets. Use it only for topology (which side of the road, block extents).

### Gaps
- No source found that quantifies "outer car edge + typical curb gap" as a curb estimator. Real-world parallel-parking curb gaps would need local calibration.
- No cm-level accuracy found for OSM or lane-marking offset priors.

## Q3. Which methods bridge gaps, how long a gap can be bridged, and with what error?

### Takeaway
The reported numbers suggest single-car gaps (about 3-6 m) can be bridged to about 5 cm with two visible anchors. Whole-dataset curb RMSE after linking is about 6 cm horizontal. Learned completion keeps completed boundaries inside a 5-7 cm buffer on the tested (mostly straight) sections. Longer gaps are handled by heuristics: lane-width multiples, candidate-density thresholds, curvature caps. I found no published curve of error vs gap length.

### Cited Findings
- Liu et al. 2022 reconstruct the ground under each parked car (occlusion width bounded by about 6.7 m; Balado et al. report a mean of 11.9 m² of ground hidden per car). Methods are cell-based linear interpolation along the curb direction, needing at least one reference point on each side, or point-based mathematical morphology. Against multi-temporal scans of the same street in Delft:
  - Linear interpolation: 0.045 m error in z and 0.051 m total.
  - Morphology: 0.048 m in z and 0.052 m total.
  - All vehicle occlusions were detected, and curb direction was correct in most occluded areas.
  - Interpolation is faster and gives even point density. Morphology needs more, and more evenly spread, reference points — [Liu et al. 2022](https://www.gdmc.nl/publications/2022/AiC_VehicleGroundOcculsionsMLS.pdf); [Balado et al. 2020](https://repository.tudelft.nl/record/uuid:8cd1ab25-68bb-4912-b41a-811bb51e3c53)
- Zhao et al. 2021: Bezier/straight-line gap bridging gives 6.0 cm horizontal RMSE and about 10 cm maximum deviation for the whole right curb, including bridged parts — [Zhao et al. 2021](https://mdpi.com/2072-4292/13/12/2407)
- BoundaryNet: after refinement, 0% of completed "large gap" boundaries lay outside a 5 cm buffer (3.98% outside 3 cm). Irregular structures needed 7 cm. The paper does not give gap lengths in metres for its "large gap" category in the text I extracted — [BoundaryNet](https://uwaterloo.ca/geospatial-intelligence/sites/default/files/uploads/documents/2021-ma-etal-tits-boundarynet.pdf)
- Gap-length limits in practice:
  - Lane-width multiples: < 1 LW likely, 1-2 LW intermediate, > 2 LW unlikely, > 6 LW rejected (US9870437). With 3-3.5 m lanes that is roughly 3, 7 and 20 m.
  - "No curb" if the candidate share in the region is below 0.04 (Xu et al. 2016).
  - Sui et al. note that correctness is kept only for short occlusions.
  — [US9870437](https://patents.google.com/patent/US9870437); [Xu et al. 2016](https://arxiv.org/pdf/1610.04673); [Sui et al. 2021 snippet](https://www.researchgate.net/publication/352299831_Extraction_of_road_boundary_from_MLS_data_using_laser_scanner_ground_trajectory)
- Balado et al. (ISPRS Annals, 2020) detect ground occlusions in segmented MLS rasters using connectivity and the hit-or-miss transform. Cars caused 80.6% of occlusions, with 11.9 m² average hidden ground per car and 99.6% detection and labelling accuracy (Vigo and Paris) — [Balado et al. 2020](https://repository.tudelft.nl/record/uuid:8cd1ab25-68bb-4912-b41a-811bb51e3c53)

### Inferences
- Simple geometry (our calculation, not from a source): a straight chord across a gap of length L on a curb of radius R misses the arc by the sagitta s ≈ L²/(8R).
  - L = 10 m, R = 100 m: s ≈ 12.5 cm.
  - L = 20 m, R = 200 m: s ≈ 25 cm.
  - L = 40 m, R = 500 m: s ≈ 40 cm.
  - A tangent-continuous spline (cubic Hermite or B-spline using the end directions) removes most of this on constant-curvature arcs. Straight-line bridging is fine only on straight blocks.
- Our setup adds VIO drift along the block. ARKit drift over tens of metres can be decimetre-scale, which may exceed the interpolation error on straight blocks. Bridging should be done in a frame where both anchor ends are well registered (same ARKit session, or after GNSS/loop alignment).
- Reasonable expectation for Beirut, our inference:
  - Single-car gaps (≤ 6 m) on straight curbs with anchors on both sides: about 5-10 cm, matching Liu/Zhao.
  - 2-4 car gaps (10-25 m) on straight blocks: about 10-20 cm.
  - Longer gaps, or any gap through a bend or a curb that changes offset (bus bays, kerb build-outs, driveways): unreliable, so flag them.

### Gaps
- No study reports bridged-section error as a function of gap length or curvature. The numbers above are dataset-wide or per-occlusion means.
- BoundaryNet's metre definition of "large gaps" was not found in the extracted text.

## Q4. How are vertical planes (walls, fences, facades) used to recover a sidewalk back edge whose base is hidden?

### Takeaway
The literature uses building footprints or facade planes mainly as a topological boundary (sidewalk lies between curb and building) rather than as a measured back edge. Facade planes extracted from MLS by RANSAC/Hough can be intersected with the ground plane to give a base line. I found no paper that reports cm accuracy for a sidewalk back edge recovered this way.

### Cited Findings
- Treccani et al. 2021 use the OSM building footprint in topological rules to label sidewalks. They note that OSM gaps hurt results and suggest cadastre or topographic data instead — [Treccani et al. 2021](https://isprs-archives.copernicus.org/articles/XLIII-B4-2021/243/2021/isprs-archives-XLIII-B4-2021-243-2021.pdf)
- Hammoudi et al. (CMRT 2009) extract facade planes and building footprints from mobile-mapping point clouds with Hough transform, k-means and RANSAC. They describe mobile mapping as able to give footprints "with very high accuracy and details" but give no numeric accuracy in the snippet — [Hammoudi et al. 2009](https://pia.tum.de/isprs/cmrt09/pub/CMRT09_Hammoudi_et_al.pdf)
- Rottmann, Haunert and Dehbi (ISPRS Annals 2022) extract footprints from terrestrial and drone laser scans by kernel density estimation, with IoU 0.930-0.998 against authoritative and VGI footprints. That is an overlap metric, not a cm edge error — [Rottmann et al. 2022](https://isprs-annals.copernicus.org/articles/X-4-W2-2022/233/2022/isprs-annals-X-4-W2-2022-233-2022.pdf)
- BoundaryNet treats fences and parapets as road-boundary patterns that its curb extractor handles poorly — [BoundaryNet](https://uwaterloo.ca/geospatial-intelligence/sites/default/files/uploads/documents/2021-ma-etal-tits-boundarynet.pdf)
- Amsterdam's approach skips back-edge sensing altogether. It takes the sidewalk polygon from the topographic map (BGT) and uses LiDAR only for obstacles — [arXiv 2211.04108](https://arxiv.org/pdf/2211.04108)

### Inferences
- With the iPhone LiDAR, a facade or wall is usually visible above the car roofline even when its base is hidden. Two steps recover the back edge:
  1. Fit a vertical plane (RANSAC on points with near-horizontal normals, 0.5-3 m above ground).
  2. Intersect it with the sidewalk ground plane, fitted from any visible sidewalk patch or extrapolated from the curb-top height.
- Facades are long and planar, so they also give a strong direction prior for the curb across the same block.
- Plinths, steps, shop ramps, recessed doorways and balconies make the facade plane differ from the walkable back edge. Accept the plane only where its ground intersection agrees with visible sidewalk-edge points at the block ends.

### Gaps
- No cm-level accuracy found for sidewalk back edges derived from facade or ground plane intersection under occlusion.

## Q5. What uncertainty estimates or quality flags do these methods give for interpolated sections?

### Takeaway
Explicit per-section uncertainty is rare. The methods mostly give a binary connect/do-not-connect decision, or density and penalty thresholds. Kalman tracking gives a covariance that grows during prediction, but the curb papers I reviewed do not report it as an output flag.

### Cited Findings
- US9870437 produces a connect/do-not-connect decision from endpoint distance vs lane width, spline curvature, normal agreement and the occluder ratios Pfront/Pback. It describes no confidence score for synthesised sections — [US9870437](https://patents.google.com/patent/US9870437)
- Xu et al. 2016 use a large virtual-node penalty and a minimum candidate share (0.04), below which no curb is output. This is a quality gate, not an uncertainty measure — [Xu et al. 2016](https://arxiv.org/pdf/1610.04673)
- BoundaryNet decides whether a gap should be filled at all (regular and large gaps yes, connection areas no) and evaluates with buffer miscoding at 3, 5 and 7 cm. No per-segment confidence is output — [BoundaryNet](https://uwaterloo.ca/geospatial-intelligence/sites/default/files/uploads/documents/2021-ma-etal-tits-boundarynet.pdf)
- The Kalman trackers (CurbScan; the MathWorks polynomial plus constant-velocity KF) predict through occlusions. The MathWorks example stops tracking on curbless segments and restarts after them — [CurbScan](https://arxiv.org/pdf/2010.04837.pdf); [MathWorks](https://www.mathworks.com/help/pointcloud/ug/curb-detection-in-lidar-point-cloud.html)
- Liu et al. 2022 validate against multi-temporal scans (a later pass with the cars gone). This is a practical way to measure interpolation error, not a per-section flag — [Liu et al. 2022](https://www.gdmc.nl/publications/2022/AiC_VehicleGroundOcculsionsMLS.pdf)

### Inferences
- Proposed flag scheme for our pipeline (inference; it combines the cited ideas):
  - **Measured**: the curb was observed in this photo.
  - **Bridged-short**: gap ≤ 6 m, anchors visible on both sides, Pfront high (a car is present), direction agreement within a few degrees. Expected error about 5-10 cm.
  - **Bridged-long**: gap 6-25 m on a straight block, with facade or car-line direction agreement. Expected error about 10-20 cm.
  - **Extrapolated / unreliable**: one-sided anchor, gap > 25 m, a bend, or Pfront low (probably a real break such as a driveway or corner).
- Compute a numeric sigma for the bridged sections. One way is a Gaussian-process or Kalman smoother along the block, whose posterior variance grows mid-gap. Another is bootstrapping the robust curve fit.
- Validate as Liu et al. did: re-drive a sample of blocks at a low-parking time (early Sunday morning) and score the bridged sections against the curb observed in that pass. This gives a true error-vs-gap-length curve, which the literature lacks.

### Gaps
- No reviewed curb paper publishes per-segment uncertainty for interpolated sections, or a calibrated error-vs-gap-length model.
