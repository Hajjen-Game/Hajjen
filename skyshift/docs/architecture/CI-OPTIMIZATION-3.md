# SKYSHIFT CI Optimization 3.0 — production-first CI

Owner approved 2026-11-30. Baseline ecada9553827686958f46c09f17933ee20361b36 (0.30.7.1, main Pages and all post-merge workflows successful). No game, renderer, physics, material, asset or release-version edits in this pass.

## Measured baseline

PR #285: 41 checks, 25m38s from PR start through final evidence, 33 historical visual jobs all running on any runtime change, longest Real WebGL / ef07-profile 22m40s (combined actual Vault desktop/mobile/Rift and old EF07 reference profile). Main additionally ran 79 track logic/historical jobs plus 1 Pages guard and 3 deployment jobs. Ordinary pre/post merge overhead was not just the 41 visible PR checks.

## Current PR contract: 12 jobs

- Fast core and change scope (2): all existing unit assertions, including current shared flight, GRIP, 66 jump edge cases, rail escape and build release checks; remove one byte-identical duplicate syntax command only.
- Architecture safety (1): preserve all old guards and new routing tests.
- Reproducible production build (1): exact same two build hashes, publication rehearsal, artifact.
- Seven independent real browser jobs: lifecycle, EF05 baseline, EF07 8GB, EF07 4GB, current Vault desktop, current Vault mobile emulation, current Rift. All previously executed profile workloads retained, including the long EF07 repeat and all current motion blur, road HUD, speed, countdown, jump, GRIP, color-wave, ship, GPU comparison and haptic checks. No relaxed pixel threshold or reduced sample count. Current built pages now also verify mounted shared tunnel, straight-only light/road masks, source/ceiling/wave/cove geometry, curve fade and PMREM in existing sessions.
- Evidence aggregation (1) keeps original combined artifact and uniquely named per-profile JSON. Standalone scripts retain default full behavior.

The performance profiles remain mandatory in this first 3.0 implementation, deliberately: parallelization is a safe initial way to reduce critical path without reducing unique coverage. Measure real wall time and then decide whether historical EF07 diagnostics need to run on unrelated changes. Target 5–10 minutes is not a measured result or a guarantee.

## Historical and change-specific checks

The 33 previous PR WebGL job bodies are moved to `skyshift-historical-visual.yml`; commands, setup, evidence and thresholds preserved, only dependency/trigger selection changes. Manual dispatch supports all / metal / tunnel / edges / startup / grip. Changes to historical browser runners, their exact mapped unit-test paths or named visual/legacy trees auto-trigger the historical workflow; direct mapped runner changes select their cohorts, shared renderer/unknown changes conservatively select all. Current HUD surface and true-velocity blur have current real browser coverage, so direct edits to their modules do not trigger older comparisons. Normal gameplay/UI/catalog changes do not trigger historical workflow. Changes to shared visual contracts hidden in the monolithic game entry or other paths outside those triggers must explicitly request the relevant historical comparison before merge if the new current checks cannot establish the contract. Do not equate history being on demand with all historical assertions being obsolete. The coverage ledger records every old PR job and its runner paths; individual legacy scripts and tests are retained, no unique old test is deleted or marked equivalent without evidence.

The former 79-job main full audit is kept intact as manual `skyshift-tests.yml`; ordinary main uses the exact original track-tests body in `skyshift-main-track.yml` plus unchanged Pages guard and deployment. This eliminates routine re-execution of 78 historical jobs after a successful PR. Full old audit remains available for rollback/history validation, or when changing its unique historical inputs.

## Acceptance and rollout

Verify actual PR job graph, current built Vault desktop/mobile and Rift, existing EF lifecycle/baseline/profile assertions, classifier tests, exact retained historical runner commands, and exact main track job. Existing source/rollback comparisons remain runnable; the historical full audit is not claimed to have run on this CI-only PR. Verify post-merge Pages and track checks before further release. Record measured actual CI duration, runner cost and any manual comparison needed. If a changed source has ambiguous coverage, run the archived cohort/all rather than bypassing safety. No branch protection assumptions; exact check conclusions must be inspected. Rollback by reverting the CI-only merge. No game release bump.

## CI Optimization 3.1 — Studio Fast Track (2026-12-02)

Owner requested avoiding the irrelevant ~20-minute historic Vault screenshot comparison during iterative Tunnel Studio art work. Observed 1.3.4 historic 0.28.9.1 job 19m45s, of which the before/after browser runner took 19m32s. This is a real regression test, not only screenshot export. Cause: the broad browser-test path trigger included browser-tunnel-studio.mjs, and the classifier treated Studio paths as unknown shared changes, selecting all historical cohorts. The CI-only change excludes that exact browser file from the historic PR path trigger and recognizes skyshift/studio/ plus that exact runner as current-only. The independent Satin/Studio workflow still runs its real browser and unit tests; fast, architecture, built production parity and post-merge gates remain unchanged. No historical job body, runner, threshold, manual dispatch option or runtime file removed. Mixed diffs with historical runner changes select their mapped cohorts; shared/unknown changes and unavailable diffs retain the conservative all-cohort fallback under existing trigger policy. This is not a reduction of the current production browser matrix. Tests cover Studio-only, mixed, unknown, manual and exact trigger routing. Separate PR from Studio 1.3.5; its already-running checks are not cancelled or retroactively changed. Actual wall-clock improvement remains to be measured on a subsequent Studio PR.

## CI Optimization 4.0

Superseding narrow routing and Satin parallelization pass: see [CI Optimization 4.0](CI-OPTIMIZATION-4.md). The historical job ledger and original full manual audit remain intact.
