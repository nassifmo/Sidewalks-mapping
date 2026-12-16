# Rig test plan (Phase 3)

**Goal:** prove the iPhone-on-car rig works before any real capture campaign.
**When:** one weekday for the main tests, plus one short Sunday-morning drive for the parking count.
**Team:** 3 people: a driver, a phone operator and a measurer.
**Source:** Phase 3 of `reports/Perfected sidewalk mapping pipeline.md`.

## What this test must answer

| # | Question | Test |
|---|---|---|
| 1 | Is the mount safe, steady and aimed right? | T1, T9 |
| 2 | Does phone tracking hold on a roof at 15–20 km/h? | T2 |
| 3 | Does the LiDAR drift report affect our iOS version? | T3 |
| 4 | Does the phone survive two hours of heat? | T4 |
| 5 | Are frames sharp enough at driving speed? | T5 |
| 6 | Does LiDAR reach the curb in sunlight? | T7 |
| 7 | Do rig widths match laser widths? | T6 |
| 8 | When is parking lowest, and how much curb does a re-drive add? | T8 |

## Equipment checklist

- [ ] iPhone Pro (12 Pro or newer), fully charged
- [ ] Power bank and a short cable
- [ ] Roof pole and clamp with vibration damping
- [ ] Tether strap from the pole to the car
- [ ] White sunshade that lets air flow behind the phone
- [ ] Laser distance meter (Leica DISTO or similar)
- [ ] 5 m steel tape
- [ ] Chalk or bright tape for marks
- [ ] 2 traffic cones
- [ ] Printed checkerboard on a rigid board (A3)
- [ ] Angle app or inclinometer, to set the 30° tilt
- [ ] Infrared thermometer (optional, cheap)
- [ ] A flat board about 50 × 50 cm, for the LiDAR range test
- [ ] Laptop and external SSD for backup
- [ ] Printed log sheets (end of this file)
- [ ] High-visibility vests

## Before the test day

1. Install Stray Scanner on the phone.
2. Write down the iOS version.
3. Turn off automatic iOS updates.
4. Record a 1-minute test clip at home.
5. Copy it to the laptop and confirm all files open.
6. Run the checkerboard calibration at home.
7. Pick a closed loop of about 200 m around one block. It should have:
   - parked cars on at least one side;
   - one straight stretch for the width stations;
   - at least one pothole or speed bump;
   - low traffic, and a safe spot to stop at the start.
8. Pick 5 sample streets for the parking count. Mix residential and commercial.
9. Check the route for low cables, balconies and bridges.
10. Measure the car's total height with the pole fitted.
11. Avoid any route with less clearance than that height plus 30 cm.

## Test day schedule

| Time | Task |
|---|---|
| 06:30 | Arrive. Fit the mount. Run T1 and T9. |
| 07:00 | LiDAR range in shade (T7, part 1). |
| 07:15 | Tracking loops with depth on (T2). |
| 07:45 | Tracking loops with depth off (T3). |
| 08:15 | Start the 2-hour heat run (T4). Keep driving the loop and the sample streets. |
| 10:15 | End the heat run. Parking pass, mid-morning (T8). |
| 11:00 | LiDAR range in full sun (T7, part 2). |
| 11:30 | Laser-measure the 10 width stations (T6). |
| 12:15 | Back up all data. Lunch. |
| 17:30 | Parking pass, evening (T8). |
| 19:00 | Back up all data. Fill in the day summary. |
| Sunday 07:00 | Parking pass, early (T8). |

## The tests

### T1: Mount and view check (parked)
1. Fit the pole and the clamp.
2. Tether the pole to the car.
3. Face the phone sideways, toward the sidewalk.
4. Hold it in portrait.
5. Tilt it 30° down with the angle app.
6. Open the live view.
7. Check that the road beside the car is at the bottom.
8. Check that the wall above the parked cars is at the top.
9. Adjust the tilt if either is missing.
10. Tape the camera height above the road. Write it to ±2 cm.
11. Push the pole firmly. It should not wobble.

**Pass:** road and wall both in view; height written down; no wobble.

### T2: Tracking loop (depth on)
1. Chalk a start line on the road.
2. Place a cone beside it.
3. Stop with the front wheel on the line.
4. Start recording.
5. Wait 10 seconds without moving.
6. Drive one lap at 15–20 km/h.
7. Stop with the front wheel back on the line.
8. Wait 10 seconds.
9. Stop recording.
10. Do 3 laps, each as its own recording.
11. Note every tracking warning the app shows.
12. Note potholes, buses and trucks passing.

**Measure later:** the distance between the start and end positions of each lap.
Stopping on the line is only accurate to about ±10 cm, so judge the average over the 3 laps.

**Pass:** average loop error of 0.2 m or less, and no tracking resets.
**If it fails:** add stiffer damping, then repeat. If it still fails, test a forward-facing phone as the tracker, or switch to walking capture.

### T3: Tracking loop (depth off)
1. Repeat T2 with LiDAR depth switched off.
2. If the app has no depth-off switch, write that down and skip this test.

**Pass:** drift with depth on is no worse than with depth off.
**If it fails:** use an older iOS version, record depth less often, or rely on multi-frame geometry.

### T4: Heat run (2 hours)
1. Start one long recording at 08:15.
2. Keep driving the loop and the sample streets.
3. Every 15 minutes, note:
   - the phone's back temperature (infrared thermometer);
   - the air temperature;
   - any heat warning, dim screen or stopped recording.
4. Stop at 10:15.

**Measure later:** dropped frames, from the frame timestamps.

**Pass:** no heat warning and no stopped recording within 2 hours; under 1 % dropped frames.
**If it fails:** capture only before 11:00 or after 16:00, add a small fan, and swap batteries instead of charging.

### T5: Sharpness check
1. After the loops, pick 50 frames at random.
2. Zoom in on the curb edge and the wall base.
3. Mark each frame sharp, soft or blurred.
4. Note the speed for each.

**Pass:** at least 45 of 50 frames sharp at 15–20 km/h.
**If it fails:** drive at 10–15 km/h, and add exposure lock to the planned app fork.

### T6: Width check (10 stations)
1. Choose 10 points on the straight stretch, about 10 m apart.
2. Mark each with chalk on the sidewalk, and number them.
3. Laser-measure the total width at each, at right angles to the curb.
4. Laser-measure the curb height.
5. Note whether a car was parked in front.
6. Photograph each station in both directions.
7. Have a second person re-measure 2 stations without looking at the first results.

**Measure later:** rig widths at the same stations, once the iPhone loading step exists.

**Pass:** median error of 10 cm or less where both edges were seen.

### T7: LiDAR range in sunlight
1. Stand the flat board on the sidewalk.
2. Park so the board is 3 m from the phone.
3. Record 10 seconds.
4. Repeat at 4, 5, 6 and 7 m.
5. Do the full set in shade (07:00), then in full sun (11:00).

**Measure later:** at each distance, the share of high-confidence depth pixels on the board and their distance error.

**Pass:** good depth up to at least 4.5 m in full sun, which is where the curb sits.
**If it fails:** use LiDAR only for the road and the scale check, and get the curb from multi-frame geometry.

### T8: Parking and curb visibility
1. Drive the 5 sample streets at each of three times:
   - Sunday early (07:00);
   - weekday mid-morning (10:15);
   - weekday evening (17:30).
2. Record every pass.
3. On each street, count the parked cars per block face.
4. Write the counts on the log sheet.

**Measure later:** the share of curb visible in each pass, from the video.

**Pass:** the best extra pass adds at least 15 percentage points of visible curb.
**If it fails:** parked cars don't move enough, so walk the flagged blocks instead of re-driving.

### T9: Safety and clearance
1. Measure the car's height with the pole fitted.
2. Compare it with the lowest point on the route.
3. Check the tether before every drive.
4. The driver never touches the phone.
5. Use hazard lights when driving below traffic speed.
6. Stop at once if the pole moves.

**Pass:** no contact, no loose parts, no near misses.

## Data handling

1. Name every recording `YYYYMMDD_test_lap01` (or `heat`, `range5m_sun`, `street3_evening`, and so on).
2. Write each name on the log sheet as you record it.
3. Copy all recordings to the laptop and the SSD at lunch and in the evening.
4. Do not share raw video. It contains faces and number plates.
5. Blur everything before it leaves the laptop.

## Software needed

| Tool | Needed for | Status |
|---|---|---|
| Stray Scanner recording loader | All tests | To build |
| Loop error calculator | T2, T3 | To build |
| Dropped-frame counter | T4 | To build |
| LiDAR range calculator | T7 | To build |
| Rig width at the stations | T6 | Needs the full pipeline |
| Visible-curb share counter | T8 | Needs segmentation on the new frames |

The test day can run before these exist. The measurements happen afterwards, on the saved recordings.

## Pass / fail summary (fill in after the day)

| Test | Pass mark | Result | Pass? | Action |
|---|---|---|---|---|
| T1 Mount and view | Road and wall in view, no wobble | | | |
| T2 Tracking, depth on | ≤ 0.2 m loop error, no resets | | | |
| T3 Tracking, depth off | Depth on no worse than off | | | |
| T4 Heat | No warning in 2 h, < 1 % dropped frames | | | |
| T5 Sharpness | ≥ 45 of 50 frames sharp | | | |
| T6 Widths | Median error ≤ 10 cm | | | |
| T7 LiDAR in sun | Good depth to ≥ 4.5 m | | | |
| T8 Parking | Re-drive adds ≥ 15 points of curb | | | |
| T9 Safety | No incidents | | | |

**Rule:** start the capture campaign only when T1, T2, T4, T5 and T9 pass. T3, T6, T7 and T8 decide the settings, not the go/no-go.

## Log sheets

### Run log

| Recording name | Time | Test | Speed (km/h) | Camera height (m) | Tilt (°) | iOS version | Warnings / notes |
|---|---|---|---|---|---|---|---|
| | | | | | | | |
| | | | | | | | |
| | | | | | | | |

### Heat log (every 15 minutes)

| Time | Air °C | Phone back °C | Warning? | Recording still running? |
|---|---|---|---|---|
| 08:15 | | | | |
| 08:30 | | | | |
| 08:45 | | | | |
| 09:00 | | | | |
| 09:15 | | | | |
| 09:30 | | | | |
| 09:45 | | | | |
| 10:00 | | | | |
| 10:15 | | | | |

### Width stations

| Station | Total width (m) | Curb height (cm) | Car parked in front? | Re-measure (m) | Photos taken? |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |
| 6 | | | | | |
| 7 | | | | | |
| 8 | | | | | |
| 9 | | | | | |
| 10 | | | | | |

### Parking counts

| Street | Block face | Sunday 07:00 cars | Weekday 10:15 cars | Weekday 17:30 cars |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |

### LiDAR range

| Distance (m) | Shade: recording name | Sun: recording name |
|---|---|---|
| 3 | | |
| 4 | | |
| 5 | | |
| 6 | | |
| 7 | | |
