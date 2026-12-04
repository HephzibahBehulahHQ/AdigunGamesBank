# Adigun Game Bank — current project status

## World Football native 16K chair batching trial

The trial combined each seat and backrest into one indexed chair mesh
with the same material and triangles. This halved the seat draw calls
per visible stand where both parts were previously in frame. The static
build and 54 focused football tests passed. `node test-results/football-native16k-combined-chairs.mjs`
on Windows Chrome and Intel Arc 140T (ANGLE D3D11) compared the trial
with `dabab16` across four 12-second international Broadcast runs. Each
held 15,360 × 8,640 with no GL errors, disjoint timers or context loss.
Combined GPU median/p95 was 47.0/58.9 and 62.7/70.4 ms. Separate parts
measured 45.2/66.6 and 48.6/75.8 ms. Callback p95 was 133.4 and 174.9 ms
combined versus 158.4 ms in both baseline runs. The timing tradeoff did
not justify changing the draft renderer. Sustained 16K remains unverified.

## World Football native 16K pitch-shadow measurement

On `15b8cee3609007a7d4b67ba5011fdfe9f5e9151f`, the static build passed.
`node test-results/football-native16k-turf-shadow.mjs` sampled four
12-second international Broadcast runs in Windows Chrome on Intel Arc
140T (ANGLE D3D11). The loopback harness toggled shadow reception only on
the turf in on/off/off/on order. Every run held a 15,360 × 8,640 buffer
with zero GL errors or context loss. GPU p95 was 54.1 and 53.4 ms with
turf shadows, and 49.1 and 50.5 ms without. Callback p95 overlapped at
125.1–166.5 ms with shadows and 116.8–125.4 ms without. Retain pitch
shadows and investigate the remaining full-resolution rendering cost.
Sustained 16K performance remains unqualified. No release code changed.

## World Football advantage release

[PR #61](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/61)
merged at `8885131074dc4c58950b3a349be57ad328e5de60` after
[candidate verification](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46273897562).
The static build and full JavaScript suite passed with 282 passes and
one skip.
A 390 × 844 Chrome fixture verified the advantage notice, a touch shot
that uses it, and a quick turnover that recalls a free kick to the
original foul spot. No page errors or scrolling occurred.
[Main verification](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46275369242)
and [Cloudflare publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46276612969)
passed. The live studio, engine and rules matched the published hashes.
Chrome guest play verified international kickoff and a shot. A fixture
using the deployed engine verified advantage and recall to the original
foul spot after a turnover. The realistic-player draft includes the merge.

## World Football ball roll and cameras

[PR #58](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/58)
published at `ebd5ba9b4a8d288066c73937fdbde8d28f72bbdd` after
[main verification](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46267390086)
and [Cloudflare publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46268478855).
The live studio and renderer hashes matched the manifest. Chrome guest
play verified the international fixture and a shot at 390 × 844.

[PR #59](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/59)
merged at `594d07f32fea3869be873ece1cd00f355c756f22` after
[candidate verification](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46267474398).
Chrome measured Player follow rising from its 9-metre kickoff height
to over 11 metres after a shot on desktop and portrait. The
[main workflow](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46268595099)
and [Cloudflare publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46269667222)
passed. The live studio, style, app and renderer hashes matched the
published revision. Chrome at 390 × 844 verified both camera choices,
a guest shot, reduced-motion fallback and no page scrolling.

## World Football match-ball release

[PR #57](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/57)
merged at `f5e2908b6bc0d5257620131d8a6b502bd5073dba` after its
[candidate checks](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46263658555)
passed. The twelve ball panels share one instanced draw. In four
12-second Chrome samples at 3840 × 2160 on Intel Arc 140T (ANGLE
D3D11), the draw count fell from 968 to 957 per frame. Both versions
measured GPU medians of 7.3–7.5 ms and callback p95 of 16.8 ms.
The [main checks](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46264955719)
and [Cloudflare publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46266268923)
passed. The live manifest reported the exact merge revision, and the
studio HTML, CSS, app and renderer matched the deployed hashes. Chrome
at 390 × 844 verified guest access, club-to-international switching,
WebGL2, kickoff, a shot and no page scrolling.

The realistic-player draft integrated the release at `369c1b2`.
All 49 football tests and the static build passed. A visible 12-second
Chrome sample on the same adapter held a 15,360 × 8,640 drawing buffer
at 995 draws per frame. GPU median/p95 was 39.2/185.1 ms and the
callback p95 was 400.1 ms, with zero WebGL errors or context losses.
Sustained native 16K remains unverified.

A 30-second Chrome run from `4bafc24` kept the same 15,360 × 8,640
buffer on the Arc 140T and returned 308 GPU samples. GPU median/p95 was
42.8/198.9 ms and callback median/p95 was 41.8/358.3 ms. No WebGL
errors, context losses or timer disjoints occurred. The 1280 × 720
viewport capture of the native render was inspected. Those frame times
fall short of sustained 16K on this hardware.

## World Football stadium production releases

[PR #55](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/55)
batched the existing floodlight masts and deployed at
`d617c32f29751ced0362038a2a3ac366cd08fa94`.
[PR #56](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/56)
removed the hidden ground beneath the turf and deployed at
`0bf9135ea1b705df8daf2ed3c72a25f97a1b5027`.
The live WebGL studio and scene files matched both exact production
revisions. Windows Chrome guest checks verified club-to-international
switching, kickoff and a shot on each release. On the PR #56 candidate,
the 4K GPU median measured 8.6–9.1 ms versus 13.2–13.3 ms on its base
on Intel Arc 140T with ANGLE D3D11.

## World Football draft integration

Careless fouls near goal can now play on for two seconds. A shot or
five metres of progress uses the advantage. A turnover, stoppage or
expiry recalls the foul spot. Penalties and card offences still stop
play. All 54 football tests passed, including recall and shot use.
The static build and Chrome player camera and shot checks passed.

Shirt textures now include a knit pattern and stitched side panels
on the existing number map. All 52 football tests and the static build
passed. Front and side-angle Chrome roster frames were inspected with
no WebGL errors.

Hair meshes now intersect each edge at the intended hairline to avoid
jagged cutouts in close views. Close and distant styles retain their
individual shape. All 52 football tests and the static build passed.
The 960 × 540 Chrome roster frame showed the smoother hairlines and
reported no WebGL errors.

The roster now uses three close-cut hair silhouettes and a shaved
option. Each haircut stays consistent across the close and distant
head meshes. All 52 football tests and the static build passed. The
960 × 540 Chrome roster frame was inspected with no WebGL errors.

Fast receptions now angle the trapping pose toward the swept contact
point and blend back to the player's heading. Reduced motion keeps the
player's heading. All 52 football tests and the static build passed.
The inspected 960 × 540 Chrome frame showed the trapping foot beside
the ball, with no WebGL errors.

Outfield players now briefly lift the trapping foot and lean back
when receiving a fast ball. Reduced motion softens the pose. All 52
football tests and the static build passed. The 960 × 540 Chrome
first-touch fixture rendered without WebGL errors and was inspected.

Each player's eye whites and pupils now share an instanced draw while
keeping their geometry and colors. The 22-player native 16K match
measured 973 draws per frame, down from 995. All 51 football tests,
the static build and the Chrome high-catch render passed. The Arc
140T 12-second sample reported no WebGL errors or context loss. GPU
median/p95 was 42.4/56.2 ms. This establishes the draw-count reduction.

Sprint animation now blends into a deeper forward lean, longer stride
and stronger arm drive as the player accelerates. Reduced motion uses
the milder gait. All 51 football tests and the static build passed.
Chrome verified keyboard sprint, reduced-motion fallback and the
locked viewport in Player follow on desktop and portrait.

Integrated the automatic buffer change from main `8546cc9`. The static
build passed. Chrome touch verified 780 × 1688 in portrait, 1688 × 780
after rotation, and explicit 3840 × 2160. A separate Chrome session
verified kickoff, a shot, pause and resume with the 15,360 × 8,640
native buffer and low-latency context still active.

At `951ba39`, desktop Chrome on Intel Arc 140T accepted the native
16K option from the match guide, switched to Player follow, recorded a
keyboard shot, froze the clock on pause and advanced it on resume. The
15,360 × 8,640 buffer remained active with low-latency mode and no WebGL
errors or context loss. This verifies the interactive path on one adapter.

The native 16K context now requests low-latency presentation. A matched
12-second reference/candidate/candidate/reference comparison on Intel
Arc 140T (Chrome ANGLE D3D11) held 15,360 × 8,640 and 995 draws. Chrome
reported the request active. GPU p95 was 56.6–58.5 ms with it and
180.0–243.3 ms without it. Callback p95 was 141.4–141.7 ms with it and
341.7–408.3 ms without it. GPU median remained 49.0–51.2 ms across runs.
A separate 30-second candidate run measured GPU median/p95 of
42.2/54.7 ms and callback p95 of 133.4 ms. The static build passed and
the Chrome viewport frame was inspected. The samples reported no
WebGL errors, context losses or timing disjoints. Sustained 16K remains
unverified.

An additional 30-second sample from `82068c7` used Chrome ANGLE Vulkan
1.4.335 on the Arc 140T. Low-latency mode was active at 15,360 × 8,640.
GPU median/p95 was 34.0/47.3 ms over 447 samples and callback p95 was
183.3 ms. There were no timer disjoints, context losses or WebGL errors.
This backend also fell short of sustained native 16K on this adapter.

Integrated main through `594d07f`. Missing camera settings now default
to Full pitch. The draft retains native 16K, its goalkeeper catch and
the still-frame rendering behavior. All 62 football and resilience
tests passed, plus the static build and desktop and portrait Chrome
camera checks. A visible 12-second Chrome sample on the Intel Arc
140T held 15,360 × 8,640 with no WebGL errors or context losses.
GPU median/p95 was 50.2/196.5 ms. Sustained native 16K remains open.

Player follow adds a closer match camera that tracks the controlled
player and widens with distance to the ball. Reduced motion returns
to the fixed full-pitch view. The static build passed. Chrome at
1280 × 720 and 390 × 844 verified camera selection, kickoff, a shot,
the reduced-motion fallback and a locked viewport. Both views were
inspected.

Goalkeepers now raise their gloves for high catches and bring the ball
down to chest height. The animation uses the height at swept contact.
All 51 football tests and the static build passed. The high and low
960 × 540 Chrome catch renders were inspected without WebGL errors.

Ball panels now roll around the world-space axis perpendicular to
travel when a pass changes direction. The rendered ball holds its
orientation in a keeper catch. All 50 football tests and the static
build passed. The Chrome keeper catch fixture rendered without WebGL
errors.

Players now turn through the shortest angle and lean slightly while
changing direction. Shots hold their facing, and reduced motion
switches heading immediately. Forty-nine football tests passed,
including the wraparound turn and grounded boot. The Chrome
camera/buffer/play test and keeper catch fixture passed.

World Football now uses a 3,855-triangle head beyond the distant
camera threshold and restores the original 7,748-triangle head for
close views. The scalp follows the selected mesh and the thresholds
avoid frequent switches. All 48 football tests passed, including
head geometry switching. The static build and Chrome roster and
keeper catch renders passed. After merging the deployed stadium
changes into the draft at `13211cc`, a 12-second visible sample on
Intel Arc 140T with ANGLE D3D11 held 15,360 × 8,640 and 1,006 draw
calls per frame. GPU median/p95 was 50.7/280.1 ms and callback
p95 was 450.1 ms, with zero errors or context losses. This sample
does not establish a speed gain. Sustained 16K remains unverified.

The skinned limbs now use 20 radial segments instead of 32. Across
22 starting players, the limb meshes drop from 37,752 to 24,024
vertices and from 67,584 to 42,240 indexed triangles. Forty-seven
football tests, the static build and Chrome roster and catch renders
passed. A 12-second visible Arc 140T D3D11 sample held 15,360 × 8,640
with 1,006 draw calls, GPU median/p95 of 42.8/210.1 ms and callback
p95 of 333.3 ms. It reported no errors or context loss. The sample
does not establish a repeatable frame-time improvement or sustained 16K.

A matched 12-second repeat on the same Arc 140T ran the 32-segment
`b6476b3` scene, the 20-segment `214d2d0` scene twice, then the
32-segment scene again. The reference GPU medians were 41.8 and
51.2 ms. The smaller mesh measured 48.5 and 44.8 ms. Callback p95
was 366.7 and 508.4 ms for the reference and 466.7 and 425.0 ms for
the smaller mesh. All four runs held 15,360 × 8,640 with 1,006 draw
calls and no WebGL errors, context loss or timer disjoints. The
results overlap, so this is a verified geometry reduction with no
repeatable frame-time gain established on this hardware.

The player model now bends a continuous skin mesh through the knee
and places the sock below the joint. Forty-seven football tests
passed, including the weighted knee pose and grounded boot. The
static build and Chrome roster and keeper catch renders passed.

Four native 16K samples compared `b6476b3` against the `994a912`
scene in current, reference, reference, current order. The same
Windows Chrome instance on Arc 140T with ANGLE D3D11 and driver
32.0.101.8508 warmed up for five seconds and sampled for twelve
seconds per run. All runs held 15,360 × 8,640 and 1,006 reported
draw calls per frame with zero timer disjoints, WebGL errors or
context loss. The two skinned-leg runs measured GPU median/p95 of
59.0/227.6 and 53.6/244.2 ms, and callback p95 of 500.1 and 333.4 ms.
The two reference runs measured 52.1/217.8 and 50.8/236.2 ms GPU
median/p95, and 400.0 and 391.4 ms callback p95. The current geometry
had higher GPU medians in both samples. The callback tails varied
in both directions. Sustained 16K remains unverified on this adapter.

Draft `a7d403a9793e833a0434bb1cd7e1fc38a1e489ea` uses continuous
skinned arms and corrected shorts hems. All 46 football tests passed.
Chrome rendered the roster and keeper catch without WebGL errors and
both frames were inspected. The change remains on the draft branch.

A 30-second international kickoff benchmark after eight seconds of
warmup held a 15,360 × 8,640 drawing buffer on Windows Chrome with
ANGLE D3D11 and Intel Arc 140T (16 GB, driver 32.0.101.8508).
`node test-results/football-native16k-30s.mjs` recorded 261 GPU samples
at 52.1 ms median and 216.7 ms p95, and 266 animation intervals at
58.5 ms median and 383.2 ms p95. A same-session comparison used the
same build and benchmark with only `game11/scene.js` served from
`6ceafaea1a10b888be7688cfaf189f5e2a96a730`. It recorded 326 GPU samples
at 49.6 ms median and 225.1 ms p95, and 329 animation intervals at
58.4 ms median and 325.0 ms p95. Both had zero WebGL errors, context
losses and timer disjoints. A single run per scene and the mixed GPU
and callback results leave the mesh performance effect inconclusive.
Neither run meets the sustained 16K target on this adapter.

A separate Chrome frame-loop profile on the same Arc 140T used the
`a7d403a` game assets at native 16K and 4K with eight seconds of warmup
and an 18-second capture at each resolution. The loopback harness
`node test-results/football-frame-loop.mjs 16k 4k` added JavaScript
wall-clock timestamps without GPU timer queries. At 16K, 167 callbacks
measured 58.4/374.9 ms median/p95 between frames and 6.9/9.9 ms
inside a callback. At 4K, 1,195 callbacks measured 16.6/24.9 ms
between frames and 7.1/10.1 ms inside a callback. Pose updates were
at or below 0.5 ms p95 at both resolutions. Among the slowest 5% of
16K intervals, the median interval was 466.8 ms and the median time
outside the preceding game callback was 460.6 ms. Both resolutions
reported zero WebGL errors or context losses. This narrows the long
delays to outside the instrumented game callback. It does not isolate
asynchronous GPU execution from browser scheduling or presentation.

A follow-up on the same Windows Chrome/Arc 140T D3D11 setup ran the
`a7d403a` football assets with the canvas visible, hidden, hidden,
then visible. Each trial warmed up for five seconds and sampled for
twelve seconds. `node test-results/football-native16k-visibility.mjs
visible hidden hidden visible` retained 15,360 × 8,640 and reported
1,174 renderer draw calls per sampled frame in each trial. Visible
frame interval p95 was 417.1 and 650.2 ms, with 104 and 82 completed
GPU queries. Hidden interval p95 was 24.9 and 25.0 ms, but only 16
GPU queries completed per run and the eight-query queue filled.
All four trials reported zero WebGL errors, context losses and timer
disjoints. Chrome's lower hidden-canvas callback intervals do not
show sustained GPU throughput. Visibility strongly affects cadence
and query completion in this test, which cannot quantify compositor
cost independently of GPU work submission.

The football draft now batches the floodlight masts and roof braces.
The 12-second visible-canvas check on the same Arc 140T reported
1,160 renderer draw calls per sampled frame, down from 1,174.
The 15,360 × 8,640 buffer produced 89 GPU samples at 48.1/235.5 ms
median/p95 and 90 callback intervals at 58.4/375.0 ms, with zero
WebGL errors or context losses. Run-to-run variability leaves the
frame-time effect inconclusive. The static build, 46 football tests
and Chrome keeper catch render passed.

Instancing both eye whites and both irises per player reduced the
same visible native 16K sample from 1,160 to 1,072 renderer draw
calls per frame. Chrome rendered the inspected roster without WebGL
errors, and all 46 football tests passed. The 12-second Arc 140T
sample held 15,360 × 8,640 with 112 GPU queries at 50.8/167.7 ms
median/p95 and 117 animation intervals at 66.8/341.7 ms, with no
context losses or WebGL errors. One sample does not establish a
frame-time improvement or sustained 16K.

Using the player head, neck and shirt for the sun-shadow silhouette
reduced draw calls from 1,072 to 1,006. Eye and collar meshes still
render and receive shadows. The visible 12-second Arc 140T sample
held 15,360 × 8,640 with zero WebGL errors or context losses.
It recorded 131 GPU queries at 40.9/177.2 ms median/p95 and 134
callback intervals at 58.2/325.0 ms. The static build, Chrome roster
render and all 46 football tests passed. Sustained 16K is unverified.

If the browser rejects the oversized WebGL context, football retries
at standard resolution and reports 16K unavailable. Chrome simulated
the rejected allocation and verified international kickoff and a shot
after recovery. The static build and camera/redraw checks passed. A
separate Intel Arc 140T run still reported an actual 15,360 × 8,640
buffer with zero WebGL errors. Sustained 16K remains unverified.

At draft `8d8ecd2`, a 30-second international match sample after an
eight-second warmup ran at 15,360 × 8,640 in headful Windows Chrome 158
on Intel Arc 140T (ANGLE D3D11). The timed scene submitted 339 usable
GPU samples at 44.1 ms median and 146.5 ms p95. It delivered 344 animation
callbacks with 50.0 ms median and 274.9 ms p95 callback intervals. The
buffer stayed native and reported no context loss, WebGL errors or
disjoint timer results. This hardware does not meet the sustained target.
Windows reports the Arc 140T and an SMI USB display adapter. The same
runtime also ran the 30-second workload on Arc 140T through ANGLE Vulkan
1.4.335. It held 15,360 × 8,640, recorded 356 GPU samples at 41.7 ms
median and 191.9 ms p95, and produced 358 animation callbacks with 266.7 ms
p95 intervals. No context loss, WebGL errors or timer disjoints occurred.
Vulkan also falls short of the sustained target on this adapter.

The player-model draft incorporates main revision
`0aa19096e1ba24cc15f4b4086013444c196c6ae7` and retains the corner restart
rules and painted arcs. The shared renderer preserves APEX portrait
buffers and football's optional native 16K allocation. Thirty-four
football and resilience tests, the static build, and three targeted
Chrome tests passed. A short Windows Chrome Intel Arc 140T probe
reported an actual 15,360 × 8,640 drawing buffer with zero WebGL errors.
The probe does not establish sustained performance.
On the exact `78a6219` draft, the package unit command run directly with
Node reported 284 passing tests and one skipped account-email integration
check, whose local service was unconfigured. `node scripts/check-release.mjs`
passed its catalog, local links, pinned policy, artwork and syntax checks.

## World Football pitch corners

The draft adds one-metre painted corner arcs and 1.55 m posts. All 22
football tests and the static build passed. Windows Chrome rendered an
inspected 960 × 540 corner fixture with zero WebGL errors.
Corner restarts now use the same radius as the rendered arc. Opponents
are placed at least 9.15 m from the arc, measured at the simulated player
centre. The 22-test football suite passed with a regression case that
previously satisfied distance from the ball but infringed the arc.
The expanded 23-test suite then verified both teams at all four corners,
the ball fully within the arc, and play resuming through the home pass
control and the away AI.

## World Football running form

The draft varies body build and head proportions across the roster.
Twenty-seven pose and rules tests passed, including grounded boots
across all starting players. The static build and Chrome broadcast
check passed. A 960 × 540 roster fixture showed the proportions clearly
and still shows rigid silhouettes that need further character work.
The shirt sleeves now use narrower, rounded profiles with the shoulder
pivots seated closer to the torso. Twenty-seven pose and rules tests,
the static build and a 960 × 540 Chrome roster inspection passed.
The relaxed pose now keeps hands outside the shorts, and the goalkeeper
spreads both arms when preparing for a loose ball. Twenty-eight pose and
rules tests passed, and a Chrome roster close-up showed clear hand placement.
Goalkeepers now wear shaped gloves with wrist cuffs. The rendering
follows the active goalkeeper role after reassignment. Twenty-nine pose
and rules tests passed, and the Chrome roster frame showed the new kit.
A successful save now triggers a short two-handed catch pose. The
rendered ball follows the gloves before returning to the simulated
pitch position. Thirty pose and rules tests passed. A 960 × 540 Chrome
fixture produced a save through the match engine and rendered the catch
with zero WebGL errors.

The shirt, shoulders and head now share a torso pivot that leans forward
and counter-rotates with the stride. The existing leg rig still handles
foot placement. All 22 football rules and rendering tests passed,
including reduced-motion and paused poses. The static build passed and
a 1280 × 720 Chrome broadcast running frame was inspected.
Windows Chrome then completed full club and international matches on the
same candidate. The club test inspected a 3840 × 2160 drawing buffer before
playing at adaptive resolution and verified a shot, pause and substitution.
The international fixture verified a shot and pause, then finished 0–2
against Merova. That run exercised defeat feedback and did not unlock
campaign progression.

## World Football idle rendering

Startup and reset now schedule the still pitch through the same frame
loop. The draft no longer draws immediately and then repeats that work
on the first scheduled frame. Eleven resilience tests, the static build,
and Chrome fixture, camera, pause and restart checks passed.

The draft redraws the briefing, paused pitch and final frame only when the
view, controlled player or render buffer changes. Active play still renders
each animation frame. On 2026-11-29, Windows Chrome measured stable draw
counts in the briefing and during an in-match pause, with fresh draws on
broadcast selection, 1080p buffer change, kickoff and resume. Ten resilience tests and the static build
passed. This change has no measured effect on live 16K frame rates.

## World Football native 16K performance checkpoint

The pitch now uses an original mipmapped turf texture over the mowing
stripes. All 21 football rules tests passed, as did the static build and
Chrome camera check. The inspected native 16K broadcast preview showed
visible turf detail with intact markings and shadows. One 12-second
comparison on Intel Arc 140T measured 41.6/46.2 ms GPU median/p95 with
flat turf and 37.1/47.3 ms with the texture. Both trials had zero WebGL
errors and no context loss. The single comparison leaves the sustained
performance impact unverified.

Stadium seat instances are grouped by stand so the broadcast camera can
cull whole sections outside the frame. The static build and Chrome
camera/redraw test passed. One native 16K, 12-second broadcast comparison
on Intel Arc 140T measured 44.8/53.6 ms GPU median/p95 for the single
batch and 40.7/53.4 ms for stand sections, with no WebGL errors or context
loss. This single comparison does not establish a sustained frame-rate gain.

Explicit stand bounds reduced the centered broadcast draw from 5,760 to
1,920 seat instances but regressed GPU timings in both 12-second orderings.
The default scene bounds measured 37.1/51.3 and 40.8/49.9 ms GPU median/p95.
Explicit bounds measured 38.7/53.9 and 48.2/54.3 ms on the same native
16K Intel Arc 140T configuration. All runs had zero WebGL errors or
context loss. The draft retains the stand batches and their default
bounds. Sustained native 16K remains unverified.

The stadium runoff now uses a perimeter mesh joined to the pitch edge,
removing the opaque surface previously drawn beneath the grass. Two
Windows Chrome fixture and redraw checks passed. At native 15,360 × 8,640,
an instrumented 12-second kickoff on Intel Arc 140T recorded 31.2 ms GPU
median and 45.0 ms p95 with the perimeter, against 59.1 and 126.8 ms in a
loopback trial with the original slab. The inspected 1280 × 720 preview
showed intact pitch lines, runoff and shadows. Both runs reported zero
WebGL errors and no context loss. The perimeter's animation-frame p95
was 131.9 ms, so sustained 16K performance remains unverified.
Repeating the 12-second comparison in reverse order without screenshot
capture yielded 48.2/90.5 ms GPU median/p95 for the slab and 30.9/44.7 ms
for the perimeter. The perimeter kept the same native buffer and reported
zero WebGL errors or context loss. Its animation-frame p95 was 172.3 ms.

On 2026-11-29, four eight-second international kickoff samples on Windows
Chrome and Intel Arc 140T (ANGLE D3D11) compared PCF shadows on, off, off,
and on at the actual 15,360 × 8,640 buffer. Median frame intervals were
83.3, 50.1, 50.1, and 66.5 ms. The p95 intervals were 191.9, 167.1, 166.8,
and 216.4 ms. All four runs had zero WebGL errors and no context loss.
The loopback server disabled shadows in memory for the diagnostic only.
The live-match frame intervals remain too high; shadows stay enabled in
the draft. Profile the remaining scene and presentation cost separately.

A second four-run diagnostic kept the lighting and omitted the assembled
stands only in the two middle trials. At the same native buffer and on the
same GPU, the eight-second samples returned 73, 104, 24, and 23 frames.
Median intervals were 66.6, 50.1, 50.1, and 74.9 ms. P95 was 191.4,
249.9, 258.4, and 1308.3 ms. WebGL reported no errors or context loss.
The large between-trial variance prevents attributing sustained gains to
stand removal. The draft retains the stands. A follow-up needs longer,
warmed samples and separate GPU and presentation timings.

An instrumented loopback run on the same GPU and Chrome 158 used
`EXT_disjoint_timer_query_webgl2` around the full scene renderer after a
five-second kickoff warmup. In 12-second trials, native 16K yielded 103 GPU
samples at 72.1 ms median and 118.5 ms p95. Native 4K yielded 526 samples
at 11.3 ms median and 15.7 ms p95. Animation-frame p95 was 291.6 ms at 16K
and 25.0 ms at 4K. Both had zero disjoint flags, WebGL errors or context
loss. The timer includes shadow and scene draws and excludes browser
compositing. The large GPU cost is present before presentation. The
comparison uses the respective standard and experimental context settings.
A warmed follow-up held native 16K and context settings constant and
disabled shadows only in the second loopback trial. GPU median/p95 were
58.8/84.3 ms with shadows and 46.4/55.1 ms without. Both 12-second samples
reported zero disjoints, WebGL errors or context loss. The remaining GPU
time still exceeds a 33.3 ms frame interval, even with shadows disabled.

[Draft PR #43](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/43)
passed [candidate CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46223875242)
at `fe552718fe8fa851a847bb108ca165db29d40c8f`. On 2026-11-29,
Windows Chrome on Intel Arc 140T (ANGLE D3D11) ran two local
12-second matches with an exact 15,360 × 8,640 WebGL drawing buffer.
The existing pitch lighting delivered 157 callbacks, median 60 ms and
p95 189.5 ms. A diffuse turf and runoff variant delivered 172 callbacks,
median 50 ms and p95 207.5 ms. Both runs reported zero WebGL errors and
no context loss. The candidate retains the existing lighting, given the
slower p95 in the diffuse trial. Sustained 16K performance remains open.

At `01145131216d34ba2d3fd1916e80cc6f03460a32`, Windows Chrome on the
same Intel Arc 140T ran four 10-second international kickoff trials at
15,360 × 8,640 in PCF, basic, basic, PCF order. PCF produced 99 and 96
callbacks, median 66.7 and 66.4 ms, and p95 225.0 and 174.3 ms. Basic
filtering produced 149 and 109 callbacks, median 58.1 and 58.3 ms, and
p95 183.4 and 199.8 ms. All four trials completed with zero GL errors
and no context loss. The results did not show a consistent improvement
in slow frames, so the candidate retains PCF filtering.

## World Football automatic portrait buffer release

[PR #60](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/60)
is live at `8546cc9877bce1de8b791d2959524929b9027650`.
[Main verification](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46270415509)
and [Cloudflare publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46271634456)
passed. The live studio HTML, CSS, app and shared renderer matched the
published hashes. A Chrome guest session repeated the portrait, rotation
and 4K checks against the public site, including kickoff and shooting.

Automatic rendering now sizes the drawing buffer to the visible game
viewport. Chrome touch at device pixel ratio 2 verified 780 × 1688 in
portrait and 1688 × 780 after rotation. The explicit 4K mode returned
3840 × 2160, and the player-follow camera, kickoff and a shot worked
without WebGL errors or page scrolling. The static build passed.

## World Football corner restart production release

[PR #53](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/53)
published at `0aa19096e1ba24cc15f4b4086013444c196c6ae7`.
[Main CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46241494485)
and [publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46242720419)
passed. The live studio, stylesheet, app, renderer, engine and rules matched
the deployment manifest and repository. A Windows Chrome fixture using
the production modules verified all four painted arcs and restart
spacing. A separate 390 × 844 guest session switched to the international
fixture and recorded a shot through the normal controls.

## World Football campaign save fix

[PR #51](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/51)
passed [candidate CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46234679869)
and merged at `50dd7b0c170ef3f7a6b41c267141828582e9ba5a`.
Ten local resilience tests covered both campaign keys and failed or silent
international writes with a valid club save present.
[Main CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46235846405)
and [publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46236783995)
passed. On 2026-11-29, the production studio markup, stylesheet, game script
and scene matched the build manifest and inspected source. In a 390 × 844
Windows Chrome guest trial, the club-to-international switch, WebGL 2
kickoff, shot and zero page scrolling passed. A qualifying win and save
were not exercised in production.

## APEX Strategy 3D production release

[PR #42](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/42)
passed [candidate CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46233553272)
and merged at `7c12585ee350727f123328eb298209894b347794`.
[Main CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46234580269)
and [publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46235719427)
passed. The production markup, stylesheet, game script, scene and shared
renderer matched the build manifest and inspected source. On 2026-11-29,
a 390 × 844 Windows Chrome guest trial verified the native WebGL 2 buffer,
trackside replay, all ten laps, restart and zero page scrolling. The
candidate also rendered an actual 3840 × 2160 buffer in Chrome. Sustained
high-resolution performance remains unverified.

## Last Signal 3D production release

[PR #50](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/50)
published the WebGL terrain at revision
`18cbf0de711e3c884ac5641f395d9872959a77ac`.
[Main CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46233288670)
and [publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46234207419)
passed. On 2026-11-29 the production manifest and source matched the studio
markup, CSS, game script and scene. A Windows Chrome guest trial verified
the native 390 × 844 WebGL 2 buffer, touch input and zero page scrolling.

## Billionaire Challenge 3D production release

[PR #49](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/49)
published the WebGL prize ladder at revision
`8b0241706b2d49e1154c1dad3a6ae2b774219a01`.
[Main CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46231519238)
and [publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46232452233)
passed. Production markup, CSS, game script and scene matched the verified
manifest. In a 320 × 568 Windows Chrome guest trial, £100 was banked on
the active prize rung and remained after reload.

## Debate Arena 3D production release

[PR #48](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/48)
displays both sides' rubric results on a WebGL score stage with labeled
logic, evidence, and rhetoric pairs. Windows Chrome inspected the labeled
390 × 844 frame. Five focused tests on the combined Casefile and Debate
Arena candidate passed, covering graphics-loss recovery, both game flows
and 320px keyboard, reflow, and axe checks.
[Candidate CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46229292641)
passed. Release
`e825d52ef136178f9dd9504b2f3b2c7f1a3f0eb8` passed
[main CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46230287323)
and [publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46231169062).
The live studio markup, stylesheet, app script and WebGL scene matched
the production manifest. Chrome guest play completed three rounds with
the WebGL score stage at 390 × 844.

## Casefile 3D production release

The inspection bench renders exhibits for all three authored cases. The
Inspect evidence control opens the corresponding evidence in the case notes.
On 2026-11-29 Windows Chrome verified the 320 × 568 WebGL drawing buffer,
all three exhibit switches, keyboard inspection, and preservation of the
briefing after deliberate graphics loss. Three focused tests passed, including
the accusation flow and the 320px keyboard/reflow/axe audit. Inspected phone
frames led to centering the exhibit and moving its button below it.
[Candidate CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46227980981)
passed and Casefile merged at `80ea2074b8d95757fde04bd29bc1f296f30c48c6`.
[Main CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46229123875)
and [publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46230026862)
passed. The live studio markup, CSS, app and WebGL scene hashes matched
the production manifest. A 320 × 568 Chrome guest trial verified WebGL
evidence inspection, interview and correct accusation.

## Market Duel 3D production release

[PR #46](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/46)
renders the selected simulated closing-price history as an extruded WebGL 2
chart using the same price and day coordinates as the 2D fallback.
Windows Chrome completed the 30-day order and replay flow, measured
320 × 568 and 390 × 844 drawing buffers, and verified fallback after deliberate
context loss. Day 24 frames inspected at 320 × 568 and 1366 × 768 revealed
the phone hotbar covered some day labels. The candidate now positions the
chart above the measured hotbar. The 320px keyboard/reflow/axe check passed
after adding a keyboard skip link to the trading controls.

Release `195ad49111a5520255f12de009bd3caac3450c5e` passed
[main CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46227603396)
and [publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46228505472).
The production markup, stylesheet, script, and WebGL scene matched the live
manifest and inspected source. A 320 × 568 Chrome guest trial bought shares
and settled all 30 days. Physical touch, 4K and expanded progression remain
unverified.

## Cortex Prime 3D integration

[PR #45](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/45)
renders the current sequence, matrix and rule puzzles on a WebGL 2 display
rack. The accessible text puzzle remains available when graphics fail.
On 2026-11-29, Windows Chrome passed three focused `game-viewport.spec.js`
tests at scene revision `3216862`, including a measured 320 × 568 drawing
buffer, saved stage progress and keyboard completion after context loss.
All three modes were visually inspected at 320 × 568. The catalog change
also passed the static build and the Cortex Prime 320px keyboard/reflow/axe
check in `accessibility.spec.js`.

The combined candidate passed [full CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46225423858)
and merged at `60149fb790c16a0063df71d24d0b12164585479f`.
[Main CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46226621358)
and [publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46227459497)
passed. The production studio markup, CSS, game script and WebGL scene matched
the live manifest and inspected source. Chrome guest play solved Matrix Vault
and verified stage 2 after reload. Physical touch, 4K and expanded progression
remain unverified.

## Universal Game Studio redesign

All 24 studio redesigns are integrated and verified live on **2026-11-29
(Europe/Berlin)** at release `e97477ff63e1a45086832f75885156ec6c4819ec`.
[Main verification](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46204957621)
and [Cloudflare publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46205919224)
passed. The Windows Node production audit checked HTTP 200, manifest SHA-256,
and matching studio markup, CSS and gameplay JavaScript against that Git revision
for every route from `game1/` through `game24/`. Production:
https://adigungamesbank.hephzibahbehulah.com/.

Main CI verified Chromium desktop and phone reflow and zero page scroll for
all 24 titles, plus game flows, accessibility and supported graphics fallbacks.
Touch interaction was tested with browser emulation. Physical touch and screen
reader play remain **NOT TESTED**. The AI gateway checks used fixtures.

The permanent studio rules are in `AGENTS.md` and `docs/GAME_TEMPLATE.md`.
Ark replaces the scrolling dashboard with a four-pill HUD, cargo hotbar,
direct 3D deck placement and an on-demand voyage guide. The seven Ark numerical
tests passed. Windows Chrome verified actual WebGL2 4K, click-to-load and
unload, launch/retry, saved progression, keyboard play without WebGL, and
the 15% UI coverage cap at 320px and 390px portrait. PR #11 was verified in
[run 46173825878](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46173825878),
then main revision `55a995b4a65587ec7f79001eb58738b0b817fe38` passed main verification
and [Cloudflare publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46176155977).
The public Ark HTML, CSS and gameplay script matched the production manifest
and inspected source on 2026-11-28. Physical touch is **NOT TESTED**.

Neon Pulse [PR #12](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/12)
passed candidate verification and merged at `1258dca6d2f6139cff0d676bc38bafbc3998c6eb`.
[Cloudflare publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46177369709)
passed, and the live studio HTML, CSS and gameplay script matched the production
manifest and inspected source. Circuit Rush (#13) passed candidate and main
verification and [Cloudflare publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46178580070)
at `644ea4da69e97777353fc220294e1adf62751fe6`. The live Circuit Rush HTML, CSS,
and gameplay script matched the production manifest and inspected source.

Electronicer [PR #14](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/14)
passed candidate and main verification and [Cloudflare publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46180535666)
at `f1acaab6e839999ef23e0364f0b4da77f163af8a`. The live studio HTML, CSS and
gameplay script matched the production manifest and inspected source.
Volt Dodge (#15) and Resistor Match (#16) passed candidate and main verification.
The live HTML, CSS and gameplay scripts matched the production manifests at
`c7911499ee853d4b7667f46d17044cc520226a8b`
([publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46181800422))
and `6a166e8cb093b38616508552b249d670adf68d33`
([publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46182894865)).
Capacitor Charge (#17) passed candidate and main verification. Its live files matched
the production manifest for `34239b7de04c74024c643b276723e54c34aa8254`
([publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46184291783)).
Binary Flash (#18) passed its seven focused Windows Chrome checks and the
[GitHub rerun](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46178264600).
Binary Flash merged at `7b193373b9266e341118c68e074c5cbde8d277d8`, passed main
verification, and its HTML, CSS and script matched the live build manifest
([publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46186031754)).
Fuse Box (#19) passed candidate and main verification. Its HTML, CSS and script
matched the live manifest at `27eca355d82958638d910503b11ecb4d983c50bd`
([publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46187119775)).
Goal Line (#20) passed candidate and main verification. Its HTML, CSS, gameplay
script and pitch code matched the live manifest at `d7415a484f2e488c3e8ae26f935b3192d3eaeef1`
([publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46188206606)).
APEX Circuit (#21) passed main verification and
[publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46189614636)
at `2d3692a9e533726ab04d1e0b86529f0c33564ba9`.
Ark's narrow-phone cargo dock correction (#35) was verified live at
`2cc5bc52f4e3097072f585a6eb966b3950623b8d`.
On the cumulative candidate, Windows Chrome passed all 34 viewport and game-flow
cases before the narrow-screen corrections. The affected layouts passed targeted
rechecks. Revision `5e89def4d0f5acb4583403550f33b7b014639dc4` passed Help open,
close and focus restoration by emulated tap on all 24 routes. The four restored
skip links passed the 320 px accessibility gate. Physical touch is **NOT TESTED**.
The cumulative candidate at `4ec73be0904ab80f741df066734067623a1d40d0` passed
93 Chrome cases in 9.2 minutes on Windows, including the viewport, gameplay,
fallback, and fixture-only gateway contract suites. The separate accessibility
run passed 15 cases, and all four initially failing routes passed their recheck
after restoring the keyboard skip links.
An active-play 320 × 568 Chrome touch audit at `c136fc158fb6590d355cdb132253019276f94bd2`
measured 14.85% for Binary Flash, 14.77% for World Football, 11.07% for
Synapse Sprint, 14.85% for Debate Arena and 14.88% for Valley of Elah, with no
measured center-point hit conflicts. Binary Flash's correction (#36) measured
14.65% at 320 × 568 with 44 px input tiles, passed the full main gate and was
verified live at `6399acc9d7031eaff2b73c8da594fa3367e46e86`.
World Football through Valley of Elah (#22–#34) each passed main verification
and were verified live before the next release.

Updated **2026-11-29 (Europe/Berlin)**. This is the current studio acceptance record.

## Single-viewport games

PR [#10](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/10)
updates all 24 game routes. The 17 gameplay canvases fill the viewport.
Controls and menus sit in floating layers, with pointer-transparent stage
readouts. The seven console-based games have fixed navigation and a bounded
play area. Charts keep their role as instruments. The shared layout requirement
is now in `AGENTS.md` and `docs/GAME_TEMPLATE.md`.

- Windows Chrome passed the full 100-case Playwright suite on checkpoint
  `066eddcbd71f66f9939fc5601400a46879047b26`. The next candidate
  `cff2c3a698fec331db3e050ba4ab74a1cf281f6f` passed 47 focused Playwright cases
  including one case per title at 1440×900, 390×844 and 844×390, 320px reflow,
  accessible controls and last-stage menu toggling. An account-enabled local
  build with the account Worker and loopback fixture bindings passed touch
  emulation on each of the 24 titles. Phone screenshots exposed play controls
  below the fold in games 12 and 14. Both now have a first-screen answer-control
  regression case. The final candidate `04455165f8bf7fd41f65746a4b6daeb2bebc918a`
  passed [PR verification](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46168828465)
  and local Chrome touch emulation on every route in the production-mode build.
- The custom domain returned build revision
  `c430a25c06a37bd293ba7cc3cd2e5e9b2ea3baa3` before this change. The manual
  Cloudflare workflow file was present on `main` but absent from GitHub's
  Actions registry. The candidate adds automatic publication from a successful
  `Verify games` run for the exact current `main` SHA, under the existing
  `cloudflare-production` environment.
- Main revision `8a1dcb465ec3356f08b56f6303dd4a9e9ae951d7` exactly matches the
  tested source tree. [Main verification](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46169905929)
  and [Cloudflare publication](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/46170952900)
  passed on 2026-11-28 (Europe/Berlin). All 24 public game routes and the shared
  viewport stylesheet returned HTTP 200, matched their production manifest
  SHA-256 values, and matched the tested Windows build after normalizing line
  endings. The live build fingerprint is
  `3dc5cd09cb596b92297eb7252df62b5e1491d02f9a2baf61f79b19f1366abb84`.
  Physical touch and screen-reader sessions are **NOT TESTED**.

## Floating Adigun BOT window — verified candidate

PR [#9](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/pull/9) extends the existing floating Adigun BOT with drag/resize, minimize/maximize/restore/close controls, viewport clamping, local geometry persistence, keyboard resizing and four-language control names while keeping game workspaces clickable. The resize and reload-persistence browser checks pass in CI run [45688099865](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/45688099865) on candidate `867668689f90346de25b45c887bd508d43ad3fd7`; product canvas/game code was not changed. Local browser execution remains unavailable. The PR is not yet merged or deployed. Its first attempt to update the branch after CI exposed a merge conflict in this status document because `main` advanced; reconcile against current `main`, rerun the exact-candidate gate, then integrate.


## Product-aware OTP origin context — 25 November 2026

On `work/gamesbank-adigun-bot`, the product account Worker now passes its already-validated product origin to Supabase as `redirect_to`; the account-worker test asserts the exact origin. Focused test result: **2 passed, 0 failed**. This gives a configured Send Email Hook enough product context to select a GamesBank-specific OTP email, but does **not** change the email's displayed product name by itself. The shared Supabase projects still have no configured Send Email Hook/provider credential, and no such email behavior or Worker deployment is claimed live. The existing `.wrangler/` and `supabase/.temp/` generated directories remain untouched and excluded.

## Corporate template — floating Adigun BOT checkpoint

On scoped branch `work/gamesbank-adigun-bot`, commit **`b87b5cb31eec2629f059215a7ebfdb57a73ca420`** (pushed and read back from `origin/work/gamesbank-adigun-bot`), added a floating, product-aware Adigun BOT to all **25 generated HTML pages**. It routes same-origin requests through a Cloudflare Worker AI binding, constrains request size, roles and rate, never submits game/account/save data, and fails closed without the configured AI and limiter bindings. The bot UI provides EN, Deutsch, Yoruba and Nigerian Pidgin controls; this does not certify the entire product is translated.

- Local `npm test`: **277 passed, 1 skipped, 0 failed**. `npm run check` passed. `npm run build` generated 195 files; a static check found the bot assets on all 25 HTML pages. `git diff --check` passed.
- GitHub Actions run [45688099865](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/45688099865) passed on exact candidate `867668689f90346de25b45c887bd508d43ad3fd7` at 2026-11-25 19:55:24Z; its complete `verify` job, including rendered gameplay/browser flows, completed successfully. The Playwright browser suite remains **NOT TESTED locally** because this checkout has no installed Playwright dependencies. This verifies the CI candidate, not production behavior.
- No production deploy or live model request was made. Runtime AI and rate limits still require Cloudflare configuration/deployment. The available Cloudflare Workers AI free allowance is account/plan dependent; confirm current account allocation before production use. No external paid service was enabled here.
- Pre-existing untracked `.wrangler/` and `supabase/.temp/` directories were left untouched.

## Goal Line conversion

Goal Line (game9) is integrated on main at `292d658ea79a21968fdc5668116e43abedaf4486`. The original 3D clearance drill uses timed interception, directional clearance and a saved 10,000-drill campaign. The catalog now contains fifteen local 3D implementations, one API-dependent 3D client and eight legacy 2D titles in source. Historical publication counts below describe the previous release.

- [Exact gameplay candidate CI](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/44919603061) passed on 2026-11-21 at 16:44 Europe/Berlin: 271 JavaScript, 52 API and 72 browser checks (19 accessibility/reflow, 16 contract/fallback and 37 rendered gameplay). The local static build and release integrity checks passed. The engine solver completed every distinct drill through public commands.
- Chromium/SwiftShader reported a 3840 × 2160 WebGL 2 drawing buffer with GL error 0. Keyboard completion, retry, reload and graphics fallback passed. The 320px screenshot and the frame rendered with 4K mode selected were inspected from [artifact 14713497349](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/44919603061/artifacts/14713497349). Hardware frame time, physical touch and screen-reader sessions remain unverified.
- The scoped engine checkpoint `c81a00463dab6530723f2e43d1a5c9f3b0ba19e6` and playable checkpoint `292d658ea79a21968fdc5668116e43abedaf4486` were read back from GitHub. Main was fast-forwarded to the exact playable candidate and read back on 2026-11-21.
- Publication verification is pending. A post-integration public fetch still showed the old entry page and no new script. Keep the previous production receipt until the expected Pages deployment and byte comparison succeed.

## Acceptance

**In progress.** The target of **2,000 individually designed games, each with 10,000 meaningful levels**, is not delivered. This **published development milestone** converts **nine existing titles** to distinct playable 3D games. The catalog contains **24 titles: fourteen local 3D games, one API-dependent 3D client and nine legacy 2D games**. These are implementation counts, not full production qualification. Procedural levels, renamed templates and reskins are not separate games.

Full Genesis–Revelation coverage, production art/device qualification, complete EN/DE/Yoruba/Nigerian Pidgin localization and native-console releases remain unfinished. Live provider competition still requires its server-side deployment and configuration.

## Source and public state

| State | Verified revision / evidence |
| --- | --- |
| Scoped integration branch | `work/finish-games-2026-11-04` |
| Recorded gameplay release | **`5547a5362bfb2edbddf3f922a918e05c14de6b18`** |
| Exact-candidate release gate | [CI 41934609881](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/41934609881) **SUCCESS**, completed **2026-11-04T23:46:49Z** |
| Main gameplay integration | Normal fast-forward from `09385bd8105e235f90493390fccbbe133083bd72` to `5547a5362bfb2edbddf3f922a918e05c14de6b18`, exact head read back **2026-11-04T23:47:14Z** |
| Pages publication | [Run 41936442011](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/41936442011) **SUCCESS**, completed **2026-11-04T23:47:55Z**, deploy job 126946057508 |
| Public source comparison | **115/115 selected public files exactly match**, all HTTP 200, completed **2026-11-04T23:51:27Z**. [Full receipt](docs/evidence/2026-11-04-nine-games/deployment-5547a53.json) |
| Public URL | <https://hephzibahbehulahhq.github.io/AdigunGamesBank/>, confirmed redirect to **<https://adigungamesbank.hephzibahbehulah.com/>** |
| Public control/save smoke | Binary Flash completed both frames in 9 operations with 0 rejections; reload opened Mission 2. [Record](docs/evidence/2026-11-04-nine-games/verification-5547a53.json) |
| Previous public source | `b3844bff8775b509ddda6f9002726bf4ec1dc89b`; [preserved 67-file receipt](docs/evidence/2026-11-04-ark/deployment-b3844bf.json) |
| This record update | Documents the already observed release above. Its own later commit/checks do not retroactively replace that immutable release source. |

The nine converted games are **published**. The live catalog contains fourteen local 3D games, one API-dependent 3D client and nine legacy 2D titles. The original 2,000-title and broader production requirements remain **In progress**.

### Earlier publishing failures and observed recovery

The earlier 09385bd attempt built/uploaded successfully, stayed at `updating_pages`, timed out at 23:22:16Z and canceled at 23:22:17Z. Its 115-file public check had 54 mismatches; all 73 fetched paths existing in the preceding release matched b3844bf. [Failed publishing receipt](docs/evidence/2026-11-04-nine-games/publication-09385bd.json) · [Failed exact-byte comparison](docs/evidence/2026-11-04-nine-games/deployment-09385bd.json). The earlier e7c60ac documentation attempt also timed out twice. [Prior receipt](docs/evidence/2026-11-04-ark/publication-e7c60ac.json).

The later 5547a53 source published successfully through the **same host and configuration**, with reported success at 23:47:52Z and independently matched public bytes afterward. No DNS, permission, action-version or hosting change was made; no causal configuration fix is claimed. GitHub’s internal reason for the earlier stall remains unconfirmed. [Successful publication receipt](docs/evidence/2026-11-04-nine-games/publication-5547a53.json).

## Nine individual conversions

| Existing title | Playable work and numerical coverage |
| --- | --- |
| **Neon Pulse — game1** | Original 3D LED matrix; coupled three-state pulses, finite budget, target patterns, undo/hints, pause, failure/retry and saves. All **10,000 distinct boards** solved through the actual engine within budget. |
| **Circuit Rush — game2** | Original 3D conductor board; reciprocal terminals, source/loads/return, open circuits, shorts, unwanted branches and current overloads with a finite rotation budget. All **10,000 distinct topologies** solved through public commands. |
| **Volt Dodge — game4** | Original 3D rover/maze; moving sparks and swept collisions, finite time/shields, all-core collection and extraction. Independent route search completed all **10,000 distinct sectors** through the movement engine. |
| **Resistor Match — game5** | Concealed 3D component trays; exact four-band resistance/tolerance reading, persistent comparisons and finite-budget memory play. All **10,000 unique decks** completed. Keyboard navigation skips disabled trays and preserves actual focus. |
| **Capacitor Charge — game6** | Original 3D RC bench; component selection, exact exponential charge/hold/discharge, leakage, current/power/energy limits and switch rules. All **10,000 procedures** completed with independent KCL checks. Ideal resistors carry exact Ω/W captions. |
| **Binary Flash — game7** | Original 3D digital bench; separate staging/latch, serial clock, logical shifts/rotations, signed/unsigned values, parity and ordered frames under finite budgets. All **10,000 distinct missions** completed through public commands. |
| **Fuse Box — game8** | Original 3D DC cabinet; load allocation, finite breaker stock/budget, cable/supply current, operating profiles, actual trips/isolation/reset and retained repair plans. All **10,000 distinct reference configurations** complete through the numerical engine. |
| **Apex Circuit — game10** | Original closed 3D track/car; steering/throttle/brake/grip, twelve ordered gates per lap, anti-shortcut state, time/recovery penalties, step driving and saves. **10,000 distinct configurations** geometrically checked; **12 representative full races**, not 10,000 full-race playtests. |
| **Penalty Pro — game17** | Original 3D training ground; five physical shots then five player-controlled keeper dives, gravity/wind, frame/keeper collisions, explicit win/draw/loss and saves. All **10,000 campaigns** complete through **50,000 shots and 50,000 saves**. |

Every conversion includes its own game guide, assumptions, asset-rights record, numerical tests, genuine-control browser tests and equivalent commands without WebGL. Existing assets needed by other routes remain intact, including `game17/style.css` for games18–21. The official corporate artwork is unchanged. Simultaneous racing touches no longer release a held throttle after focus changes.

## Exact verification

Source **`5547a5362bfb2edbddf3f922a918e05c14de6b18`** passed [CI 41934609881](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/41934609881), job **126940186721**, artifact **13374585946**. [Structured receipt](docs/evidence/2026-11-04-nine-games/verification-5547a53.json) · [Evidence index](docs/evidence/2026-11-04-nine-games/README.md).

| Gate | Actual result |
| --- | --- |
| `npm run check` | Passed: 24 unique routes, local links, policy/design pins, official artwork blob and JavaScript syntax |
| `npm test` | **269/269 passed**, zero failures/skips |
| `python -m pytest platform/backend/tests -q` | **52/52 passed**, one existing Starlette/httpx warning |
| `npm run build` | Clean source; **188 runtime files**, SHA-256 **`999d7a1da3bf44e7178006ff579c21d2915da6c65e53111a8641f3dd64535f93`**; [build receipt](docs/evidence/2026-11-04-nine-games/build-5547a53.json) |
| Accessibility/reflow | **18/18 passed**, no axe rule exclusions |
| Contract/graphics fallback | **15/15 passed**, fixtures explicitly test-only |
| Rendered gameplay | **36/36 passed**: genuine controls, success/failure/retry, persistence, actual 4K and advanced mobile layouts |
| Browser total | **69/69 passed**, zero unexpected, skipped or flaky results |
| Actual 4K | All nine conversions passed **3840 × 2160 WebGL 2**, GL error 0. Nine original inspected frames from 10e3b16 remain unchanged; final 5547a53 source measurements are in the receipt above. |
| Advanced mobile corrections | Circuit Rush seven-column and Binary Flash sixteen-bit fixtures passed unchanged **390px and 320px** page-width assertions; sampled controls met 44px targets. Inspected final-correction 320px captures remain in the 09385bd receipt. |
| Public source | **115/115 selected files** returned HTTP 200 and exact SHA-256 matches to 5547a53, including the catalog, shared rendering/progression, all 24 entry pages and 3D route JS/CSS. |

CI used Ubuntu 24.04 Chromium/SwiftShader. Actual raster size and browser interaction do not establish gaming-GPU frame rate. Hardware FPS/load, physical touch/gamepad and full screen-reader play are **NOT TESTED**. The 3,000 ms load target is not a measured result.

Root manually opened the published catalog and Binary Flash. Actual staging/latch and serial/parity controls commissioned its two-frame packet in **nine operations**, with **zero rejected frames**. The save feedback appeared, and reload opened **Mission 2**. This cloud browser explicitly disables WebGL; the public smoke check establishes command flow and persistence, not rendering. Earlier manual checks covered Neon/Fuse first boards, Circuit’s 100.0 mA commissioning/reload, Volt’s full-shield extraction, resistor match/focus skip and Capacitor’s charge/hold/discharge to 0.500 V. [Earlier control record](docs/evidence/2026-11-04-nine-games/verification-10e3b16.json).

### Preserved failures and their corrections

- `8a9ff73`:197 JavaScript+52 API passed;43/44 browser passed. Penalty's exact wrapping-label locator failed; the corrected test uses the actual Graphics combobox role/name, preserving assertions/timeouts. [Receipt](docs/evidence/2026-11-04-nine-games/verification-8a9ff73.json).
- `748fb20`:251 JavaScript+52 API passed;15/16 accessibility passed. Circuit's redundant labels differed from visible spans in whitespace. Native visible names plus screen-reader terminal descriptions fixed it; no axe exclusion. [Receipt](docs/evidence/2026-11-04-nine-games/verification-748fb20.json).
- `10e3b16`: 269 JavaScript+52 API passed;67/69 browser passed, including every new 4K/control completion. Advanced Circuit/Binary page widths were 426px/519px at 390px. Shrinkable grid tracks/children and wrapped weight labels fixed both without reducing touch targets. [Measured failed-run receipt and original frames](docs/evidence/2026-11-04-nine-games/verification-10e3b16.json).
- Earlier WIP missing-guide/accessibility failures were corrected before the passing release candidate. Failed WIP candidates were never integrated to main or deployed.

## Uploaded Pages package diagnosis

The exact failed-run artifact was inspected at **2026-11-04T23:29:03Z**: ZIP CRC passed; its single tar has **386 regular files**, 60 directories and 11,386,541 bytes of contents. No symbolic/hard links, unsafe paths, special entries, duplicate names or case collisions were found. All **386/386 packaged files match 09385bd exactly**; root index, all nine game runtimes and shared assets are present. The only omitted repository file is `.github/workflows/verify.yml`. [Complete immutable-source comparison](docs/evidence/2026-11-04-nine-games/pages-artifact-09385bd.json). No inspected package defect explains the publishing stall. Internal Pages state remains unavailable.

The diagnostic follow-up was isolated on `work/pages-diagnostics-2026-11-04`, preserving the primary gate without interruption. Its exact **5547a5362bfb2edbddf3f922a918e05c14de6b18** checkpoint was read back at 23:33:09Z, then passed its full gate and was fast-forwarded into the primary branch and main. Source 0fc4f098 also independently passed all 390 checks in CI 41933617782 at 23:36:48Z.

## Checkpoints and recovery

Primary work remains on `work/finish-games-2026-11-04`. Engineering work on `work/finish-engineering-2026-11-04` is fully merged with real merge ancestry through **`c230318855d4e227e151b9d497072122b4f34136`**, read back **22:32:05Z**. Both specialist writers are frozen.

Plain Git write authentication was unavailable. The authorized connector created identical Git trees, used expected-head checks and normal fast-forwards, read back exact remote heads, and public Git fetch reconciled identical-tree local commits while preserving unstaged work. No credentials were exposed, force pushes performed or access changed.

Verified primary checkpoints on 2026-11-04 UTC: `f9a6a982` 21:44:17, `a14c4f5` 21:46:36, `148954a` 21:50:55, `3b94403` 21:55:06, `24819e4` 22:00:05, `8a9ff73` 22:04:03, `904cdc7` 22:22:12, `748fb20` 22:24:36, `10e3b16` 22:33:21 and `09385bd` 22:54:03. Frozen periods do not require empty commits. First primary changed work began 21:41:59Z; the first checkpoint met five minutes.

Engineering receipts: `7db0840` 21:59:16, `6fb58d8` 22:04:20, `e32afcd` 22:09:28, `4019851` 22:13:13, `5a466b5` 22:19:31, `c01f283` 22:22:26, `54a9797` 22:25:56, `ba62a45` 22:29:28 and `c230318` 22:32:05. Three changed-work intervals of **5m4s, 5m8s and 6m18s missed the five-minute cadence**; they are not compliant intervals. All snapshots were exactly read back and recovered.

For `09385bd`, first correction work began **22:48:01Z** (CSS 22:48:15Z); exact remote verification at **22:54:03Z** took **6m2s**, another cadence miss. An initial unbounded parallel chunk-read transfer failed at chunk 24 before any ref mutation. Reducing transfer chunks to 8,000 characters and concurrency to 8 allowed exact binary blobs/tree/commit synchronization; all 1,474,601 original PNG bytes were recovered. Recovery stayed below ten minutes. Future preparation targets three minutes to leave transfer time. The first evidence follow-up began **23:13:21Z** and was exactly read back as **81826a4a1babfee41dfd118e70e5b081e9e765ea at 23:17:00Z**, a compliant **3m39s** interval. The next failure-receipt checkpoint **0fc4f09892639a94f1bca3f1bffee9ee777f711e** was read back at 23:25:36Z; the artifact-diagnosis checkpoint **5547a5362bfb2edbddf3f922a918e05c14de6b18** at 23:33:09Z. Both remain in the integrated history. This later successful-publication record requires its own checkpoint; a locally written receipt is not claimed as already synchronized.

Unexercised concurrent-writer/interrupted-push and other policy recovery scenarios remain **NOT TESTED**. A later evidence-only commit does not retroactively change the immutable candidate receipts above.

## Remaining acceptance and external dependencies

- **Catalog:** nine existing legacy 2D conversions remain; the broader 2,000-title target is open. Level-generator coverage does not establish separate titles or 10,000 human playtests.
- **Bible:** David and Genesis 6–9 do not complete Genesis–Revelation or the requested Moses/Samson/Abimelech coverage.
- **Live AI:** API host, server-side provider credentials, active model IDs, independent judge configuration and a real Adigun AI endpoint are required. No replay-as-live substitution or client keys.
- **Native consoles:** platform-holder developer access, approved tooling/SDKs, licensing and certification are required. Browser games and the separate Godot Node2D suite are not native PlayStation releases.
- **Production:** hardware load/frame-time measurements, physical controls, complete languages, screen-reader play and production-art qualification remain open.

Policy remains **HB-AI-ENGINEERING-001 v2.0**, `d42d4e04ac6ab77ebafa1d4fccb724a4dde8d02e`; design system remains `52f01f9986d97088413ca9785bc7a2d3f2967123`. [Standards](docs/STANDARDS.md), [asset rights](ASSETS.md) and [earlier release evidence](docs/evidence/2026-11-04-ark/README.md) remain in force.

## Next bounded action

The 24-title studio layout rollout is complete. Apply the studio release rules
to future titles. The broader product acceptance items above remain open.
Full-project finish time is **unknown**, ETA **pending**.
