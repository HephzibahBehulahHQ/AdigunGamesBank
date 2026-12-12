# Adigun Game Bank — current project status

## World Football advantage candidate

The limited advantage rule now has its own release branch. The static
build and full JavaScript suite passed with 282 passes and one skip.
A 390 × 844 Chrome fixture verified the advantage notice, a touch shot
that uses it, and a quick turnover that recalls a free kick to the
original foul spot. No page errors or scrolling occurred.

## World Football ball-roll candidate

The match ball rotates around the world-space axis perpendicular to
its travel direction. The regression test verifies two successive
quarter turns along different axes. All 39 football tests and the
static build passed. Chrome at 3840 × 2160 verified international
kickoff and a shot without page or WebGL errors.

## World Football match-ball candidate

The twelve pentagonal ball panels now share one instanced draw, with
the same placement and material. The 38 football tests and static build
passed. Windows Chrome compared the base and candidate at 3840 × 2160,
switched to the international fixture, kicked off and registered a shot.
The candidate issued one instanced call for the twelve panels per draw,
with no WebGL or page errors. This check verifies draw batching.

## World Football match camera candidate

The release candidate adds Broadcast and Player follow to Full pitch.
Reduced motion uses the fixed full-pitch camera. All 38 football tests
and the static build passed. Chrome at 1280 × 720 and 390 × 844 verified
both camera selections, international kickoff, a shot, the reduced-motion
fallback and zero page scrolling.
The first candidate failed the save-resilience fixtures because an empty
camera value activated follow mode. The replacement defaults unrecognized
values to Full pitch. The full local JavaScript suite finished with
279 passed, one skipped and no failures. The browser flow passed again.

## World Football automatic portrait buffer candidate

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

## GamesBank product-specific copilot candidate — 2026-12-05

Branch `codex/games-product-copilot` adds browser-local game discovery from
`data/games.json`, exact title/ID navigation, and controls guidance from the
current game's real guide. Only separately audited native buttons are available:
Neon Pulse restart, Electronicer reset, and World Football kickoff/restart.
Disabled, hidden and unaudited actions return a specific refusal. The copilot
does not complete levels, fabricate progress or send local action receipts,
gameplay state or scores to the cloud chat service. Existing cloud-chat API and
floating-window controls remain in place. All four intro locales describe the
new boundary.

Verification: eight focused action/API tests, the static build, and the full
JavaScript suite (285 passed, one skipped, zero failures) passed. Chromium and
WebKit exercised real catalogue discovery, navigation to Electronicer, native
reset, current-guide content, local-command privacy, cloud-response fallback
(fixture), and the bot panel at 390 × 844. Chromium also verified native World
Football kickoff hides its overlay and restart restores it. New browser regression
tests preserve those flows. Production deployment, live model inference and
live verification are NOT TESTED. The organization's
Actions artifact-storage quota is a known release dependency; preserve CI gates.

## Bounded browser CI handoff repair candidate — 2026-12-06

The Trading metadata correction is separate from this candidate. On unchanged
main `7f5ffb54`, the two reported gameplay checks passed locally (football full
flow 4.1 minutes, APEX 13.9 seconds). No reproducible physics/input defect was
established, so game physics, input handlers and interfaces are unchanged.
The candidate adds a genuine post-4K adaptive-frame boundary before keyboard
checks: observed native WebGL draws, two application animation frames, finished
GPU work, a real smaller buffer, and no WebGL error. Existing real shot, speed,
4K, full-time and race-completion assertions remain intact; no sleeps, retries
or timeout increases were added.

The original verification job's shared 18-minute budget covered backend,
accessibility, gateway contracts and all 86 gameplay cases. Gameplay now uses
two independent jobs with one browser worker each; each keeps the 18-minute
limit. Playwright's actual list inventory proves complete, disjoint, balanced
43+43 coverage before either job runs. The original `verify` job identity is
retained as an aggregate that requires both core and the entire gameplay matrix
to succeed, rejecting failure, cancellation and skipped results. Production
publication still requires a successful original Verify games workflow for the
exact main revision. Focused football and APEX flows passed with the real adaptive-frame boundary.
The static racing scene observer attaches before changing quality so its one
dirty frame cannot be missed. Final racing verification passed in 15.4 seconds;
all original assertions remain. Exact-candidate required remote CI is pending.

The owner directed one combined release to avoid three independent full-browser
PR/main cycles. This candidate also includes PR66’s exact public metadata change
from AI to Trading and PR67’s tested backward-compatible catalogue notifier
(blob da6a97dfd5f8d0f35a01822523820cc18e6143e5). Native gameplay and the
five-brand collection interface remain unchanged. The notifier has no shared
runtime dependency; catalogue destination configuration remains Actions-only.

### 6 December 2026 · bounded full-match CI follow-up (candidate)

PR68 exact head c9151a84e7f3c2ef192e85f86c5482472f3e45b8 passed every required
PR check and merged as 4a3f47d21cc3faead0e42710131c489d38197abf. Main run
47708907424 passed core and 85 of 86 gameplay cases; the original aggregate
correctly blocked publication because the football full-match test exhausted
its unchanged 300-second budget with nine match seconds remaining. Real 4K,
keyboard shot, pause and substitution setup had already passed. This is a new
full-match timing failure, not a missing artifact or repeated input failure.

The follow-up keeps the real 3840×2160 buffer assertion and screenshot, then
uses the supported 640×360 landscape viewport for the complete adaptive match.
This reduces software raster work without modifying physics, clock, game state,
controls, assertions, coverage or any timeout. The native engine's 0.25-second
step cap stays intact. A traced focused run is pending; required exact-head PR
and main CI, sole publisher and live acceptance remain pending. The next broad
landing/studio stage is held until this checkpoint is published and verified.

The first PR69 candidate (30b818a1b1e416b004c380896a1632c463fc6082,
required run47711094728) passed all actual football full-time, shot,
substitution, replacement roster and completion-overlay assertions, but the
final screenshot exhausted the unchanged 300-second budget. Core, all other
85 gameplay cases and mandatory evidence uploads passed. Its single traced
local run had also exhausted the budget before full-time; it is not claimed
as passed.

A saved local trace measured roughly 3,000 browser protocol calls from the
160ms reactive telemetry/keyboard loop. The follow-up samples the same public
telemetry and applies the same real keyboard strategy once per second, letting
the native renderer run between observations. All original gameplay assertions,
real match duration, 4K capture, trace collection and test/job limits remain
unchanged. One affected traced local flow and exact-head required CI are pending.

Final football cadence candidate c4e61dafd3a4348ab54679d54e7907931977e7fd
passed its one traced local focused run in4.2min and passed the complete
football case in required run47713664130. That run correctly remained blocked
by two other adaptive-render throughput checks: APEX reached7km/h instead of
>10 within5s, and David struck all3/3 targets but had not finished its native
0.85-second feedback animation within the5s next-button wait. Core, shard1 and
mandatory evidence uploads passed. Native APEX/Valley frame deltas are capped;
no input, physics or save defect is inferred from this evidence.

The follow-up applies the same supported640×360 post-4K viewport to these two
affected cases and waits for an actual adaptive draw/GPU completion in David,
using the existing observational helper. Actual4K evidence, keyboard aiming,
speed>10, all targets, next-level/save progression and all original deadlines
remain intact. One traced run of only these two affected cases is pending;
no blind rerun or native runtime change is included.

The single traced affected-case run passed both original cases: David64s and
APEX19s, including actual4K captures, all aiming hits, real next-level/save
progression, speed>10, pause and complete12-gate step-drive result. No page
errors. Remote checkpoint and exact required CI for this combined follow-up
remain pending; production publication is still blocked until main passes.

### 7 December 2026 · authenticated production revision guard (candidate)

PR69 final head dba60437f5137ced13d16dc69c81422295bd55a0 passed all required
checks and merged as1bc57e984997062e67833d269d98e4f0e0a33e04. Exact main
run47717787824 also passed core, all86 actual gameplay cases, evidence and
original verify aggregate. Sole publisher47719622457 then stopped before
Wrangler: git ls-remote had no credentials after the existing checkout
persist-credentials:false, and mislabeled that read failure as superseded.

This candidate changes only that existing publisher guard to read the main ref
through gh api using the existing read-only GitHub token. Read failure blocks
publication with its own message; a different SHA retains the superseded guard.
Cloudflare target, credentials, build, verification prerequisite and publisher
identity remain unchanged. Actual authenticated main-ref read matched1bc57e98;
YAML syntax/read-only permissions and the exact checked-in guard's same-main,
changed-main and read-denied journeys passed locally. Required exact-head/main
CI, publication and live metadata/notifier acceptance remain pending. Landing,
account/trial, cache and marketing stages remain held behind this checkpoint.

### 7 December 2026 · Tactics adaptive CI handoff (candidate)

PR70 publisher-guard repair passed all original required checks and merged as
4872950a1f2c1a3b024bbf291992ad6140dec1f0. Main run47721605978 passed core,
85/86 gameplay cases and mandatory evidence but correctly blocked publication:
Tactics Grid remained on its real opponent turn beyond the5s wait. Inspection
found its mission test kept3840×2160 rendering throughout all17 commands after
the actual4K capture; it never selected native adaptive quality.

This follow-up preserves that real4K buffer assertion/image, then selects the
supported640×360 adaptive viewport with the existing actual-draw/GPU fence.
All17 real command actions, opponent-turn, mission completion, next-level/save
checks and original120s/18min limits remain unchanged. No game runtime, physics,
clock or release-gate change is included. One affected traced flow is pending;
next-stage landing/account/cache work remains held behind verified publication.

The single affected traced Tactics flow passed in25.7s: actual3840×2160
buffer+capture first, then native adaptive quality640×360 with a real draw;
all17 commands, opponent turn transitions, mission completion, next-level/save
progression and reload persistence passed. No page errors. Remote exact-head
and main required gates, sole publisher and live acceptance remain pending.

### 7 December 2026 · independent landing/Studio shell (WIP)

Required maina59a92636e0ccc1f3d85b778a67c83ac4539ee53 passed all86 native
cases/core/evidence; sole publisher47727321129 succeeded. Canonical metadata
now directly serves Trading and exact clean build SHA. Configured notifier
47727408505's dispatch path exited successfully without fallback. Live Chromium
1280×720/390×844 verified local discovery, real Electronicer15mA commissioning,
bounded arena/back navigation, no page errors or model requests.

New authorised stage: one common company header/footer outside the overview,
five visible mobile brand icons, real native game picker and viewport arena;
free educational landing, product-scoped signed240s Studio-entry trial with
retained iframe state, plus actual dependency fingerprints/warm-cache proof.
The initial shell and native-gravity trajectory controls are WIP. Game engines,
physics and input stay unchanged. Account lifecycle, cache delivery and full
Chromium/WebKit visual/native acceptance are pending; no new deployment claimed.

Account lifecycle WIP now reuses the unchanged server-signed absolute240s
cookie/session API, scopes locking to the actual Studio, serialises first
issuance with Web Locks and refreshes on route/focus/tab events. The embedded
arena receives same-origin access state and pauses through its native Pause
control; it is retained on expiry/unlock. Copilot actions refuse inert Studio
controls. Existing server account and local bot tests pass, including the new
locked-action check. Actual browser lifecycle/expiry/unlock, provider sign-in,
visual geometry and cache graph remain pending; this is not release-ready.

Static delivery WIP now fingerprints the actual post-injection public dependency
graph: served HTML styles/scripts/media, CSS URLs, ES imports and static fetch/
URL references receive one deterministic content version. Injected account/bot
entries and the bot actions import are covered; APIs and external URLs remain
unchanged. A leaf-change/determinism test passed, and the actual account-enabled
build references the new version. Warm-old-cache→new-HTML browser proof and
full visual/native acceptance remain pending. No new publisher/runtime service.

The host route test is adapted to the requested UI contract: the arena fills
exactly the area between fixed company header/footer, and account unlock must
retain the iframe/draft without navigation. Existing route/back/focus checks
remain; no native gameplay assertion or any of86 cases is removed. Desktop
theme remains visible; the same control moves into mobile Tools. Browser proof
of shell geometry/account lifecycle/warm-cache remains pending.

First Chromium browser proof passed all five320/390/1280/1920/2048 widths on
landing/Studio, actual old-cache→new-HTML asset response hashes, one trial on
re-entry, and explicitly synthetic8s expiry across tabs/auth-response unlock
with retained real checkbox/iframe. Direct game entry auto-issued, expired and
returned to free landing; public game JS stayed fetchable. Visual inspection
found inherited mobile footer columns wasting84px; reset to a compact row,
kept intrinsic logos and replaced the new header arrow with an inline SVG.
Standalone account and copilot launchers now occupy separate corners. Final
Chromium/WebKit visual/warm-cache/lifecycle checks remain pending.

Full Node suite passed288 with1 existing skip; release integrity passed and the
actual original gameplay inventory remains86, complete/disjoint43+43. Added
two browser account/accessibility fixtures to the existing core accessibility
suite, so no native case is excluded or weakened: free landing/one Studio
issuance with draft-preserving credential-response unlock, and direct-game
expired reload with reachable account/library/public script. Real provider
sign-in is not claimed from these fixtures. Focused core browser checks and
final Chromium/WebKit visual/warm-cache proof are pending.

Focused core browser checks passed both account fixtures, host route/draft
retention and catalogue/theme persistence. Axe caught a footer summary whose
accessible name did not contain its visible label; corrected the actual label
and both320px dark reflow/focus/audit and light-theme audit passed. Compact
Chromium geometry now gives mobile Studio a31px footer with no document scroll.
Final production-build Chromium/WebKit warm-cache and visual checks are next.

WebKit passed all five widths/both routes, old root+native cached assets→new
HTML/transitive response hashes, retained-draft/two-tab expiry/unlock fixture
and direct-game enforcement/public JS. Visual screenshots were inspected.
An audit found the existing guest API limit is10/minute: valid route/focus
changes now reuse only the already validated monotonic+wall deadline without
extending it, while account changes/BFCache force server validation. Sign-out
invalidates that cached grant across tabs. Backend duration/rate/auth policy is
unchanged. Focused SDK cache/lock tests and final exact-build browser checks
remain pending; no real-provider sign-in claim is made from UI fixtures.

Focused account tests passed after caching, including no extra guest reads on
valid focus events, forced account-change lock, retained-draft credential-response
unlock and explicit sign-out locking again. One live reserved-address negative
sign-in reached the configured product-password RPC and returned401 before OTP;
no email was sent. Successful real-provider sign-in remains unverified. Final
production-build cross-browser proof and genuine marketing recordings are next.

### Games landing, native Studio and workflow-media candidate

Branch `codex/games-landing-studio-shell` retains the 24 actual games and all86
native gameplay cases (complete/disjoint43+43 shards). Product classification
remains Trading. The company shell now keeps allfive officialbrand destinations
visible adjacent to the officiallogo, with native Account/Tools/Studio controls
and the exact company/socialfooter links. Studio fills the remaining viewport;
account expiry/unlock preserves the native iframe and game draft. The existing
signed240s product lease starts on actualStudio/directgame entry; landing stays
free. Valid focus events reuse only the existingdeadline; explicit signout and
account changes invalidate the grant across tabs. No gameengine or physics changed.

Actual post-injection HTML/CSS/module dependencies use content-versioned URLs.
Chromium and WebKit passed seven viewport/rotation checks, oldcachedassets→newHTML
without clearingcache, two-tab expiry/unlock/signout fixtures, retainedcheckbox
and zeroiframe reloads. These shortUIfixtures do not claim a real-providerlogin;
actual Worker tests separately verify signed240000ms leases and OTP policy.

Two downloadable silentcaptioned films record genuine native workflows through
actual production signed guest issuance: Electronicer commissioning15.000mA and
Market Duel's complete30-day fictionalmarket. No gameplay-state mutation,
modelcalls, personaldata or investment-return claim. Inline players stay in their
cards and pause onStudioentry. Public media manifest and privateprovenance are
included. Finalmedia-enabled browser checks and fullrequiredPR/main/publisher
verification remain pending; this candidate is not yet a productionrelease.

Final media-enabled Chromium and WebKit checks both passed seven viewport sizes,
old-cache→newHTML/transitive response hashes, actual inline H264 playback without
scroll jumps, hidden-player pause, retained-draft/two-tab expiry/unlock/signout and
direct-game entry. No page or asset errors. A subsequent concrete Last Signal
input audit reproduced gamepad Start starting an idle match behind the expired
account dialog despite inert Studio. Its native frame/input handlers now honour
the actual inert workspace before reading gamepad/keyboard input; engine and
physics are unchanged. The focused real-app regression fails before the fix and
passes afterward, also proving a valid credential-response unlock permits the
same gamepad to start and later expiry/Escape cannot resume play. Original native
inventory remains86, complete/disjoint43+43. PR72 exact replacement-head required
CI and publication/live acceptance remain pending.

A final existing-control audit also found Fuse Box names its native pause button
`pause-trial`. The account adapter previously searched only `pause`. An actual
six-load wiring/energize/expiry regression reproduced its phase continuing as
`testing` while locked; the one-line selector fix now invokes that existing
control and the same regression passes with phase `paused` and Resume trial.
No Fuse Box engine or timing changes. This bounded correction and regression
require a final replacement-head CI run; no gate is bypassed.

### Lossless film compatibility and footer interaction follow-up

PR72 and MAIN b2e4dcb passed every original gate and the existing sole publisher.
Canonical Chromium exercised the genuine240s guest expiry, retained draft,
no-reset reload/direct-game/other-tab behavior and actual MP4 download hashes.
Final extra mobile footer interaction exposed the floating copilot covering the
Company links summary; the landing-only launcher/panel clearance now preserves
access without changing native Studio positioning.

A same-context native WebKit comparison played the known Token control but
stalled these fully buffered MP4s. Lossless container remuxing to nonnegative
DTS/start0.080s fixes both films: each advances beyond5s and seeks to its actual
end in native HTTP playback. Encoded packet SHA256 is identical before/after;
no resolution, codec, frame, gameplay/physics or native test budget changed.
Replacement filenames/manifest/VTT keep hashes and captions aligned; old hashes
remain available for existing downloads. This follow-up branch is not yet a
release; focused footer checks and complete exact-head gates remain pending.

## Fixed landing views candidate · 12 December 2026

PR #74 keeps the actual native-game trajectory lesson and company navigation on
one viewport. Games, learning notes, existing genuine films and background have
explicit views with internal scrolling. Native Studio games and account controls
are preserved. Chromium checked 1440×900, 390×844, 320×568, 568×320 and 844×390;
8 m/s produces 1.63 s flight and 3.26 m peak. Candidate checks and publication are
pending; this is not yet a production release. The first local test invocation
omitted the vendor directory in a sparse checkout; vendor was restored for the
rerun. WebKit, final candidate checks and production behavior remain NOT TESTED.

## Owner interface-controls follow-up · 12 December 2026

PR #74 merged at `c891a2a46f42ec285ffc1a4c0f9eeff00cc8ec81` and main
verification `49021125153` plus sole publisher `49022698289` passed. The clean
account-enabled 246-asset build and selected production bytes matched exactly.
Final landscape review then found the legacy catalogue rule hiding Trading at
561–800px. The product remains open for its scoped correction and the owner's
new language/theme/account/search gate on `work/interface-language-search`.

The candidate preserves native engines, saved-game data and real signed account
leases. It adds persistent English/German navigation, lesson controls and common
native control labels, explicitly distinguishing game-specific prose and films
that retain their source language. Native light styling changes actual control
surfaces without recolouring physical scenes or changing models. Studio search
focuses real visible controls or opens an existing game through the native picker;
inert account-locked controls are excluded. The account pause adapter recognises
translated Pause actions and still excludes Resume actions.

Release integrity passes. Responsive language/native preference/search browser
checks and the complete exact-head gates remain pending. A real-provider signed-in
session is NOT TESTED; the product's actual guest flow and existing Worker lease
contracts remain the account boundary. Estimated finish time is unknown; ETA is
pending. Next: finish the actual browser checks, pass the exact candidate, publish
only through the existing workflow, and verify final production behavior/bytes.

## Four-language owner correction — 12 December 2026

The owner requires English, German, Yoruba and Nigerian Pidgin. The scoped follow-up retains English/German and adds real Yoruba/Pidgin common navigation, lesson, native control and search-result labels, plus stored preference handling across all four codes. Specialist game prose, films, assistant conversation and the original account provider keep their source language; there is no claim of full content translation. Official company brand names stay unchanged.

Translated native Pause labels must still stop APEX on authoritative account expiry, while translated Resume labels never restart a locked game. Native models, deadlines, account grants, saved work, films and publisher remain unchanged. Unit/release checks and actual language/model/search/geometry evidence are recorded in the PR and isolated handoff. Exact-head hosted checks, sole publication and production bytes/live verification remain required; known organization runner payment/spending-limit failures are external blockers, never bypassed.
