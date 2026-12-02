// Validate the built artifact rather than a source-only green check.
import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {readArchivedWorldAsset} from './archived-world-assets.mjs';
import {retiredShipProductionModules,isRetiredShipAsset} from './retired-ship-sources.mjs';
import {entryArchive,readArchivedEntrySource} from './archived-entry-sources.mjs';
import {retiredSceneryModules,retiredTunnelModules,comparisonOnlyWorldAssets} from './production-specialization.mjs';
import {readOwnerRelocations} from './ef08-owner-paths.mjs';
import {PRODUCTION_TRACK,PRODUCTION_RIFT,PRODUCTION_RELEASE_NAME} from '../tracks/shared/production-catalog.mjs';
const here=dirname(fileURLToPath(import.meta.url)),dist=join(here,'dist');
const report=JSON.parse(await readFile(join(dist,'build-report.json'),'utf8'));
const html=await readFile(join(dist,'index.html'),'utf8');
assert.equal(report.cssOrder.length,8);
assert.equal(report.sourceVersion,'0.26.5');
assert.ok(html.includes('<title>SKYSHIFT · '+PRODUCTION_RELEASE_NAME+' · '+PRODUCTION_TRACK.version+'</title>'),'current production release title');
assert.ok(html.includes(PRODUCTION_TRACK.name+'</span> · '+PRODUCTION_TRACK.version),'current production menu version');
assert.equal(report.three,'0.180.0');
assert.deepEqual(report.productionCatalog,[PRODUCTION_TRACK,PRODUCTION_RIFT]);
const picker=html.match(/<select id="track-picker"[^>]*>([\s\S]*?)<\/select>/)?.[1];
assert.ok(picker,'production circuit picker');
assert.deepEqual([...picker.matchAll(/<option value="([^"]+)"/g)].map(x=>x[1]),['vault','rift']);
assert.match(html,/<span id="menu-track-name">NEON VAULT CIRCUIT<\/span>/);
assert.ok(report.graph.modules.some(p=>p.endsWith('/tracks/shared/production-catalog.mjs')),'actual bundled catalog boundary');
assert.equal(report.ef05Owners.entries.length,101);
assert.equal(report.ef05Owners.counts.productionRetired,4);
const obsoleteCohort=JSON.parse(await readFile(join(here,'../docs/architecture/ef08-obsolete-cohort.json'),'utf8'));
const obsoletePaths=new Set([...obsoleteCohort.roots,...(obsoleteCohort.sourceFiles||[])].map(e=>e.path));
const {manifest:relocations,currentPath}=readOwnerRelocations(resolve(here,'../..'));
const originalOwners=JSON.parse(await readFile(join(here,'../docs/architecture/ef02-final-owner-ledger.json'),'utf8')).entries.filter(e=>e.ownerStage==='EF05').map(e=>e.currentPath);
assert.deepEqual(report.ef05Owners.entries.map(e=>e.previousPath),originalOwners);
assert.equal(report.ef05Owners.counts.relocated,originalOwners.filter(p=>currentPath(p)!==p).length);
for(const f of relocations.moves){
 const oldName=f.oldPath.slice('skyshift/'.length),name=f.newPath.slice('skyshift/'.length);
 await assert.rejects(stat(join(here,'..',oldName)),{code:'ENOENT'});
 if(obsoletePaths.has(f.newPath)){
  const closed=(obsoleteCohort.sourceFiles||[]).find(e=>e.path===f.newPath);
  assert.equal(closed?.relocatedFrom,f.oldPath);
  assert.equal(closed.sha,f.destinationSha);
  assert.equal(f.productionBefore,false);
  await assert.rejects(stat(join(here,'..',name)),{code:'ENOENT'});
 }else assert.ok((await stat(join(here,'..',name))).isFile(),name+' missing relocated module');
 assert.ok(!report.graph.modules.some(p=>p.split('?')[0]==='source/'+oldName),oldName+' stale built path');
 assert.ok(!report.cssOrder.includes('./'+oldName),oldName+' stale built CSS path');
 const included=name.endsWith('.css')?report.cssOrder.includes('./'+name):report.graph.modules.some(p=>p.split('?')[0]==='source/'+name);
 const expectedProduction=retiredShipProductionModules.includes(name)?false:f.productionBefore;
 assert.equal(included,expectedProduction,name+' production membership changed without approved retirement');
}
assert.equal(report.ef05Owners.counts.repositoryDeleted,report.ef05Owners.entries.filter(e=>obsoletePaths.has(e.path)).length);
for(const f of [...obsoleteCohort.roots,...(obsoleteCohort.sourceFiles||[])]){
 const name=f.path.slice('skyshift/'.length);
 assert.ok(!report.graph.modules.some(p=>p.split('?')[0]==='source/'+name),name+' obsolete module in production');
 assert.ok(!report.files.some(x=>x.path===name),name+' obsolete module in artifact');
 await assert.rejects(stat(join(here,'..',name)),{code:'ENOENT'});
}
assert.deepEqual(report.retiredProductionModules,[...retiredSceneryModules,...retiredTunnelModules]);
for(const p of retiredShipProductionModules)assert.ok(!report.graph.modules.some(m=>m.split('?')[0]==='source/'+p),p+' retired hull dependency');
assert.deepEqual([...html.matchAll(/data-fleet-card="([^"]+)"/g)].map(m=>m[1]),['manta'],'single supported Manta hull');
for(const path of report.retiredProductionModules)assert.ok(!report.graph.modules.includes('source/'+path),path);
assert.deepEqual(report.comparisonAssets.map(f=>f.path),comparisonOnlyWorldAssets);
for(const e of report.ef05Owners.entries){
 assert.equal(e.production,report.graph.modules.some(p=>p.split('?')[0]==='source/'+e.path.slice('skyshift/'.length)));
 assert.equal(e.path,currentPath(e.previousPath));
 assert.equal(e.relocated,e.previousPath!==e.path);
 assert.equal(e.repositoryDeleted,obsoletePaths.has(e.previousPath)||obsoletePaths.has(e.path));
 if(e.retiredFromBundle)assert.equal(e.production,false,e.path);
}
assert.doesNotMatch(html,/cdn\.jsdelivr\.net\/npm\/three|type="importmap"|boot-v0210\.js\?/);
const scripts=[...html.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map(x=>x[1]);
const css=[...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(x=>x[1]);
assert.equal(scripts.length,1,'single bundled bootstrap');
assert.equal(css.length,1,'consolidated CSS');
for(const p of [...scripts,...css]){assert.match(p,/^\.\/bundles\/[^/]+-[A-Za-z0-9_-]{8,}\.(?:js|css)$/);assert.ok((await stat(resolve(dist,p))).size>0);}
assert.ok(report.graph.chunks.some(x=>x.dynamicImports.length>0),'lazy module chunk');
const studioHtml=await readFile(join(dist,'studio','index.html'),'utf8');
assert.match(studioHtml,/SKYSHIFT TUNNEL STUDIO/);
assert.ok(report.studioGraph.modules.some(m=>m.endsWith('/tunnel/true-shared-tunnel-renderer-v0281.mjs')));
assert.ok(!report.studioGraph.modules.some(m=>/\/game-v0210\.mjs|\/core\/race-lifecycle\.mjs|\/core\/race-session\.mjs/.test(m)));
assert.ok(!report.graph.modules.some(m=>m.includes('/studio/')),'game never loads Studio UI');
for(const name of ['tunnel/art/twin-hex.mjs','tunnel/art/wide-vault.mjs','tunnel/wide-racing-profile.mjs']){
 assert.ok(report.graph.modules.some(m=>m.endsWith('/'+name)),name+' shared with race');
 assert.ok(report.studioGraph.modules.some(m=>m.endsWith('/'+name)),name+' shared with Studio');
}
for(const m of studioHtml.matchAll(/(?:src|href)="(\.\/bundles\/[^"]+)"/g))assert.ok((await stat(resolve(dist,'studio',m[1]))).size>0);
assert.ok(report.graph.modules.every(x=>!/(?:^|\/)(?:tests|docs|previews)\//.test(x)));
for(const f of report.files){
 const b=await readFile(join(dist,f.path));assert.equal(b.length,f.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256);
}
// Validate the full retained source asset tree byte-for-byte. The owner has
// permanently retired the old hull assets; none may re-enter the build.
const source=resolve(here,'..');
const assets=[];
async function walkAssets(dir,rel='assets'){
 for(const e of await readdir(dir,{withFileTypes:true})){
  const path=join(dir,e.name),name=rel+'/'+e.name;
  if(e.isDirectory())await walkAssets(path,name);
  else if(e.isFile()){
   assert.ok(!isRetiredShipAsset(name),name+' retired ship asset in source tree');
   const a=await readFile(path),comparison=comparisonOnlyWorldAssets.includes(name);
   assert.ok(a.length>0,name+' empty source asset');
   if(comparison){
    const recorded=report.comparisonAssets.find(f=>f.path===name);
    assert.equal(recorded.bytes,a.length);assert.equal(recorded.sha256,createHash('sha256').update(a).digest('hex'));
    await assert.rejects(stat(join(dist,name)),{code:'ENOENT'});
   }else{
    const b=await readFile(join(dist,name));assert.deepEqual(b,a,name+' asset bytes changed');assets.push(name);
   }
   if(name.endsWith('.gltf')){
    const g=JSON.parse(a.toString('utf8'));
    for(const item of [...(g.buffers||[]),...(g.images||[])]){
     const uri=item.uri;if(!uri||uri.startsWith('data:'))continue;
     assert.ok(!/^[a-z]+:|^\/\//i.test(uri),name+' unverified remote asset '+uri);
     const root=comparison?source:dist;
     const resource=resolve(dirname(join(root,name)),decodeURIComponent(uri));
     assert.ok(resource.startsWith(root+'/'),name+' escaped asset path');
     assert.ok((await stat(resource)).size>0,name+' missing '+uri);
    }
   }
  }
 }
}
const sourceAssetRoot=join(source,'assets');
const sourceAssetEntries=await readdir(sourceAssetRoot).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
if(sourceAssetEntries!==null)await walkAssets(sourceAssetRoot);
for(const path of comparisonOnlyWorldAssets){
 const a=readArchivedWorldAsset('skyshift/'+path);
 const recorded=report.comparisonAssets.find(f=>f.path===path);
 assert.equal(recorded.bytes,a.length);
 assert.equal(recorded.sha256,createHash('sha256').update(a).digest('hex'));
 await assert.rejects(stat(join(source,path)),{code:'ENOENT'});
 await assert.rejects(stat(join(dist,path)),{code:'ENOENT'});
}
const outputAssets=report.files.map(f=>f.path).filter(p=>p.startsWith('assets/')).sort();
assert.deepEqual(outputAssets,assets.sort(),'complete classified production asset inventory');
assert.ok(!outputAssets.some(isRetiredShipAsset),'retired hull asset in production artifact');
console.log('SKYSHIFT_EF03_ASSETS '+JSON.stringify({copied:assets.length,retiredShipAssets:0}));
const top=await readdir(dist);for(const p of ['tests','docs','legacy','previews','material-grade-v0203.html','game-v0210.mjs','node_modules'])assert.ok(!top.includes(p),p+' must not ship in production artifact');
// EF08: distinguish real production-module membership from the source/QA graph.
for(const f of entryArchive.files){
 const name=f.path.slice('skyshift/'.length);
 await assert.rejects(stat(join(source,name)),{code:'ENOENT'});
 assert.ok(!report.graph.modules.some(p=>p.split('?')[0]==='source/'+name),name+' retired entry in production graph');
 assert.ok(!report.files.some(x=>x.path===name),name+' retired entry in artifact');
 assert.equal(readArchivedEntrySource(f.path).length,f.bytes);
}
const sourceRoots=(await readdir(source,{withFileTypes:true})).filter(e=>e.isFile()).map(e=>e.name).sort();
const productionRoots=sourceRoots.filter(name=>report.graph.modules.some(p=>p.split('?')[0]==='source/'+name)||report.cssOrder.includes('./'+name));
const rootMembership={productionRoots,otherSourceRoots:sourceRoots.filter(name=>!productionRoots.includes(name)),productionModules:report.graph.modules.length,artifactBytes:report.files.reduce((n,f)=>n+f.bytes,0),warning:'Not bundled is not proof of safe deletion; boot HTML, asset URLs, QA and comparison consumers are separate.'};
console.log('SKYSHIFT_EF08_PRODUCTION_ROOTS '+JSON.stringify(rootMembership));
console.log('SKYSHIFT_EF03_ARTIFACT verified hashed entry and CSS, lazy chunks, integrity and asset paths');
