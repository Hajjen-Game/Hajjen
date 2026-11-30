# 0.30.8 — Manta Fleet Cleanup

Owner requested permanent retirement of Stingray from the hangar, game and tests. Base 84262691e2192eaa63b3d559407281f30d71e186, published 0.30.7.1 / CI 3.0 green. Manta remains the only selectable/constructible hull on the active game entry, across both tracks and all current release routes. Preserve completed races, time records and fleet storage key; invalid or retired saved hull selections normalize to Manta and persist the corrected selection. No new ship or progression system. Keep generic fleet API for future ship profiles.

Remove Stingray card, unlock message, runtime procedural/hero loader, showroom rig, tail animation, alternate wingtip/flap/polish parameters and obsolete diagnostics. Preserve the existing Manta craft, shaders, engine sockets, camera and flight solver. Legacy ghost is already a split-tail Manta-like mesh; only rename the object. Replace real resource ownership swap exercise with real Manta rebuilds and retain context-loss/recovery/teardown assertions. Historical archive identities remain evidence, not player options.

CI and physical-device acceptance pending.