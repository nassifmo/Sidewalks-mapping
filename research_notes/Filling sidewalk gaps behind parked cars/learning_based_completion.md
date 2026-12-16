# Learning-based completion of sidewalk/curb hidden by parked cars (amodal segmentation, amodal BEV, inpainting / object removal)

Scope note: these notes cover AI methods that "see behind" cars. Two families must be kept apart throughout:
- **Propagation (real observations):** fills a hidden pixel with something a camera actually saw from another position (video flow propagation, multi-view 3D reconstruction such as NeRF/Gaussian splatting where the area was seen in other frames).
- **Hallucination (learned priors):** fills a hidden pixel with what is statistically likely (amodal segmentation of stuff, amodal BEV layout, diffusion inpainting, single-image inpainting).
Only the first family can produce a width measurement that is evidence; the second produces a plausible guess.

Research budget note: about 20 tool calls; numbers below were read from the paper text (PDFs extracted locally) unless marked otherwise.

## 1. Amodal semantic / amodal panoptic segmentation (KITTI-360-APS, BDD100K-APS, Amodal Cityscapes): can it predict sidewalk/road behind cars?

### Takeaway
The standard amodal panoptic task (APSNet, PAPS) does **not** predict road or sidewalk behind cars at all: stuff classes are labelled only where visible, and only "thing" classes (cars, people) get amodal masks. Amodal Cityscapes (2022) is the one road-scene dataset that asks for the hidden ground class behind inserted occluders, but it is a small baseline and gives no metric (cm) output. None of these give a trustworthy width.

### Cited Findings
- Amodal panoptic segmentation was introduced at CVPR 2022 (Mohan and Valada) with APSNet as baseline and two metrics, APQ and APC; datasets KITTI-360-APS (9 sequences, 61,168 images) and BDD100K-APS (15 sequences x 202 images). — [Amodal Panoptic Segmentation, arXiv 2202.11542](https://arxiv.org/abs/2202.11542); [project/leaderboards](https://amodal-panoptic.cs.uni-freiburg.de/)
- Task definition (quoted from the follow-up PAPS paper): the goal is "pixel-wise semantic segmentation labels of the visible amorphous regions of stuff classes (e.g., road, vegetation, sky, etc.), and the instance segmentation labels of both the visible and occluded countable object regions of thing classes (e.g., cars...)". So road/sidewalk under a parked car is not a target of this task. — [PAPS: Perceiving the Invisible, arXiv 2205.14637](https://arxiv.org/pdf/2205.14637)
- Reported validation scores (Table I of PAPS, all %): on KITTI-360-APS, APSNet APQ 42.9 / APC 59.0 (stuff APQ_S 46.7, things APQ_T 36.9); PAPS APQ 44.6 / APC 61.4 (APQ_S 47.5, APQ_T 40.1). On BDD100K-APS, APSNet APQ 46.3 / APC 47.3; PAPS APQ 48.7 / APC 50.4. — [arXiv 2205.14637](https://arxiv.org/pdf/2205.14637)
- Amodal Cityscapes (Breitenstein and Fingscheidt, IEEE IV 2022) proposes a generic way to generate amodal semantic segmentation training data by pasting occluders into Cityscapes, with an ERFNet baseline; code regenerates the dataset. — [arXiv 2206.00527](https://arxiv.org/abs/2206.00527); [GitHub ifnspaml/AmodalCityscapes](https://github.com/ifnspaml/amodalcityscapes)

### Inferences
- APQ around 40-50% is a panoptic quality score on image pixels, not a geometric accuracy; even the occluded "thing" scores (APQ_T 37-40%) are for the cars themselves, which is the opposite of what we need (we need the ground under them).
- Amodal Cityscapes-style training (paste synthetic cars onto images where curb is visible, train the net to output the hidden class) is the closest image-space recipe for our problem and could be self-generated from our own Beirut frames where gaps show the curb. It would still be a prior-driven guess of where the curb line runs behind the car.
- Because pixels behind the car have no depth (MoGe-2 would return the car body depth), an amodal label would still need a ground-plane assumption to turn into metres. With known camera height that is feasible, but the curb position remains inferred, not observed.

### Gaps
- I could not retrieve per-class road/sidewalk mIoU on occluded regions from the Amodal Cityscapes paper (PDF exceeded fetch size). Unknown whether its occluded-sidewalk accuracy is reported at all.
- No licence information found for APSNet/PAPS code or weights in this pass.

## 2. Amodal BEV road-layout estimation from monocular images (MonoLayout, PON, Lift-Splat, newer)

### Takeaway
MonoLayout (WACV 2020) explicitly hallucinates road/sidewalk behind occluders in a BEV grid, but its occluded-region road IoU is only about 33-43% at about 31 cm per cell. PON (CVPR 2020) deliberately does not try: it trains occluded cells toward 50% uncertainty and excludes them from evaluation; its visible walkway IoU on nuScenes is 31%. These accuracies are far too coarse for sidewalk width (a 30-50 cm error on a 1.5 m sidewalk is 20-30%).

### Cited Findings
- MonoLayout (Mani et al., WACV 2020): from one image it predicts a BEV layout and "can hallucinate regions of the static scene (road, sidewalks)... that do not even project to the visible regime of the image plane"; runs at about 30 fps (512x512 input, 128x128 output). — [arXiv 2002.08394](https://arxiv.org/abs/2002.08394)
- MonoLayout output grid: 128x128 cells covering 40 m x 40 m in front of the vehicle (i.e. about 0.31 m per cell). — [arXiv 2002.08394, appendix](https://arxiv.org/pdf/2002.08394)
- MonoLayout Table 1, KITTI Raw: road mIoU 73.86, road mIoU in occluded regions 32.86, road+sidewalk mIoU 67.42 (vs Schulter et al. 68.89 / 30.35 / 61.06). KITTI Odometry: 80.08 / 42.66 / 72.46. Argoverse road mIoU 58.33. The occluded-region IoU is measured on "regions of the road that are occluded in the image and were hallucinated by MonoLayout". — [arXiv 2002.08394](https://arxiv.org/pdf/2002.08394)
- MonoLayout ground truth for KITTI is itself built by registering lidar or Monodepth2 points over 40-50 frames and labelling with a segmentation network, so "truth" in occluded areas is partly derived. — [arXiv 2002.08394](https://arxiv.org/pdf/2002.08394)
- Follow-up benchmark AutoLay (same group) evaluates amodal layout on KITTI with road, sidewalk, vehicle, crosswalk and lane classes. — [arXiv 2108.09047](https://arxiv.org/pdf/2108.09047v1.pdf)
- PON (Roddick and Cipolla, CVPR 2020): BEV grid 50 m ahead, 25 m either side, 25 cm per pixel. Cells are marked visible only if in FoV and crossed by at least one lidar ray; for non-visible (occluded) cells the cross-entropy loss is ignored and a max-entropy loss pushes predictions to 0.5; "Non-visible grid cells... are ignored during evaluation." — [arXiv 2003.13402](https://arxiv.org/pdf/2003.13402)
- PON nuScenes IoU (%): drivable 60.4, pedestrian crossing 28.0, walkway 31.0, carpark 18.4, car 24.7 (VPN baseline: walkway 29.4; IPM: walkway 14.0). — [arXiv 2003.13402, Table 3](https://arxiv.org/pdf/2003.13402)
- A 2024 occupancy paper notes camera-only models must also handle distorted occluded areas on top of scene completion. — [arXiv 2403.08748](https://arxiv.org/html/2403.08748v3)

### Inferences
- Best published monocular amodal layout accuracy on hidden road is roughly one-third to two-fifths IoU; BEV cell size (25-31 cm) alone is already close to the error tolerance needed for width classes.
- These models are trained on KITTI/Argoverse/nuScenes (US/Germany/Singapore) streets; Beirut's informal parking, missing curbs and mixed sidewalk use would be out of distribution, so hallucinated layouts would mostly reflect foreign street priors.
- They are lightweight (MonoLayout real-time on a consumer GPU), so compute is not the obstacle; trustworthiness is.

### Gaps
- No paper found that reports boundary/curb-line error in cm for occluded regions; all reports are IoU.
- Lift-Splat-Shoot and 2023-2026 BEV methods (e.g., BEVFormer-style, SkyEye, PanopticBEV, occupancy networks) were not verified in this pass; I found no source giving their occluded-only sidewalk IoU. Most nuScenes map-segmentation benchmarks report walkway IoU over visible/all cells for multi-camera rigs, not monocular occluded regions.
- No sidewalk-only occluded IoU from MonoLayout (the table reports road occluded and road+sidewalk overall).

## 3. Video inpainting, object removal, and NeRF / Gaussian-splatting street scenes: do they recover true geometry?

### Takeaway
Methods split cleanly. Flow-propagation video inpainting (ProPainter) and multi-view 3D reconstruction (StreetUnveiler, GS-RoadPatching) copy real pixels/geometry when the background was seen in another frame; for a moving car-roof camera, the curb behind a parked car is often seen at an oblique angle before/after passing it. Diffusion-based fill (DiffuEraser in MagicRoad, LeftRefill in StreetUnveiler) invents the rest. No paper reports metric accuracy of the recovered road/curb under removed parked cars; evaluations are LPIPS/FID/PSNR on images.

### Cited Findings
- **ProPainter (ICCV 2023)**: dual-domain propagation (global image propagation with flow-consistency check plus feature propagation) followed by a transformer that fills what propagation cannot; improves over E2FGVI, which uses downsampled flow that "limit[s] the precision of spatial warping". — [arXiv 2309.03897](https://arxiv.org/pdf/2309.03897)
- ProPainter GPU memory (official README): 720x480 needs about 11 GB fp32 / 7 GB fp16 (50 frames) or 13 GB / 8 GB (80 frames); 1280x720 needs 28 GB / 19 GB; `--subvideo_length` (default 80) decouples memory from video length. Licence: NTU S-Lab License 1.0, non-commercial only (one Gitee mirror wrongly lists BSD-3). — [ProPainter README](https://raw.githubusercontent.com/sczhou/ProPainter/main/README.md); [GitHub sczhou/ProPainter](https://www.github.com/sczhou/ProPainter)
- **StreetUnveiler (ICLR 2025)**: reconstructs a parked-up street with semantic 2D Gaussian splatting from in-car camera video plus LiDAR, deletes Gaussians labelled as cars, then splits the result into observed / partially observed / unobserved regions using the rendered alpha map (alpha < 0.99 is treated as unobserved). Partially observed areas are filled from other views; only unobserved areas are inpainted, using LeftRefill (a Stable-Diffusion-based reference inpainter) in reverse time order because "objects that disappear from the later frame will only be visible in previous video frames". — [arXiv 2405.18416](https://ar5iv.labs.arxiv.org/html/2405.18416)
- StreetUnveiler results are image metrics only: LPIPS 0.216 / FID 127.6 on Waymo, 0.261 / 155.5 on Pandaset. Geometry (Chamfer 0.55, F-score at 0.25 m 61.54 on 24 Waymo scenes) is reported only for the street before unveiling; the empty-street geometry is shown qualitatively. Compute: single NVIDIA A40, 16 GB peak, about 3 h per 198-frame Waymo scene. — [arXiv 2405.18416](https://ar5iv.labs.arxiv.org/html/2405.18416)
- **MagicRoad (2025)**: removes dynamic and static occluders (including parked cars) from multi-view road images with a segmentation mask plus DiffuEraser (diffusion video inpainting), then fits 2D Gaussian surfels; hidden road is filled by the generative prior, not explicitly cross-view. On 5 nuScenes scenes: PSNR 24.10 vs 23.21 (RoGS), elevation RMSE 0.050 vs 0.061 (units not stated). Curbs and road edges are discussed only qualitatively. — [arXiv 2507.23340](https://arxiv.org/html/2507.23340v1)
- **GS-RoadPatching (2025)**: patch-based inpainting that edits 3DGS assets directly, drawing patches from fully reconstructed regions instead of relying only on 2D generative priors. — [arXiv 2509.19937](https://arxiv.org/html/2509.19937v1)
- Moving-object removal in street 3DGS (e.g., GaussianMove-style adaptive transparency) targets dynamic objects, not parked cars. — [arXiv 2503.12001](https://arxiv.org/pdf/2503.12001)

### Inferences
- For our rig (car-roof iPhone at 2.5-3 m moving along the street), the curb strip behind a parked car is often visible in earlier/later frames through gaps and from the raised viewpoint. A propagation method then gives real observations; the unobserved mask (StreetUnveiler's alpha-map idea) is exactly the confidence flag we need: measure width only where alpha/propagation coverage is high, and mark the rest "inferred".
- We already have ARKit poses and LiDAR depth per frame, so we do not need NeRF/3DGS to get multi-view geometry: fusing per-frame segmented sidewalk/curb points into one world-frame map (TSDF or simple point accumulation) gives the same "seen from another frame" benefit with far less compute. 3DGS adds photoreal renders, not extra truth.
- ProPainter-style 2D video inpainting changes pixels, not depth; pixels it propagates are real colour but their depth must still come from the frame where they were observed. Using inpainted frames as input to MoGe-2 would make MoGe infer depth for a fake image, which is not trustworthy.
- Diffusion fill (DiffuEraser, LeftRefill, SDXL) should be treated as visual-only. Its outputs look plausible and there is no metric evaluation of where it places curbs.

### Gaps
- No paper found that measures curb or sidewalk-edge position error (cm) in regions recovered after removing parked cars.
- Licences/VRAM for E2FGVI, DiffuEraser, LeftRefill, StreetUnveiler, MagicRoad and GS-RoadPatching code not verified in this pass.
- Whether StreetUnveiler works camera-only (it uses LiDAR init) is untested; our iPhone LiDAR (about 5 m range) may be a partial substitute, not verified.

## 4. Work that explicitly completes curbs/sidewalks behind parked cars, or measures sidewalk width from imagery with occlusion

### Takeaway
I found no method that learns to complete curbs behind parked cars and reports metric accuracy. The closest image-based width work (UrbanVGGT, 2026) reaches 0.25 m MAE on Washington, D.C. Street View, but handles parked-car occlusion by rejecting the measurement, not by completing it.

### Cited Findings
- UrbanVGGT (Tan and Zhang, 2026): single street-view image, semantic segmentation + VGGT feed-forward 3D reconstruction + adaptive ground-plane fit + camera-height scale calibration + directional width measurement. On about 300 Google Street View images (640x640, 90 deg FoV) with reference widths 0.56-3.94 m from Washington, D.C., MAE 0.252 m, 95.5% within 0.50 m. Removing camera-height calibration causes "catastrophic failure"; best assumed camera height 2.5 m. — [arXiv 2603.22531](https://arxiv.org/pdf/2603.22531)
- UrbanVGGT failure modes include occlusion: "parked vehicles, pedestrians, street furniture, vegetation, or utility poles may obscure either the inner or outer sidewalk boundary, leading to boundary drift or unreliable measurement"; the pipeline "is designed to prefer conservative rejection over visually implausible measurements". — [arXiv 2603.22531](https://arxiv.org/pdf/2603.22531)
- UrbanVGGT authors say cross-city validation and local ground-truth audits remain necessary before the data is authoritative; their 3-city dataset (527 OSM segments, NYC, Sao Paulo, Nairobi) is unvalidated. — [arXiv 2603.22531](https://arxiv.org/pdf/2603.22531)
- Lieu and Guhathakurta (Environment and Planning B, 2026) estimate sidewalk width from street-view images with segmentation; the D.C. ground truth used by UrbanVGGT comes from their study. — [EconPapers record](https://econpapers.repec.org/RePEc:sae:envirb:v:53:y:2026:i:5:p:1129-1144)
- A 2026 study tests VLMs on sidewalk accessibility attributes including clear width while excluding temporary obstacles. — [arXiv 2609.17882](https://arxiv.org/pdf/2609.17882)
- MagicRoad's figure captions claim better reconstruction of "road edges and curbs" than RoGS, but give no curb metric. — [arXiv 2507.23340](https://arxiv.org/html/2507.23340v1)

### Inferences
- UrbanVGGT's choice (reject occluded measurements) matches our current confidence-layer approach; the literature does not offer a validated way to replace rejection with learned completion.
- Our own sensor setup (LiDAR + ARKit + known camera height) is stronger than the single-image UrbanVGGT setting, so the 0.25 m MAE is a rough upper bound for visible sections; for occluded sections no published accuracy exists.

### Gaps
- No dataset with ground-truth sidewalk width specifically under parked cars was found; a benchmark would have to be built (e.g., DC ground truth or hand-measured Beirut segments, comparing gap-only vs completed estimates).

## 5. Runtime, VRAM, licences, and fit for an RTX 5070 (8 GB)

### Takeaway
Monocular amodal BEV nets (MonoLayout-class) and segmentation nets fit easily on 8 GB. ProPainter fits only at about 720x480 in fp16 with short sub-videos. Street-scale 3DGS removal (StreetUnveiler) was run with 16 GB peak and hours per scene, so it does not fit an 8 GB laptop without downscaling. ProPainter is non-commercial-licensed.

### Cited Findings
- MonoLayout: about 30-32 fps, 512x512 input, on an NVIDIA GTX-class GPU (model name truncated in extracted text). — [arXiv 2002.08394](https://arxiv.org/pdf/2002.08394)
- ProPainter: 720x480 at 7 GB (fp16, 50 frames) / 8 GB (fp16, 80 frames); 1280x720 at 19-25 GB fp16; NTU S-Lab Licence 1.0, non-commercial. — [ProPainter README](https://raw.githubusercontent.com/sczhou/ProPainter/main/README.md)
- StreetUnveiler: NVIDIA A40, 16 GB peak, about 2.8-3 h per scene (reconstruction about 2.7 h). — [arXiv 2405.18416](https://ar5iv.labs.arxiv.org/html/2405.18416)
- APS training crops 376x1408 (KITTI-360-APS), 40 epochs. — [CVPR 2022 supplemental](https://openaccess.thecvf.com/content/CVPR2022/supplemental/Mohan_Amodal_Panoptic_Segmentation_CVPR_2022_supplemental.pdf)

### Inferences
- Practical ranking for an 8 GB laptop: (1) multi-frame fusion of our own segmented LiDAR/ARKit points: cheap, real observations; (2) ProPainter at reduced resolution for visual QA only; (3) amodal BEV/segmentation priors as a flagged "inferred" layer; (4) 3DGS removal only on a rented larger GPU, and only for pilot visualisation.

### Gaps
- VRAM/licence for MonoLayout code, PAPS/APSNet, E2FGVI, DiffuEraser, LeftRefill not confirmed in this pass; check each repo LICENSE before use.
