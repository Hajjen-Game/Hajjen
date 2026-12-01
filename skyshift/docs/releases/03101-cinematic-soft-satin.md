# 0.30.10.1 — Cinematic Soft Satin
Owner liked 0.30.10 and requested a stronger comfort profile. Reuse its shader and workflow; preserve exact Satin parameters, Classic default and previous emissive URLs. Opt-in `v=0.30.8&visualComfort=soft-satin`, separate from `visualComfort=satin`; both courses share one renderer. No catalog bump.

Tunnel roughness floor .80 vs .69; metalness .50 vs .68; direct specular .45 vs .65; tunnel-only PMREM .48 vs .68. Road roughness .61 vs .51, metalness .76 vs .86, direct specular .55 vs .72, indirect specular .62 vs .76. Bloom strength .72 vs .83, radius 1.12 vs 1.08, threshold 1.08 vs 1.05. Clearcoat roughness floor .78 vs .65. Relative factors reference Classic, not cumulative. Same saturation as Satin; soft-only highlight shoulder compresses bright tunnel specular peaks. Road, clearcoat and shoulder settings are initial engineering choices within approved scope. No added passes, lights, geometry or samples; no changes to motion blur, camera, physics, GRIP, hull or shield. No claim about motion sickness or physical-device performance.

Extend the existing WebGL workflow: Classic/Satin/Soft Satin captures at identical station in Vault High/4GB and Rift 4GB, actual shader compilation, identity badge, tunnel-only PMREM ratios, violet palette capture and pixel delta against both references. Keep prior Satin gates. Unit tests cover selection, shader and rollback. Await exact-head CI and Pages publication, then owner visual acceptance; no default promotion.


## Owner decision — 2026-12-01
Accepted as the standard visual baseline. New ordinary production entry resolves to the 0.30.8 gameplay release with `visualComfort=soft-satin`; explicitly versioned Classic remains unchanged. No shader/geometry/gameplay changes in this promotion. CI and Pages publication are separate gates.
