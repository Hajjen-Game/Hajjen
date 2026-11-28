# 0.30.1 — Classic Flight Restoration & Adaptive Grip Banking

Owner accepted Rift but strongly preferred the classic flight presentation. Restore classic root position/hover as the baseline on both courses. The previous 0.29.8.2 all-geometry lift is not active by default. Previous main 4cd34bd, all three post-merge workflows green (46185261001, 46185261307, 46185261167). No change to circuit layout, physics, steering, speed, GRIP penalty, camera, jumps, records, palette or haptic events.

## Shared adaptive bank and independent FX

After normal classic visual animation, animated flaps and final boost scale, the shared ship presentation owner computes cached solid mesh bounds against the actual local road plane. The inverse roll normal allows evaluating candidate Z roll angles without repeatedly updating the scene. The requested roll is unchanged if safe (except a brief smooth release from a prior correction); only the excess visual bank toward the road is removed when necessary. Solve toward the road-aligned attitude using eight coarse samples then ten bounded bisections. Conservative solid margin 0.045m, release exponent 14/s. No root translation, no yaw or pitch change, no global fixed angle. Immediate minimum safety correction, exponential recovery, no correction in the air or off-road.

The previous long exhaust envelope no longer influences hull pose. The existing camera-facing plume shader receives a local road plane and projects only penetrating vertices to its safe side (0.025m). Its length/color/opacity and draw count remain owned by existing FX. The small legacy ribbon and side jets are corrected separately with their actual vertices, static jet vertices restored on exit. No extra light, draw call, pass or physics step. The shader guard is installed once per material when mounting; no archived engine shader source edits. Additional CPU support work and shader arithmetic are not benchmarked on device yet.

The safety claim is restricted to the sampled local road plane, not global terrain collision; if no bank can meet the solid margin at the original position, choose the best sampled attitude and report unresolvedFrames, rather than lifting or falsifying clearance. In steep changes of grade or off-track/fall poses, residual intersection is possible. Conservative bounds may slightly limit bank more than exact vertices. The player must judge the feel. New audit includes peak correction, corrected/unresolved frames and root translation zero.

## Routes and rollback

0.30.1 for Vault and Rift, both menu choices select the same release; canonical explicit 0.30.0 Rift remains accessible. groundClearance=classic gives exact previous unconstrained pose and no exhaust guard. groundClearance=lift on 0.30.1 restores the rejected lift method for comparison only. Haptic 1.1 and records unaffected. Historical unversioned fallback unchanged.

## Proof

Maintain existing real production browser proof on Vault (High and 4GB), and Rift. New controlled heavy-bank captures at both signs, Rift at the real banked apex, require unchanged position, yaw/pitch, corrected clearance and actual rendered difference, no airborne constraint, no shader errors. Pure math and owner regression tests cover both directions and bank signs, safe unaltered pose, release, impossible solution, and single shader installation. Both previous and current Rift jump stages plus Vault flight are exercised. These captures are controlled poses, not human gameplay; actual S26 visuals and thermal behavior remain acceptance criteria. No merge before exact-head CI and user acceptance.
