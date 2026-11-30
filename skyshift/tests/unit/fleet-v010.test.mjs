import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {FLEET,FLEET_STORAGE_KEY,initialFleet,normalizeFleet,isFleetUnlocked,
 readFleet,saveFleet,equipFleet,recordFleetClear,fleetStatus}
 from "../../ships/fleet-v010.mjs";
function storage(){
 const map=new Map();
 return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
}
test("Manta is the only supported hull; race clears are still recorded",()=>{
 assert.deepEqual(FLEET.map(x=>x.id),["manta"]);
 const initial=initialFleet();
 assert.equal(isFleetUnlocked(initial,"manta"),true);
 assert.equal(isFleetUnlocked(initial,"unknown"),false);
 assert.equal(equipFleet(initial,"unknown").selected,"manta");
 assert.deepEqual(recordFleetClear(initial,false),{state:initial,newlyUnlocked:[]});
 let state=initial;
 for(let i=0;i<5;i++){
  const result=recordFleetClear(state,true);
  assert.deepEqual(result.newlyUnlocked,[]);
  state=result.state;
 }
 assert.equal(state.clears,5);
 assert.equal(state.selected,"manta");
 assert.deepEqual(fleetStatus(state).unlocked,["manta"]);
 assert.equal(fleetStatus(state).available,1);
});
test("retired selection migrates once without losing completed races; invalid storage remains safe",()=>{
 const store=storage();
 assert.deepEqual(readFleet(store),initialFleet());
 const old={version:1,clears:12,selected:"stingray"};
 store.setItem(FLEET_STORAGE_KEY,JSON.stringify(old));
 const migrated=readFleet(store);
 assert.deepEqual(migrated,{version:1,clears:12,selected:"manta"});
 assert.deepEqual(JSON.parse(store.getItem(FLEET_STORAGE_KEY)),migrated);
 assert.deepEqual(readFleet(store),migrated);
 assert.equal(isFleetUnlocked(migrated,"stingray"),false);
 assert.deepEqual(equipFleet(migrated,"stingray"),migrated);
 assert.deepEqual(saveFleet(store,migrated),migrated);
 assert.deepEqual(normalizeFleet({clears:-5,selected:"unknown"}),initialFleet());
 store.setItem(FLEET_STORAGE_KEY,"{oops");
 assert.deepEqual(readFleet(store),initialFleet());
 const broken={getItem(){throw Error("blocked")},setItem(){throw Error("blocked")}};
 assert.deepEqual(readFleet(broken),initialFleet());
 assert.equal(saveFleet(broken,migrated).selected,"manta");
});
test("current hangar and raw material comparison expose Manta only, with no retired unlock prompt",()=>{
 for(const page of ["index.html","material-grade-v0203.html"]){
  const html=readFileSync(new URL("../../"+page,import.meta.url),"utf8");
  assert.deepEqual([...html.matchAll(/data-fleet-card="([^"]+)"/g)].map(m=>m[1]),["manta"]);
  assert.doesNotMatch(html,/stingray/i);
  for(const id of ["hangar-screen","hangar-btn","hangar-back","fleet-progress","fleet-preview-title"])
   assert.ok(html.includes('id="'+id+'"'),id);
 }
 const game=readFileSync(new URL("../../game-v0210.mjs",import.meta.url),"utf8");
 const menu=readFileSync(new URL("../../ui/instant-menu.mjs",import.meta.url),"utf8");
 assert.doesNotMatch(game,/buildStingrayEvo|shipArtController|hangarHeroRig/);
 assert.doesNotMatch(menu,/stingray/i);
 assert.match(game,/recordFleetClear\(fleetProgress,won\)/);
 assert.match(game,/const result=stepFlight\(flight,dt,input\)/);
});
