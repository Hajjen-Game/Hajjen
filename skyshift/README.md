# SKYSHIFT

A futuristic browser racing game built with Three.js/WebGL. **Neon Vault and Neon Rift** use the same production tunnel and flight engine.

## Play

[Play SKYSHIFT — Soft Satin](https://hajjen-game.github.io/Hajjen/skyshift/) · [Vault](https://hajjen-game.github.io/Hajjen/skyshift/?track=vault&v=0.30.8&vaultJump=1&visualComfort=soft-satin) · [Rift](https://hajjen-game.github.io/Hajjen/skyshift/?track=rift&v=0.30.8&visualComfort=soft-satin)

Classic preserved: [Vault](https://hajjen-game.github.io/Hajjen/skyshift/?track=vault&v=0.30.8&vaultJump=1) · [Rift](https://hajjen-game.github.io/Hajjen/skyshift/?track=rift&v=0.30.8).

The production catalog in `tracks/shared/production-catalog.mjs` defines the current release. GitHub Pages must finish deploying the corresponding main commit before a release is considered available. **Current owner-approved stable baseline:** [0.30.3 — Terrain Pitch Stability](docs/releases/0303-terrain-pitch.md), merged in [PR #276](https://github.com/Hajjen-Game/Hajjen/pull/276) at `b97de09f2e75f47234bf29dd255284189d36a5f2`. Exact-head CI passed all four workflows; owner confirmed the Rift nose behavior is now good on 2026-11-29. No independent post-merge Pages or new physical-device performance measurement is asserted here. Use versioned links for comparisons. Owner decision 2026-12-01: ordinary unversioned Vault/Rift entries now select 0.30.10.1 Soft Satin on the 0.30.8 gameplay release. Explicit historical versions and retired-track rollback routes are preserved. Previously shared 0.30.8 links without a visual profile remain Classic. CI, main publication and player visual acceptance are separate gates.

Release candidate: [0.30.8 — Manta Fleet Cleanup](docs/releases/0308-manta-fleet-cleanup.md). 0.30.7.1 is the pre-retirement Git rollback (old selectable hull is not supported in the current deployment). Explicit older releases remain available; 0.30.3 is the accepted flight baseline. See [potential ideas](docs/POTENTIAL-IDEAS.md) for parked experiments (not an implementation backlog).

## Accepted baseline — 2026-11-29

- Vault and Rift are the two supported production courses. One shared tunnel, road sampler, flight engine and presentation; separate route data and records. Rift: 3 × 3,400 m, twin jumps, banked turns and 50 m authored elevation range (excluding ramp overlays). Vault: one mega jump.
- Preserve classic flight/hover and ordinary steering. GRIP is extra pilot-owned yaw authority (lateral thruster torque), with normal hull roll; no ground-lift or adaptive bank guard in the current release. Rift's grade contribution follows the ship-right axis; Vault retains its approved 0.30.2 attitude. Jumps, air tricks, collision and camera stay unchanged.
- Retain the current shared palette wave, PMREM, velocity blur, performance options and graphics quality. No new FPS/thermal claim without physical measurement.
- The 0.29.8.2 root lift and 0.30.1 adaptive bank are **rejected for current gameplay**, retained only as explicit historical comparison and regression dependencies. Do not silently restore them or delete their tests/URLs without a separate retirement audit. Restore the accepted baseline from Git if future changes regress feel.
- Current release identity remains 0.30.3 for maintenance-only changes. Feature introduction order is centralized in `tracks/shared/production-catalog.mjs`; known version allowlists stay explicit. Synchronous classic boot retains its independently verified literal allowlist.

## Accepted visual baseline — 2026-12-01

Soft Satin (0.30.10.1) is the owner-approved standard for continued development. Preserve its exact original panel geometry, materials, lights, wave and motion blur. Luminous Zone (0.30.11) and Satin Light (0.30.11.1) were rejected by the owner; do not carry either forward. Keep Classic available for comparison. Rejected experimental URLs remain explicit rollback/QA references for now, not selectable defaults. No more lighting experiments unless requested. This is a visual baseline promotion, not a new physics release.

## Active gameplay candidate — 0.30.12

Safe Vault jump recovery, standing race launch and independent pilot medals. Ordinary Soft Satin entry selects `gameplay=0.30.12`; old explicit URLs remain pinned. Underlying flight release identifier stays 0.30.8 for feature parity. New clean time-trial records/ghosts use separate keys because the start/retry rules change. See [release notes](docs/releases/0312-safe-jump-recovery.md). Owner testing and CI required.

## Results presentation — 0.30.12.1

Owner reported missing medal and scrolling results on an older Samsung. The screenshot showed 0.30.8, which was also incorrectly used as the label for the 0.30.12 gameplay profile; exact deployed build/URL cannot be inferred. Current profile now visibly labels 0.30.12.1, with the same gameplay and record keys. Separate time/ghost and pilot cards, explicit no-medal clear and remaining shield, independent pilot best, four visible actions including Main Menu. Legacy pinned links retain their rules and identify themselves. Technical flight metrics remain in export. No changes to physics or visual tunnel profile. Responsive end-screen QA uses actual result path with synthetic finishes on isolated storage; device acceptance pending.

## Tunnel Studio 1.0 — Live Lighting & Material Lab

Independent [Tunnel Studio](https://hajjen-game.github.io/Hajjen/skyshift/studio/) entry, built alongside (not imported by) the game. One actual mounted Vault source module, shared indexed deck and optical shader chain, static tunnel-only PMREM, Soft Satin profile. Inspect three Vault intervals, move/orbit camera, toggle visible fixture families, edit material/bloom and zones, animate spatial front, compare Classic (same scene with Satin grading off), save locally/export JSON. Studio never modifies game records, physics or active graphics. Native local GGX responses and cached PMREM can remain visible when emitters are hidden; controls are emission isolation, not a fully relit physical scene. Separate preview context does not include hull, telemetry, complete course/road sides, world/camera FX or motion blur; visual parity is not claimed pixel-exact. No panel editing or speed simulation yet. See [Studio design notes](docs/releases/tunnel-studio-1.md).

## Tunnel Studio 1.1 — Complete Lighting Isolation

Studio-only diagnostic upgrade. Eight source controls including the previously unclassified warm portal practicals and separate crown facets of the real arch core/halo. Graphite, roof/wall/portal/cove substrate masks, cold/warm native metal GGX, PMREM, named road optics, road base/emission, other geometry, bloom and grade are independently exposed. All Off blacks out the scene; Solo is a temporary override, Normal restores the saved design. Inspector reports actual intersected geometry, triangle role, material type and overlapping candidate layers (not a per-pixel attribution). Original v1.0 storage migrates in place. Legacy coupled shader math is not fully decomposed into independent physically rebaked per-lamp transport; no promise of exact individual lighting contributions. No game code changed. See [1.1 notes](docs/releases/tunnel-studio-1-1.md).

## Tunnel Studio 1.2 — Open Crown & Hex Wall Lab

Studio-only reversible panel layout experiment. Design tab opens two native roof rows and replaces one bounded left-wall panel bay with a pink emissive hex insert. Base panels and native GGX coat share the filtered geometry; the closed shell, sources, road and game remain unchanged. Original is the default and is immediately restorable. Low quality uses its nearest existing roof rows. Static PMREM is retained for comparison. [1.2 notes](docs/releases/tunnel-studio-1-2.md).

## Tunnel Studio 1.3 — Twin Hex Spine (Concept 6)

Independent alternative Studio profile: broad dark satin panel replacement, recessed segmented ceiling spine, two mirrored oversized hex fields. Uses the same real banked module/profile, original arches, road and spatial zone front. Studio-only batched preview geometry and inexpensive authored color falloff, not new physical lamps. Original 1.2 is retained, no production game changes. See [1.3 notes](docs/releases/tunnel-studio-1-3.md).

## Tunnel Studio 1.3.1 — Twin Hex Spine Refinement

Owner requested darker, cleaner Concept 6 inspired by concepts 5 and 7. Selecting Concept 6 applies a curated light and material preset, unchecks 15 redundant layers, and preserves original optics for restoration. Narrower segmented crown, shorter mirrored windows with larger continuous hex outlines and restrained side markers. Studio-only; see [1.3.1 notes](docs/releases/tunnel-studio-1-3-1.md).

## Tunnel Studio 1.3.2 — Emissive Hex Transfer & Satin Wall Rebuild

Studio-only surface shader transfer from the actual 0.30.5 Skyshield lattice and derivative AA, adapted to continuous wall rims and nested linear inlays. Physical satin panel material with local authored source response, softer edge detail and concept-only native arch core enhancement. Retains 1.3.1 layout and light preset; no game code change. See [1.3.2 notes](docs/releases/tunnel-studio-1-3-2.md).

## Tunnel Studio 1.3.3 — Light Hierarchy & Satin Spill Calibration

Concept 6 only: thinner Skyshield hot rims with restrained halos, clearer crown and arch hierarchy, source-local satin spill from arches/crown/side markers/hex windows, and localized shoulder glow on the existing shell. Curated light switches remain; bloom recalibrated without increasing global source gain. [1.3.3 notes](docs/releases/tunnel-studio-1-3-3.md).

## Tunnel Studio 1.3.4 — Concept 5 Minimalization & Distance Smoothing

Studio-only darker graphite faces, real shallow panel bevels and recessed staggered large hex inserts. Reduced broad wall spill; existing SMAA retained with bounded higher preview DPI and matching composer dimensions. Analytic thin-line coverage and distance filtering, improved depth precision and reversible source depth bias. No race code changes. [1.3.4 notes](docs/releases/tunnel-studio-1-3-4.md).

## Tunnel Studio 1.3.5 — Unified Arch Neon & Recessed Hex Integration

Concept-only replacement of the narrow native arch source and halo by one continuous shader band: same .52 m core width as native upright foot, common side/crown glow profile, separate native foot palette and controls unchanged. Darker four-sided hex reveal, slightly deeper panel bevels and restrained spine. No extra dynamic lights or passes; one replacement source batch. [1.3.5 notes](docs/releases/tunnel-studio-1-3-5.md).

## Tunnel Studio 1.3.6 — Arch Glow Lift & Recess Contrast

Concept-only HDR core/halo calibration with unchanged .52 m core, a 3.20 m tapered halo, near-rib satin spill, wider dark recessed hex surrounds and stronger panel edge contrast. Native foot, global gain, bloom configuration, existing distance filtering and production runtime remain unchanged. [1.3.6 notes](docs/releases/tunnel-studio-1-3-6.md).

## Tunnel Studio 1.3.7 — Neon Harmonization & Velocity Lab

Studio-only: retain the 1.3.6 arch profile; HDR-lift native foot/edge emitters while preserving wave roles, refine crown and smaller hex inlays, subtle local satin response. Real production depth-reprojected motion blur with frozen and automatic camera preview at selectable 0–1200 km/h. Still mode defaults to no blur allocation/pass. [1.3.7 notes](docs/releases/tunnel-studio-1-3-7.md).

## Tunnel Studio 1.3.8 — Hybrid Satin & Architectural Depth

Third selectable Studio art profile: preserve Original and Concept 6, reuse the existing captured PMREM on darker profiled satin panels with restrained native road response, more chromatic arch core and tinted hex glass. Independent saved optics; compare at unchanged camera/zone/motion. No production changes. [1.3.8 notes](docs/releases/tunnel-studio-1-3-8.md).

## Tunnel Studio 1.3.9 — Wide Vault Architecture

Fourth Studio profile with adjustable width, height and roof flattening, reversible cross-section deformation of the mounted shared tunnel and Hybrid Satin optics. Racing deck and production runtime unchanged; extra jump chamber clearance preserved. [1.3.9 notes](docs/releases/tunnel-studio-1-3-9.md).

## Tunnel Studio 1.3.10 — Live Material Lab & Shader Response

Studio-only uniform-driven live wall, road, neon and bloom controls, expanded shader response and owner Wide Vault reference (120/85/30, Z08, gain 1.20). No per-drag shader reinstall or production changes. [1.3.10 notes](docs/releases/tunnel-studio-1-3-10.md).

## Tunnel Studio 1.3.11 — Integrated Seam Lighting

Studio concept side ribbons relocated from panel faces into symmetric longitudinal grooves with narrow clearance, preserved source cadence, locally aligned spill and restrained HDR lift. Existing source batch, light/material controls and Wide deformation retained. Original and production unchanged. [1.3.11 notes](docs/releases/tunnel-studio-1-3-11.md).

## Tunnel Studio 1.3.12 — Obsidian Vault Architecture 1.0

Fifth Studio-only art profile with a genuinely angular swept shell, broad flat roof, chamfered walls, long white/zone-colored recessed fixtures, dark satin surfaces and optional angular cross-beams. Shared material, wave and Velocity Lab pipeline; independent optics and no production changes. [1.3.12 notes](docs/releases/tunnel-studio-1-3-12.md).

## Tunnel Studio 1.3.13 — Reduced Arch Cadence & Slash Inlay Walls

Wide Vault experiment: alternating illuminated arches with all original foot sources preserved; two lower-wall recessed five-stroke diagonal inlays with independently switched hex/slash lighting and optional old geometry. Existing shader batch and banked deformation reused. [1.3.13 notes](docs/releases/tunnel-studio-1-3-13.md).

## Tunnel Studio 1.3.14 — Complete Arch Removal & Opposite Wall Inlays

Wide-only correction: lower slash fields occupy the opposite wall at exactly the corresponding hex stations. Half cadence filters complete native rib, foot mount and emitter groups, fills exposed panel slots and gates local portal/road response. Full restores original batches. Static PMREM remains a shared approximation. [1.3.14 notes](docs/releases/tunnel-studio-1-3-14.md).

## Tunnel Studio 1.3.15 — Continuous Wall Inlays

Wide Vault repeats one matched hex and opposite lower five-stroke field in each native bay. Existing field dimensions, alternating side orientation, palette and arch cadence are unchanged. Studio only. [1.3.15 notes](docs/releases/tunnel-studio-1-3-15.md).

## Tunnel Studio 1.3.16 — Flat Straight Wall Accents

Wide-only: one matching opposite-wall pair approximately every third native bay, only when its entire window and clearance fit inside authored level straights. No curves, elevation transitions or jump chamber inlays. [1.3.16 notes](docs/releases/tunnel-studio-1-3-16.md).

## 0.31.0 — Wide Vault Racing Preview (opt-in candidate)

Original Vault and Rift remain the default catalog. Wide uses the same Vault 3,400 m layout, physics, jump, HUD, motion blur and zone progression, with separate ghost, best time and pilot medal keys. The explicit preview flag is `tunnelStyle=wide` on the current Vault gameplay route; do not promote the variant into the ordinary catalog before owner acceptance. Shared art under `tunnel/art/` and the owner profile in `tunnel/wide-racing-profile.mjs` are used in both Studio and race. Studio can load the exact racing snapshot via `?profile=wide-racing`. See [0.31.0 notes](docs/releases/0310-wide-vault-racing-preview.md). CI, physical-device performance and publication pending.

## Active development

Owner decision, 2026-11-27: Engineering Foundation EF01–EF08 is complete. Resume normal game development, not an ongoing EF migration.

- Implement the owner's requested game change in GitHub; keep the scope coherent. Use the existing shared engine, no duplicate tunnel per track.
- Check current main and open PRs first. Follow relevant CI in the active development session, fix failures, merge when the required exact-head checks pass, and verify Pages. No repeated user approval for already authorized implementation or merge.
- Keep checks proportional to the change. Preserve current functional, physics, build and real WebGL coverage. Historical migration tests are not design requirements. Retain them until equivalent protection has been demonstrated or they are proven obsolete; don't bypass required checks.
- Report actual results and provide a versioned play link once published. If a chat turn ends before CI finishes, state the remaining gate honestly; no claim of continuous monitoring after the response. No separate EF-monitoring workflow as the default.
- Keep release notes concise and local to the changed feature. No routine updates of completed EF migration logs. At accepted stable milestones, do a bounded maintenance pass: reconcile README/release acceptance, consolidate demonstrably duplicate checks, remove only proven-unused files after dependency and test review, preserve rollback and validate CI. Do not reopen EF or invent a new game release for documentation-only or behavior-neutral maintenance.

## Architecture

- `core/`, `flight/`: race lifecycle, simulation and flight; fixed 120 Hz simulation.
- `tracks/`: course data, shared geometry/sampling, production catalog.
- `tunnel/`, `rendering/`: shared tunnel, materials, lights, road and reflections.
- `ships/`, `ui/`, `assets/`, `styles/`: presentation and resources.
- `build/`: production build and verification; `tests/`: functional, WebGL and architecture tests.
- Preserve reusable ramps, gaps, hops, tricks, landing, GRIP, bank/elevation and flight features when developing Vault or future tracks. Maintain High/4GB quality, use real game captures for graphics checks, and distinguish simulated performance from physical device measurements.

## References

[Release history](docs/releases/README.md) · [Engineering Foundation (completed)](docs/architecture/SKYSHIFT-ENGINEERING-FOUNDATION-1.0.md) · [Root consolidation (completed)](docs/architecture/SKYSHIFT-ROOT-CONSOLIDATION-STATUS.md) · [GitHub Actions](https://github.com/Hajjen-Game/Hajjen/actions)

The previous long README is preserved byte-for-byte in [Git history](https://github.com/Hajjen-Game/Hajjen/blob/d04407804df55df7055fff51c0aa58b97dbc93b7/skyshift/README.md); historical releases remain in the release archive. No old game source or regression tests removed by this documentation change.

## CI delivery

[CI Optimization 3.0](docs/architecture/CI-OPTIMIZATION-3.md) defines current PR gates, independent real-browser profiles, on-demand historical comparison cohorts and main publication checks. Keep exact-head checks green; use historical comparisons when their unique source or contract changes. No game version change for CI-only work.

Fleet: Manta Blade is the only supported hull; retired selections normalize to Manta, preserving completed race count. Future progression remains parked.
