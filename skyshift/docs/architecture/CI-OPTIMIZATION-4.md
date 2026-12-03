# SKYSHIFT CI Optimization 4.0

Owner approved 2026-12-03. Main 0f725ac85f07580686647d679fb3e0bd2df0f07f (Wide 0.31.4), all five publication/track checks verified successful. CI-only: no gameplay or art change.

## Measured baseline

PR #323: 47 green checks. Satin compare job 26m40s (run 47065834056, job 144112466737), with ~37s setup, Studio 3m59s, Wide 3m, Satin 18m51s. Satin groups from timestamps: Vault 8GB ~9m13s; Vault 4GB ~4m45s; Rift 4GB ~4m51s. Historical 0.28.9.1 edge comparison 19.1m. Historical automatic cohort was selected by opt-in Wide profile/browser paths, not a legacy source change.

## New job graph

One verified build and original unit gates; five parallel independent runners (Studio, Wide, Vault 8GB, Vault 4GB, Rift 4GB); fail-closed final compare retaining its check name. The Satin runner still defaults to all 18 cases on manual CLI execution. Each shard retains six ordered modes, local Classic/Satin/Soft Satin reference dependencies, all wave captures, PMREM, default result layout and persistence assertions. No case, screenshot threshold, device profile or historical assertion removed. The same build is downloaded by all five jobs. Original three evidence artifact names preserved on success, combined Satin proof requires all 18 unique cases; shard evidence remains on failure. Fail-fast false; superseded PR runs cancel; manual workflow dispatch available. Extra runner setup can increase billed compute; critical path is reduced by overlap, not by weakening current coverage.

Historical scope: exact seven modern tunnel/art files, two Wide adapter/profile files, Wide and Satin browser runners and their case helper are classified as current-only and excluded from historical PR path triggering. All have dedicated modern real browser coverage. Original historical job bodies and manual cohorts and 79-job manual audit unchanged. Mixed historical runner changes select mapped cohorts; unknown tunnel/art files, shared source and unknown diffs fail safe. Retain all other historical inputs and current production browser jobs. No attempt to remove unique historical assertions or claim they are equivalent. Unit tests check explicit routing, all original cases and evidence completeness.

## Acceptance

Target ordinary Wide/Studio PR wall time 8–12 minutes, not a measured result. Runner concurrency, queue, other workflows and high-quality Vault 8GB (~9m13s baseline) can limit savings. Historical shared-source changes may still take longer. Verify actual CI outcomes and measured job durations on this PR and a subsequent real Wide/Studio change, then verify main Pages/track checks. Exact original historical cases are still available manually. Roll back by reverting CI-only merge. No game release bump.
