# 0.30.9 — Emissive Tunnel Lighting Experiment 1.0

Owner requests saturated, sharply defined Skyshield-inspired emissive tunnel wall and roof sources, and a separate test link while a friend tests the unchanged game. This is opt-in only on the 0.30.8 base. Keep production catalog, ordinary URLs, physics, HUD, shield, geometry/colliders and both courses unchanged. No promotion of 0.30.9 to the default release. Do not merge before exact-head CI and actual WebGL preview; obtain owner visual acceptance before changing default lighting.

Variants: classic (existing normal link), neon (stronger chroma, wider source core and smaller halo, darker unlit metal), hybrid (more restrained). Reuse original arch core/halo, wall/ceiling seam emitters and foot source meshes, the existing spatial palette wave and original local GGX/PMREM pipeline. Geometry width changes only within the existing emitter strip batch. No added world lights, draw batches or render passes. Metal response remains native and is gently attenuated away from local source masks. Road/ship source samplers unchanged in pass 1; inspect reflection matching and color-wave behavior visually before further tuning. No physical-device performance claim.

Intended Pages URLs **only after successful publication**:
- Vault: ?track=vault&v=0.30.8&vaultJump=1&emissiveTunnel=neon
- Rift: ?track=rift&v=0.30.8&emissiveTunnel=neon
- Hybrid: replace neon with hybrid.
- Ordinary 0.30.8 links without the flag keep classic. The experiment name is 0.30.9, but the release parameter deliberately remains 0.30.8 to avoid changing production routing.

CI: unit guard for opt-in gating, shader anchors and lifecycle; genuine Chromium/WebGL captures on Vault High and Rift 4GB, three variants. Other mandatory CI gates remain. Preview publication pending; screenshots must come from actual game, not generated concepts.

CI correction: preserve the exact production specialization anchor and propagate emissiveMode through both source and specialized installers. WebGL preview now starts from the deferred menu before waiting for race readiness, uses the canonical Rift course query and records boot failures. The optional native low-memory halo is not required where the existing renderer omits it. No change to classic defaults.
