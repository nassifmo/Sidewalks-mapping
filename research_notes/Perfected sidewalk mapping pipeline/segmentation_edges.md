# Sidewalk segmentation, curb and edge extraction, and cheap adaptation to Beirut (2023-2026 research notes)

Scope: street-level (car-roof iPhone video, Mapillary) segmentation of sidewalk / curb / road, boundary accuracy, geometric curb detection, few-label adaptation, sidewalk datasets, 8 GB GPU constraints. Current baseline in the project: Mask2Former Swin-L trained on Mapillary Vistas.

## 1. Current best semantic segmentation for street scenes (Vistas / Cityscapes, foundation-model segmenters, SAM 3, open-vocabulary)

### Takeaway
Supervised in-domain Mapillary Vistas semantic mIoU has plateaued around 63-65 for the Mask2Former/OneFormer family (our current model is already in this tier). The 2024-2026 gains come from DINOv2/DINOv3-backbone segmenters (Rein, EoMT) that generalise better across cities and run faster, not from big in-domain jumps. SAM 3 (Nov 2025) adds text-prompted ("sidewalk", "curb") masks but is an instance/concept model, best used as a labelling or refinement aid rather than as the main per-pixel classifier.

### Cited Findings
- Mask2Former Swin-L (multiscale) on Mapillary Vistas val: 64.7 mIoU (leaderboard listing of the CVPR 2022 paper). The paper states it is "very competitive" with specialised models on Vistas — [Papers with Code / Mask2Former](https://astro.paperswithcode.com/paper/masked-attention-mask-transformer-for); [arXiv 2112.01527](https://arxiv.org/pdf/2112.01527)
- OneFormer (CVPR 2023) on Mapillary Vistas val: Swin-L 62.9 mIoU single-scale / 64.1 ms+flip (PQ 46.7, 219M params); ConvNeXt-L 63.2 / 63.8; DiNAT-L 64.0 / 64.9 (PQ 47.8). Licence MIT. — [OneFormer GitHub](https://github.com/SHI-Labs/OneFormer)
- OneFormer on Cityscapes val: Swin-L 83.0 / 84.4 mIoU; Vistas-pretrained ConvNeXt-XL 84.5 / 85.8. Vistas pre-training adds about +1.2 to +1.6 mIoU on Cityscapes. Trained on 8x A6000 (48 GB) or 8x A100 (80 GB). — [OneFormer GitHub](https://github.com/SHI-Labs/OneFormer)
- Leaderboards: no single authoritative 2025 in-domain Vistas leaderboard was found. Higher 2025-2026 numbers are domain-generalisation (DG) settings: e.g. an EVA02-L model at 70.1 mIoU (GTA-trained, Vistas val), SoMA 68.3, CAT-Seg 66.7. Papers with Code lists a Cityscapes-trained model at 79.44 on Vistas (date unverifiable). SOTA2 validation page looks internally inconsistent. — [Papers with Code Vistas](https://paperswithcode.co/benchmark/mapillary-vistas); [SOTA2 Vistas val](https://www.sota2.com/research/sota/semantic-segmentation-on-mapillary-vistas-val)
- Lightweight reference: SegFormer-B0 gets 41.83 mIoU on Vistas val — [arXiv 2108.07007](https://arxiv.org/pdf/2108.07007)
- Rein (CVPR 2024) fine-tunes a frozen DINOv2 with few trainable tokens. It reaches 68.1 mIoU on Cityscapes without seeing any real urban data (trained on synthetic). A table row reads 68.1 / 60.5 / 67.1 for Cityscapes / BDD / Mapillary (column mapping not fully verified). Frozen DINOv2 baseline row: 64.8 / 60.2 / 65.2. Code and checkpoints at github.com/w1oves/Rein. — [arXiv 2312.04265](https://arxiv.org/html/2312.04265v4); [Rein GitHub](https://github.com/w1oves/Rein)
- Rein++ (2025) reports 71.9 mIoU on Cityscapes val in its generalisation setting — [arXiv 2508.01667](https://arxiv.org/html/2508.01667v1)
- EoMT (CVPR 2025 highlight): a plain ViT (DINOv2/DINOv3) with no adapter and no pixel decoder. It is up to 4x faster than Mask2Former-style models with ViT-L. On COCO panoptic: 56.0 PQ at 128 FPS vs 54.4 PQ at 32 FPS for the comparison model. Code under MIT. — [arXiv 2503.19108](https://arxiv.org/pdf/2503.19108); [EoMT GitHub](https://github.com/tue-mps/eomt)
- EoMT-L with DINOv3 on ADE20K 512x512: 59.5 mIoU, 137 FPS (200 FPS with max-autotune) on H100. Weights are released as deltas over DINOv3, so users must first obtain DINOv3 weights under Meta's DINOv3 terms. No Cityscapes or Vistas EoMT results listed. — [EoMT DINOv3 model zoo](https://github.com/tue-mps/eomt/blob/master/model_zoo/dinov3.md)
- DINOv3 (Aug 2025) is presented as a frozen general-purpose dense encoder; headline segmentation benchmark is ADE20K, not Cityscapes — [arXiv 2508.10104](https://arxiv.org/html/2508.10104v1)
- Frozen DINOv2-B + linear head on Cityscapes: 73.94 mIoU (shows how strong the raw features are without a decoder) — [MEROS, arXiv 2611.40234](https://arxiv.org/pdf/2611.40234)
- SAM 3 (Meta, Nov 2025; ICLR 2026): detects, segments and tracks all instances of a concept given a short noun phrase and/or image exemplar. It has a presence head and a shared-backbone video tracker. Zero-shot LVIS mask AP 48.8 (previous best 38.5). About 2x gain over prior systems on its SA-Co benchmark; 75-80% of human performance on SA-Co. SAM 3.1 (Mar 2026) adds faster multi-object tracking. — [arXiv 2511.16719](https://arxiv.org/html/2511.16719v2); [Meta blog](https://ai.meta.com/blog/segment-anything-model-3); [ICLR 2026](https://iclr.cc/virtual/2026/poster/10007181)
- SAM (zero-shot) has been tested for pedestrian-infrastructure inventory (sidewalks, crosswalks, detectable warning surfaces, curb ramps) on street-view images from mobile LiDAR — [J. Imaging 2024, PMC10971106](https://pmc.ncbi.nlm.nih.gov/articles/PMC10971106)

### Inferences
- Replacing Mask2Former Swin-L with another supervised Vistas model (OneFormer, DiNAT-L) would gain at most ~0-1 mIoU in-domain. That is not worth the effort. The real problem is domain shift to Beirut and boundary quality.
- The best upgrade path on an 8 GB GPU is a DINOv2/DINOv3 ViT segmenter (EoMT, or Rein on Mask2Former) fine-tuned on Vistas plus a few hundred Beirut frames. Reasons: better cross-city robustness (DG numbers about 65-70 on Vistas without Vistas training) and much faster inference.
- SAM 3 fits as (a) a labelling accelerator: prompt "sidewalk", "curb", "car" and then correct; (b) a refiner: snap Mask2Former's coarse sidewalk region to SAM's sharper mask edges; (c) a detector for occluders (parked car, vendor stall) to mask out unreliable edge segments.

### Gaps
- No verified 2025-2026 in-domain Vistas v1.2 / v2.0 semantic leaderboard with per-model numbers was found. InternImage Vistas results not found.
- No published Cityscapes or Vistas numbers for EoMT or DINOv3 segmenters were found.
- SAM 3 accuracy on "sidewalk" / "curb" stuff-like concepts is not reported. SA-Co is object-centric, so performance on amorphous surfaces is unverified.

## 2. Boundary accuracy: metrics and edge-refinement methods

### Takeaway
Use Boundary IoU (or boundary F-score at 1-5 px) on a small Beirut validation set, because mIoU hides edge errors on large regions like sidewalks. SegFix-style post-processing is model-agnostic and near real time. It reliably reduces boundary errors and is best at the 1-px tolerance; boundary losses (Active Boundary Loss) do better at 3-5 px.

### Cited Findings
- Boundary IoU (Cheng et al., CVPR 2021) computes IoU only on pixels within a distance d of the predicted and ground-truth contours. It is "significantly more sensitive than Mask IoU to boundary errors for large objects" and preferred over Trimap IoU and F-measure. Caveat: it favours predictions larger than ground truth. — [arXiv 2103.16562](https://arxiv.org/abs/2103.16562); [project page](https://bowenc0221.github.io/boundary-iou)
- SegFix (ECCV 2020): post-processing that replaces boundary-pixel labels with labels of interior pixels along a learned offset direction. Model-agnostic, near real time. It consistently reduces boundary errors on Cityscapes, ADE20K and GTA5 for DeepLabv3, Gated-SCNN and HRNet. HRNet+OCR+SegFix reached 84.5% on the Cityscapes test set. — [arXiv 2007.04269](https://arxiv.org/pdf/2007.04269)
- Active Boundary Loss compared with SegFix on Cityscapes boundary F-score: SegFix is better at 1 px, ABL better at 3 and 5 px — [arXiv 2102.02696](https://arxiv.org/pdf/2102.02696)
- Classical CRF fusion: a deep segmentation output fused with stereo height cues in a CRF to detect curbs (ICVGIP 2016) — [Danish et al.](https://cdn.iiit.ac.in/cdn/robotics.iiit.ac.in/uploads/Main/Publications/Danish_etal_ICVGIP16.pdf)

### Inferences
- For width measurement, a 1-2 px edge error at 10-15 m range is several centimetres, so the 1-px SegFix regime matters most. Practical stack: (1) fine-tuned segmenter; (2) SegFix or SAM-mask snapping on the sidewalk/road and sidewalk/building contours; (3) temporal smoothing across video frames, since each edge point is seen in many frames.
- Report Boundary IoU (d = 2-3% of image diagonal, or fixed 3-5 px) and boundary F at 1/3/5 px for the sidewalk class on a Beirut validation set. Also report the downstream metric: width error in cm against tape-measured ground truth.

### Gaps
- Exact SegFix boundary F-score gains and 2024-2026 boundary-loss numbers on Cityscapes were not retrieved.
- No study found that measures Boundary IoU specifically for sidewalk/curb classes.

## 3. Curb detection from geometry (LiDAR / depth height step) and fusion with images

### Takeaway
Curbs are defined by a 10-20 cm height step. LiDAR methods exploit this directly (CurbNet 2024; altitude-difference image 2024), and camera-plus-geometry fusion is an established idea. For our iPhone/Mapillary setup, the practical route is to use the height step from structure-from-motion or depth to confirm or relocate the curb line found by segmentation.

### Cited Findings
- CurbNet (Mar 2024): LiDAR point-cloud curb segmentation built on the idea that "the primary characteristic of curbs is height variation". Uses a multi-scale module for height-feature extraction. It notes that projecting 3D data to 2D loses the crucial height difference. — [arXiv 2403.16794](https://arxiv.org/html/2403.16794v3)
- Annotation-free curb detection (Sep 2024): converts LiDAR to an Altitude Difference Image and detects curbs without labels. It claims to avoid camera failures under extreme lighting. — [arXiv 2409.20171](https://arxiv.org/pdf/2409.20171)
- CurbScan (CMU): fuses sparse LiDAR, mono camera and ultrasonic. It extracts curb candidates from LiDAR height change and continuity — [arXiv 2010.04837](https://arxiv.org/pdf/2010.04837.pdf)
- Camera semantic segmentation fused with dense LiDAR by projecting points into the segmented image (2022) — [arXiv 2205.07096](https://arxiv.org/pdf/2205.07096.pdf)
- Stereo depth + pre-trained semantic segmentation for 3D curb detection on road sweepers (Springer chapter, likely 2023) — [Springer](https://link.springer.com/chapter/10.1007/978-3-031-32606-6_48)
- Older stereo work: the height discontinuity "gets blurred with increasing distance to the camera" — [Siegemund et al. 2010](https://www.ipb.uni-bonn.de/pdfs/Siegemund2010Curb.pdf). Monocular systems have been considered less robust than stereo — [UAH IV2015](https://invett.aut.uah.es/sotelo/IV2015-CurbDetection.pdf)

### Inferences
- Height-step fusion for Beirut: build a local ground point cloud (video SfM / multi-view depth). Fit the road plane. Search a band of ±30-50 cm around the segmented curb line for a 8-25 cm step, and move the edge to the step location. Flag segments with no step (ramps, worn or flush curbs). This directly targets "worn curb" and "shadow" errors, because shadows have no height.
- Use geometry only at short range (about <8-10 m) because the step blurs with distance.
- Wall bases (sidewalk/building edge) are better found as a vertical-plane intersection with the sidewalk plane than as a colour edge.

### Gaps
- No 2023-2026 paper found that measures curb-step detection accuracy from monocular depth foundation models (Depth Anything V2, Metric3D, etc.) or from iPhone video SfM. Monocular metric depth accuracy for 10-20 cm steps at street range is unverified.
- No quantitative accuracy numbers (precision/recall, cm error) were retrieved for CurbNet or the ADI method.

## 4. Domain adaptation and fine-tuning with few labels (how many Beirut frames, labelling time)

### Takeaway
About 50-200 labelled target frames recover most of the domain gap when combined with source data and self-training. In the "Last Mile" study, 100 target labels got within about 1 mIoU of full supervision, and 200 matched it. Fine labelling costs about 1.5 h per Cityscapes-style image, so labelling only the relevant classes (sidewalk, curb, road, building/wall, car, other) with SAM assistance is essential.

### Cited Findings
- "The Last Mile to Supervised Performance" (Nov 2024, DeepLabv2 / ResNet-101), GTA→Cityscapes semi-supervised domain adaptation. Results (mIoU): 50 labels 64.3; 100 labels 66.0; 200 labels 67.3; 500 labels 68.3; fully supervised on 2,975 images 67.0. Target-labels-only baseline: 41.2 / 46.5 / 52.7 / 60.4. Source + target labels (naive): 52.4 / 54.3 / 57.8 / 61.4. No target labels (UDA): 51.8. — [arXiv 2411.18728](https://arxiv.org/html/2411.18728v1)
- Same paper: source data adds +9.0 mIoU at 50 labels, +5.6 at 100, +3.1 at 200, +0.5 at 500. DAFormer extended to SSDA: 61.8 / 63.5 / 66.3 / 70.4 at 50 / 100 / 200 / 500. GTA→BDD: 43.1 with 0 labels, 52.5 with 100, 54.5 with 233 (full supervision 55.8). — [arXiv 2411.18728](https://arxiv.org/html/2411.18728v1)
- Synscapes→Cityscapes: with 100 labelled target images, supervised DeepLabV2 gets 41.9 mIoU and CutMix semi-supervised 50.8 — [arXiv 2103.04705](https://arxiv.org/pdf/2103.04705)
- Labelling cost: Cityscapes fine annotation plus QC took more than 1.5 h per image; coarse annotation under 7 min per image — [Cityscapes paper, arXiv 1604.01685](https://arxiv.org/pdf/1604.01685). Vistas is similar (~1.5 h); ACDC (adverse conditions) 3.3 h per image — [Springer MVA 2024](https://link.springer.com/article/10.1007/s00138-024-01626-z)
- Coarse annotation for urban scenes is a studied low-cost alternative — [arXiv 2212.07911](https://arxiv.org/pdf/2212.07911)
- Grounding DINO + SAM automated labelling saved about 94% of annotation time on one dataset (BRACOL) but only 33% on another (chest X-ray), depending on how much mask correction was needed — [arXiv 2406.19057](https://arxiv.org/pdf/2406.19057)
- SAM-based auto-annotation on Cityscapes and IDD video could cut annotation need by about one third with similar performance (2025) — [arXiv 2603.27697](https://arxiv.org/pdf/2603.27697)

### Inferences
- Beirut labelling target: 150-300 frames, picked by active learning (highest model entropy or boundary disagreement, spread across neighbourhoods, times of day, street types). Add 50 held-out frames for validation, with Boundary IoU and width error.
- Label only 6-8 classes (sidewalk, curb, road, building/wall, car/vehicle, person/vendor, vegetation, other) as polygons, starting from SAM/SAM 3 or current-model pre-labels in CVAT or Label Studio. Estimated 5-15 min per frame (inference from the 7-min coarse figure and SAM savings of 33-94%). That makes 200 frames about 17-50 person-hours. Not measured for this task.
- Train on Vistas + Beirut together (source data helps most at low label counts), then self-train on thousands of unlabelled Beirut frames with high-confidence pseudo-labels. Expected effect, by analogy with the "Last Mile" curves: most of the Beirut domain gap closes with 100-200 labels.

### Gaps
- No study measures minutes per image for SAM-assisted labelling of street scenes in CVAT or Label Studio.
- The label-count curves are for synthetic→real (GTA→Cityscapes) with DeepLabv2; real→real (Vistas→Beirut) with a stronger model probably needs fewer labels, but this is not verified.
- No active-learning numbers for street-scene segmentation were retrieved in this pass.

## 5. Sidewalk-specific datasets and models (Tile2Net, Project Sidewalk, Global South)

### Takeaway
Sidewalk-specific resources are mostly US and mostly aerial (Tile2Net) or label/detection-based (Project Sidewalk, RampNet). None gives pixel-accurate street-level curb edges for Middle-East streets. Mapillary Vistas remains the best pixel-level source for sidewalk and curb classes. Per-class IoU reported in one paper: sidewalk 68.8%, curb 55.5%, curb cut 14.7%.

### Cited Findings
- Vistas per-class IoU (one 2020 model, mIoU 59.4): sidewalk 68.8%, curb 55.5%, curb cut 14.7% — [Sensors 2020, Table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC7571123/table/sensors-20-05202-t001). Model identity is not clear from the table.
- Mapillary Vistas: 100 object classes in v1 — [Neuhold et al., ICCV 2017](https://openaccess.thecvf.com/content_ICCV_2017/papers/Neuhold_The_Mapillary_Vistas_ICCV_2017_paper.pdf)
- Tile2Net (CEUS 2023): segments sidewalks, crosswalks and footpaths from aerial orthotiles. Trained on Cambridge MA, Washington DC and NYC; piloted in Manhattan, DC, Boston and Cambridge — [Hosseini et al., NSF PAR](https://par.nsf.gov/biblio/10493942); [EVL PDF](https://www.evl.uic.edu/documents/ceus_mappingthewalk_miranda.pdf). Its ArcGIS Living Atlas model has over 39,000 downloads (secondary claim) — [arXiv 2611.20330](https://arxiv.org/pdf/2611.20330)
- Project Sidewalk: 35 cities, 8 countries, over 1.1 million crowd labels as of Apr 2025, with a public Hugging Face dataset — [UW PacTrans](https://depts.washington.edu/pactrans/mapping-our-way-to-accessible-cities-via-ai-powered-crowdsourcing-a-look-inside-project-sidewalk/index.html)
- ASSETS 2024 benchmark: 33 tags in 4 categories (curb ramp, crosswalk, obstacle, surface problem) for fine-grained accessibility classification — [Liu et al., ASSETS 2024](https://makeabilitylab.cs.washington.edu/media/publications/Liu_TowardsFineGrainedSidewalkAccessibilityAssessmentWithDeepLearningInitialBenchmarksAndAnOpenDataset_ASSETS2024.pdf)
- RampNet (2025): converts government curb-ramp locations into Street View labels (94.0% precision, 92.5% recall). Detector AP 0.9236 — [arXiv 2508.09415](https://arxiv.org/html/2508.09415v1)
- Crowd+AI review: only 36 (20%) published sidewalk datasets included data; 18 (10%) had curb-ramp locations — [arXiv 2206.13677](https://ar5iv.labs.arxiv.org/html/2206.13677)

### Inferences
- Project Sidewalk obstacle and surface-problem labels could be used to train an "unreliable edge" detector (vendors, obstacles, broken pavement) but would not fix edge geometry.
- Tile2Net could provide an independent aerial cross-check of sidewalk polygons in Beirut where orthophotos exist, but it would need retraining for Beirut roofs and shadows.

### Gaps
- Tile2Net per-city accuracy numbers were not retrieved.
- No Middle-East / Global-South street-level pixel dataset with sidewalk + curb was found in this pass (IDD India and similar were not checked).

## 6. VRAM, speed on an 8 GB GPU, and licences

### Takeaway
Inference with Swin-L / ViT-L segmenters fits on 8 GB at moderate resolution. Fine-tuning large models does not fit naively: published training used 26-80 GB GPUs. On the RTX 5070 8 GB, fine-tune with frozen or parameter-efficient backbones (Rein-style, linear or light heads), mixed precision, small crops and batch 1-2, or rent a cloud GPU for training.

### Cited Findings
- OneFormer training: 8x A6000 (48 GB) or 8x A100 (80 GB) GPUs; licence MIT — [OneFormer GitHub](https://github.com/SHI-Labs/OneFormer)
- EoMT-L COCO panoptic training: about 6 h on 4x H100, about 26 GB VRAM each. EoMT code MIT; DINOv3-based weights are deltas requiring DINOv3 access — [EoMT GitHub](https://github.com/tue-mps/eomt); [DINOv3 model zoo](https://github.com/tue-mps/eomt/blob/master/model_zoo/dinov3.md)
- Rein trains only a small set of tokens on a frozen DINOv2 (parameter-efficient) — [arXiv 2312.04265](https://arxiv.org/html/2312.04265v4)
- Frozen DINOv2-B + linear head reaches 73.94 mIoU on Cityscapes — [arXiv 2611.40234](https://arxiv.org/pdf/2611.40234)
- SAM 3 code and checkpoints released by Meta (SAM licence) with SA-Co evaluation data — [Meta blog](https://ai.meta.com/blog/segment-anything-model-3); [arXiv 2511.16719](https://arxiv.org/html/2511.16719v2)
- Mapillary Vistas research licence is CC BY-NC-SA (non-commercial). This is general knowledge, not re-verified in this pass. See [Vistas paper](https://openaccess.thecvf.com/content_ICCV_2017/papers/Neuhold_The_Mapillary_Vistas_ICCV_2017_paper.pdf)

### Inferences
- An 8 GB-friendly recipe: DINOv2-B/L (or DINOv3) frozen + Rein tokens or LoRA + Mask2Former/EoMT head. Use 512-768 px crops, fp16/bf16, gradient checkpointing, batch 1-2 with gradient accumulation. Alternatively, run full fine-tuning of the current Mask2Former Swin-L on a rented 24-48 GB GPU for a few hours.
- Licences matter if the output becomes a commercial or government product: Vistas-trained weights inherit non-commercial terms, and DINOv3 weights have their own Meta licence. Check both before deployment.

### Gaps
- No measured inference VRAM or FPS for Mask2Former Swin-L, EoMT or SAM 3 on an 8 GB consumer GPU (RTX 50-series) was found.
- The SAM 3 model size and minimum VRAM were not retrieved.
- Vistas and DINOv3 licence terms were not re-verified from primary pages in this pass.
