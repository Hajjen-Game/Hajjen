# 0.30.2 — Classic Flight & Lateral Thrust GRIP

Restore original uncorrected hull pose on both courses. Neither visual lift nor adaptive roll/Euler correction runs in 0.30.2. Older explicit releases remain available for comparison.

Preserve existing pilot-owned physical yaw gain, attack/release, speed penalty, ordinary steering, world-position integration, track and jump rules. Track the damped GRIP yaw contribution separately at 120 Hz and interpolate it for cosmetic motion; ordinary yaw feeds classic body springs while actual yaw drives heading and camera/engine response. Remove GRIP-specific signature bank, pitch and compression, direct extra hull roll and Power Carve hull contribution only in 0.30.2. Retain normal steering roll, road bank, air tricks, thruster FX and GRIP camera signals. Existing yaw authority models lateral-thruster torque; no new force magnitude, sideways teleport, or side-slip physics.

Acceptance: exact historic body checks with narrow approved deltas; deterministic left/right yaw, equal attitude, engine energy and release tests; real production WebGL same-pose captures (Vault High/4GB and Rift banked apex). Controlled captures are not a physical-device playtest. Extreme deck intersection remains possible because the rejected clearance guards are off. No changes to track records, layout, materials, blur or haptics. Rollback: versioned 0.30.1 or prior classic comparison, Git parent 1117e69ddd515d333e12a4819b73b9f0005211c2.

## CI compatibility correction
Initial CI exposed two exact historical shape regressions (rig config/signature input and interpolated pose). Keep the opt-in rig fields absent in legacy mode and interpolate the optional yaw signal only when present, clearing reused outputs on return to legacy. Preserve all original parity assertions; add activation/release/reuse test. No gameplay or visual tuning change in this correction.

## Owner acceptance
Owner confirmed the classic flight and new GRIP felt good after the green PR #275 merge (`331a6a6e5c0dedf8189a5a6b9d90a14a83de9dd2`). Reported frequent Rift nose-up on elevation changes; addressed separately by 0.30.3 without altering this flight/GRIP baseline.
