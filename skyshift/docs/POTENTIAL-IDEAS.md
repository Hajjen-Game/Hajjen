# SKYSHIFT — Potential ideas

Parked ideas for discussion and experiments. Nothing here is approved implementation scope. Keep the current stable gameplay unless the owner explicitly requests a test.

## Dynamic Motor Damage 1.0 — parked 2026-11-29

Repeated impacts on one side could temporarily weaken that side's motor, causing drift toward the damaged side; the player compensates by steering the opposite way. Potential cues: dimmer/irregular exhaust, sparks and motor sound. Risk: collision → impaired control → more collisions, especially on mobile. If approved later, start with subtle capped temporary drift, recovery during clean driving and an opt-in comparison; do not make steering permanently impaired. No gameplay changes implemented. Owner is undecided and wants to wait.

## Ship Progression & Performance Balancing 1.0 — parked 2026-11-30

Owner wants to retain the idea of upgrading a ship's driving characteristics over time and unlocking ships with different/better driving properties. Potential attributes: acceleration, top speed, handling/turn authority, GRIP authority and efficiency, shield, impact resistance, boost power/duration. Consider distinct balanced, speed, precision and heavy profiles with trade-offs rather than a single universally best ship; a technical Rift setup may differ from a Vault speed setup. Reward player skill as well as progression; a fully upgraded ship should not remove the need for skilled driving.

Use the shared flight engine with data-driven ship profiles, not separate physics engines. The 0.30.7 collision diagnostics provide an initial measurement foundation: speed before impact, minimum speed, contact duration, release speed, rail penalty and recovery. Later candidate telemetry: acceleration by speed band, turn response by speed, GRIP efficiency, sector/lap times, ship/profile and upgrade configuration. Compare repeatable conditions across tracks and validate balance and performance before enabling upgrades. Recovery from rail friction is not necessarily the same as acceleration to the pre-impact speed; distinguish these metrics in future balancing.

Parked only; no progression, unlocks, economy, ship-stat or physics implementation approved. Existing gameplay remains unchanged until owner explicitly requests a pass.

## Dual Race Achievements — parked 2026-11-30

Owner prefers option 3: separate personal time records from pilot medals. Keep best race time/ghost per course as an independent achievement; award Gold/Silver/Bronze pilot medals for remaining shield percentage at the finish of a completed race, with a separate full-clear result below bronze. The two achievements need not be earned in the same race. Candidate UI: personal best and time delta alongside pilot rating and shield integrity. Illustrative common thresholds: Gold >=80%, Silver >=50%, Bronze >=20%; not approved or calibrated. Test across Vault and Rift, including the existing rail/contact/GRIP and lap diagnostics; evaluate whether common thresholds naturally express course difficulty and whether shield regeneration, future upgrades or ship profiles affect fairness. Preserve existing flight feel and physics. Owner approved implementation 2026-12-01 in 0.30.12. Initial thresholds 80/50/20 are provisional; separate local per-course pilot record from clean time-trial PB/ghost. No economy or upgrades.
