# 0.30.8 — Manta Fleet Cleanup

Owner requested permanent retirement of Stingray from the hangar, game and tests. Base 84262691e2192eaa63b3d559407281f30d71e186, published 0.30.7.1 / CI 3.0 green. Manta remains the only selectable/constructible hull on the active game entry, across both tracks and all current release routes. Preserve completed races, time records and fleet storage key; invalid or retired saved hull selections normalize to Manta and persist the corrected selection. No new ship or progression system. Keep generic fleet API for future ship profiles.

Remove Stingray card, unlock message, runtime procedural/hero loader, showroom rig, tail animation, alternate wingtip/flap/polish parameters and obsolete diagnostics. Preserve the existing Manta craft, shaders, engine sockets, camera and flight solver. Legacy ghost is already a split-tail Manta-like mesh; only rename the object. Replace real resource ownership swap exercise with real Manta rebuilds and retain context-loss/recovery/teardown assertions. Historical archive identities remain evidence, not player options.

CI and physical-device acceptance pending.

## Retirement inventory

Removed 22 tracked files, including all four checked-in Stingray model assets, the nine dedicated Blender pipeline/validator files, eight dedicated unit/browser test files, and the ship-art build workflow. Two generic source-cache tests were transferred to `ship-source-cache.test.mjs`; Manta wingtip, wing-flap, fleet and time-trial tests retained/adapted. Current WebGL validates the migrated old selection and absence of old hull requests on both tracks; lifecycle validates three real Manta rebuilds, context loss, recovery and teardown.

The old 0.20.x raw comparison entry sources and their ten historical ship-related source modules remain in the repository as compatibility dependencies / pinned migration evidence. Their hull choice is unavailable through the shared fleet, the comparison Hangar card and unlock prompt are removed, and the production dependency-closure guard explicitly excludes the retired sources. No model assets remain in the current repository or production artifact. Prior complete source remains recoverable only from Git history; no historical rollback is an active player option. Do not remove historical source dependencies blindly; the owner request covers the active game and obsolete tests. A future historical-source archival pass would remove those remaining raw comparison dependencies, not reintroduce the hull.

Ordinary gameplay tests remain in CI 3.0; because this change touches shared ship/asset sources, the historical visual workflow may run additional graphics checks. Main historical track-test body kept in exact sync with normal main workflow. No physical device testing performed yet.

CI correction: the source asset directory is intentionally absent when the last model is removed. Build and verifier accept only a missing root, retain complete inventory and byte checks for existing assets, and still reject retired assets. Update the old entry-reader registry for the rewritten fleet test and route five legacy retirement records to the current fleet, generic cache and Manta wing tests. No gameplay change.

CI correction 2: the re-enabled Manta unit suites retain their numerical/mesh checks and archived emitter/flap lifecycle checks. Compare historical relocated trial imports with their exact Git archive; verify the live HTML entry and current flap/living-wake lifecycle instead of expecting the 0.10.x versioned HTML to be active. No production source changes or relaxed visual thresholds.
