// The player-facing production catalog is distinct from historical source QA.
// Explicitly shipped jump releases, in feature-introduction order. Never
// accept arbitrary future/unknown versions merely because their number is high.
export const JUMP_RELEASES=Object.freeze(["0.29.0","0.29.1","0.29.2","0.29.3","0.29.3.1","0.29.4","0.29.4.1","0.29.4.2","0.29.5","0.29.5.1","0.29.5.2","0.29.6","0.29.7","0.29.8","0.29.8.1","0.29.8.2","0.30.0","0.30.1","0.30.2","0.30.3","0.30.4","0.30.4.1","0.30.5","0.30.5.1","0.30.6","0.30.6.1","0.30.7","0.30.7.1","0.30.8"]);
export const SHARED_FLIGHT_RELEASE=JUMP_RELEASES.at(-1);
export const CURRENT_GAMEPLAY_PROFILE="0.30.12";
// Presentation-only patch: preserve the 0.30.12 gameplay and record identity.
export const CURRENT_RACE_PRESENTATION="0.30.12.1";
export function raceProgressEnabled0312(search=typeof location==="undefined"?"":location.search){
 const q=new URLSearchParams(search);
 return q.get("v")==="0.30.8"&&["vault","rift"].includes(q.get("track"))&&q.get("vaultJump")!=="0"&&q.get("gameplay")===CURRENT_GAMEPLAY_PROFILE;
}
// Owner-approved production visual baseline, independent of flight release.
export const CURRENT_VISUAL_PROFILE=Object.freeze({version:"0.30.10.1",mode:"soft-satin",name:"Cinematic Soft Satin"});
function setDefaultVisualProfile(url){
 const q=url.searchParams;
 if(!q.has("visualComfort")&&!q.has("emissiveTunnel")&&!q.has("zoneGeometry")&&!q.has("sourceClarity"))q.set("visualComfort",CURRENT_VISUAL_PROFILE.mode);
}
export function jumpReleaseAtLeast(release,first){
 const index=JUMP_RELEASES.indexOf(release),start=JUMP_RELEASES.indexOf(first);
 return start>=0&&index>=start;
}
export const PRODUCTION_TRACK=Object.freeze({
 id:'vault',version:'0.28.9.11',name:'NEON VAULT CIRCUIT',
 option:'NEON VAULT — FULL TUNNEL CIRCUIT'
});
// The renderer family remains vault; the course and records are independent.
export const PRODUCTION_RIFT=Object.freeze({id:'rift',version:SHARED_FLIGHT_RELEASE,name:'NEON RIFT CIRCUIT',option:'NEON RIFT — DYNAMIC 3D CIRCUIT'});
export function isRiftCourse(search=typeof location==="undefined"?"":location.search){
 const q=new URLSearchParams(search||"");
 return (q.get("track")==="vault"&&q.get("course")==="rift"&&jumpReleaseAtLeast(q.get("v"),"0.30.0")||q.get("track")==="rift")&&q.get("vaultJump")!=="0";
}
// Wide Vault only: one authoritative width for render and collision.
export const WIDE_ROAD_0350=Object.freeze({
 version:"0.35.0",baseWidthMeters:23.2,widthMeters:27.84,scale:1.2,
 chevronPitchMeters:20,chevronHalfWidthMeters:.95,chevronSlope:.90,chevronStrokeMeters:.13
});
// 0.35.3 reuses the original road owner and preserves its historical QA profile.
export const WIDE_ROAD_0353=Object.freeze({
 ...WIDE_ROAD_0350,version:"0.35.3",widthMeters:31.32,scale:1.35
});
export function wideVaultPreviewEnabled(search=""){
 const q=new URLSearchParams(search);return q.get("tunnelStyle")==="wide"&&q.get("track")==="vault"&&!isRiftCourse(search)&&q.get("v")===SHARED_FLIGHT_RELEASE&&q.get("vaultJump")==="1"&&q.get("gameplay")===CURRENT_GAMEPLAY_PROFILE&&q.get("visualComfort")==="soft-satin"&&!["emissiveTunnel","zoneGeometry","sourceClarity"].some(k=>q.has(k));
}
export function selectProductionCourse(href,id,release=SHARED_FLIGHT_RELEASE){
 const url=new URL(href);
 const previousRelease=url.searchParams.get("v");
 url.searchParams.delete("tunnelStyle");
 url.searchParams.set("track","vault");url.searchParams.set("vaultJump","1");
 if(id==="rift"){url.searchParams.set("course","rift");url.searchParams.set("v",jumpReleaseAtLeast(release,"0.30.0")?release:SHARED_FLIGHT_RELEASE);}
 else{url.searchParams.delete("course");url.searchParams.set("v",SHARED_FLIGHT_RELEASE);}
 // Preserve old version-pinned Classic, and any explicit visual profile.
 if(previousRelease!==SHARED_FLIGHT_RELEASE&&url.searchParams.get("v")===SHARED_FLIGHT_RELEASE)setDefaultVisualProfile(url);
 return url.href;
}
export function hyperRecordConfig(base,rift=false,progress=false,wide=false){
 const config={...base,storageKey:rift?"skyshift-time-trial-ghost-rift-0300":"skyshift-time-trial-ghost-vault-hyper-0297",
  ...(rift?{trackId:"neon-rift-0300"}:{}),trackRevision:base.trackRevision+"|hyper-0297"};
 if(progress){config.storageKey="skyshift-time-trial-ghost-"+(rift?"rift":"vault")+"-0312";config.trackRevision+="|launch-recovery-0312";}
 if(wide){config.storageKey="skyshift-time-trial-ghost-wide-vault-0353";config.trackId="wide-vault-0353";config.trackRevision+="|wide-vault-0353";}
 return config;
}
export const PRODUCTION_RELEASE_NAME='Authoritative Vault Deck Geometry';
export const VAULT_JUMP_RELEASE='0.29.0';
export const VAULT_POLISH_RELEASE='0.29.1';
export const VAULT_COMPACT_RELEASE='0.29.2';
export function productionRouteUrl(href){
 const url=new URL(href),q=url.searchParams;
 // New ordinary entry uses the current gameplay release and accepted art.
 // Explicit versions (including the shared Classic URL), rollback flags and
 // retired track links preserve their old meaning. No test-only routing.
 if(!q.has("v")&&[null,"vault","rift"].includes(q.get("track"))&&q.get("vaultJump")!=="0"&&
  !["sharedTunnel","trueSharedRenderer","curveDeck"].some(k=>q.get(k)==="classic")){
  q.set("v",SHARED_FLIGHT_RELEASE);q.set("vaultJump","1");
  setDefaultVisualProfile(url);
  if(!q.has("gameplay")&&q.get("visualComfort")==="soft-satin"&&!q.has("zoneGeometry")&&!q.has("sourceClarity")&&!q.has("emissiveTunnel"))q.set("gameplay",CURRENT_GAMEPLAY_PROFILE);
  if(!q.has("track"))q.set("track","vault");
 }
 if(isRiftCourse(url.search)){
  const next=new URL(selectProductionCourse(url.href,"rift",url.searchParams.get("v")));
  for(const key of ['sharedTunnel','trueSharedRenderer','curveDeck'])next.searchParams.delete(key);
  return next.href;
 }
 url.searchParams.delete("course");
 url.searchParams.set('track',PRODUCTION_TRACK.id);
 const requested=url.searchParams.get('vaultJump');
 const version=url.searchParams.get('v');
 const polish=jumpReleaseAtLeast(version,"0.29.1")&&version!=="0.30.0";
 const jump=requested==='1'||(requested!=='0'&&(version===VAULT_JUMP_RELEASE||polish));
 url.searchParams.set('v',jump?(polish?version:VAULT_JUMP_RELEASE):PRODUCTION_TRACK.version);
 if(jump){
  url.searchParams.set('vaultJump','1');
  for(const key of ['sharedTunnel','trueSharedRenderer','curveDeck'])url.searchParams.delete(key);
 }
 // Classic tunnel renderers are available only in the source comparison entry.
 for(const key of ['sharedTunnel','trueSharedRenderer'])if(url.searchParams.get(key)==='classic')url.searchParams.delete(key);
 return url.href;
}
export function applyProductionCatalog(location,history){
 const canonical=productionRouteUrl(location.href);
 if(canonical!==location.href)history.replaceState(history.state,'',canonical);
 return canonical;
}

// Resolve release choice at the route boundary, not inside shared materials.
export function surfaceFinishEnabled02898(search){
 const q=new URLSearchParams(search||'');
 const m=/^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?$/.exec(q.get('v')||'');
 if(q.get('track')!=='vault'||!m||['classic','off'].includes(q.get('surfaceFinish')))return false;
 const [a,b,c,d]=m.slice(1).map(x=>Number(x||0));
 return a>0||b>28||(b===28&&(c>9||(c===9&&d>=8)));
}

export function vaultPolishEnabled02899(search){
 const q=new URLSearchParams(search||'');
 const m=/^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?$/.exec(q.get('v')||'');
 if(q.get('track')!=='vault'||!m)return false;
 const [a,b,c,d]=m.slice(1).map(x=>Number(x||0));
 return a>0||b>28||(b===28&&(c>9||(c===9&&d>=9)));
}

 // Current Vault: remove legacy decorative road washes and shoulder paint.
 export function curveDeckCleanupEnabled028910(search){
  const q=new URLSearchParams(search||'');
  const m=/^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?$/.exec(q.get('v')||'');
  if(q.get('track')!=='vault'||!m||q.get('curveDeck')==='classic')return false;
  const [a,b,c,d]=m.slice(1).map(x=>Number(x||0));
  return a>0||b>28||(b===28&&(c>9||(c===9&&d>=10)));
 }

 // Vault's live deck must use the exact same route sampler as physics and rails.
 export function authoritativeDeckEnabled028911(search){
  const q=new URLSearchParams(search||'');
  const m=/^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?$/.exec(q.get('v')||'');
  if(q.get('track')!=='vault'||!m)return false;
  const [a,b,c,d]=m.slice(1).map(x=>Number(x||0));
  return a>0||b>28||(b===28&&(c>9||(c===9&&d>=11)));
 }
