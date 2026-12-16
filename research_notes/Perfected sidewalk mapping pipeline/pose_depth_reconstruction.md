# Camera pose, metric depth and 3D reconstruction from phone video for cm-level sidewalk measurement (2023–2026)

Scope: turning iPhone Pro video (ARKit poses, LiDAR, IMU, GPS), shot from a car roof at a known 2.5–3 m height, into metric sidewalk widths. The sidewalk is 3–8 m away. Target GPU is an RTX 5070 laptop (8 GB). Research date: Dec 2026. About 18 tool calls; many numbers come from authors' own papers and have not been independently reproduced.

---

## Q5 (answered first because it matters most): 2024–2026 papers measuring sidewalk width from street imagery with 3D reconstruction

### Takeaway
UrbanVGGT (arXiv Mar 2026; ISPRS Archives 2026) is the closest published match to our pipeline. On Washington DC it reports **0.252 m MAE**. Its ablation shows that **without camera-height scale calibration the error jumps to 1.571 m MAE**. That is almost exactly our 1.34 m DC failure. Their fix is to fit a ground plane in the reconstructed point cloud, measure the *predicted* camera-to-plane distance, and rescale the whole cloud by known height / predicted height.

### Cited Findings
- UrbanVGGT (Tan & Zhang, 2026) pipeline: SegFormer-B5 (Cityscapes) keeps the sidewalk and road classes. VGGT runs in **single-image mode** to make a per-pixel point map, which is not metric. A ground plane is fitted with coarse SVD, then RANSAC with an adaptive inlier threshold τ = clip(2.5 × 1.4826 × MAD, 0.005, 0.05), then an SVD refit on the inliers. Scale is s = h_cam / h_pred, where h_pred is the distance from camera to plane and h_cam = 2.5 m is a fixed prior for Google Street View cars. Width comes from a column-wise scan of the sidewalk mask in a central band, with boundaries projected onto the plane, robust aggregation, and plausibility checks — [arXiv HTML 2603.22531v2](https://arxiv.org/html/2603.22531v2); [ISPRS Archives XLIX-B2-2026-559](https://isprs-archives.copernicus.org/articles/XLIX-B2-2026/559/2026/)
- Benchmark: about 300 Google Street View crops of Washington DC (640×640 px, 90° FOV). Reference widths of 0.56–3.94 m come from Lieu & Guhathakurta (2025). The paper does not describe how those references were collected — [arXiv 2603.22531](https://arxiv.org/html/2603.22531v2)
- Full pipeline: **MAE 0.252 m, RMSE 0.293 m, 49.9 % within 0.25 m, 95.5 % within 0.50 m**, bias −0.055 m — [arXiv 2603.22531](https://arxiv.org/html/2603.22531v2)
- Ablation: **no scale calibration → MAE 1.571 m (0 % within 0.5 m)**. Pinhole-only geometry → 1.096 m. Using the full image width instead of a central band → 0.265 m MAE, but only 88.5 % within 0.5 m — [arXiv 2603.22531](https://arxiv.org/html/2603.22531v2)
- Sensitivity to the camera-height prior (true value assumed about 2.5 m): 2.00 m → MAE 0.384 (bias −0.380); 2.25 m → 0.283 (−0.217); 2.75 m → 0.276 (+0.104); 3.00 m → 0.349 (+0.263) — [arXiv 2603.22531](https://arxiv.org/html/2603.22531v2)
- Backbone comparison, all with plane fit and height rescale (MAE, m):
  - Point-map models: **VGGT 0.252**, π³ 0.324, MapAnything 0.334, CUT3R 0.672.
  - Native metric depth: **UniDepthV2 0.289**, MapAnything 0.463, DepthPro 0.768, ZoeDepth 1.067, Metric3Dv2 1.361, DepthAnythingV2 1.712.
  - Depth plus pinhole unprojection: Metric3Dv2 0.417, UniDepthV2 0.436, ZoeDepth 0.583.
  - **MoGe/MoGe-2 and Depth Anything 3 were not tested** — [arXiv 2603.22531](https://arxiv.org/html/2603.22531v2)
- Failure modes the authors list (no numbers given): non-planar ground (driveway ramps, curb cuts, cross-slope), occlusion by parked cars, pedestrians, poles and trees, very narrow sidewalks, and complex curb geometry such as bulb-outs — [arXiv 2603.22531](https://arxiv.org/html/2603.22531v2)
- The authors also built SV-SideWidth: 1,931 image-level measurements over 527 OSM segments in NYC, São Paulo and Nairobi. They call it **unvalidated** and say it should not be used as planning data — [arXiv 2603.22531](https://arxiv.org/html/2603.22531v2)
- Lieu & Guhathakurta (2025) is the source of the DC benchmark and the 2.5 m GSV camera-height prior — cited inside [arXiv 2603.22531](https://arxiv.org/html/2603.22531v2). I did not retrieve that paper.

### Inferences
- Our DC result (1.34 m MAE, camera height off by 20–50 %) matches UrbanVGGT's "no scale calibration" row (1.571 m). The main fix is clear: **rescale every frame's point cloud so the fitted ground plane sits exactly at the measured camera height.** Do not trust the network's metric scale, and do not trust a plane derived from an assumed horizon or pitch.
- On our own rig, camera height can be measured with a tape (about ±2 cm on 2.75 m, under 1 %). UrbanVGGT's sensitivity table works out to roughly 0.1 m of bias per 10 % height error. So a scale error under 1 % should add only about 1–2 cm, far below the segmentation and edge errors.
- MoGe-2 should be tested inside exactly this plane-fit and rescale wrapper; it was never benchmarked there. UniDepthV2 (0.289 m) and VGGT (0.252 m) are the proven options.
- UrbanVGGT uses one image per measurement. Multi-frame fusion of the video (several views of the same sidewalk cross-section) should cut random error further, but no source quantifies this for sidewalks.

### Gaps
- UrbanVGGT reports no GPU, runtime, VRAM, VGGT variant, or error by width bin.
- I found no other 2024–2026 paper measuring sidewalk width from 3D-reconstructed phone video with reported errors. Only one search was spent here, so others may exist.

---

## Q1: SfM / SLAM / feed-forward reconstruction for street video — accuracy, speed, VRAM

### Takeaway
On kilometre-long driving video, classic SLAM and the new feed-forward models still drift by tens of metres in ATE on KITTI, even with Sim(3) alignment. None reaches cm-level global accuracy alone. Feed-forward models are good **locally** (chunks of tens of frames), which is all sidewalk width needs. For poses, ARKit VIO plus GNSS is the practical backbone. Plain VGGT will not take long sequences in 8 GB. Chunked or streaming variants are needed, and most published peak-VRAM figures are 13–27 GB.

### Cited Findings
- **KITTI odometry, ATE RMSE (m), average of 11 sequences / excluding Seq 01**, from the VGGT-Long table (arXiv Jul 2025):
  - ORB-SLAM2 without loop closure: 69.7 / 26.5. With loop closure: 54.8 / 9.46.
  - LDSO: 22.4 / 23.5.
  - DROID-VO: 54.2 / 51.2. DPVO: 53.6 / 57.7. **DROID-SLAM: 100.3 / 75.8.**
  - DPV-SLAM: 53.0 / 57.2. DPV-SLAM++: 25.7 / 27.1.
  - **VGGT-Long** (chunk 60): 26.4 / 19.3. Chunk 90: 22.7 / 20.9.
  - **MASt3R-SLAM: tracking lost on all sequences. VGGT and Fast3R: out of memory on all. CUT3R: out of memory on 9 of 11** — [VGGT-Long, arXiv 2507.16443](https://arxiv.org/html/2507.16443v2)
- Waymo, ten 200-frame segments, mean ATE: VGGT-Long 1.996 m, DROID-SLAM 4.396 m, MASt3R-SLAM 5.560 m (tracking lost on some segments), CUT3R 9.872 m — [VGGT-Long](https://arxiv.org/html/2507.16443v2)
- VGGT-Long runtime (chunk 75, RTX 4090): about 2.6–2.8 s per chunk, plus 17–21 ms per frame for place recognition. Hardware was an RTX 4090 (24 GB), with an L20 (48 GB) for chunks of 90 frames or more — [VGGT-Long](https://arxiv.org/html/2507.16443v2)
- Plain VGGT fits only about **60–80 images on a 24 GB RTX 4090**. A 4,600-frame KITTI sequence would need about 1.4–1.8 TB — [VGGT-Long](https://arxiv.org/html/2507.16443v1)
- **KITTI, Sim(3)-aligned, from OVGGT++ (arXiv Dec 2026)**:

  | Method | ATE (m) | RPE-t (m) | Peak VRAM (GB) |
  |---|---|---|---|
  | TTT3R | 179.8 | 3.52 | **5.66** |
  | InfiniteVGGT | 206.6 | 19.47 | 27.0 |
  | VGGT-Long | 24.8 | 0.48 | 13.9 |
  | **DA3-Streaming** | **20.1** | 0.37 | 17.2 |
  | OVGGT++ | 32.1 | 0.48 | 12.9 (4.86 FPS) |

  — [OVGGT++, arXiv 2612.08657](https://arxiv.org/html/2612.08657)
- VGGT README: a May 2026 memory fix lets VGGT run on "roughly 2-3x more input frames" with the same GPU budget. Only the **VGGT-1B-Commercial** checkpoint is licensed for commercial use (no military use), and access needs an application form. bf16 needs Ampere or newer. Memory tips: predict only the heads you need, use torch.no_grad, and lower the BA query points — [VGGT README](https://raw.githubusercontent.com/facebookresearch/vggt/main/README.md)
- **Depth Anything 3** (ByteDance, ICLR 2026 oral) claims it beats VGGT by 35.7 % on camera pose and 23.6 % on geometry, on the authors' own benchmark. The repo is more modest: DA3-LARGE is "comparable" to VGGT. Use the "-1.1" checkpoints, which were retrained after a training bug. There is a separate monocular **DA3METRIC-LARGE**, and the "Nested" models pair any-view geometry with metric depth — [ICLR 2026](https://iclr.cc/virtual/2026/oral/10006532); [DA3 README](https://raw.githubusercontent.com/ByteDance-Seed/Depth-Anything-3/main/README.md)
- SwiftVGGT (CVPR 2026 Findings) targets VGGT-Long's alignment cost. On KITTI 00, VGGT-Long spends 293 s on chunk alignment and 53 s on loop detection — [SwiftVGGT](https://arxiv.org/html/2511.18290v1)
- VGGT-Long++ (arXiv Nov 2026) adds scale optimisation and online adaptation for long sequences. I did not retrieve its numbers — [VGGT-Long++](https://arxiv.org/pdf/2611.41137)

### Inferences
- KITTI ATE of 20–25 m over kilometre trajectories means these methods cannot georeference on their own. Within a 30–60-frame chunk (a few tens of metres), relative error is far lower (RPE-t about 0.4–0.5 m between frames on KITTI at 10 Hz). Width needs only local geometry, so per-chunk feed-forward reconstruction is the right job for these models.
- On 8 GB: TTT3R (5.66 GB peak) fits but is very inaccurate globally. VGGT-1B weights take about 2.4 GB in bf16 (1.2 B params × 2 bytes, my calculation). After the May 2026 memory fix, chunks of roughly 10–30 frames at 518 px should fit in 8 GB; this is unverified and must be tested. VGGT-Long, DA3-Streaming and OVGGT++ at default settings exceed 8 GB (13–17 GB peak), but smaller chunks should reduce that.
- We have ARKit VIO poses, which already fuse the IMU (metric scale, low drift over short spans). The best design is to **use ARKit poses as priors or fixed cameras**, not to re-solve poses with DROID-SLAM or MASt3R-SLAM. Both performed badly on KITTI-type driving.
- COLMAP, GLOMAP, ORB-SLAM3 and OpenVINS: no new 2023–2026 driving numbers were retrieved here (see Gaps). ORB-SLAM3 visual-inertial and OpenVINS are mature, but they duplicate what ARKit already gives.

### Gaps
- No retrieved numbers for COLMAP or GLOMAP on driving sequences, for ORB-SLAM3 VI, or for OpenVINS (KITTI has no tightly synced IMU for VI evaluation anyway).
- No drift-per-100 m figures (KITTI t_rel %) for the feed-forward methods. ATE and RPE only.
- MASt3R-SfM, MapAnything and π³ KITTI numbers and VRAM were not retrieved.
- No published VRAM-by-frame-count table for VGGT after the 2026 memory fix.

---

## Q2: Fusing ARKit poses, IMU and GNSS, and georeferencing to map data

### Takeaway
Use a factor graph: ARKit relative poses as between-factors, phone GNSS as unary position factors, and optionally building-facade or OSM alignment factors (GTSAM or Ceres). Phone GNSS alone gives metre-level accuracy in cities: about 1.5 m open sky, up to about 4 m in urban canyons with good processing, and 10 m or worse raw. OSM building footprints are themselves offset by about 2–4 m on average. **Cm-level absolute georeferencing is not achievable from these sources. It is also not needed for width, which is a local measurement.**

### Cited Findings
- Multi-frequency smartphone PPP (2024): horizontal error **< 1.5 m open sky, < 2.5 m in realistic settings, < 4 m in challenging urban areas** — [Satellite Navigation 2024, s43020-024-00146-5](https://link.springer.com/10.1186/s43020-024-00146-5)
- Smartphone GNSS/IMU fusion during urban driving (York Univ. thesis, 2024) cut RMSE from about 10 m with single-point positioning to **under 1.5 m** — [YorkSpace](https://yorkspace.library.yorku.ca/bitstreams/0f05a19e-fb38-4732-b7fc-6d05e0970d81/download)
- Older baseline: smartphone chipset errors of 5–10 m open sky and **20–100 m in dense urban areas** (2022) — [Satellite Navigation 2022](https://link.springer.com/content/pdf/10.1186%2Fs43020-022-00079-x.pdf)
- Factor-graph GNSS fusion: continuous-time factor graph with asynchronous sensors and loose or tight GNSS coupling (Zhang et al., IEEE T-RO 2024) — [arXiv 2309.11134](https://arxiv.org/html/2309.11134v3). Tightly coupled GNSS-visual-inertial factor graph (GS-GVINS, 2025) — [arXiv 2502.10975](https://ar5iv.labs.arxiv.org/html/2502.10975). Raw GNSS pseudorange and carrier-phase factors fused with IMU and lidar without a base station — [arXiv 2209.14649](https://arxiv.org/pdf/2209.14649v2)
- ARKit limits: it relies on monocular vision, struggles with outdoor depth, and its VIO can fail or bias when moving objects block the camera — [MDPI Electronics 14(7):1478](https://mdpi.com/2079-9292/14/7/1478). A developer forum reports **world-tracking drift on LiDAR iPhones from iOS 26.4 onward** (not on the non-LiDAR iPhone 14/15). This is a user report, not confirmed by Apple — [Apple Developer Forums](https://developer.apple.com/forums/thread/827240)
- OSM building footprint offsets: about **4 m average in Munich** (Fan et al. 2014) — [TGIS 2014](https://www.ingentaconnect.com/content/tandf/tgis/2014/00000028/00000004/art00004); Québec average **3.7 m (2018) → 2.3 m (2023)** — [Geomatics Dec 2023](https://doaj.org/article/647a6f03b839424fbf34b914fa1e1cd0); Lombardy judged compatible with 1:5000 mapping — [ISPRS 2016](https://isprs-archives.copernicus.org/articles/XLI-B2/615/2016/isprs-archives-XLI-B2-615-2016.pdf); a secondary citation gives a 4.13 ± 1.71 m mean offset — [arXiv 2111.09460](https://arxiv.org/pdf/2111.09460)
- I found **no published iPhone-specific ARKit + GNSS factor-graph implementation** for vehicles — [search summary; see the T-RO and GS-GVINS papers above]

### Inferences
- Suggested design: GTSAM iSAM2 or batch optimisation with these factors:
  - BetweenFactor<Pose3> from ARKit, with low noise over short spans.
  - GPSFactor at 1 Hz with σ ≈ 2–5 m, scaled by reported accuracy.
  - A heading prior from course-over-ground.
  - Optionally, a factor that snaps reconstructed building facades (segmented "building" points) onto OSM footprint edges, with σ ≈ 2–4 m because OSM is itself off by that much.

  This gives roughly metre-level global placement, good enough to attach widths to the right OSM sidewalk segment.
- Because OSM footprints are off by 2–4 m, measuring width as "distance to OSM building line" bakes OSM error into the result. **Measure both sidewalk edges (curb and building or property line) in our own 3D reconstruction.** Use OSM only for association.
- If iOS 26.4+ LiDAR-device drift is real, test with LiDAR off (ARKit worldTracking without sceneReconstruction), or pin an iOS version. Check drift by driving a closed loop.

### Gaps
- No quantitative ARKit drift-per-100 m figure for vehicle-mounted outdoor capture.
- No study of facade-to-OSM alignment accuracy for georeferencing street video.
- RTK on phones (external GNSS receivers) was not researched.

---

## Q3: Metric depth beyond 5 m — monocular vs multi-view vs LiDAR, and rescaling

### Takeaway
Monocular "metric" depth models get shape right far more often than scale. A 2026 study found **79.3 % of failures are scale-only**. So rescaling with a known camera height and a fitted ground plane is the correct fix. With that rescale, VGGT (0.252 m) and UniDepthV2 (0.289 m) are best for sidewalk width. Without it, native metric outputs range from 0.46 to 1.7 m MAE. iPhone LiDAR only reaches about 5 m, so at best it can anchor scale in the near field (road surface at 2–5 m).

### Cited Findings
- "What the Averages Hide" (arXiv Nov 2026), 12 zero-shot metric depth models on MoGe-2's 7 benchmarks: even the best model has fewer than half its pixels within ×1.25, and fails on 7.7 % of images. **79.3 % of failures have correct structure and only wrong scale.** Ground-truth intrinsics reduce failures but do not remove them: Depth Pro 2 ViT-H+ with true intrinsics still fails on 5.1 % — [arXiv 2611.20518](https://arxiv.org/abs/2611.20518)
- Aggregate relative error on 7 benchmarks: **MoGe-2 0.157 without intrinsics, 0.136 with**; UniDepthV2 0.213 / 0.185; Depth Pro 0.276 without intrinsics. These are not outdoor-only — [arXiv 2611.20518 via search summary](https://arxiv.org/pdf/2611.20518)
- SpatialArena (Sim(3)-aligned, so shape only): AbsRel MoGe-2 12.01, UniDepthV2 12.73, Depth Pro 15.50, MoGe-3 11.57 — [arXiv 2611.32816](https://arxiv.org/pdf/2611.32816)
- A Jetson Orin benchmark (2026) lists DA3 Metric-L at 12.3 % AbsRel (350×504) against MoGe-2-L at 19.2 % (700×1008). The metric definition is unclear, so treat this with caution — [arXiv 2610.27199](https://arxiv.org/pdf/2610.27199)
- MoGe-2 claims the best open-domain metric geometry (Jul 2025) — [arXiv 2507.02546](https://arxiv.org/html/2507.02546v1). MoGe-3 (Jul 2026) adds sparse volumetric refinement for fine detail — [arXiv 2607.17967](https://arxiv.org/pdf/2607.17967)
- Sidewalk-width backbones with plane fit and height rescale: VGGT 0.252, UniDepthV2 0.289, π³ 0.324, MapAnything 0.334, Metric3Dv2 (pinhole) 0.417, DepthPro 0.718–0.768, DepthAnythingV2 0.628–1.712 m MAE — [UrbanVGGT](https://arxiv.org/html/2603.22531v2)
- Known-camera-height scale recovery is well established: training-time camera-height loss (Wagstaff & Kelly 2020) — [arXiv 2009.03787](https://arxiv.org/pdf/2009.03787); test-time ground-point RANSAC least-squares scale with a sliding-window aggregation, state-of-the-art KITTI translation error at about 20 Hz (Tian et al. 2021) — [arXiv 2101.05995](https://arxiv.org/abs/2101.05995); the classic ground-plane approach (Song & Chandraker, CVPR 2014) — [CVPR14](https://cseweb.ucsd.edu/%7Emkchandraker/pdf/cvpr14_groundplane.pdf); road-relative metric monocular geometry for vehicles (Gamma-from-Mono, Dec 2025) — [arXiv 2512.04303](https://arxiv.org/html/2512.04303v1). Ground-based scale fails when the road is hidden, for example by vehicles — [search summary of these papers]
- iPhone LiDAR: maximum range about **5 m**. Point density falls from about 7,225 pts/m² at 25 cm to about 150 pts/m² at 2.5 m. About 1 cm accuracy on small objects at close range — [Sci. Rep. 2021, s41598-021-01763-9](https://link.springer.com/10.1038/s41598-021-01763-9). Outdoors, iPhone 14 Pro vertical RMSE was 0.16 m with GCPs every 20 m, and up to 0.20 m in complex terrain — [PMC12526706](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12526706/)

### Inferences
- Recommended per frame (or per chunk):
  1. Run a depth or point-map model (VGGT or DA3 per chunk, or MoGe-2/UniDepthV2 per frame).
  2. Fit a RANSAC plane to the **road surface near the car** (2–6 m).
  3. Rescale so camera-to-plane distance equals the measured rig height.
  4. Where LiDAR sees road within 5 m, check the scale against it (median depth ratio), and flag frames where the two disagree by more than about 3 %.
- Two independent scale anchors (camera height and LiDAR near-field) let us catch the 5–8 % of images where monocular models fail badly.
- Multi-view (VGGT/DA3 on several frames with ARKit metric baselines) gives a third scale source: ARKit translation between frames is metric. Aligning the chunk's predicted camera centres to ARKit positions with Umeyama Sim(3) gives scale with no ground assumption. This is my design suggestion, not tested in a paper.

### Gaps
- No source gives **absolute depth error binned at 5–15 m outdoors** for MoGe-2, DA3-metric, UniDepthV2, Metric3Dv2 or Depth Pro.
- No VRAM figures were retrieved for MoGe-2, UniDepthV2, DA3 or Depth Pro (all are ViT-L class and generally run on 8 GB for single images; unverified).
- No paper fuses iPhone LiDAR with monocular depth beyond the LiDAR's range for street scenes.

---

## Q4: Ground-plane estimation — road crown, sidewalk cross-slope, local planes, effect of angle errors

### Takeaway
UrbanVGGT fits **one local plane** with robust RANSAC and names non-planar ground (cross-slope, ramps, curb cuts) as a failure mode. Our geometry means pitch errors grow fast with distance. We should fit the scale plane on the road near the car, then fit a **separate local plane on the sidewalk itself**, raised by the curb height.

### Cited Findings
- UrbanVGGT plane fitting: coarse SVD, then RANSAC with τ = clip(2.5 × 1.4826 × MAD, 0.005, 0.05), then an SVD refit on inliers. Failure modes include cross-slopes, driveway ramps and curb cuts — [arXiv 2603.22531](https://arxiv.org/html/2603.22531v2)
- Ground-based scale is unreliable when the road is occluded (vehicles) or its appearance changes — [search summary of arXiv 2009.03787 / 2101.05995](https://arxiv.org/abs/2101.05995)

### Inferences (my own geometry calculations, not from a source)
- A point on flat ground at horizontal distance d, seen from height h, lies at depression angle θ = atan(h/d). The sensitivity is ∂d/∂θ = −h / sin²θ. For h = 2.75 m:
  - d = 4 m (θ ≈ 34.5°): about **0.15 m per degree** of pitch or plane-tilt error.
  - d = 5 m (θ ≈ 28.8°): about 0.21 m per degree.
  - d = 7 m (θ ≈ 21.4°): about **0.36 m per degree**.
  - d = 8 m (θ ≈ 19.0°): about 0.45 m per degree.
- For a sidewalk from 4 m to 7 m (3 m wide), a 1° plane-tilt error shifts the near edge by about 0.15 m and the far edge by about 0.36 m. That is a **width error of about 0.21 m per degree (≈7 %)**. Cm-level width therefore needs the across-street tilt right to about 0.1°, or the plane must be fitted locally on the sidewalk rather than taken from the road.
- Width scales linearly with camera height: a 10 % height error gives about a 10 % width error. This is consistent with UrbanVGGT's sensitivity table (+0.10 m bias at +10 % height on widths of about 1–3 m).
- Road crown and curb: the road plane next to the car is not coplanar with the sidewalk. The sidewalk is higher by the curb height and has its own cross-slope. Projecting sidewalk pixels onto the *road* plane will distort them. Recommended:
  1. Road plane near the car: used for scale, since camera height is known relative to the road under the car.
  2. Sidewalk plane: fitted to rescaled 3D points labelled "sidewalk" and used for the edge projection.
  3. Width taken as the 3D distance between the curb line and the inner edge (building, wall or fence), measured perpendicular to the street direction.
- Multi-frame fusion over a 10–20 m window gives many more sidewalk points for the local plane and reduces random tilt error.

### Gaps
- No source retrieved for typical Beirut, or general, road crown and sidewalk cross-slope values (design standards often cite about 2 %, but I did not verify this here).
- No paper quantifies width error against plane-tilt error for street-view sidewalk measurement.
