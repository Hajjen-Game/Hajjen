import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const ledger=JSON.parse(readFileSync(new URL('../../docs/architecture/ci3-coverage-ledger.json',import.meta.url),'utf8'));
export const COHORTS=Object.freeze(ledger.cohorts);
const historicalRunnerGroups=new Map();
for(const row of ledger.prHistoricalJobs)for(const path of row.runners){
 const groups=historicalRunnerGroups.get(path)||new Set();groups.add(row.cohort);historicalRunnerGroups.set(path,groups);
}
// Studio is a consumer of shared runtime modules, not a historical runner.
// A mixed diff still selects its mapped historical cohorts or fails safe.
const studioOnly=p=>p.startsWith('skyshift/studio/')||p==='skyshift/tests/browser/browser-tunnel-studio.mjs';
// CI 4.0: explicit modern opt-in consumers only. Unknown shared source
// still fails safe; historical runner matching takes precedence.
const modernVisual=new Set([
 "skyshift/tunnel/art/design.mjs",
 "skyshift/tunnel/art/emissive-inlay.mjs",
 "skyshift/tunnel/art/lighting.mjs",
 "skyshift/tunnel/art/live-material.mjs",
 "skyshift/tunnel/art/obsidian-vault.mjs",
 "skyshift/tunnel/art/twin-hex.mjs",
 "skyshift/tunnel/art/wide-vault.mjs",
 "skyshift/tunnel/wide-racing-profile.mjs",
 "skyshift/tunnel/wide-racing-runtime.mjs",
 "skyshift/tests/browser/browser-wide-racing.mjs",
 "skyshift/tests/browser/browser-satin-comfort-v0310.mjs",
 "skyshift/tests/browser/satin-comfort-cases.mjs"
]);
const currentOnly=p=>studioOnly(p)||modernVisual.has(p)||/^(?:skyshift\/(?:flight\/|ui\/|core\/|build\/|tracks\/(?:rift|vault|shared|trials)\/|tests\/unit\/|tests\/architecture\/|docs\/|previews\/|styles\/)|skyshift\/(?:game-v0210\.mjs|boot-v0210\.js|index\.html|README\.md)$)/.test(p)||
 p==='skyshift/rendering/road/skyshield-surface.mjs'||p==='skyshift/rendering/true-velocity-motion-blur.mjs';
function result(groups,tier){
 return {tier,current:true,...Object.fromEntries(COHORTS.map(g=>[g,groups.has(g)]))};
}
export function selectCohort(cohort){
 if(cohort==='all')return result(new Set(COHORTS),'manual-all');
 if(!COHORTS.includes(cohort))throw Error('Unknown historical cohort: '+cohort);
 return result(new Set([cohort]),'manual-'+cohort);
}
export function classifyChanges(paths){
 if(!Array.isArray(paths)||!paths.length||paths.some(p=>typeof p!=='string'||!p||p.includes('\0')))
  return result(new Set(COHORTS),'full-historical-unknown-diff');
 const groups=new Set();
 for(const path of paths){
  const old=historicalRunnerGroups.get(path);
  if(old){for(const g of old)groups.add(g);continue;}
  if(currentOnly(path))continue;
  if(/^skyshift\/[^/]+\.md$/.test(path))continue;
  // Shared rendering, unknown files, CI, and non-mapped old source are
  // intentionally not assumed to be safe or restricted to one material.
  return result(new Set(COHORTS),'full-historical-shared-or-unknown');
 }
 return result(groups,groups.size?'targeted-historical':'current-only');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const v=process.argv[2]==='--cohort'?selectCohort(process.argv[3]):classifyChanges(readFileSync(0).toString('utf8').split('\0').filter(Boolean));
 for(const [k,value] of Object.entries(v))process.stdout.write(k+'='+value+'\n');
}
