# Measure Beirut's Sidewalks to Ten Centimetres

The perfected pipeline gets its scale from known geometry, not from a depth network. It measures both sidewalk edges in one local 3D frame. It refuses to report what it never saw. That is how a roof-mounted iPhone Pro can reach about **5–10 cm width error on measured stretches** and about **8–12 cm averaged over a busy Beirut block** [E]. Today the archive pipeline sits at 1.34 m for car panoramas and 0.47 m on foot [T]. The biggest new finding explains the car number. UrbanVGGT, the closest published match to our method, gets **0.252 m MAE** on Washington DC. When it skips camera-height scale calibration, its error jumps to **1.571 m** with **0 % of widths within 0.5 m** ([UrbanVGGT](https://arxiv.org/html/2603.22531v2)). Our DC panoramas behave just like that uncalibrated run. Where we could calibrate, the depth model had set the camera at 2.79 m when it was really 2.22 m, about 26 % too high [T]. The iPhone rig removes this error by design, with three independent scale sources: a tape-measured height, ARKit's metric motion and LiDAR. The capture conflict has a clean answer. Tilt one phone about **30° down, mounted in portrait**. That one view holds the road beside the car (inside LiDAR range), the curb, and a 1–2 m band of wall above the parked cars. A 45° tilt would lose the wall completely [E]. Objects improve most from local labels. Pole detection should rise from about 25 % precision and 10 % recall to **70–85 %** [E]. Each object's distance from the curb should be good to **3–8 cm within 5 m** and **5–15 cm beyond** [E]. None of the iPhone numbers is measured yet. Five risks need a one-day test before any campaign: ARKit on a roof, the iOS 26.4 drift report, heat, LEB-CORS access and Beirut parking turnover. Proof then needs about **150 laser-measured stations**.

*How to read the numbers.* A number with a link is **published**. **[T]** marks our own measured result, from the DC benchmark or the Beirut pilot. **[E]** marks our own estimate, from geometry, arithmetic or judgement. An [E] number is a forecast, not a result. Every centimetre figure for the iPhone rig is [E] until the Beirut validation runs.

## Scale caused most of our 1.34 m car error; the iPhone rig removes it

UrbanVGGT (Tan & Zhang, 2026) runs almost our pipeline. It segments sidewalk and road. It builds a 3D point map from one image. It fits a ground plane with robust RANSAC. Then it rescales the whole cloud so the camera sits exactly at a known height, 2.5 m for Google cars. Width comes from the two mask edges, projected onto that plane. On about 300 DC Street View crops it reports **MAE 0.252 m, RMSE 0.293 m, 49.9 % within 0.25 m and 95.5 % within 0.50 m**. Without the height rescale, MAE is **1.571 m** ([UrbanVGGT](https://arxiv.org/html/2603.22531v2)). Its sensitivity table gives a simple rule. Each 10 % error in the assumed height adds about **0.1 m of bias** ([UrbanVGGT](https://arxiv.org/html/2603.22531v2)). A wider 2026 study of 12 depth models backs this up. **79.3 % of their failures had the right shape and only the wrong scale** ([What the Averages Hide](https://arxiv.org/abs/2611.20518)). So rescaling with a known height is the correct fix, not a patch.

Our own data fits this story. In DC, parked-car calibration put the true rig height at **2.22 m**. MoGe-2 had estimated **2.79 m**, which inflates every width by about a quarter [T]. But calibration reached only **47 of 103 DC sequences** and **62 of 142 in Beirut**, because it needs enough parked cars [T]. Averaged over all paired stations, the gain was only **0.04 m (1.36 → 1.32 m)**, and bias fell from +0.42 to +0.29 m [T]. Two lessons follow. First, scale must be fixed for *every* frame, not just the lucky ones. UrbanVGGT does this with a fixed height prior plus a per-frame plane fit. Second, scale is not the only error. Edge noise and parked cars remain. Even on its accepted crops, UrbanVGGT reports 0.25 m, not centimetres.

The iPhone rig attacks scale from three sides at once. We tape the camera height to about ±2 cm on 2.5 m. That is under 1 %, or about 1–2 cm on a 2–3 m sidewalk [E]. ARKit poses are already metric, because they fuse the IMU with the camera. LiDAR measures the road beside the car directly. Two independent scale anchors let us catch the 5–8 % of frames where any single source fails. We flag a frame when they disagree by more than about 3 % [E]. MoGe-2 stays in the pipeline. It has the best measured shape accuracy among the models tested: aggregate relative error **0.157**, against 0.213 for UniDepthV2 ([What the Averages Hide](https://arxiv.org/pdf/2611.20518)). But it was never tested inside UrbanVGGT's plane-fit wrapper. Running that bake-off on DC is a cheap first step. The candidates are MoGe-2, VGGT (0.252 m) and UniDepthV2 (0.289 m) ([UrbanVGGT](https://arxiv.org/html/2603.22531v2)).

Tilt matters as much as scale on the old single-frame method. At 2.75 m height, 1° of plane error moves a point 4 m away by about **0.15 m** and a point 7 m away by about **0.36 m**. So a 3 m sidewalk gains about **0.21 m of width error per degree** [E]. Two changes make tilt nearly irrelevant. We fit the road plane from LiDAR near the car, and a separate sidewalk plane raised by the measured curb. Better still, we triangulate the far edge in 3D from several frames. Then width is a 3D distance between two measured lines, and no plane angle enters it.

## One phone tilted 30° in portrait sees both the curb and the wall

The capture notes said to tilt the camera 30–45° down, so the sidewalk falls inside LiDAR range. The parked-car method needs the wall above the cars in view. Both goals fit in one frame if the tilt stays near 30° and the phone stands in portrait. The geometry below is ours [E]. It assumes a phone 2.5 m above the road, facing sideways. A parked car 1.5 m tall sits between 2.5 m and 4.3 m out. The curb is at 4.45 m and the wall of a 2 m sidewalk at 6.6 m. The camera has a focal length of about 1,450 px on the 1,920 px side, which gives a field of view of about 67° on the long side and 53° on the short side. The sight line over the car roof meets that wall about **1 m above the ground**.

| Tilt down | Phone held | Road beside car (LiDAR scale) | Curb | Wall above the cars | Verdict [E] |
|---|---|---|---|---|---|
| 15° (old plan) | Landscape | Not seen; frame bottom lands at 2.8 m, on the parked car | Seen, low in frame | Seen, but a third of the frame is sky | Loses the LiDAR road anchor |
| **30°** | **Portrait** | **Seen from 1.25 m out, 3–4 m slant range** | **Seen, about 5.0 m slant range** | **Seen from 1.0 m to 2.9 m high** | **Best single-phone choice** |
| 30° | Landscape | Seen from 1.65 m out | Seen | Seen from 1.0 m to 2.1 m high | Works; thinner wall band |
| 40° | Portrait | Seen | Seen | Only 1.0–1.75 m | Marginal |
| 40–45° | Landscape | Seen | Seen | **Not seen** | Breaks the back-edge method |

The table shows why a 45° tilt is a trap. It buys a little more LiDAR on the road, which we already have at 30°, and it costs the whole wall. A 2.5 m mast beats 2.75–3 m for the same reason. The curb's slant range falls to about 5.0 m, right at the LiDAR limit, while the wall stays in view [E]. Wider sidewalks are easier, not harder. At 4 m wide the wall sits 8.6 m out, and the 30°-portrait view sees it from 0.5 m to 3 m high [E].

So LiDAR does the near field, and fused multi-frame geometry does everything beyond 5 m. iPhone LiDAR is very good up close. Its standard deviation is **under 0.5 cm in a 0.2–5 m range** indoors ([Aalto thesis](https://aaltodoc.aalto.fi/server/api/core/bitstreams/3e6fc65b-6e0e-4471-9e25-6b27c8f31d72/content)). It measures objects larger than 10 cm to about **±1 cm**, with a maximum range near **5 m** ([Luetzenburg et al. 2021](https://link.springer.com/10.1038/s41598-021-01763-9)). Outdoors, sunlight adds noise. An iPhone 14 Pro streambed survey saw **0.16 m vertical RMSE** ([Sensors 2025](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12526706/)), and Apple says per-pixel accuracy depends strongly on the confidence map ([Apple forums](https://developer.apple.com/forums/thread/650321)). We keep only high-confidence LiDAR pixels, and only use them for the road plane, curb step and near objects. The wall comes from triangulation. A sideways camera moving along the street is an ideal stereo pair. With frames 2 m apart, a 0.5 px matching error at 7 m gives only about **1 cm of depth error** [E]. ARKit's short-range drift adds little. Its end-point drift was **0.26 m over a 446 m loop at 5–15 km/h** ([Kim et al. 2022](https://arxiv.org/abs/2207.06780)), which is about 1–2 cm over a 20 m block window [E].

A second phone is optional, not required. If one is available, mount it about 15° down and turned 45° forward. It would add three things. It sees taller walls and signs on very wide sidewalks. It sees overhangs such as AC units and awnings below 2.1 m. And it likely tracks better, because a forward view sees more static structure [E]. Through-gap views add little, because one video already sees each gap from many angles. Add the second phone only if the day-one test shows the single phone misses walls or loses tracking.

The rest of the capture setup follows from the notes. Drive at **15–20 km/h**. ARKit stayed stable in a car on 3.1 km of Seoul traffic at times above 60 km/h, with **2.68 m end-point drift** ([Kim et al. 2022](https://arxiv.org/pdf/2207.06780)). Record with **Stray Scanner**. It is free and open source, and it logs video, 256×192 LiDAR depth with confidence, per-frame poses, intrinsics and IMU, but no GPS ([Stray Scanner format](https://raw.githubusercontent.com/strayrobots/scanner/main/docs/format.md); [GitHub](https://github.com/strayrobots/scanner)). A short fork should add GPS, exposure lock and heat logging. Keep **1920×1440 at 60 fps**, the usual ARKit format on Pro phones (confirm on the device), which gives about 9 cm between frames at 20 km/h [E]. ARKit's 4K mode exists, but it runs at about 30 Hz and adds heat ([Apple docs](https://developer.apple.com/documentation/arkit/arconfiguration/recommendedvideoformatfor4kresolution.md)). Set the shutter to **1/1000 s or faster**. At 20 km/h, 1/120 s smears an edge by 4.6 cm, while 1/1000 s smears it by under 6 mm [E]. Rolling shutter is small. The iPhone 15 Pro reads out in about **5 ms** ([CineD](https://cined.com/iphone-15-pro-lab-test-rolling-shutter-dynamic-range-and-exposure-latitude/)), which skews a frame by about 3 cm, mostly along the street, so width barely feels it [E].

## Stage by stage, the error shrinks from metres to centimetres

### Position: metres are enough, and RTK is optional

Width is a local, relative measurement, so absolute position only decides which block a number belongs to. Phone GNSS alone is off by **20–100 m in dense cities** at worst ([Satellite Navigation 2022](https://link.springer.com/content/pdf/10.1186%2Fs43020-022-00079-x.pdf)). Fusing it with the IMU brought urban driving error **under 1.5 m** ([York thesis](https://yorkspace.library.yorku.ca/bitstreams/0f05a19e-fb38-4732-b7fc-6d05e0970d81/download)). Multi-frequency phone PPP stays **under 4 m in hard urban areas** ([Satellite Navigation 2024](https://link.springer.com/10.1186/s43020-024-00146-5)). We fuse ARKit relative poses with phone GPS in a factor graph (GTSAM), for about **1–3 m** absolute [E]. We should not snap our widths to OSM buildings. OSM footprints are themselves off by **2.3–4 m** on average ([Québec 2023](https://doaj.org/article/647a6f03b839424fbf34b914fa1e1cd0); [Munich 2014](https://www.ingentaconnect.com/content/tandf/tgis/2014/00000028/00000004/art00004)). So OSM is used only to name the block, never to define an edge. For centimetre positions, the cheapest iPhone-compatible receiver is the **SparkFun RTK Postcard at $219.95**, used through SW Maps ([SparkFun](https://www.sparkfun.com/sparkfun-rtk-postcard.html)). An RTK phone setup stayed **within 2–9 cm** of a total station ([Pix4D](https://www.pix4d.com/blog/pix4dcatch-accuracy-report-from-surveyor/)). Corrections could come from **LEB-CORS**, which lists 13 stations and about 3 cm network RTK, but its access terms are unknown ([LEB-CORS](https://lebcors.army.gov.lb)).

### Reconstruction: use ARKit poses, and run 3D models only in short chunks

New feed-forward 3D models are good locally and poor over kilometres. On KITTI driving, VGGT-Long reaches **24.8 m ATE** and DA3-Streaming **20.1 m**, with peak memory of **13.9 GB and 17.2 GB** ([OVGGT++](https://arxiv.org/html/2612.08657)). DROID-SLAM scored 100.3 m. MASt3R-SLAM lost tracking on every sequence, and plain VGGT ran out of memory ([VGGT-Long](https://arxiv.org/html/2507.16443v2)). ARKit already gives metric, low-drift poses, so we keep them fixed and never re-solve them. A 3D model is optional, for 10–30-frame chunks. VGGT's May 2026 memory fix allows "roughly 2-3x more input frames" on the same GPU, and only the gated VGGT-1B-Commercial checkpoint allows commercial use ([VGGT README](https://raw.githubusercontent.com/facebookresearch/vggt/main/README.md)). Whether such chunks fit in 8 GB is untested [E].

### Segmentation and edges: adapt to Beirut instead of swapping models

Our Mask2Former Swin-L is already top tier, at **64.7 mIoU** on Mapillary Vistas ([Mask2Former](https://arxiv.org/pdf/2112.01527)). OneFormer variants score 62.9–64.9 ([OneFormer](https://github.com/SHI-Labs/OneFormer)), so a swap gains almost nothing. The weak classes are the ones we need. One Vistas model scored **sidewalk 68.8 % IoU and curb 55.5 %** ([Sensors 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7571123/table/sensors-20-05202-t001)). The fix is local labels. In one domain-adaptation study, **100 target labels came within about 1 mIoU** of full supervision, and 200 matched it ([Last Mile](https://arxiv.org/html/2411.18728v1)). Fine labelling costs over **1.5 h per image** ([Cityscapes](https://arxiv.org/pdf/1604.01685)). So we label only 6–8 classes, starting from SAM 3 pre-labels. SAM-assisted labelling saved **33–94 %** of time in one study ([arXiv 2406.19057](https://arxiv.org/pdf/2406.19057)). That puts 150–300 Beirut frames at about 17–50 person-hours [E]. Training on 8 GB needs a frozen backbone with small trainable parts (Rein-style), or a few rented cloud-GPU hours ([Rein](https://arxiv.org/html/2312.04265v4)).

Edges matter more than overall mIoU, so we score with **Boundary IoU**, which catches edge errors that mask IoU hides ([Boundary IoU](https://arxiv.org/abs/2103.16562)). SegFix post-processing fixes boundary pixels best at the 1-px level ([SegFix](https://arxiv.org/pdf/2007.04269); [ABL comparison](https://arxiv.org/pdf/2102.02696)). Geometry then checks the curb, because a curb is a 10–20 cm height step and a shadow has no height ([CurbNet](https://arxiv.org/html/2403.16794v3)). We move the segmented curb line to the LiDAR step when one is found within ±30–50 cm. This works only at short range, because the step blurs with distance ([Siegemund et al. 2010](https://www.ipb.uni-bonn.de/pdfs/Siegemund2010Curb.pdf)). Our DC test agrees. Fitting straight lines through bad boundary pixels made widths worse (+0.07 m on panoramas) [T]. Expected edge error after these steps is **2–5 cm for the curb** and **3–8 cm for the wall line** [E].

### Occlusion: observe first, bridge short gaps, flag the rest

The earlier parked-car study still holds. One busy-hour drive past dense parking sees only about **25–35 % of the curb** [E]. On one Beirut street, reporters counted 25 cars parked *on* a 315 m sidewalk ([L'Orient Today](https://today.lorientlejour.com/article/1312987/sidewalk-struggles-beirut-streets-pose-challenge-to-pedestrians.html)). The chosen method has four parts. Fuse all frames of a block, and mark hidden cells as unknown. Re-drive busy blocks at a low-parking hour. Bridge the curb with a gated smooth curve, but only when a parked car stands in front of the gap. Take the back edge from the wall. Published bridges across one hidden car score **5.1 cm** ([Liu et al. 2022](https://www.gdmc.nl/publications/2022/AiC_VehicleGroundOcculsionsMLS.pdf)) and **6.0 cm RMSE** ([Zhao et al. 2021](https://mdpi.com/2072-4292/13/12/2407)), both with survey-grade laser scanners. With this method we expect **50–70 % of the curb measured**, **under 10 % unreliable**, and a block-average width error of **8–12 cm** (range 7–15 cm) [E].

### Width: one error budget per measured station

| Error source | Old archive pipeline | Perfected iPhone pipeline [E] |
|---|---|---|
| Scale | MoGe-2 guess, +26 % where checked [T] | 1–3 cm (tape + ARKit + LiDAR) |
| Pose drift over a 20 m window | n/a | 1–2 cm |
| Plane tilt | 0.21 m per degree [E] | ~0 (3D edges triangulated) |
| Curb edge | Segmentation only | 2–5 cm (LiDAR step + curb class) |
| Back edge | Segmentation only | 3–6 cm (wall plane) |
| Definition (curb top, plane height) | Assumed 0.12 m curb | 2–4 cm (measured curb, top excluded) |
| Blur, rolling shutter, sync | — | ≤1 cm |
| **Combined, measured station** | **0.47 m on foot, 1.34 m car [T]** | **5–10 cm** (root-sum-square) |

This would beat published network-level inventories. Mobile LiDAR with deep learning reported a **0.24 m mean width error** on 1–2 m sidewalks ([Transp. Res. C](https://www.sciencedirect.com/science/article/abs/pii/S0968090X20306823)). Survey-grade LiDAR at 20 hand-picked spots stayed **under 0.15 m** ([Ai & Tsai 2016](https://aichengbo.com/wp-content/uploads/2016/04/C-TRB-2016-LiDAR-ADA-Paper.pdf)). A phone-based mapper reported "often below 0.5 meters RMSE" within 5 m ([iOSPointMapper](https://arxiv.org/pdf/2512.22392)). Reviewers will be sceptical of a better phone result. Only stratified field validation will convince them.

### Objects: auto-label, check, fine-tune, then place with LiDAR

Our pole numbers, about 25 % precision and 10 % recall on foot [T], come from the wrong tool and the wrong taxonomy. Vistas splits a street light into a lamp head and a support pole. The head never touches the ground, so ground projection places it nowhere [T, from the earlier roadmap]. Zero-shot detectors are weak on new domains. Grounding DINO scored only **15.7 mAP** on the RF100-VL benchmark ([Roboflow](https://roboflow.com/blog/best-zero-shot-open-vocabulary-detection-models)). SAM 3 is much stronger. It reached **48.8 zero-shot mask AP on LVIS**, against 38.5 for the previous best ([SAM 3](https://arxiv.org/abs/2511.16719v1)). The proven route is to let a strong model pre-label, have a person check, and fine-tune a small model. Labels built from government records reached **94.0 % precision and 92.5 % recall** ([RampNet](https://arxiv.org/html/2508.09415v1)). A LoRA-tuned Grounding DINO reached **74.5–80.2 % precision and 80.6–84.2 % recall** over 11 street-furniture classes ([SVII-3D](https://arxiv.org/html/2601.10535)). Project Sidewalk classifiers averaged about **77 % precision and recall** in a city they were not trained on ([Duan et al. 2022](https://makeabilitylab.cs.washington.edu/media/publications/Duan_ScalingCrowdAiSidewalkAccessibilityAssessmentsInitialExperimentsExaminingLabelQualityAndCrossCityTrainingOnPerformance_ASSETS222022.pdf)). For Beirut we expect **70–85 %** on fixed classes after fine-tuning, and **60–75 %** on local obstacles such as generators and vendor stalls [E]. Mind the licence. Ultralytics YOLO is AGPL-3.0, including custom weights ([Ultralytics](https://ultralytics.com/license)). Our earlier roadmap picked RF-DETR for its Apache-2.0 licence; confirm that before use.

Placement improves even more than detection. A single view with depth placed telegraph poles **3.2 m** off on average. Triangulating across views brought that to **0.98 m** ([Krylov et al.](https://arxiv.org/pdf/1708.08417)). Ground-plane placement error grows with the square of distance ([arXiv 2604.10805](https://arxiv.org/pdf/2604.10805)). The iPhone changes this. ARKit distance methods averaged **under ±2.5 cm** at the image centre on an iPhone 13 Pro ([PMC10939328](https://pmc.ncbi.nlm.nih.gov/articles/PMC10939328)). So we take the median high-confidence LiDAR depth inside each object's mask within 5 m, and triangulate beyond. We use masks, not boxes, because the mask's bottom edge gives the ground-contact line and the footprint. Duplicates merge by clustering in the ARKit frame, and an object must appear in at least 2–3 frames, which also removes one-off false positives [E]. The curb offset is measured in the same local frame as the curb, so GPS error cancels. We expect **3–8 cm** within 5 m and **5–15 cm** beyond [E]. The share of Beirut objects with an unknown position within the sidewalk should fall from **69 %** [T] to under 10 % [E], because objects attach to the block's curb curve, not to the nearest transect.

Clear width follows the Amsterdam method. Subtract obstacle footprints in the 0–2 m height band from the sidewalk polygon, then record the narrowest gap ([Amsterdam pipeline](https://arxiv.org/pdf/2211.04108)). Vision-language models cannot do this job. In a Seoul test their width intervals were about ±1 m, and all of them overestimated ([MIT VLM study](https://arxiv.org/abs/2609.17882)). We report two clear widths: permanent objects only, for planning, and everything observed, for real access. We flag them against **0.9 m** (one wheelchair), **1.2 m** (the comfortable minimum used in Beirut research, where about 20 % of sidewalks fall below it) and **1.8 m** (the Global Street Design Guide minimum) ([Community Streets](https://edge.sitecorecloud.io/daralhandas9921-dargroupcor87ce-prod-3847/media/Project/dargroup/dargroup/Insights/Report_Community-Streets_Prof-Sevtsuk.pdf); [GSDG](https://globaldesigningcities.org/publication/global-street-design-guide/designing-streets-people/designing-for-pedestrians/sidewalks/geometry/)). Expected clear-width error is **10–15 cm** [E], because it stacks the width and footprint errors.

### Mapillary: a screening and gap-filling layer, not the main ruler

Archive Mapillary stays useful in four ways. It covers streets we have not driven. Older dates can anchor long curb gaps. Its map features give extra object candidates. And on-foot photos cover some areas. Its accuracy will not match the rig, because heights and poses are unknown. The best levers are UrbanVGGT's per-frame plane fit and rescale, the depth-model bake-off, and abstaining on frames where both edges are not seen. With them we expect **0.25–0.4 m on accepted on-foot stations** and **0.35–0.5 m on accepted panoramas, over 30–50 % of length** [E]. A cheap test is to apply the calibrated fleet height of 2.22 m to the uncalibrated panorama sequences. By UrbanVGGT's rule, a ±10–20 % height error would leave only about 0.1–0.2 m of bias [E].

### Expected accuracy at each stage and overall

| Stage | Today | Published anchor | Expected after the changes [E] |
|---|---|---|---|
| Absolute position | Phone GPS, 5–10 m+ | GNSS/IMU fusion <1.5 m ([York](https://yorkspace.library.yorku.ca/bitstreams/0f05a19e-fb38-4732-b7fc-6d05e0970d81/download)); RTK 2–9 cm ([Pix4D](https://www.pix4d.com/blog/pix4dcatch-accuracy-report-from-surveyor/)) | 1–3 m without RTK; 5–20 cm with RTK fixes |
| Local pose (20 m window) | n/a | 0.26 m drift per 446 m loop ([Kim et al.](https://arxiv.org/abs/2207.06780)) | 1–2 cm |
| Scale | +26 % where checked [T] | 1.571 → 0.252 m with height calibration ([UrbanVGGT](https://arxiv.org/html/2603.22531v2)) | <1 %, about 1–3 cm |
| Depth beyond 5 m | MoGe-2, unscaled | None for sidewalks | 1–3 cm (multi-frame) |
| Segmentation | Vistas model, no Beirut labels | 100–200 labels close the domain gap ([Last Mile](https://arxiv.org/html/2411.18728v1)) | Curb edge 2–5 cm; wall line 3–8 cm |
| Width, measured stretch | 0.47 m on foot, 1.34 m car [T] | 0.15–0.24 m mobile LiDAR ([Ai & Tsai](https://aichengbo.com/wp-content/uploads/2016/04/C-TRB-2016-LiDAR-ADA-Paper.pdf); [TR-C](https://www.sciencedirect.com/science/article/abs/pii/S0968090X20306823)) | **5–10 cm** |
| Width, block average with parked cars | n/a | Bridges 5.1–6.0 cm over one car ([Liu](https://www.gdmc.nl/publications/2022/AiC_VehicleGroundOcculsionsMLS.pdf); [Zhao](https://mdpi.com/2072-4292/13/12/2407)) | **8–12 cm** (7–15); 50–70 % measured |
| Object detection, fixed classes | Poles P 25 % / R 10 % [T] | 74.5–80.2 % P / 80.6–84.2 % R ([SVII-3D](https://arxiv.org/html/2601.10535)) | **70–85 % P and R** |
| Object curb offset | 69 % unknown in Beirut [T] | iPhone ARKit <±2.5 cm ([PMC10939328](https://pmc.ncbi.nlm.nih.gov/articles/PMC10939328)) | **3–8 cm** ≤5 m; **5–15 cm** beyond |
| Clear width | Not computed | No image pipeline validated | **10–15 cm** |
| Mapillary archive, accepted | 0.47 / 1.34 m [T] | 0.252 m ([UrbanVGGT](https://arxiv.org/html/2603.22531v2)) | 0.25–0.5 m on 30–50 % of length |

## Proof needs 150 laser-measured stations and calibrated intervals

Ground truth is cheap. A Leica DISTO laser meter is accurate to **±1 mm**, or ±2 mm in bright sun ([Leica](https://shop.leica-geosystems.com/sites/default/files/2024-04/Leica%20DISTO%20D5%20data-sheet_2404_V1.11_EN_update.pdf)). That is 50–100 times better than our target. RTK is needed only to check positions, and ASPRS asks for **at least 30 checkpoints** ([ASPRS Ed. 2](https://lidarmag.com/2023/10/06/the-asprs-positional-accuracy-standards-edition-2/)). For width, if the error spread is about 10 cm, 30 stations pin the MAE to about ±2.1 cm and 100 stations to about ±1.2 cm [E]. Bridged and unreliable stretches have heavier tails, so they need 60 or more stations each. We plan about **150 stations**, stratified by confidence class, street type and capture mode, with a held-out set never used for tuning [E]. About 100 object curb offsets and a full object census of about 20 block faces give detection recall. A synthetic-gap test on an empty-street re-drive gives the error-versus-gap-length curve that no published study has.

The confidence flag becomes a real interval. Our gradient-boosting flag already ranks errors. When trained on panoramas and applied on foot, high-confidence stations scored **0.32 m MAE**, against 0.80 m for low [T]. But our DC 90 % conformal intervals were about **±2.3 m** wide [T]. On Beirut ground truth we fit a separate interval per confidence class. Spatial variants keep coverage honest when errors cluster by neighbourhood. GeoConformal reached **93.67 % coverage**, against at most 81 % for bootstrapping ([GeoConformal](https://arxiv.org/html/2412.08661v1); [LSCP](https://proceedings.mlr.press/v306/jiang26at.html)). Cheap automatic rules route doubtful stations to a person: a width outside 0.3–8 m, a jump of more than 30 cm from the block median, or two passes that differ by more than 15 cm. Only the riskiest 5–10 % are reviewed in QGIS, and every correction becomes new training data [E].

Privacy and publishing have clear rules. Blur faces and plates on the laptop with EgoBlur (Apache 2.0, average recall 0.998 on one benchmark) before anything leaves it ([EgoBlur](https://arxiv.org/pdf/2308.13093v2.pdf)). Lebanon's Law 81/2018 treats any identifying information as personal data and requires a declaration to the Ministry of Economy and Trade unless an exemption applies ([DLA Piper](https://www.dlapiperdataprotection.com/?c=LB&t=law)). Publish sidewalks in the OpenSidewalks v0.3 form, `highway=footway` + `footway=sidewalk` with `width` in metres. Custom fields such as confidence intervals take the `ext:` prefix ([OpenSidewalks](https://github.com/OpenSidewalks/OpenSidewalks-Schema)). Mapillary images are CC BY-SA, so derived layers go out under ODbL ([Mapillary](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data)). For scale-up, the bottleneck is human time, not driving. Chicago-area agencies spent **565–692 staff hours** even on imagery-assisted inventories, while contracted LiDAR cost about **$474 per sidewalk-mile** ([CMAP](https://cmap.illinois.gov/news-updates/measuring-sidewalk-accessibility/)). Our target is **under 0.5 human hours per km**, at about 30–60 km of capture per day [E].

## Five open risks, each with a one-day test

| Risk | What we know | Test that resolves it | Pass mark [E] | Fallback |
|---|---|---|---|---|
| **ARKit on a roof mount** | Only vehicle study had the phone *inside* the cabin; ARKit was the only stable VIO ([Kim et al.](https://arxiv.org/pdf/2207.06780)). Apple warns blur and fast motion degrade tracking ([Apple](https://developer.apple.com/documentation/arkit/understanding-world-tracking.md)) | Drive a known 200 m loop three times at 15–20 km/h. Log loop-closure error and tracking-loss events. Add potholes and a passing bus | Loop closes within ~0.2 m per 200 m; no tracking resets | Stiffer damping; forward-angled second phone as the tracker; walk-only capture |
| **iOS 26.4 LiDAR drift report** | A 2026 developer report of drift on LiDAR iPhones on iOS 26.4+, later said to be partly fixed; anecdotal; no API to stop LiDAR feeding VIO ([Apple forums](https://developer.apple.com/forums/thread/827240)) | Same loop with scene depth on, then off. Note the iOS version | Drift with depth on is no worse than off | Pin an older iOS build; capture depth less often; rely on multi-frame geometry |
| **Heat** | iPhone is rated for 0–35 °C; above that it dims, stops charging and may close apps ([Apple](https://support.apple.com/118431)) | Two-hour run, shaded, morning versus midday. Log thermal state and dropped frames | No "serious" state within 2 h in the morning | Capture before 11:00 or after 16:00; fan; battery swaps instead of charging |
| **LEB-CORS access** | 13 stations, ~3 cm network RTK; terms unknown; the site failed a TLS check ([LEB-CORS](https://lebcors.army.gov.lb)) | Send a formal request to the Directorate of Geographic Affairs now | Credentials and fix rate measured on 2 km of Beirut streets | Own base with a second Postcard and free PPK post-processing; or skip RTK, since width does not need it |
| **Beirut parking turnover** | Early-morning occupancy fell to 30–40 % in one US study, but busy parking can stay full even as cars change ([Arlington](https://arlingtonva.us/files/sharedassets/public/v/1/transportation/documents/rkk_onstreet_parking_study_other-areas.pdf); [Balado et al. 2020](https://isprs-annals.copernicus.org/articles/VI-4-W1-2020/13/2020/isprs-annals-VI-4-W1-2020-13-2020.pdf)) | Drive 5 sample streets at three times: Sunday early, weekday mid-morning, weekday evening. Count the visible curb share | Re-drive adds ≥15 points of visible curb | If cars never move, walk the flagged blocks instead |

Two smaller risks deserve a check on the same day. LiDAR range in strong sun is unmeasured at 3–7 m. And no Lebanese rule on roof-mast height was found, so check overhead clearance on the test route.

## Conclusion

The pipeline's weak point has moved. In the archive era the problem was *knowing how big things are*. UrbanVGGT's ablation and our own 2.22-versus-2.79 m calibration show that most of the car error was scale, a problem the iPhone rig removes on day one. What remains is *seeing both edges*. That is a capture problem: tilt, the timing of re-drives, and walking the leftover blocks. Learned models have little to add there. The tilt conflict was smaller than it looked. A 30° portrait view gives LiDAR the road and the curb, and gives triangulation the wall. LiDAR then becomes a scale checker and a near-field ruler rather than the whole measuring system.

The pilot's most valuable outputs are not width errors. They are three curves nobody has published. The first is ARKit drift on a moving roof. The second is the measured share of curb by street type and hour. The third is width error against gap length. With those curves and about 150 laser-measured stations, every published width can carry an honest label: measured to about 5–10 cm, bridged with a stated error, or not yet known. Until then, the centimetre figures in this report are targets with a test plan, not results.

## The perfected pipeline, step by step

### Phase 1 — Setup
1. Use one iPhone Pro as the main camera.
2. Keep a second iPhone as an option, not a must.
3. Install Stray Scanner on the phone.
4. Plan a small fork of it to add GPS, exposure lock and heat logging.
5. Pin one iOS version on every phone.
6. Do not update iOS during a campaign.
7. Build a roof mast that holds the phone 2.5 m above the road.
8. Use a vibration-damped clamp.
9. Tether the mast to the car.
10. Fit a white sunshade with air flowing behind the phone.
11. Buy a laser distance meter.
12. Buy a SparkFun RTK Postcard only if absolute positions are needed.
13. Send the LEB-CORS access request now.
14. Install EgoBlur on the laptop.

### Phase 2 — Calibrate
1. Face the phone sideways, toward the sidewalk.
2. Hold it in portrait.
3. Tilt it 30° down.
4. Check the live view: road at the bottom, wall above the cars at the top.
5. Tape the camera height above the road to ±2 cm.
6. Write the height in the run log.
7. Run one checkerboard calibration per phone.
8. Accept ARKit's focal length if it is within 0.5 % of the checkerboard.
9. Lock focus at about 4–5 m.
10. Set the shutter to 1/1000 s or faster.
11. Measure the offset from the RTK antenna to the phone.

### Phase 3 — Test the rig (one day)
1. Drive a known 200 m loop three times at 15–20 km/h.
2. Measure how far each loop fails to close.
3. Repeat the loop with LiDAR depth switched off.
4. Compare drift with depth on and off.
5. Run the phone for two hours in the morning, shaded.
6. Log the phone's heat state and dropped frames.
7. Check frames for motion blur.
8. Tape-measure 10 widths on the loop.
9. Compare them with the rig's widths.
10. Drive 5 sample streets at three times of day.
11. Count how much curb each pass sees.
12. Pick the low-parking hour for each street type.
13. Fix any failure before the campaign starts.

### Phase 4 — Capture
1. Drive in the lane next to the parked cars.
2. Capture each block face from its own side.
3. Keep the speed at 15–20 km/h.
4. Record at 1920×1440 and 60 fps.
5. Capture before 11:00 or after 16:00 in summer.
6. Stop when the phone reports serious heat.
7. Log RTK on the receiver, not on the phone.
8. Mark the start and end of each run with a sharp bump, so streams can be synced.
9. Re-drive busy blocks once at the low-parking hour.
10. Back up all data every evening.

### Phase 5 — Process
1. Blur faces and plates with EgoBlur at a low threshold.
2. Spot-check 200 blurred frames per capture day.
3. Keep raw video encrypted and offline.
4. Delete raw video once processing is done.
5. Join GPS to frames by timestamp.
6. Fuse ARKit poses and GPS in a factor graph.
7. Use OSM only to name the block, not to set edges.
8. Segment frames with the Beirut-tuned Mask2Former.
9. Sharpen sidewalk edges with SegFix or SAM snapping.
10. Keep only high-confidence LiDAR pixels.
11. Fit the road plane from LiDAR beside the car.
12. Check scale three ways: tape height, ARKit motion and LiDAR.
13. Flag frames where the three disagree by more than 3 %.
14. Rescale MoGe-2 depth to match the LiDAR and the height.
15. Triangulate points beyond 5 m from frames 1–3 m apart.
16. Fuse all frames of a block into one grid.
17. Mark hidden cells as "unknown", never as "not sidewalk".

### Phase 6 — Measure width
1. Find curb points where LiDAR shows a height step over 3 cm.
2. Combine them with the curb class from segmentation.
3. Fit one smooth curb curve per block.
4. Bridge a gap only when a parked car stands in front of it.
5. Never bridge across a driveway or a corner.
6. Never bridge gaps longer than 20 m.
7. Fit the wall plane between 0.8 m and 3 m above the ground.
8. Fit a separate plane on the sidewalk itself.
9. Cut the wall plane with the sidewalk plane to get the back edge.
10. Measure the curb height instead of assuming it.
11. Leave the curb top out of the width.
12. Measure the width every 1–2 m, at right angles to the curb.
13. Label each slice: measured, short bridge, long bridge or unreliable.
14. Give each slice its own error estimate.
15. Put blocks with over 10 % unreliable curb on the walking list.
16. Walk those blocks with the same phone.

### Phase 7 — Objects
1. Pre-label 300–800 Beirut frames with SAM 3.
2. Use local prompts such as "utility pole", "generator" and "vendor cart".
3. Have a person accept or fix each label.
4. Fine-tune a small detector, RF-DETR or YOLO11-seg.
5. Check the licence before choosing YOLO, which is AGPL.
6. Merge all pole types into one "vertical pole" class.
7. Attach lamp heads and sign faces to the pole below them.
8. Use masks, not boxes.
9. Take each object's ground-contact line from the mask bottom.
10. Place objects within 5 m using median LiDAR depth in the mask.
11. Place objects beyond 5 m by triangulating several frames.
12. Merge duplicates by clustering positions per class.
13. Keep only objects seen in at least 2–3 frames.
14. Measure each object's distance from the curb in the same local frame.
15. Measure each object's footprint width.
16. Use the full 3D extent for overhangs below 2 m.
17. Tag each object as permanent, semi-permanent or temporary.
18. Count cars parked on the sidewalk as both sidewalk area and obstacle.
19. Compute clear width per slice for permanent objects only.
20. Compute clear width per slice for all observed objects.
21. Report the narrowest clear width per block.
22. Flag widths below 0.9 m, 1.2 m and 1.8 m.

### Phase 8 — Validate
1. Pick about 150 stations at random within strata.
2. Stratify by confidence class, street type and capture mode.
3. Laser-measure total width at each station.
4. Laser-measure clear width and curb height too.
5. Note whether cars were parked there.
6. Photograph each station in both directions.
7. Have a second pair re-measure 10 % blind.
8. Laser-measure the curb offset of about 100 objects.
9. Count every object on about 20 block faces for recall.
10. Delete curb stretches seen on the empty-street drive and re-run the bridge.
11. Plot width error against gap length.
12. Report MAE, RMSE, bias and the share within 10 cm and 20 cm.
13. Report object precision, recall and curb-offset error.
14. Keep a held-out set that is never used for tuning.

### Phase 9 — Improve
1. Turn the confidence flag into a 90 % interval per class.
2. Use conformal prediction on the Beirut ground truth.
3. Send the riskiest 5–10 % of stations to QGIS review.
4. Feed every correction back as training data.
5. Pick the next frames to label by model uncertainty.
6. Set bridge limits from the gap-length curve.
7. Run the depth bake-off on DC: MoGe-2, VGGT and UniDepthV2.
8. Add per-frame plane fit and rescale to the Mapillary branch.
9. Test the 2.22 m fleet height on uncalibrated panorama sequences.
10. Use Mapillary only where the rig has not driven.
11. Use older Mapillary dates to anchor long curb gaps.

### Phase 10 — Publish and scale
1. Export sidewalks as OpenSidewalks lines with width in metres.
2. Store interval, confidence, date and source in `ext:` fields.
3. Publish obstacles as points with their curb offset.
4. Release the data under ODbL.
5. Credit Mapillary where its images were used.
6. Discuss with the local OSM community before any import.
7. Re-check 30 stations in each new district.
8. Re-check 30 stations after any model or camera change.
9. Recalibrate the intervals if MAE worsens by more than 3 cm.
10. Track human hours per km, with a target under 0.5.
11. Scale capture to about 30–60 km per day.
