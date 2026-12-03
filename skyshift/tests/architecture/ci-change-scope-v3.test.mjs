import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classifyChanges,selectCohort,COHORTS} from './ci-change-scope-v3.mjs';
const ledger=JSON.parse(readFileSync(new URL('../../docs/architecture/ci3-coverage-ledger.json',import.meta.url),'utf8'));
const workflow=n=>readFileSync(new URL('../../../.github/workflows/'+n,import.meta.url),'utf8');
const enabled=r=>COHORTS.filter(g=>r[g]);
const blocks=s=>new Map([...s.slice(s.indexOf('\njobs:')).matchAll(/^  ([\w-]+):\n([\s\S]*?)(?=^  [\w-]+:\n|(?![\s\S]))/gm)].map(x=>[x[1],x[2]]));
test('ordinary current gameplay/HUD release still runs current gates but no historical graphics cohort',()=>{
 for(const p of ['skyshift/flight/flight-physics.mjs','skyshift/core/race-diagnostics.mjs','skyshift/ui/race-hud.mjs','skyshift/game-v0210.mjs','skyshift/boot-v0210.js','skyshift/tracks/shared/production-catalog.mjs','skyshift/rendering/road/skyshield-surface.mjs','skyshift/rendering/true-velocity-motion-blur.mjs','skyshift/docs/architecture/CI-OPTIMIZATION-3.md']){
  const r=classifyChanges([p]);assert.equal(r.current,true);assert.deepEqual(enabled(r),[],p);
 }
});
test('historical script changes select their actual recorded cohort; shared and unknown source fails safe',()=>{
 for(const row of ledger.prHistoricalJobs)for(const p of row.runners){
  const r=classifyChanges([p]);assert.ok(r[row.cohort],p);
 }
 for(const p of ['skyshift/tunnel/true-shared-tunnel-renderer-v0281.mjs','skyshift/rendering/unknown.mjs','skyshift/assets/ship.glb','.github/workflows/unknown.yml','unknown.bin'])
  assert.deepEqual(enabled(classifyChanges([p])),COHORTS,p);
 for(const x of [[],null,['']])assert.deepEqual(enabled(classifyChanges(x)),COHORTS);
 for(const c of COHORTS)assert.deepEqual(enabled(selectCohort(c)),[c]);
 assert.deepEqual(enabled(selectCohort('all')),COHORTS);
 assert.throws(()=>selectCohort('typo'));
});
test('all 33 original historical runner commands remain in independently selectable jobs',()=>{
 const historic=blocks(workflow('skyshift-historical-visual.yml'));
 const fast=blocks(workflow('skyshift-ci-fast.yml'));
 assert.equal(ledger.prHistoricalJobs.length,33);assert.equal(historic.size,34);assert.equal(fast.size,2);
 for(const row of ledger.prHistoricalJobs){
  const body=historic.get(row.job);
  assert.ok(body,row.job);assert.ok(body.includes('outputs.'+row.cohort+" == 'true'"),row.job);
  for(const p of row.runners)assert.ok(body.includes('node ')&&body.includes(p),row.job+' '+p);
  assert.ok(!fast.has(row.job));
 }
});
test('main keeps original track job while complete historical audit is manual; no implicit job loss',()=>{
 const hist=workflow('skyshift-tests.yml'),main=workflow('skyshift-main-track.yml');
 assert.equal(blocks(hist).size,79);assert.equal(blocks(main).size,1);
 assert.equal(blocks(hist).get('track-tests').trim(),blocks(main).get('track-tests').trim());
 assert.match(hist,/on:\n  workflow_dispatch:/);
 assert.match(main,/branches: \[main\]/);
});
test('current real browser shards preserve all previous profile workloads independently',()=>{
 const ef=workflow('skyshift-ef03-build.yml');
 assert.match(ef,/suite: \[core-lifecycle, ef05-baseline, ef07-8gb, ef07-4gb, vault-desktop, vault-mobile, rift\]/);
 assert.match(ef,/SKYSHIFT_CURRENT_BROWSER_PROFILE:/);
 assert.match(ef,/SKYSHIFT_EF07_MEMORY:/);
 assert.match(ef,/npm run build && npm run verify/);
 assert.match(ef,/name: skyshift-ef03-verified-build/);
});

test('CI 3.1 Studio-only changes keep current checks without historical cohorts',()=>{
 const paths=['skyshift/studio/twin-hex.mjs','skyshift/studio/emissive-inlay.mjs','skyshift/studio/preview-quality.mjs','skyshift/studio/index.html','skyshift/tests/browser/browser-tunnel-studio.mjs','skyshift/tests/unit/tunnel-studio.test.mjs','skyshift/docs/releases/tunnel-studio-1-3-5.md','skyshift/README.md'];
 for(const p of paths){const r=classifyChanges([p]);assert.equal(r.current,true);assert.deepEqual(enabled(r),[],p);}
 assert.equal(classifyChanges(paths).tier,'current-only');
 assert.deepEqual(enabled(classifyChanges([...paths,'skyshift/tunnel/true-shared-tunnel-renderer-v0281.mjs'])),COHORTS);
 assert.deepEqual(enabled(classifyChanges([...paths,'skyshift/rendering/cinematic-satin-comfort-v0310.mjs'])),COHORTS);
 assert.deepEqual(enabled(classifyChanges([...paths,'skyshift/tests/browser/unknown.mjs'])),COHORTS);
 for(const row of ledger.prHistoricalJobs)for(const p of row.runners)assert.ok(classifyChanges([...paths,p])[row.cohort],p);
});
test('Studio browser runner exclusion is exact; its own real browser gate remains mandatory on Studio changes',()=>{
 const historic=workflow('skyshift-historical-visual.yml'),studio=workflow('skyshift-satin-comfort-v0310.yml');
 const include=historic.indexOf("      - 'skyshift/tests/browser/**'");
 const exclude=historic.indexOf("      - '!skyshift/tests/browser/browser-tunnel-studio.mjs'");
 assert.ok(include>=0&&exclude>include);
 assert.ok(!ledger.prHistoricalJobs.some(row=>row.runners.includes('skyshift/tests/browser/browser-tunnel-studio.mjs')));
 for(const p of ['skyshift/studio/**','skyshift/tests/browser/browser-tunnel-studio.mjs','skyshift/tests/unit/tunnel-studio.test.mjs'])assert.ok(studio.includes("- '"+p+"'"),p);
 assert.ok(studio.includes('node skyshift/tests/browser/browser-tunnel-studio.mjs'));
 assert.ok(studio.includes('skyshift/tests/unit/tunnel-studio.test.mjs'));
 for(const n of ['skyshift-ci-fast.yml','skyshift-ef03-build.yml','skyshift-architecture-guard.yml'])assert.ok(workflow(n).includes("- 'skyshift/**'"),n);
 assert.match(historic,/workflow_dispatch:/);
 assert.match(historic,/options: \[all, metal, tunnel, edges, startup, grip\]/);
});

import {SATIN_GROUPS,SATIN_MODES,satinCases,combineSatinReports} from '../browser/satin-comfort-cases.mjs';
test('CI 4.0 preserves each original Satin comparison family and rejects incomplete evidence',()=>{
 const groups=['vault-8gb','vault-4gb','rift-4gb'];
 const modes=['classic','satin','soft-satin','zone','satin-light','default'];
 assert.deepEqual(SATIN_GROUPS,groups);assert.deepEqual(SATIN_MODES,modes);
 const cases=[...groups].flatMap(g=>modes.map(m=>[g.split('-')[0],parseInt(g.split('-')[1]),m]));
 assert.deepEqual(satinCases(),cases);
 assert.deepEqual(groups.flatMap(g=>satinCases(g)),cases);
 assert.throws(()=>satinCases('unknown'));
 const reports=groups.map(g=>satinCases(g).map(([track,memory,mode])=>({track,memory,mode,proof:{},pose:{}})));
 assert.deepEqual(combineSatinReports(reports),reports.flat());
 assert.throws(()=>combineSatinReports(reports.slice(1)));
 assert.throws(()=>combineSatinReports([...reports,reports[0]]));
 const satin=workflow('skyshift-satin-comfort-v0310.yml');
 assert.match(satin,/suite: \[studio, wide-racing, vault-8gb, vault-4gb, rift-4gb\]/);
 assert.match(satin,/needs: \[prepare, webgl\]/);
 assert.match(satin,/test "\$PREPARE" = success && test "\$WEBGL" = success/);
 assert.match(satin,/fail-fast: false/);
 for(const runner of ['browser-tunnel-studio.mjs','browser-wide-racing.mjs','browser-satin-comfort-v0310.mjs'])assert.ok(satin.includes('node skyshift/tests/browser/'+runner));
 for(const name of ['skyshift-tunnel-studio-proof','skyshift-wide-racing-proof','skyshift-soft-satin-standard-comparison'])assert.ok(satin.includes('name: '+name));
});
test('CI 4.0 exact modern Wide and Satin files retain current gates without unrelated historical cohorts',()=>{
 const paths=["skyshift/tunnel/art/design.mjs","skyshift/tunnel/art/emissive-inlay.mjs","skyshift/tunnel/art/lighting.mjs","skyshift/tunnel/art/live-material.mjs","skyshift/tunnel/art/obsidian-vault.mjs","skyshift/tunnel/art/twin-hex.mjs","skyshift/tunnel/art/wide-vault.mjs","skyshift/tunnel/wide-racing-profile.mjs","skyshift/tunnel/wide-racing-runtime.mjs","skyshift/tests/browser/browser-wide-racing.mjs","skyshift/tests/browser/browser-satin-comfort-v0310.mjs","skyshift/tests/browser/satin-comfort-cases.mjs"];
 const historic=workflow('skyshift-historical-visual.yml'),satin=workflow('skyshift-satin-comfort-v0310.yml');
 for(const p of paths){
  assert.deepEqual(enabled(classifyChanges([p])),[],p);
  assert.ok(historic.includes("- '!"+p+"'"),p);
  assert.ok(satin.includes("- '"+p+"'")||satin.includes("- 'skyshift/tunnel/art/**'")&&p.startsWith('skyshift/tunnel/art/')||satin.includes("- 'skyshift/tunnel/wide-racing-*.mjs'")&&p.startsWith('skyshift/tunnel/wide-racing-'),p);
 }
 assert.equal(classifyChanges([...paths,'skyshift/game-v0210.mjs','skyshift/ui/instant-menu.mjs','skyshift/tests/unit/wide-racing.test.mjs']).tier,'current-only');
 for(const p of ['skyshift/tunnel/art/unknown.mjs','skyshift/tunnel/true-shared-tunnel-renderer-v0281.mjs','skyshift/rendering/cinematic-satin-comfort-v0310.mjs'])assert.deepEqual(enabled(classifyChanges([...paths,p])),COHORTS,p);
 for(const row of ledger.prHistoricalJobs)for(const p of row.runners)assert.ok(classifyChanges([...paths,p])[row.cohort],p);
});
