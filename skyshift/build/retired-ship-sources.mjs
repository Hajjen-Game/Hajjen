// Explicit owner-approved retirement, not a blanket exception to graph checks.
// Historical comparison modules can remain in Git/source QA, never in the
// current player's dependency closure. New ship work must not reintroduce them.
export const retiredShipProductionModules=Object.freeze([
 "ships/stingray-evo-v0104.mjs",
 "ships/stingray-evo-v01342.mjs",
 "ships/stingray-presentation-v01347.mjs",
 "ships/hangar-hero-v0134.mjs",
 "ships/ship-hero-loader-v0132.mjs",
 "ships/ship-hero-loader-v01342.mjs",
 "ships/ship-art-pipeline-v0132.mjs",
 "ships/ship-art-pipeline-v01342.mjs",
 "core/ship-source-cache.mjs",
 "ships/wing-clearance-v01341.mjs"
]);
export const isRetiredShipAsset=path=>/(?:^|\/)stingray-evo-hero-v\d+\.(?:gltf|glb|blend)$/i.test(path);
