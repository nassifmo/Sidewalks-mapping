# Sidewalk obstructions: detection, 3D placement, clear walking width

Scope: find obstructions in street images (iPhone car-roof video with ARKit + LiDAR to about 5 m; Mapillary), place each one across the sidewalk (distance from curb), and compute the clear walking width. Research done 2026-12-16 within an 18-call budget. Some numbers were not checked against full texts. Each one is marked where that is the case.

## 1. Which detectors (2023-2026) suit Beirut obstruction classes?

### Takeaway
No published benchmark tests open-vocabulary detectors on poles, signs, bins or similar street furniture. In other domains, Grounding DINO is the most accurate zero-shot detector, YOLO-World is the fastest, and OWLv2 sits in between. SAM 3 (Nov 2025) clearly beats all of them on open-vocabulary benchmarks. Zero-shot recall on unfamiliar domains is often poor. The proven route is: an open-vocabulary model auto-labels a few hundred Beirut frames, a person checks them, then a small closed-set YOLO/RT-DETR model is fine-tuned on them.

### Cited Findings
- SAM 3 (Meta, arXiv 20 Nov 2025; ICLR 2026) does "Promptable Concept Segmentation". It finds, segments and tracks every instance that matches a short text phrase or an image example. Zero-shot mask AP on LVIS is 48.8, against 38.5 for the previous best. It is more than 2x better than baselines on the SA-Co benchmark. A "presence head" separates recognising a concept from localising it, which helps with negative or closely related prompts — [arXiv 2511.16719](https://arxiv.org/abs/2511.16719v1); [Meta AI](https://ai.meta.com/research/publications/sam-3-segment-anything-with-concepts/); [ICLR 2026 poster](https://iclr.cc/virtual/2026/poster/10007181)
- SAM 3 speed: about 30 ms per image with 100+ objects on an H200 (from a third-party README, not checked). A GitHub mirror mentions a SAM 3.1 release in March 2026 (not checked) — [SAM 3 README mirror](https://huggingface.co/datasets/ChipYTY/segmamba/blob/main/source_code/sam3/README.md)
- Zero-shot comparison (underground mine people, 2026): Grounding DINO AP50 0.511 > OWLv2 0.425 > YOLO-World 0.340 > OWL-ViT 0.248. YOLO-World ran at 81 FPS, Grounding DINO at 2.35 FPS — [MDPI Sensors 2026](https://www.mdpi.com/1424-8220/26/17/5646)
- Aerial images (2026): the best model, OWLv2, reached only 27.6 % F1 across 80 categories. Grounding DINO and YOLO-World had high precision but very low recall — [arXiv 2601.22164](https://arxiv.org/pdf/2601.22164)
- Roboflow RF100-VL zero-shot: Grounding DINO 15.7 mAP, OWLv2 13.6 mAP. Zero-shot accuracy on varied real-world datasets is low — [Roboflow blog](https://roboflow.com/blog/best-zero-shot-open-vocabulary-detection-models)
- Under distribution shift, Grounding DINO is the most robust (34.7) vs YOLO-World 24.6 and OWL-ViT 22.8 — [arXiv 2405.14874](https://arxiv.org/html/2405.14874v3)
- On a roadside-infrastructure benchmark (Wuhan), a Grounding DINO variant led zero-shot results ahead of YOLO-World and OV-DINO. The metric was unclear in the snippet — [arXiv 2601.10551](https://arxiv.org/pdf/2601.10551)
- Mask2Former reports Mapillary Vistas panoptic/semantic results only as overall scores. No per-class pole/sign/bin IoU was found. Another urban dataset shows Mask2Former doing much worse on thin or rare classes such as "bicycle" and "stairs" — [Mask2Former arXiv 2112.01527](https://arxiv.org/pdf/2112.01527); [MESSI arXiv 2505.08589](https://arxiv.org/pdf/2505.08589)
- Sidewalk work: ACAMAI (Moreira et al., IET Smart Cities, 2025) runs a YOLO detector on 2D sidewalk views, then a second stage scans 360° panoramas to map accessibility constraints. The full text was blocked (403), so no numbers — [IET Smart Cities 2025](https://doi.org/10.1049/smc2.70020)
- Project Sidewalk classifiers (Duan et al., ASSETS 2022, HRNet-W48, one binary classifier per label type including Obstacle) averaged 76.8 % recall and 77.1 % precision across label types in Columbus, with no Columbus training data — [Duan ASSETS 2022](https://makeabilitylab.cs.washington.edu/media/publications/Duan_ScalingCrowdAiSidewalkAccessibilityAssessmentsInitialExperimentsExaminingLabelQualityAndCrossCityTrainingOnPerformance_ASSETS222022.pdf)
- Liu et al. (ASSETS 2024) benchmark 33 fine-grained sidewalk tags in 4 categories, including obstacle, using DINOv2 and ViT-CLIP. Some tags reach high precision and recall. Bigger but noisier training data hurt performance — [Liu ASSETS 2024](https://makeabilitylab.cs.washington.edu/media/publications/Liu_TowardsFineGrainedSidewalkAccessibilityAssessmentWithDeepLearningInitialBenchmarksAndAnOpenDataset_ASSETS2024.pdf)

### Inferences
- Our 25 % precision / 10 % recall on poles is far below Project Sidewalk's 77/77 classifier numbers. Possible causes: the wrong model type (thin objects) or no Beirut fine-tuning. Suggested route: SAM 3 (or Grounding DINO 1.5/1.6) with Beirut prompts ("utility pole", "street light pole", "parked motorcycle", "generator", "AC unit", "planter", "vendor cart") to pre-label about 300-800 frames → quick human check → fine-tune YOLO11-s/m-seg or RT-DETR. Both fit easily in 8 GB VRAM and run in real time. This matches the team's automation-first preference: people only check labels, they don't draw them.
- Use segmentation masks, not boxes. The bottom edge of the mask gives the ground contact line and the footprint width, which boxes do not.
- Poles are thin. Detecting them at 1080p+ or with tiling (SAHI-style slicing) should raise recall. This is a standard trick; no source found in this session.

### Gaps
- No street-furniture-specific mAP for YOLO11/12, RT-DETR, YOLO-World, OWLv2, Florence-2 or SAM 3 was found. Per-class Vistas IoU for pole/sign/bin was not found in sources.
- Per-tag obstacle numbers from Liu 2024 could not be extracted (the PDF was too large to fetch).
- Grounding DINO 1.5/1.6 and Florence-2 were not checked against sources in this session.

## 2. Placing objects in 3D and removing duplicates across frames

### Takeaway
Three methods, from best to worst: (a) iPhone LiDAR / ARKit depth for objects within about 5 m (cm-level error); (b) ground-contact point plus known camera height and a ground plane, whose error grows quickly with distance; (c) triangulating across views, which only reaches about 2 m in street-view imagery studies. Duplicate objects across frames are merged by clustering their world positions.

### Cited Findings
- iPad Pro 2020 LiDAR: depth standard deviation < 0.5 cm across the effective range of 0.2-5 m — [Aalto thesis 2021](https://aaltodoc.aalto.fi/server/api/core/bitstreams/3e6fc65b-6e0e-4471-9e25-6b27c8f31d72/content)
- iPhone 12 Pro LiDAR: ±1 cm absolute accuracy for objects with sides > 10 cm. Maximum range is about 5 m. Point density drops from about 7,225 pts/m² at 25 cm to about 150 pts/m² at 2.5 m. Large scenes reach ±10 cm — [Luetzenburg et al., Sci Rep 2021](https://link.springer.com/10.1038/s41598-021-01763-9)
- iPhone 12 Pro exterior scans read 0.9-9.3 cm small, with repeatability SD of 1.8-5.8 cm — [SAE 2021-01-0891](https://saemobilus.sae.org/content/2021-01-0891)
- iPhone 13 Pro ARKit distance methods: average error < ±2.5 cm at the image centre, except a CoreML depth method, which was worse at 2-3 m — [PMC10939328](https://pmc.ncbi.nlm.nih.gov/articles/PMC10939328)
- Apple: the accuracy of each depth value depends strongly on the ARKit confidence level, so use the confidence map — [Apple Developer Forums](https://developer.apple.com/forums/thread/650321)
- Ground-plane (homography) mapping: error grows roughly with the square of the true distance — [arXiv 2604.10805 (2026)](https://arxiv.org/pdf/2604.10805)
- A higher camera gives better ground-geometry depth. At 5 m the error was 162 / 111 / 82 cm at camera heights of 0.5 / 0.8 / 1.2 m (simulated, people) — [MetricPose arXiv 2611.08954](https://arxiv.org/pdf/2611.08954)
- Ground contact points are pixels you can see directly, so they are easier to localise than the bottom of a 3D box — [Ground Plane Matters, arXiv 2211.01556](https://ar5iv.labs.arxiv.org/html/2211.01556)
- Triangulating poles and traffic lights from Google Street View: 95 % confidence interval of about 2 m, close to single-frequency GPS — [Krylov et al., Remote Sensing 2018 / arXiv 1708.08417](https://arxiv.org/pdf/1708.08417)
- Line-of-bearing positioning of street objects from street-view images. The average baseline between neighbouring views was 7.21 m. The authors claim better accuracy than earlier line-of-bearing methods (cm figure not seen) — [Self-adaptive constrained LOB](https://www.researchgate.net/publication/359902900_Automatic_Positioning_of_Street_Objects_Based_on_Self-Adaptive_Constrained_Line_of_Bearing_from_Street-View_Images)
- Pole recognition in mobile laser scanning: 97.4 % accuracy on correctly segmented objects. Street lights: 86 % detection and 97 % accuracy — [MLS pole algorithm](https://www.researchgate.net/publication/259135508_An_algorithm_for_automatic_detection_of_pole-like_street_furniture_objects_from_Mobile_Laser_Scanner_point_clouds); [Street light poles MLS](https://www.researchgate.net/publication/320072649_DETECTION_OF_STREET_LIGHT_POLES_IN_ROAD_SCENES_FROM_MOBILE_LIDAR_MAPPING_DATA_FOR_ITS_APPLICATIONS)

### Inferences
- From a car, the near sidewalk (curb at about 1.5-3 m) is inside LiDAR range. Position objects by taking the median LiDAR depth inside the object mask (high-confidence pixels only). Expected error is about 1-5 cm locally. The total error is then set by ARKit drift and GPS anchoring, not by the depth.
- Beyond 5 m (the far side of wide sidewalks, building-side objects), fall back to the ground contact point with camera height. Our roof camera is about 1.5-2 m high, which is better than the 1.2 m case above. Expect about 10-50 cm error at 5-10 m (an estimate from the quadratic growth; not measured).
- Remove duplicates by projecting every detection into ARKit world coordinates, then clustering per class (for example DBSCAN with eps about 0.5 m for poles, 1.5 m for cars), with a minimum of 2-3 frames to keep a cluster. Each cluster's median gives one object. Requiring several frames also removes one-off false positives, which should help precision.
- Measure the distance to the curb inside the same frame, from the object to the detected curb line. Same-frame relative distances avoid most of the GPS error.

### Gaps
- No published iPhone-LiDAR street-furniture positioning study with error in cm was found.
- No source gave ARKit drift per 100 m for vehicle-mounted iPhones.

## 3. Measuring object footprint and clear walking width

### Takeaway
Only a few pipelines compute obstacle-free width from start to finish. The main one is Amsterdam's (ASSETS'22 workshop, point clouds), built on the NYC Sidewalk Widths method. Neither reports accuracy numbers. VLMs that estimate width directly from images are not reliable: about ±1 m intervals, and they always overestimate.

### Cited Findings
- Amsterdam pipeline (Pinhão, Eijgenstein, Gornishka et al., 2022, ASSETS'22 workshop). Steps: find static obstacles by comparing two point-cloud scans → keep points from ground level to 2 m (so overhanging trees and bushes count) → build 2D obstacle polygons, plus terraces and trees from city registries → full width from the municipal topographic map → compute paths around the obstacles and record the narrowest width. The width method follows the Sidewalk Widths NYC project. Code: Amsterdam-AI-Team/Urban_PointCloud_Sidewalk_Width. No accuracy numbers given — [arXiv 2211.04108](https://arxiv.org/pdf/2211.04108); [ar5iv](https://ar5iv.labs.arxiv.org/html/2211.04108); [openresearch.amsterdam](https://openresearch.amsterdam/en/page/89378/determining-accessible-sidewalk-width-by-extracting-obstacle)
- Amsterdam labelling guide: obstacles leaving less than about 1.2 m are worth labelling, minimum clear space is 90 cm, and a door is about 80 cm (guidance only) — [City of Amsterdam slides](https://docs.google.com/presentation/d/1OScoUKN2djjXluDQ1jGECAeZIVB4-NL2Uf2YNwE-ENk/htmlpresent)
- Amsterdam says some small objects (the "Amsterdammertjes" bollards) are missing from registries, so it is researching point-cloud object detection to fill the gap — [openresearch.amsterdam](https://openresearch.amsterdam/en/id/81921)
- VLM width (Lieu, Morra, Ratti et al., MIT Senseable, arXiv Sept 2026). 514 Seoul images with field-measured ground truth, 4 VLMs, conformal prediction. Width was the most informative attribute, but the best model's mean interval half-width was about 1.0 m. All models overestimated width. Uncalibrated intervals covered only 17-47 % of true values. No attribute was precise enough for compliance checks — [arXiv 2609.17882](https://arxiv.org/abs/2609.17882)
- MIT Senseable (Royal Society 2024): static obstacles reduce effective width, and width is one of the most important accessibility factors — [Morra et al. 2024](https://senseable.mit.edu/papers/pdf/20241110_Morra-etal_MappingSidewalks_RoyalSociety.pdf)
- Another method estimates sidewalk width from two camera pitch angles using Canny edges and trigonometry, with a wheelchair clear-width case study — [Mapping sidewalks from street view images](https://www.researchgate.net/publication/373606813_Mapping_sidewalks_on_a_neighborhood_scale_from_street_view_images)
- Passability depends on the person. Using Project Sidewalk images and responses from people using different mobility aids, at least 80 % of respondents agreed in only 36 of 260 image-aid cells — [arXiv 2611.19839](https://arxiv.org/pdf/2611.19839)

### Inferences
- Suggested width algorithm for us. Per frame (or per 1 m slice along the sidewalk): sidewalk polygon (curb line to building line) minus the footprints of obstacles in the 0-2 m height band, each with a small buffer. The clear width is the widest free gap across the slice. The segment's clear width is the narrowest slice, and that is what gets reported ("narrowest point"). Same idea as Amsterdam and NYC, but per slice instead of over a city-wide polygon.
- Footprint width: take the mask's ground contact line (bottom pixels of the mask), project both ends to 3D (LiDAR or ground plane), and measure the distance. Simple shapes like poles can use the mask width at the base. Overhangs (AC units, signs below 2.1 m, tree branches) need the full mask's 3D extent, not just the base.
- Report clear width with a confidence flag, as the existing Beirut width layer already does.

### Gaps
- No published image-based pipeline (non-LiDAR) for clear width with measured accuracy against field data was found.
- The full NYC Sidewalk Widths method and its validation were not checked in this session.

## 4. Clear-width standards (ADA, global, Lebanon, OSM)

### Takeaway
Use thresholds of 0.9 m (absolute minimum, one wheelchair), 1.2 m (comfortable, used in Beirut research), 1.5 m (wheelchair passing/turning) and 1.8 m (Global Street Design Guide minimum, two wheelchairs passing). No legally binding Lebanese width standard was found. UNDP's Lebanon NMT guidelines exist but their width table was not checked.

### Cited Findings
- Global Street Design Guide (GDCI/NACTO): recommended minimum clear path 1.8 m, wide enough for two wheelchair users to pass. 2.4 m on neighbourhood main streets. Ranges: 1.8-2.4 m residential, 2.4-4.5 m downtown/commercial — [GSDG key terms](https://globaldesigningcities.org/publication/global-street-design-guide/resources/key-terms/); [GSDG geometry](https://globaldesigningcities.org/publication/global-street-design-guide/designing-streets-people/designing-for-pedestrians/sidewalks/geometry/); [GSDG design guidance](https://globaldesigningcities.org/publication/global-street-design-guide/designing-streets-people/designing-for-pedestrians/sidewalks/design-guidance/)
- Beirut: a City Form Lab (MIT) and AUB study used 1.2 m as the minimum comfortable passing width and found about 20 % of Beirut sidewalks narrower than that — [Sevtsuk, Community Streets report (Dar)](https://edge.sitecorecloud.io/daralhandas9921-dargroupcor87ce-prod-3847/media/Project/dargroup/dargroup/Insights/Report_Community-Streets_Prof-Sevtsuk.pdf); [DSpace@MIT](https://dspace.mit.edu/handle/1721.1/156355)
- UNDP "Guidelines for Non-Motorized Transport (NMT) Planning and Design in Lebanon": a framework for municipalities (PDF about 49 MB; width figures not checked) — [UNDP Lebanon](https://www.undp.org/lebanon/publications/guidelines-non-motorized-transport-nmt-planning-and-design-lebanon)
- Other Lebanese sources: Inclusive Street Guidelines (Lebanese Center for Policy Studies, 2022); the Jeanne d'Arc Street walkability project, which reviewed Lebanese and European guidelines — [LCPS Inclusive Street Guidelines](https://lebanesestudies.com/wp-content/uploads/2022/06/Inclusive-Street-Guidelines-Towards-Improving-Pedestrian-Paths.pdf); [Jeanne d'Arc lessons](https://daleel-madani.org/sites/default/files/Resources/6.Improving_Walkability_Beirut_Lessons_from_Jeanne_dArc_Street%5B1%5D.pdf)
- US FHWA reference: 2.4 m (8 ft) sidewalks near schools and shopping districts — [FHWA ch. 9](https://www.fhwa.dot.gov/publications/research/safety/pedbike/05085/chapt9.cfm)
- OSM tagging: `sidewalk:left|right|both:width=*` (also `est_width`), `sidewalk:*:surface`, `sidewalk:*:kerb`, `sidewalk:both:wheelchair=*`. Kerbs are nodes with `barrier=kerb` + `kerb=*`. Taginfo showed `sidewalk:width` used more than `width:sidewalk`. The tagging list advises recording conditions you can see (kerb, barrier, width, surface) rather than only `wheelchair=no` — [OSM wiki Sidewalk](https://wiki.openstreetmap.org/wiki/Sidewalk); [Key:sidewalk](https://Wiki.openstreetmap.org/wiki/Key:sidewalk); [Tagging list 2017](https://lists.openstreetmap.org/pipermail/tagging/2017-December/034382.html); [OpenSidewalks mapping rules](https://tcat.cs.washington.edu/wp-content/uploads/OpenSidewalks_mapping_rulesForMapping.pdf)
- OpenSidewalks schema: a proposed open pedestrian-network standard that is roughly OSM-compatible. Sidewalks are drawn as separate centreline ways (`footway=sidewalk`) — [OpenSidewalks-Schema GitHub](https://github.com/OpenSidewalks/OpenSidewalks-Schema); [OSW schema 2024](https://sidewalks.washington.edu/2024/05/30/schema)

### Inferences
- Output tags per sidewalk way: `width=*` (full), plus a project-specific `width:clear=*` or `est_width` for the narrowest clear width (`width:clear` is not an established OSM key, so check before uploading). Obstacles go on point nodes (`barrier=bollard|block`, `highway=street_lamp`, `power=pole`, `natural=tree`, `amenity=waste_basket`, `man_made=...`).
- ADA values (0.915 m minimum continuous clear width; 1.525 m passing space every 61 m) are well known but were not fetched in this session. Cite the US Access Board ADA Standards §403.5 / PROWAG R302.3 directly.

### Gaps
- No Lebanese law or Beirut municipal code with a binding sidewalk width was found. No Arab-region standard (e.g. Abu Dhabi UPC Urban Street Design Manual, Dubai) was checked.
- UN-Habitat / WHO / ISO 21542 clear-width values were not checked.
- The exact width field name in the OpenSidewalks schema was not confirmed.

## 5. Temporary vs permanent obstructions, and existing automatic audit projects

### Takeaway
Studies mostly separate the two in one of two ways: comparing repeated scans (Amsterdam keeps objects present in both scans as "static"), or class rules (cars, bikes and people count as temporary). For Beirut, parked cars and motorbikes on sidewalks are long-lasting enough to map. Map them as a separate "frequent temporary" layer and report two clear widths: permanent-only and observed.

### Cited Findings
- Amsterdam finds static obstacles by change detection between two separate point-cloud scans. Objects in both scans are treated as static, and moving or temporary things drop out — [arXiv 2211.04108](https://ar5iv.labs.arxiv.org/html/2211.04108)
- The MIT VLM width study told models to exclude temporary obstacles (parked bikes, pedestrians, signs, poles, benches, vegetation, street furniture) when estimating "clear usable width" — [arXiv 2609.17882](https://arxiv.org/pdf/2609.17882)
- Project Sidewalk: a crowdsourcing tool that labels Obstacles, Surface Problems and missing curb ramps in Google Street View. More than 300k images labelled across cities. Its deep-learning models reach about 77 % precision and recall without training on the target city — [Project Sidewalk / arXiv 2206.13677](https://arxiv.org/pdf/2206.13677); [Duan 2022](https://makeabilitylab.cs.washington.edu/media/publications/Duan_ScalingCrowdAiSidewalkAccessibilityAssessmentsInitialExperimentsExaminingLabelQualityAndCrossCityTrainingOnPerformance_ASSETS222022.pdf)
- Earlier Project Sidewalk deep-learning baseline: Weld et al., ASSETS 2019 — [Weld 2019](https://www.semanticscholar.org/paper/Deep-Learning-for-Automatically-Detecting-Sidewalk-Weld-Jang/48fc79059aecbe211fe15aaca6c96d2dff7650fc)
- Earlier crowd + Google Street View work (CHI 2016) — [CHI 2016](https://chi2016.acm.org/wp/wp-content/uploads/2016/03/06-Crowdsourcing-Sidewalk-Accessibility.pdf)
- A Stanford CS231n project (2025) detects sidewalk hazards in low visibility — [CS231n 2025](https://cs231n.stanford.edu/2025/papers/text_file_840585357-CS_231N_Project_Final_Adrian_Adegbesan___Sathvik_Nori.pdf)

### Inferences
- Classes for Beirut: permanent (pole, tree, sign post, bollard, fixed planter, steps/ramp, fixed kiosk, AC unit or generator that is fixed in place); semi-permanent (generator, vendor stall, movable planter, bins); temporary (parked car, motorbike, person, delivery goods). Attach `seen_count` and the dates of each pass. When the team drives the same street twice, an object seen on both passes moves up a level (the Amsterdam method in a simpler form).
- Report `clear_width_permanent` (only permanent objects subtracted) for infrastructure planning, and `clear_width_observed` (everything subtracted) for real-world accessibility. Parked cars on sidewalks are a known Beirut problem, and the gap between the two numbers measures it.

### Gaps
- No "Sidewalk Score" project with accuracy numbers was found. No Seattle automated obstacle-mapping accuracy was found beyond Project Sidewalk.
- No study measured how often temporary obstructions recur (e.g. % of days a sidewalk spot is blocked).
