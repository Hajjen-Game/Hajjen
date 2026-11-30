# SKYSHIFT — release notes and archive

This directory collects **documentation only**. It is not a JavaScript bundle, a new game build, or a source for live track/lighting configuration.

## Migration batch 1 — 0.10.x to 0.11.4

The following 13 early release notes were moved **without changing their bytes** from `skyshift/` into this directory. Their original Git blob SHA-1 identifiers remain identical, so the source material can be verified via Git history:

- [0.10.0](RELEASE-010.md)
- [0.10.1](RELEASE-0101.md)
- [0.10.3](RELEASE-0103.md)
- [0.10.4](RELEASE-0104.md)
- [0.10.5](RELEASE-0105.md)
- [0.10.7](RELEASE-0107.md)
- [0.10.8](RELEASE-0108.md)
- [0.10.9](RELEASE-0109.md)
- [0.11.0](RELEASE-0110.md)
- [0.11.1](RELEASE-0111.md)
- [0.11.2](RELEASE-0112.md)
- [0.11.3](RELEASE-0113.md)
- [0.11.4](RELEASE-0114.md)

## Migration batch 2 — 0.12.0 to 0.16.5 (stage 3)

The next 26 release notes were moved **without modifying their content**; see `release-manifest.json` for the original Git blob SHAs. The [archive integrity test](../../tests/architecture/release-archive-integrity.test.mjs) checks **all 39 moved notes**, their original bytes, and these links.

- [0.12.0](RELEASE-0120.md)
- [0.12.1](RELEASE-0121.md)
- [0.13.0](RELEASE-0130.md)
- [0.13.1](RELEASE-0131.md)
- [0.13.2](RELEASE-0132.md)
- [0.13.2.1](RELEASE-01321.md)
- [0.13.3](RELEASE-0133.md)
- [0.13.4](RELEASE-0134.md)
- [0.13.4.1](RELEASE-01341.md)
- [0.13.4.2](RELEASE-01342.md)
- [0.13.4.3](RELEASE-01343.md)
- [0.13.4.4](RELEASE-01344.md)
- [0.13.4.5](RELEASE-01345.md)
- [0.13.4.6](RELEASE-01346.md)
- [0.13.4.7](RELEASE-01347.md)
- [0.13.4.8](RELEASE-01348.md)
- [0.13.5](RELEASE-0135.md)
- [0.14.0](RELEASE-0140.md)
- [0.15.0](RELEASE-0150.md)
- [0.15.1](RELEASE-0151.md)
- [0.16.0](RELEASE-0160.md)
- [0.16.1](RELEASE-0161.md)
- [0.16.2](RELEASE-0162.md)
- [0.16.3](RELEASE-0163.md)
- [0.16.4](RELEASE-0164.md)
- [0.16.5](RELEASE-0165.md)

## Migration batch 3 — 0.21–0.23 historical notes (stage 4)

Fourteen additional release notes were moved byte-for-byte; all 53 archived release notes are validated using their original Git blob hashes.

- [0211](RELEASE-0211.md)
- [02123](RELEASE-02123.md)
- [02124](RELEASE-02124.md)
- [02125](RELEASE-02125.md)
- [02126](RELEASE-02126.md)
- [0213](RELEASE-0213.md)
- [0214](RELEASE-0214.md)
- [0215](RELEASE-0215.md)
- [0216](RELEASE-0216.md)
- [0220-P1](RELEASE-0220-P1.md)
- [0220-P2](RELEASE-0220-P2.md)
- [0220-P3](RELEASE-0220-P3.md)
- [0220-P4](RELEASE-0220-P4.md)
- [0230-P1](RELEASE-0230-P1.md)

At this historical migration stage other notes still remained in `skyshift/`; batch 4 below completed that migration. This archive is **not** a source of active game code or a replacement for Git history.


### Path policy

All paths printed in the old notes document the historical layout; a reference like `game-v0113.mjs` means the file under `skyshift/`, **not** this documentation directory. The historical test scripts and their current CI workflows stay at their existing paths.

### Safety contract

Do not move `index.html`, `boot-v0210.js`, `game-v0210.mjs`, shared tunnel implementation, shaders, graphics assets or runtime imports as part of release-note archiving. Any gameplay refactor requires separate before/after performance and image evidence.

See [architecture safety baseline](../architecture/02898-repository-consolidation-baseline.md).

## Migration batch 4 — all remaining 44 notes (stage 6)

Moved all remaining historical `skyshift/RELEASE-*.md` notes **without changing their bytes**. The archive now contains all **97** previously root-level release notes, each preserved with its original Git blob SHA in `release-manifest.json`. No production modules, engine, shader, texture, or runtime paths have moved.

- [0231.md](RELEASE-0231.md)
- [0232-P2.md](RELEASE-0232-P2.md)
- [0233.md](RELEASE-0233.md)
- [0240.md](RELEASE-0240.md)
- [0241.md](RELEASE-0241.md)
- [0242.md](RELEASE-0242.md)
- [0250.md](RELEASE-0250.md)
- [0251.md](RELEASE-0251.md)
- [0260-PASS1.md](RELEASE-0260-PASS1.md)
- [0260-PASS2.md](RELEASE-0260-PASS2.md)
- [0261-PASS1.md](RELEASE-0261-PASS1.md)
- [0262-PASS2.md](RELEASE-0262-PASS2.md)
- [0263-PASS3.md](RELEASE-0263-PASS3.md)
- [02631-EDGE-FLOOR.md](RELEASE-02631-EDGE-FLOOR.md)
- [02632-EDGE-SOURCE-FLOOR-BANDS.md](RELEASE-02632-EDGE-SOURCE-FLOOR-BANDS.md)
- [02633-STRAIGHT-ONLY-EDGE.md](RELEASE-02633-STRAIGHT-ONLY-EDGE.md)
- [0264-FINAL-COHESION.md](RELEASE-0264-FINAL-COHESION.md)
- [02641-UNIFIED-METAL-LIGHT.md](RELEASE-02641-UNIFIED-METAL-LIGHT.md)
- [02642-REFLECTION-FINISH.md](RELEASE-02642-REFLECTION-FINISH.md)
- [02643-UNIFIED-FIXTURE-TRANSPORT.md](RELEASE-02643-UNIFIED-FIXTURE-TRANSPORT.md)
- [0265-TRUE-RAIL-WALL-RESPONSE.md](RELEASE-0265-TRUE-RAIL-WALL-RESPONSE.md)
- [0270-FULL-TUNNEL-CIRCUIT.md](RELEASE-0270-FULL-TUNNEL-CIRCUIT.md)
- [0271-VAULT-MATERIAL-PARITY-PASS1.md](RELEASE-0271-VAULT-MATERIAL-PARITY-PASS1.md)
- [0272-ARCHITECTURAL-PANEL-PARITY.md](RELEASE-0272-ARCHITECTURAL-PANEL-PARITY.md)
- [0273-FULL-TUNNEL-LIGHTING-VISUAL-PARITY.md](RELEASE-0273-FULL-TUNNEL-LIGHTING-VISUAL-PARITY.md)
- [0274-PREMIUM-TUNNEL-COHESION.md](RELEASE-0274-PREMIUM-TUNNEL-COHESION.md)
- [0281-TRUE-SHARED-TUNNEL.md](RELEASE-0281-TRUE-SHARED-TUNNEL.md)
- [0282-SHARED-ROAD-SHIP-LIGHT.md](RELEASE-0282-SHARED-ROAD-SHIP-LIGHT.md)
- [0283-VAULT-BOOST-CLARITY.md](RELEASE-0283-VAULT-BOOST-CLARITY.md)
- [0284-PMREM-REFLECTION-PIPELINE.md](RELEASE-0284-PMREM-REFLECTION-PIPELINE.md)
- [0285-SHARED-WAVEFRONT-PARITY.md](RELEASE-0285-SHARED-WAVEFRONT-PARITY.md)
- [0286-REFLECTION-STABILITY-STRIPS.md](RELEASE-0286-REFLECTION-STABILITY-STRIPS.md)
- [0287-ARCH-FOOT-CORNER-SIGNATURE.md](RELEASE-0287-ARCH-FOOT-CORNER-SIGNATURE.md)
- [0288-PRECISION-NEON.md](RELEASE-0288-PRECISION-NEON.md)
- [0289-CINEMATIC-METAL.md](RELEASE-0289-CINEMATIC-METAL.md)
- [02891-STRAIGHT-EDGE-PARITY.md](RELEASE-02891-STRAIGHT-EDGE-PARITY.md)
- [02892-CEILING-FIXTURE-COHESION.md](RELEASE-02892-CEILING-FIXTURE-COHESION.md)
- [02893-ARCH-CHROMATIC-ROAD.md](RELEASE-02893-ARCH-CHROMATIC-ROAD.md)
- [02894-UNIFIED-LIGHTS-ROAD-CLEANUP.md](RELEASE-02894-UNIFIED-LIGHTS-ROAD-CLEANUP.md)
- [02895-ROAD-SPILL-WAVE-COVE.md](RELEASE-02895-ROAD-SPILL-WAVE-COVE.md)
- [02896-CURVE-SURFACE-TRANSITION.md](RELEASE-02896-CURVE-SURFACE-TRANSITION.md)
- [02897-STARTUP-STABILITY.md](RELEASE-02897-STARTUP-STABILITY.md)
- [091.md](RELEASE-091.md)
- [092.md](RELEASE-092.md)

## Releases after Engineering Foundation 1.0

New release notes are separate from the 97 immutable migrated documents and their original SHA manifest. The initial post-EF notes use `current/`; the newer 0.30.x notes use the release directory directly. Keep these existing paths stable (including links in previous PRs).

- [0.28.9.8 — Upper Wall Stability & Edge-Only Road](current/RELEASE-02898-UPPER-WALL-EDGE-ROAD.md)

- [0.28.9.9 — Vault Boost, Single Wave & Clean Deck](current/RELEASE-02899-VAULT-BOOST-WAVE-ROAD.md)

- [0.28.9.10 — Curve Deck Cleanup](current/RELEASE-028910-CURVE-DECK-CLEANUP.md)

- [0.28.9.11 — Authoritative Vault Deck Geometry](current/RELEASE-028911-AUTHORITATIVE-VAULT-DECK.md)

## Current approved flight generation

- [0.30.0 — NEON RIFT · Dynamic 3D Circuit Foundation](0300-neon-rift.md) — course foundation accepted; superseded flight presentation.
- [0.30.1 — Classic Flight Restoration & Adaptive Grip Banking](0301-adaptive-grip.md) — rejected visual experiment, comparison only.
- [0.30.2 — Classic Flight & Lateral Thrust GRIP](0302-lateral-thrust-grip.md) — accepted flight/GRIP baseline; superseded by terrain-only correction.
- [0.30.3 — Terrain Pitch Stability](0303-terrain-pitch.md) — **current owner-approved stable baseline** (2026-11-29).

See the [current project README](../../README.md) for active constraints, supported tracks and play URLs. Historical acceptance statements describe the original release, not today's status. The 97 archived original note blobs remain untouched.

- [0.30.4 — HUD Focus & Shield Arc Experiment](0304-hud-focus-shield-arcs.md) — first arc placement rejected; superseded by fixed layout experiment.

- [0.30.4.1 — Fixed Shield Arc Layout](03041-fixed-shield-arcs.md) — candidate; player acceptance pending.

- [0.30.5 — Integrated Skyshield Surface](0305-integrated-skyshield.md) — experiment; CI and owner visual acceptance pending.

- [0.30.5.1 — Skyshield Surface Refinement](03051-skyshield-refinement.md) — shorter/darker inlay and whole-cell density; CI and owner visual acceptance pending.

- [0.30.6 — Dual Surface Telemetry Experiment](0306-dual-surface-telemetry.md) — left shield, right speed and inward-facing readout; CI and owner visual acceptance pending.

- [0.30.6.1 — Sharp Telemetry & GPU Efficiency](03061-sharp-telemetry-gpu.md) — local shader bounds and blur exclusion; CI and physical-device acceptance pending.

- [0.30.7 — Race Start & Telemetry Polish](0307-race-start-polish.md) — start handoff, countdown and collision diagnostics; CI pending.

- [0.30.7.1 — Rail Contact & Jump Edge Validation](03071-rail-jump-validation.md) — targeted rail escape and lip tests, bounded diagnostic fields and exact edge tolerance; CI pending.

- [0.30.8 — Manta Fleet Cleanup](0308-manta-fleet-cleanup.md) — owner-directed retirement of Stingray; CI pending.
