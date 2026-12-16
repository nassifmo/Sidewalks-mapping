# Vehicle-mounted iPhone capture setup for cm-level sidewalk width (Beirut)

Research date: 2026-12-16. Scope: hardware, apps, camera settings, calibration, positioning and mounting for 1–2 iPhone Pros on a roof pole (2.5–3 m), driving at 15–20 km/h. Sources are cited inline. Everything under "Inferences" is reasoning or background knowledge, not a sourced fact.

## 1. Does ARKit world tracking work from a moving car (15–30 km/h)?

### Takeaway
Yes. This is the strongest finding. In a 2022 benchmark of four commercial VIO systems, ARKit was the only one that stayed stable in a car. Over about 3.1 km of Seoul city traffic, at times above 60 km/h, its end-point drift was 2.68 m. On a 446 m loop at 5–15 km/h it was 0.26 m. That works out to roughly 0.06–0.09 m of end-point error per 100 m. Moving traffic, LiDAR-related iOS regressions and fast motion blur are the main risks. Expect some slow drift, so do not rely on ARKit for absolute position over long runs.

### Cited Findings
- The test rig used an iPhone 12 Pro Max on iOS 14.7.1 with a custom app logging ARKit 6-DoF poses at 60 Hz. For the vehicle runs the rig sat on the front passenger seat — [Kim et al., arXiv 2207.06780 (2022)](https://arxiv.org/abs/2207.06780)
- Urban roads near Seoul Station, about 3.1 km, "plenty of moving people, cars, and occasional large vehicles", "sometimes exceeding 60 km/h". ARKit's final drift error (FDE) was 2.68 m. The paper says "Only ARKit is able to produce stable motion tracking results even in a vehicular test." ARCore, the RealSense T265 and the ZED 2 diverged or drifted badly — [Kim et al. 2022](https://arxiv.org/pdf/2207.06780)
- In a dark underground car park the car was driven repeatedly over the same loop, about 446 m at 5–15 km/h. FDE was 0.26 m for ARKit, 1.14 m for ARCore, 9.01 m for the T265 and 10.85 m for the ZED 2. ARKit's repeated laps overlapped closely; the others showed rotational drift — [Kim et al. 2022, Table I](https://arxiv.org/pdf/2207.06780)
- Walking outdoors on campus (514 m), ARKit's FDE was 2.01 m against 0.07 m for ARCore. ARKit is not always best on foot. The authors say ARKit rarely loses tracking or jumps, even in crowds and fast motion — [Kim et al. 2022](https://arxiv.org/pdf/2207.06780)
- Apple's documentation says world tracking assumes a mostly static scene with stable visual detail. Excessive motion causes blur, or too much distance between features from one frame to the next, and both reduce tracking quality — [Apple, Understanding World Tracking](https://developer.apple.com/documentation/arkit/understanding-world-tracking.md)
- 2026 developer report: a world-tracking drift regression on LiDAR devices (14 Pro, 16 Pro) on iOS 26.4+, absent on non-LiDAR iPhones. There is no public API to stop LiDAR feeding into VIO. Later replies say continuous drift was fixed in newer iOS, but some outdoor alignment inconsistencies remained. Anecdotal — [Apple Developer Forums thread 827240](https://developer.apple.com/forums/thread/827240)
- Other forum threads report the whole scene drifting or transforms drifting — [Apple forums 739577](https://developer.apple.com/forums/thread/739577), [788370](https://developer.apple.com/forums/thread/788370)

### Inferences
- 15–20 km/h is well inside the regime where ARKit has been shown to work. The car-park test was at 5–15 km/h and the road test went past 60 km/h.
- FDE is an end-point error. ARKit may correct drift when it revisits a place, so errors in the middle of a run can be larger than FDE suggests. Width is measured within one frame or a short window, so drift matters for georeferencing, not for width. Width error comes from depth/scale and calibration.
- Failure modes to plan for:
  - A side camera filled by a passing bus or truck has almost no static features.
  - Long tunnels or underpasses.
  - Strong low sun straight into the lens.
  - Large vibration spikes from potholes and speed bumps.
  - The 26.x LiDAR VIO regression.
- Pin the iOS version across the fleet, and test it on a known 200 m loop before each campaign.
- The 45° forward camera sees more static structure and less motion blur than the 90° side camera. It is likely the more robust tracker.

### Gaps
- No published study uses ARKit on a roof-mounted, outward-facing phone at 15–30 km/h, and none reports drift per 100 m with RTK ground truth. All the vehicle numbers are from one 2022 paper, an iPhone 12 Pro Max on iOS 14, mounted inside the cabin.
- No measured effect of vibration or sun glare on ARKit tracking was found.

## 2. Capture apps (RGB + poses + intrinsics + LiDAR depth + IMU + GPS)

### Takeaway
Stray Scanner is free and open source and records everything the pipeline needs except GPS: HEVC RGB video, 256×192 depth, confidence, per-frame poses and intrinsics, and IMU. Record3D is mainly a streaming and 3D-video tool with paid add-ons. Neither records GPS or 4K. If GPS, 4K frames or manual exposure are needed, a small custom ARKit app (or a fork of Stray Scanner) is the way to get them.

### Cited Findings
- **Stray Scanner data format:**
  - RGB is `rgb.mp4`, an HEVC-encoded video.
  - Depth is a 16-bit PNG, 256×192, in millimetres.
  - Confidence is a 192×256 PNG with values 0, 1 or 2.
  - `odometry.csv` has timestamp, frame, x y z, qx qy qz qw, fx fy cx cy, distortion_center_x and distortion_center_y. That gives a pose and intrinsics for every frame.
  - `camera_matrix.csv` holds the intrinsics from the final frame only.
  - `imu.csv` has acceleration in m/s² and rotation rate in rad/s.
  - The resolution, frame rate and IMU rate are not documented.
  — [strayrobots/scanner docs/format.md](https://raw.githubusercontent.com/strayrobots/scanner/main/docs/format.md)
- Stray Scanner does not record GPS. The README lists "Recording other modalities, such as audio, Wifi or GPS" as a possible future contribution — [GitHub strayrobots/scanner](https://github.com/strayrobots/scanner)
- The App Store release notes for Stray Scanner mention a frame-rate setting in the record view and depth saved as PNG — [App Store, Stray Scanner](https://apps.apple.com/us/app/id1557051662)
- Record3D exports FBX, glTF, PLY sequences, OBJ, Alembic and RGBD mp4. Streaming and RGBD video export need a paid add-on — [App Store, Record3D](https://apps.apple.com/us/app/id1477716895?l=en-us)
- Record3D's open-source library streams over USB. Pose streaming was added in 2022 (v1.7.2+) and confidence-map streaming in 2024 (v1.10+). The README does not mention IMU, GPS or intrinsics files — [GitHub marek-simonik/record3d](https://github.com/marek-simonik/record3d)
- A Record3D GitHub issue asks how to get higher-resolution RGB (1920×1440), which suggests the default RGB is lower — [ecosyste.ms issue index for record3d](https://issues.ecosyste.ms/hosts/GitHub/repositories/marek-simonik%2Frecord3d/issues)
- **ARKit 4K:**
  - `recommendedVideoFormatFor4KResolution` (iOS 16+) gives 3840×2160 frames.
  - A developer reports about 30 Hz.
  - Unity's docs say it is a non-binned format, giving the highest resolution.
  - It returns nil when unsupported.
  — [Apple docs](https://developer.apple.com/documentation/arkit/arconfiguration/recommendedvideoformatfor4kresolution.md), [Apple forums 709811](https://developer.apple.com/forums/thread/709811), [Unity ARKit camera docs](https://docs.unity3d.com/Packages/com.unity.xr.arkit@6.1/manual/arkit-camera.html)
- **High-resolution stills:** `recommendedVideoFormatForHighResolutionFrameCapturing` plus `captureHighResolutionFrame` take still frames during a session. An Apple engineer says depth comes with these frames when `.sceneDepth` is enabled — [Apple docs](https://developer.apple.com/documentation/arkit/arconfiguration/recommendedvideoformatforhighresolutionframecapturing.md), [Apple forums 805839](https://developer.apple.com/forums/thread/805839)
- A 2026 forum report says `captureHighResolutionFrame` rejects `.quality` (no Deep Fusion) while ARKit is running — [Apple forums 860558](https://developer.apple.com/forums/thread/860558)
- Only formats listed in `supportedVideoFormats` can be used — [Apple forums 744782](https://developer.apple.com/forums/thread/744782)
- The 2022 VIO benchmark used a custom ARKit logger saving 60 Hz poses, RGB and IMU, which shows a custom app is a normal route — [Kim et al. 2022](https://arxiv.org/pdf/2207.06780)

### Inferences
- Background knowledge, not verified in this session:
  - ARKit's default world-tracking format on Pro iPhones is 1920×1440 at 60 fps, or 1920×1080. The `sceneDepth` LiDAR map is 256×192 at the camera frame rate.
  - Polycam and 3D Scanner App produce meshes and point clouds, not raw per-frame poses, depth and IMU. They are less suited to a frame-based pipeline.
  - NeRFCapture streams or saves RGB, depth and poses for NeRF tools.
  - The Spectacular AI SDK records synchronised ARKit data, and may include GPS on some platforms.
- **Recommended app:**
  - Start with Stray Scanner: free, open source (MIT) and with a documented format.
  - Log GPS separately, either with a second logging app or with the RTK receiver's own logs. Join the streams by timestamp.
  - Fork Stray Scanner, which is Swift, to add GPS (CoreLocation), 4K format selection and exposure lock if the budget allows a few days of iOS development.
- **4K vs 1920×1440:**
  - 4K roughly doubles linear resolution, which helps with kerb edges and small objects.
  - It halves the frame rate to about 30 fps, so frames are spaced about 18.5 cm apart at 20 km/h.
  - It increases heat and storage.
  - At 1920×1440 and 60 fps, frames are about 9 cm apart at 20 km/h.
- **Recording time:** HEVC RGB plus PNG depth runs to several GB per hour. Plan for 256 GB+ phones or regular offloads.

### Gaps
- No confirmed official frame rate or RGB resolution for Stray Scanner or Record3D, and no confirmed IMU rate. These should be measured on the actual device.
- Polycam, 3D Scanner App, NeRFCapture and Spectacular AI specs were not verified in this session.
- No confirmation that LiDAR `sceneDepth` stays available in the 4K format on 15/16/17 Pro.

## 3. Camera settings (stabilisation, lens, focus, shutter, frame rate, rolling shutter, HEVC)

### Takeaway
Measured rolling-shutter readout on the iPhone 15 Pro is about 4.7–5.3 ms. At 20 km/h that skews a frame by about 3 cm from top to bottom, which is small but not zero. Motion blur from exposure time is the bigger risk. Keep exposure at or below about 1/1000 s in daylight, and lock focus. ARKit handles stabilisation and lens choice itself (no OIS/EIS cropping in the AR stream).

### Cited Findings
- **iPhone 15 Pro rolling-shutter readout (CineD lab, 300 Hz strobe, 4K ProRes / Apple Log):**
  - 13 mm ultrawide: 4.7 ms
  - 24 mm main: 5.3 ms
  - 77 mm: 5 ms
  - 120 mm on the Pro Max: 5 ms
  - front camera: 9.3 ms
  - CineD calls about 5 ms "an excellent result" compared with cinema cameras.
  — [CineD iPhone 15 Pro lab test (2023)](https://cined.com/iphone-15-pro-lab-test-rolling-shutter-dynamic-range-and-exposure-latitude/), [CineD camera database](https://www.cined.com/camera-database/?camera=iPhone-15-Pro)
- Apple: excessive motion blurs the image and reduces tracking quality — [Apple, Understanding World Tracking](https://developer.apple.com/documentation/arkit/understanding-world-tracking.md)
- The 4K ARKit format is non-binned. Binned formats such as 1920×1440 combine sensor pixels — [Unity ARKit camera docs](https://docs.unity3d.com/Packages/com.unity.xr.arkit@6.1/manual/arkit-camera.html)

### Inferences
- **Motion blur at 20 km/h (5.56 m/s), side camera at about 4 m range, focal length about 1450 px at 1920 px width (about 2.8 mm per pixel):**

  | Exposure | Motion | Blur |
  |---|---|---|
  | 1/120 s | 4.6 cm | about 16 px |
  | 1/500 s | 1.1 cm | about 4 px |
  | 1/2000 s | 2.8 mm | about 1 px |

  Kerb-edge precision needs exposure of 1/1000 s or shorter. Beirut daylight allows that, but ARKit's auto-exposure will not choose it by default.
- **Exposure and focus control:**
  - iOS 16+ ARKit exposes `configurableCaptureDeviceForPrimaryCamera`, an AVCaptureDevice, for locking focus and exposure and setting a custom ISO/shutter. This is background knowledge from WWDC22 "Discover ARKit 6", not fetched here.
  - Stray Scanner does not expose this, so it is a key reason to fork it.
  - Short exposure plus a tracking-safe ISO is a trade-off: noisy images also hurt VIO.
- **Rolling shutter:**
  - About 5 ms × 5.56 m/s gives about 2.8 cm skew across the full frame height (vertical readout).
  - Readout runs top to bottom in sensor orientation. Mount the phone so readout direction is perpendicular to motion, or correct it in software.
  - The readout in ARKit's binned video modes may differ from the 4K ProRes figure.
- **Focus:** Lock focus at about 3–5 m (the kerb distance). Autofocus hunting changes the intrinsics a little. ARKit's per-frame fx/fy partly absorbs this, but a locked lens is more repeatable.
- **Lens:** ARKit uses the 1× wide main camera for the RGB stream. Telephoto and ultrawide are not available in world tracking, so lens switching is not a concern. A Stray Scanner capture always uses the main wide camera.
- **Stabilisation:** OIS still moves the lens element in the AR stream. This slightly shifts the principal point under vibration and is an argument for good mechanical damping. ARKit does not apply EIS cropping.
- **HEVC:** At the default bitrate it softens fine texture such as kerb edges and tiles. If kerb detection suffers, use 4K, or a custom app that saves JPEG or high-bitrate frames.

### Gaps
- No measured rolling-shutter readout found for the iPhone 16 Pro or 17 Pro, or for ARKit's binned 1920×1440 mode.
- No documentation found on the HEVC bitrate Stray Scanner uses.
- Not verified whether OIS can be disabled under ARKit.

## 4. Calibration (intrinsics, extrinsics, camera height and tilt, multi-phone time sync)

### Takeaway
Use ARKit's per-frame intrinsics as the default. They are factory-calibrated and update with focus. Use OpenCV checkerboard calibration only to check them, or to get distortion, which ARKit gives only as a distortion centre or lookup table. Do not use a tape-measured camera height for scale when LiDAR depth and ARKit metric poses exist. Use height and tilt only as a cross-check, and recover the true ground plane from LiDAR or the road surface.

### Cited Findings
- Stray Scanner logs per-frame fx, fy, cx, cy and a distortion centre, and keeps `camera_matrix.csv` from the final frame "for backward compatibility" — [Stray Scanner format.md](https://raw.githubusercontent.com/strayrobots/scanner/main/docs/format.md)
- Apple says the accuracy of individual depth values "highly depends" on the confidence level. Filter depth by confidence — [Apple forums 650321](https://developer.apple.com/forums/thread/650321)
- iPad Pro LiDAR: standard deviation under 0.5 cm within an effective range of 0.2–5 m (thesis, indoor conditions) — [Aalto thesis](https://aaltodoc.aalto.fi/server/api/core/bitstreams/3e6fc65b-6e0e-4471-9e25-6b27c8f31d72/content)
- A vendor, Matterport, rates smartphone LiDAR at ±100–200 mm and says error grows with range and sunlight adds noise. This is competitor marketing — [Matterport](https://matterport.com/learn/lidar/accuracy)
- Handheld iPad LiDAR profiling of crashed vehicles: maximum profile RMSE of 3 cm against a terrestrial laser scanner — [Sensors 2021, 21(23):8076](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8659977/)
- iPhone 14 Pro LiDAR in forested streambeds: vertical RMSE of 0.16 m — [Sensors 2025, 25(19):6141](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12526706/)

### Inferences
- **Geometry check:**
  - Camera at 2.75 m, tilted 15° down, facing 90° to the side.
  - The car is in the nearest lane, so the kerb is about 1.5–3 m sideways, or more behind parked cars.
  - Slant range to the near kerb is about 3.5–4 m. To the far edge of a 2–3 m sidewalk it is about 5–7 m.
  - LiDAR is only reliable to about 5 m, so the far edge is often outside it.
  - A 15° tilt points the optical axis at the ground about 10 m away, which is too shallow.
  - **Recommendation:** a steeper tilt of about 30–45° down. This puts the image centre on the sidewalk (atan(2.75/4) ≈ 35°), shortens slant range into the LiDAR band, and reduces occlusion behind parked cars. The inference rests on the 0.2–5 m range above.
- **Scale:**
  - ARKit poses are already metric, from IMU plus LiDAR.
  - Camera height gives scale only through the flat-ground assumption. A 2 cm height error at 2.75 m is about a 0.7% width error, about 1.5 cm on a 2 m sidewalk.
  - Tilt errors matter more for widths found by ground-plane intersection. Re-estimate the road plane per frame from LiDAR points, with RANSAC.
- **Intrinsics:**
  - ARKit's are good enough for the pinhole model.
  - Run a one-off checkerboard or ChArUco calibration (OpenCV, 20–30 views) on each phone, with focus locked at the capture distance. Compare fx with ARKit's: a difference under 0.5% means you can trust ARKit.
- **Extrinsics between two phones:**
  - Each phone has its own ARKit world frame, so the frames are not shared.
  - Align them after capture: ICP on the LiDAR clouds, or a common RTK trajectory plus a fixed rig-measured lever arm.
- **Time sync:**
  - ARKit timestamps are device uptime.
  - Record a shared event at the start and end of each run: a clap or flash visible to both cameras, or a bump spike in both IMUs.
  - Map each phone to UTC using its GPS/NTP wall-clock offset, logged at start.
  - Expect 10–30 ms sync, which is about 6–17 cm of travel at 20 km/h. Correlating the IMU streams can get below 10 ms.

### Gaps
- No peer-reviewed comparison of ARKit-reported intrinsics with OpenCV calibration on iPhone 15/16/17 Pro was found.
- No outdoor, sunlit measurement of iPhone LiDAR error at 3–7 m was found. The mining study (UNESP) and Remote Sensing 2022 papers in search results were not read in full.

## 5. Positioning (phone GPS, low-cost RTK with iPhone, NTRIP in Lebanon)

### Takeaway
Phone GPS in urban canyons is 5–10 m typically and tens of metres at worst. That is fine for picking out street segments but not for map-level sidewalk placement. Lebanon has an official 13-station network (LEB-CORS, run by the Lebanese Army) offering about 3 cm network RTK. Access terms are unknown. The cheapest RTK receiver confirmed to work with iPhone is the SparkFun RTK Postcard ($219.95), which uses Bluetooth LE with SW Maps on iOS. The Emlid Reach RX2 is MFi-certified but costs $2.4–3.6k.

### Cited Findings
- **Smartphone GNSS in the city:**
  - Typical chipsets have more than 5–10 m error in open sky and 20–100 m in dense urban areas (Mi 8 paper).
  - In a car on the dashboard, horizontal RMS was 7 m, with 2–3 m typical and tens to hundreds of metres in heavy multipath.
  - Hong Kong 3D-mapping-aided L5 work reached about 10 m on average.
  — [PMC8577807](https://pmc.ncbi.nlm.nih.gov/articles/PMC8577807), [Satellite Navigation s43020-021-00042-2](https://link.springer.com/10.1186/s43020-021-00042-2), [PolyU IPN lab](https://www.polyu.edu.hk/aae/ipn-lab/us/publications/Fullpaper/Urban%20Positioning_3D%20Mapping%20Aided%20GNSS%20using%20Dual-Frequency%20Pseudorange%20Measurements%20from%20Smartphones.pdf)
- Smartphone GNSS with IMU and PPP brought horizontal RMSE from about 10 m to under 1.5 m in vehicle tests with urban multipath (dissertation) — [YorkSpace](https://yorkspace.library.yorku.ca/bitstreams/0f05a19e-fb38-4732-b7fc-6d05e0970d81/download)
- A 2026 study finds the environment drives GNSS error more than the device — [arXiv 2603.26706](https://arxiv.org/html/2603.26706v1)
- **LEB-CORS:** 13 stations, available 24/7/365, lists "Network RTK services for 3-centimeter real-time positioning." The site (lebcors.army.gov.lb) failed TLS verification when fetched, so access, cost and caster details are unconfirmed — [LEB-CORS](https://lebcors.army.gov.lb)
- **SparkFun RTK Postcard:**
  - $219.95, with $208.95 each for 10+.
  - The iOS quickstart says to use SW Maps with Instrument Model "Generic NMEA (Bluetooth LE)".
  - SW Maps is free.
  — [SparkFun RTK Postcard](https://www.sparkfun.com/sparkfun-rtk-postcard.html), [SparkFun quickstart](https://docs.sparkfun.com/SparkFun_RTK_Everywhere_Firmware/quickstart-postcard)
- **SparkFun RTK Torch:** listed at $2,149.95 (out of stock); a 2024 article said about $1,500. SparkFun RTK Facet: $739.95, iPhone support not stated — [SparkFun Torch](https://www.sparkfun.com/sparkfun-rtk-torch.html), [CNX 2024](https://www.cnx-software.com/2024/05/06/sparkfun-rtk-torch-is-a-compact-and-waterproof-gnss-surveyor-with-rtk-functionality/), [SparkFun Facet](https://www.sparkfun.com/sparkfun-rtk-facet.html)
- **ArduSimple:**
  - The Portable Bluetooth Kit claims under 1 cm with NTRIP up to 35 km.
  - Sources conflict on iOS: Mouser says the Calibrated Surveyor Kit is "not compatible with iOS devices"; another listing says it is compatible.
  - Apple does not support Bluetooth SPP.
  - Calibrated Surveyor Kit about $725.
  — [ArduSimple datasheet (Mouser)](https://www.mouser.com/datasheet/2/1042/Datasheet_AS_STARTKIT_BTCASE_L1L2_0_03_RTK_Portabl-3435352.pdf), [Mouser listing](https://www.mouser.in/new/ardusimple/ardusimple-rtk-calibrated-surveyor-kit/), [findchips](https://www.findchips.com/detail/RTK%20CALIBRATED%20SURVEYOR%20KIT), [OSM diary](https://www.openstreetmap.org/user/2hu4u/diary/403660)
- **Emlid Reach RX2:**
  - MFi-certified for iPhone over Bluetooth.
  - 7 mm + 1 ppm.
  - Works with any RTCM3 NTRIP service.
  - Price ranges from $2,399 (Advexure) to $2,999 (Emlid store), with $3,649–3,899 on the homepage. The prices conflict.
  - One year of Emlid Corrections included (1–2 cm). Renewal prices also conflict: $300/yr on a 3-year plan vs $699/yr.
  — [Emlid store](https://store.emlid.com/products/reachrx), [Advexure](https://advexure.com/collections/gnss-receivers-rovers/products/emlid-reach-rx2), [Emlid blog](https://blog.emlid.com/meet-the-new-gen-reach-rx-rtk-rover-now-compatible-with-all-popular-gis-apps-on-ios/), [Emlid Corrections](https://store.emlid.com/products/emlid-corrections)
- An iPhone 14 Pro was used with a viDoc RTK rover on an e-scooter for a mini mobile mapping system (Pix4Dmatic processing). For GNSS-denied urban canyons the authors suggest SLAM or a total station — [Tamimi & Toth, ISPRS Archives XLVIII-M-3-2023](https://isprs-archives.copernicus.org/articles/XLVIII-M-3-2023/307/2023/)
- iPhone 14 Pro camera and LiDAR point clouds were tested for road information, with RTK georeferencing, against mobile LiDAR and UAS data — [ISPRS Archives XLVIII-M-1-2023-347](https://isprs-archives.copernicus.org/articles/XLVIII-M-1-2023/347/2023/)

### Inferences
- **Low budget:** Get one SparkFun RTK Postcard (about $220 plus a roof antenna). Log NMEA/RTCM on the receiver itself (SD card or Wi-Fi) rather than relying on iOS.
  - Fuse RTK fixes with ARKit odometry in post-processing. ARKit carries the trajectory through urban-canyon RTK dropouts, which will be frequent in Beirut.
  - The 2.68 m per 3.1 km drift means ARKit can bridge about 100–300 m outages with decimetre error.
- **Corrections:** Ask the Directorate of Geographic Affairs / LEB-CORS for NTRIP credentials.
  - Fallback 1: free community casters (RTK2go, Onocoy), if a nearby base exists. Not verified for Lebanon.
  - Fallback 2: set up your own base on a rooftop with a second Postcard, then post-process (PPK) with RTKLIB. Within about 10 km, PPK is free and avoids the need for live mobile data.
- **What RTK is for:** absolute georeferencing and stitching across runs. It is not needed for width itself, which is a within-frame measurement.
- **Antenna placement:** Mount the antenna on the roof pole and record the lever arm to each phone.

### Gaps
- LEB-CORS: caster address, RTCM version, cost, registration rules and civilian access are unknown, because the site failed TLS when fetched.
- No measured RTK fix rate in Beirut streets was found.
- Not confirmed whether any community NTRIP base exists in Lebanon.
- No ArduSimple iOS BLE model confirmed.

## 6. Mounting (vibration, roof pole, heat, power, legal and safety)

### Takeaway
Heat is the biggest operational risk. Apple rates iPhones for 0–35 °C ambient. Beirut summer afternoons and direct sun on a roof go well past that, so phones will dim, stop charging or close apps. Shade the phones, ventilate them and capture in the morning. Sources on vibration and roof-mount legality were thin.

### Cited Findings
- Apple: iPhone is designed for 0–35 °C ambient. Above the normal internal temperature it stops charging, dims the screen, shows a warning and "some apps may close". If it cannot cool down it enters deep sleep. Camera apps are listed as high-load triggers — [Apple Support 118431](https://support.apple.com/118431), [Spanish version](https://support.apple.com/es-lamr/118431)
- The storage range is −20 to 45 °C — [Apple Support 118431](https://support.apple.com/118431)
- In the VIO benchmark the rig was fixed to the front passenger seat, inside the cabin, not on the roof — [Kim et al. 2022](https://arxiv.org/pdf/2207.06780)

### Inferences
- **Heat:**
  - Use a white or reflective sunshade over each phone and keep airflow behind it. Consider a small 5 V fan or a MagSafe Peltier cooler.
  - Capture before about 11:00 or after about 16:00 in summer.
  - Log `ProcessInfo.thermalState` in a custom app. Stop recording at `.serious`, because ARKit drops frame rate under heat.
  - Charging adds heat. Prefer running on battery and swapping between runs, or charge at low wattage.
- **Vibration:**
  - Apple's camera-vibration advisory (motorcycle mounts damaging OIS/AF) applies to high-amplitude vibration. Background knowledge, not fetched here.
  - Use a vibration-damped mount (rubber dampers like a motorcycle anti-vibration module), and a rigid pole with guy lines to avoid pole sway.
  - Pole sway at 2.5–3 m changes camera height and tilt over time. ARKit tracks this, but a flat-ground method that assumes fixed height would not.
- **Pole height:**
  - 2.5–3 m above ground on a car roof (about 1.5 m) means a 1–1.5 m mast.
  - Check the Lebanese traffic code and Beirut overhead clearance (cables, balconies, low bridges, tunnels).
  - Many jurisdictions cap total vehicle height at about 4 m.
  - Use a quick-release or folding mast, a second person, and hazard lights at low speed.
- **Mounting choice:** Suction-cup roof mounts (camera-car style) are cheaper than roof racks but need a tether for safety.
- **Power:** Use a 12 V to USB-C PD hub. Each phone draws about 5–10 W when capturing.

### Gaps
- No sources were found on:
  - iPhone thermal throttling under ARKit with numbers (time-to-throttle at 35–40 °C)
  - measured vibration from roof poles
  - Lebanese traffic law on roof-mounted equipment or maximum vehicle height
  - power consumption of Stray Scanner or Record3D capture

## Summary of key numbers
- ARKit drift in a car: 2.68 m over 3.1 km of urban traffic (up to 60 km/h). 0.26 m over a 446 m loop at 5–15 km/h. iPhone 12 Pro Max, 2022.
- LiDAR depth: 256×192, 16-bit mm, with confidence. Reliable range 0.2–5 m (iPad study, σ < 0.5 cm indoors).
- ARKit 4K: 3840×2160 at about 30 Hz, iOS 16+.
- Rolling shutter: about 4.7–5.3 ms on the iPhone 15 Pro, which is about 3 cm skew at 20 km/h.
- Motion blur at 20 km/h: 1/120 s gives about 4.6 cm. 1/1000 s gives about 5.6 mm.
- Phone GNSS in cities: 5–10 m typical, 20–100 m worst.
- RTK on iPhone: SparkFun RTK Postcard $219.95 (BLE, SW Maps). Emlid RX2 $2.4–3.6k (MFi, 7 mm + 1 ppm).
- Lebanon corrections: LEB-CORS, 13 stations, network RTK about 3 cm. Access terms unknown.
- iPhone operating range: 0–35 °C ambient.
