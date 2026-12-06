// Concept 6: one alternative art profile on the real shared source module.
// No replacement track, dynamic lamps, postprocess pass or game imports.
import {TUNNEL_PORTALS_0211,tunnelProfilePoint0211} from "../tunnel-megastructure-v0211.mjs";
import {adaptSourcePosition0281,createSourceFrameSampler02897} from "../true-shared-tunnel-renderer-v0281.mjs";
import {zoneRolePair} from "../../core/zone-wave.mjs";
import {STUDIO_INLAY_GLSL,ARCH_GLOW,SHIELD_WALL_HEX,CHROMATIC_SATIN,RICH_CHROMATIC_0352} from "./emissive-inlay.mjs";
import {ARCH_FOOT_0287} from "../arch-foot-light-assembly-v0287.mjs";
import {isHybrid,isObsidian} from "./design.mjs";
import {buildObsidianData,OBSIDIAN_STYLE} from "./obsidian-vault.mjs";
import {WIDE_GUIDE_SEAM,widePoint,SMOOTH_VAULT,smoothVaultProfile,smoothVaultFacetSteps,smoothVaultRibData} from "./wide-vault.mjs";
import {WIDE_RACING_PROFILE} from "../wide-racing-profile.mjs";
export const HEX_RADIUS=2.40;
export const CONCEPT_HEX_SPAN=Object.freeze([165.0,189.5]);
const groups=[[5,7],[7,9],[9,11],[11,14],[16,19],[19,21],[21,23],[23,25]];
// The old 11.25/18.75 strips were INSIDE broad panel faces. The real
// joints are 11 and 19; reserve a narrow continuous service groove.
export const SEAM_LIGHT=Object.freeze({facets:Object.freeze([11,19]),gapHalf:.12,stripHalf:.060,depth:.98,halfLength:5.8,hdrGain:1.65});
const panelGap=(u,wide)=>SEAM_LIGHT.facets.includes(u)?SEAM_LIGHT.gapHalf:wide&&WIDE_GUIDE_SEAM.facets.includes(u)?WIDE_GUIDE_SEAM.gapHalf:.035;
export const seamPanelBounds=(lo,hi,wide=false)=>[lo+panelGap(lo,wide),hi-panelGap(hi,wide)];
const revealBounds=(lo,hi,wide)=>[lo+(wide&&WIDE_GUIDE_SEAM.facets.includes(lo)?WIDE_GUIDE_SEAM.gapHalf:0),hi-(wide&&WIDE_GUIDE_SEAM.facets.includes(hi)?WIDE_GUIDE_SEAM.gapHalf:0)];
const mix=(a,b,t)=>a+(b-a)*t;
const empty=()=>({p:[],c:[],arc:[],uv:[],local:[]});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const RIGHT_HEX_SPAN=Object.freeze([207.0,231.5]);
export const PANEL_DEPTH=Object.freeze({edge:.43,face:.88,hex:.46,back:.34});
// Width in source longitudinal metres, matched to the approved vertical foot.
export const ARCH_PROFILE=Object.freeze({coreWidth:ARCH_FOOT_0287.longitudinalEmitterWidth,haloWidth:ARCH_GLOW.haloWidth,centerOffset:1.08,inset:.76});
const portals=TUNNEL_PORTALS_0211;
export const HALF_ARCH_PORTALS=Object.freeze(portals.filter((_,i)=>i%2===0));
export const SLASH_SPANS=Object.freeze({left:RIGHT_HEX_SPAN,right:CONCEPT_HEX_SPAN});
// One matched pair per native panel bay; preserve the approved original stations.
export const WIDE_INLAY_BAYS=Object.freeze(portals.slice(0,-1).map((p,i)=>Object.freeze({
 portal:p,hexSide:i%2===0?-1:1,span:Object.freeze([p+9,p+33.5])
})));
const originalHexBays=[{portal:156,hexSide:-1,span:CONCEPT_HEX_SPAN},{portal:198,hexSide:1,span:RIGHT_HEX_SPAN}];
// Require the entire window plus clearance to be inside both authored
// straight and gentle-grade intervals; skip jump chambers and retain quiet bays.
export const WIDE_INLAY_MIN_SPACING=76;
// One eligibility rule for full inlay windows and the shorter guide segments.
export function wideWindowAllowed(module,a,b,{straightRanges=[],flatRanges=[],excludedRanges=[]}={},padding=0){
 const toTrack=s=>module.start+s*module.meters/module.sourceMeters;
 const from=toTrack(a-padding)-6,to=toTrack(b+padding)+6;
 return straightRanges.some(r=>from>=r.from&&to<=r.to)&&flatRanges.some(r=>from>=r.from&&to<=r.to)&&!excludedRanges.some(r=>from<r.to&&to>r.from);
}
export function selectWideInlayBays(module,{straightRanges=[],flatRanges=[],excludedRanges=[],previousStart=-Infinity,minSpacing=WIDE_INLAY_MIN_SPACING,firstHexSide=-1}={}){
 const toTrack=s=>module.start+s*module.meters/module.sourceMeters;
 const result=[];
 for(const bay of WIDE_INLAY_BAYS){
  if(!wideWindowAllowed(module,...bay.span,{straightRanges,flatRanges,excludedRanges},.15))continue;
  const last=result.length?toTrack(result.at(-1).portal):previousStart;
  if(toTrack(bay.portal)-last<minSpacing*module.meters/module.sourceMeters-1e-8)continue;
  // Alternate ACCEPTED windows, not the parity of skipped native bays.
  result.push({...bay,hexSide:result.length%2===0?firstHexSide:-firstHexSide});
 }
 return result;
}
// Carry the quiet interval across source-module boundaries as well.
export function selectWideInlayPlan(modules,policy){
 const plan=new Map();let previousStart=-Infinity,firstHexSide=-1;
 for(const module of modules){const selected=selectWideInlayBays(module,{...policy,previousStart,firstHexSide});plan.set(module.start,selected);
  if(selected.length){previousStart=module.start+selected.at(-1).portal*module.meters/module.sourceMeters;firstHexSide=-selected.at(-1).hexSide;}
 }
 return plan;
}
const inlayDistanceGLSL=(bays,side)=>bays.filter(b=>b.hexSide===side).map(({span:[a,b]})=>`d=min(d,max(max(${a.toFixed(1)}-s,0.0),s-${b.toFixed(1)}));`).join("\n");
const wideDistanceGLSL=bays=>`float wideInlayDistance(float s,float side){
 float d=1000.0;
 if(side<0.0){${inlayDistanceGLSL(bays,-1)}}else{${inlayDistanceGLSL(bays,1)}}
 return d;
}`;
export const SLASH_PROFILE=Object.freeze({count:5,lowerFacet:5,upperFacet:7,depth:.46,back:.34,face:.88});
// Native rib, mount and emitter builders emit complete equal portal groups in source order.
export function halfPortalIndices(count){
 const size=count/portals.length;if(!Number.isInteger(size)||size<=0||size%3!==0)throw Error("Studio portal batch topology changed: "+count);
 return (count>65535?Uint32Array:Uint16Array).from(HALF_ARCH_PORTALS.flatMap(p=>Array.from({length:size},(_,i)=>portals.indexOf(p)*size+i)));
}
// The native 0.28.7 mount emits a flat floor plate followed by an
// upright quad for each side (24 vertices per portal). Keep the upright
// only in live Wide racing. The emitter and all its halo vertices remain.
export function wideFootMountIndices0353(count){
 if(count!==portals.length*24)throw Error("Unexpected native foot mount topology: "+count);
 return Uint16Array.from(HALF_ARCH_PORTALS.flatMap(p=>{
  const start=portals.indexOf(p)*24;
  return [6,7,8,9,10,11,18,19,20,21,22,23].map(i=>start+i);
 }));
}
// The old flat glow grid has a hard rectangular footprint and duplicates
// the smooth analytic shoulder pool. Keep only the joined L core and its
// two narrow halo layers on Wide racing, in both memory profiles.
export function wideFootEmitterIndices0354(count){
 const perSide=count/(portals.length*2*6);
 const keep=perSide===84?21:perSide===37?17:0;
 if(!keep)throw Error("Unexpected native foot emitter topology: "+count);
 return Uint32Array.from(HALF_ARCH_PORTALS.flatMap(p=>{
  const base=portals.indexOf(p)*perSide*12;
  return [0,1].flatMap(side=>Array.from({length:keep*6},(_,i)=>base+side*perSide*6+i));
 }));
}
// The remaining protruding floor plate belongs to the native curved rib,
 // not the old graphite mount or glow grid. Cut the first and last floor
 // facets in the actual smoothed rib (both its substrate and PBR coat).
export function wideRibFootIndices0356(count){
 const size=count/portals.length;
 if(!Number.isInteger(size)||size!==372)throw Error("Unexpected smoothed rib topology: "+count);
 return Uint16Array.from(halfPortalIndices(count).filter(i=>i%size>=6&&i%size<size-6));
}
// Use precisely the lower arch's source-space profile and inset. The
// native lamp previously used a different root, slope, and depth.
export function wideArchFootPoint0356(s,side,u,inset=ARCH_PROFILE.inset){
 if(![-1,1].includes(side)||u<3||u>5)throw Error("Wide foot profile out of range");
 const f=side<0?u:30-u,[x,y]=smoothVaultProfile(s,f);
 return [x-Math.sign(x)*inset,y];
}
// Re-seat only the retained L core and halo in the existing emitter buffer.
// Keep the original RGBA, palette role, topology and unused legacy vertices.
// Track station is now explicit, for identical banked deformation and ripple.
export function alignWideFootEmitter0356(count,sample,write){
 const perSide=count/(portals.length*2*6),vertical=perSide===84?9:perSide===37?5:0;
 if(!vertical)throw Error("Unexpected native foot emitter topology: "+count);
 const stations=new Float32Array(count);
 let vertices=0;
 for(const [pi,portal] of portals.entries()){
  const center=clamp(portal+ARCH_PROFILE.centerOffset,.65,366.9);
  for(const [si,side] of [-1,1].entries()){
   const base=(pi*2+si)*perSide*6;
   stations.fill(center,base,base+perSide*6);
   let q=0;
   const strip=(lo,hi,half)=>{
    const a=clamp(center-half,.035,367.59),b=clamp(center+half,.035,367.59);
    for(const [s,u] of [[a,lo],[a,hi],[b,hi],[a,lo],[b,hi],[b,lo]]){
     const [x,y]=wideArchFootPoint0356(s,side,u),v=sample(s,x,y),i=base+q*6;
     // q is the quad number; write advances locally below.
     write(i+vertices%6,v);stations[i+vertices%6]=s;vertices++;
    }
    q++;
   };
   for(let k=0;k<vertical;k++)strip(4+k/vertical,4+(k+1)/vertical,ARCH_PROFILE.coreWidth/2);
   for(let k=0;k<8;k++)strip(4-k/8,4-(k+1)/8,ARCH_PROFILE.coreWidth/2);
   for(const half of [.46,.78]){strip(4,5,half);strip(4,3,half);}
  }
 }
 return {stations,vertices};
}
export function halfArchIndices(){return halfPortalIndices(portals.length*120);}
const halfArchDistanceGLSL=HALF_ARCH_PORTALS.map(p=>`halfArchD=min(halfArchD,abs(vTwinLocal.y-${(p+ARCH_PROFILE.centerOffset).toFixed(2)}));`).join("\n");
export const LIGHT_HIERARCHY=Object.freeze({archGain:1.68,spineGain:2.55,hexGain:1.42,sideGain:.48});
// Source-local distances are evaluated once per vertex in the actual tunnel
// coordinates; no world-axis lighting and no zone colors baked into geometry.
export function satinSpillWeights(s,u,half=false){
 const distance=Math.min(...(half?HALF_ARCH_PORTALS:portals).map(p=>Math.abs(p+ARCH_PROFILE.centerOffset-s)));
 // Strong near-rib contact wash, restrained tails between portals.
 const arch=Math.exp(-((distance/3.8)**2))*.148+Math.exp(-((distance/8.0)**2))*.009;
 const crown=Math.exp(-(((u-15)/2.2)**2))*.024;
 const bay=portals.findIndex((p,i)=>i<portals.length-1&&s>=p&&s<portals[i+1]);
 const center=bay<0?portals.at(-1):(portals[bay]+2.9+portals[bay+1]-1.15)/2;
 const marker=Math.exp(-((Math.max(0,Math.abs(s-center)-SEAM_LIGHT.halfLength)/3.2)**2))*Math.exp(-((Math.min(...SEAM_LIGHT.facets.map(f=>Math.abs(u-f)))/.83)**2))*.024;
 const [lo,hi]=u<15?CONCEPT_HEX_SPAN:RIGHT_HEX_SPAN;
 const ds=Math.max(lo-s,0,s-hi),du=u<15?Math.max(7-u,0,u-9):Math.max(21-u,0,u-23);
 const hex=Math.exp(-((ds/2.6)**2)-((du/.60)**2))*.029;
 return {arch,spine:crown+marker,hex};
}
// Interpolate the canonical profile continuously across adjacent facets;
// radial inset avoids open cracks at the broad panel's internal facet joins.
function localPoint(s,u,depth,wide=false){
 const j=Math.min(29,Math.floor(u)),t=u-j;
 const a=tunnelProfilePoint0211(j,s),b=tunnelProfilePoint0211(j+1,s);
 const [x,y]=wide?smoothVaultProfile(s,u):[mix(a[0],b[0],t),mix(a[1],b[1],t)],n=Math.hypot(x,y-8);
 return [x-depth*x/n,y-depth*(y-8)/n];
}
// One quiet centered accent per native bay, even when alternate arches are removed.
// Leaving every authored portal clear also makes the full-cadence switch safe.
export function wideGuideSpans(){
 return portals.slice(0,-1).flatMap((p,i)=>{
  const next=portals[i+1],center=(p+next)/2;
  const start=Math.max(p+WIDE_GUIDE_SEAM.portalClearance,center-WIDE_GUIDE_SEAM.halfLength);
  const end=Math.min(next-WIDE_GUIDE_SEAM.portalClearance,center+WIDE_GUIDE_SEAM.halfLength);
  return end-start>=2?[{start,end}]:[];
 });
}
// Guide accents are short enough to allow modest curves. Measure the actual
// widened seam in 3D, not the "straight" label of the track section.
export const GUIDE_MAX_CHORD_DEVIATION=.65;
export const GUIDE_ACCENT_CLEARANCE=2;
export function wideGuideDeviation(sample,start,end){
 let maximum=0;
 for(const facet of WIDE_GUIDE_SEAM.facets){
  const at=s=>{const [x,y]=localPoint(s,facet,WIDE_GUIDE_SEAM.depth),[wx,wy]=widePoint(x,y,WIDE_RACING_PROFILE.wide);return sample(s,wx,wy);};
  const a=at(start),b=at(end),dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,den=dx*dx+dy*dy+dz*dz;
  if(!(den>0))return Infinity;
  for(let i=1;i<12;i++){
   const p=at(mix(start,end,i/12)),t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy+(p.z-a.z)*dz)/den,0,1);
   maximum=Math.max(maximum,Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t,p.z-a.z-dz*t));
  }
 }
 return maximum;
}
export function selectWideGuideSpans(module,policy={},bays=policy.selectedBays??selectWideInlayBays(module,policy),sample){
 // Fail closed on missing geometry; the Studio and race supply the same source frame.
 if(typeof sample!=="function")return [];
 const toTrack=s=>module.start+s*module.meters/module.sourceMeters;
 return wideGuideSpans().filter(({start,end})=>{
  const from=toTrack(start)-2,to=toTrack(end)+2;
  if(!(policy.guideGradeRanges??policy.flatRanges??[]).some(r=>from>=r.from&&to<=r.to))return false;
  if((policy.excludedRanges??[]).some(r=>from<r.to&&to>r.from))return false;
  // Paired hex/slash occupy opposite walls at the same station. Reserve
  // both walls even when a Studio comparison temporarily hides one pattern.
  if(bays.some(b=>start<b.span[1]+GUIDE_ACCENT_CLEARANCE&&end>b.span[0]-GUIDE_ACCENT_CLEARANCE))return false;
  return wideGuideDeviation(sample,start,end)<=GUIDE_MAX_CHORD_DEVIATION;
 });
}
// 0.31.5.2: thin the accepted 0.31.5.1 schedule across the ENTIRE lap.
// Never restart parity per module, or let rejected candidates count toward cadence.
// Both walls are one pair; an odd candidate count rounds down for a quiet lap seam.
export function selectWideGuidePlan(modules,policy,inlayPlan,positionAt){
 if(typeof positionAt!=="function")throw Error("Wide guide plan requires the source track sampler");
 const candidates=[];
 for(const module of [...modules].sort((a,b)=>a.start-b.start)){
  if(!inlayPlan.has(module.start))throw Error("Wide guide plan requires the full inlay allocation");
  const frame=createSourceFrameSampler02897(adaptSourcePosition0281(positionAt,module));
  try{
   candidates.push({start:module.start,spans:selectWideGuideSpans(module,policy,inlayPlan.get(module.start),frame)});
  }finally{frame.clear();}
 }
 const total=candidates.reduce((n,m)=>n+m.spans.length,0),limit=Math.floor(total/2)*2;
 const plan=new Map();let cursor=0;
 for(const m of candidates){
  const spans=m.spans.filter(()=>{const i=cursor++;return i<limit&&i%2===0;});
  plan.set(m.start,{eligibleCount:m.spans.length,spans});
 }
 return plan;
}
export function buildWideGuideData(sample,spans=wideGuideSpans()){
 const data=empty(),pitch=Math.sqrt(3)*HEX_RADIUS;
 for(const {start,end} of spans)for(const u of WIDE_GUIDE_SEAM.facets){
  const half=WIDE_GUIDE_SEAM.stripHalf,n=Math.ceil((end-start)/1.5);
  const vertex=(s,f)=>{
   const [x,y]=localPoint(s,f,WIDE_GUIDE_SEAM.depth),[cx,cy]=localPoint(s,u,WIDE_GUIDE_SEAM.depth),p=sample(s,x,y);
   data.p.push(p.x,p.y,p.z);data.c.push(1,1,1);data.arc.push(s);data.local.push(f,s);
   data.uv.push(Math.min(s-start,end-s),Math.sign(f-u)*Math.hypot(x-cx,y-cy)/pitch);
  };
  for(let i=0;i<n;i++){
   const a=mix(start,end,i/n),b=mix(start,end,(i+1)/n);
   for(const [lo,hi] of [[u-half,u],[u,u+half]])for(const [s,f] of [[a,lo],[b,lo],[b,hi],[a,lo],[b,hi],[a,hi]])vertex(s,f);
  }
 }
 return {...data,spans};
}
export const HYBRID_DEPTH=Object.freeze({edge:.43,shoulder:.76,face:1.12});
// Hyper Gate is a local architectural treatment of the existing retained
// rib slots, never an additional ring renderer. Close the exit collar
// across the module seam with a continuous matching panel band.
export const FINISH_ARCHITECTURE_0362=Object.freeze({
 version:"0.36.2",entryPortal:324,exitPortal:0,bandBefore:3.2,bandAfter:5.5,
 crownFront:-2.6,crownBack:-1.35,crownDrop:6.0,signWidth:19.2,signHeight:3.4
});
const FA=FINISH_ARCHITECTURE_0362;
// A localized structural/material treatment, not another tunnel renderer.
// Vertex color R>1.5 tags only the actual finish Satin faces; G/B retain
// their existing light-response semantics. Ordinary faces stay untouched.
export const FINISH_ARCHITECTURE_0363=Object.freeze({
 ...FA,version:"0.36.3",bandBefore:4.8,bandAfter:8.2,crownFront:-2.6,crownBack:-.5,
 crownDrop:7.6,signWidth:20.4,signHeight:2.8,signMargin:.75,
 channelOffset:.62,channelHalf:.26,channelFeather:.20,
 collarDepth:.95,grooveDepth:.22,baseDepth:.43,bodyTag:2,crownTag:3,
 mainGain:.88,secondaryGain:.52,washGain:.13
});
const F63=FINISH_ARCHITECTURE_0363;
// 0.36.4 keeps the accepted display geometry and uses the native arch
// batch, but gives both structural portals their own continuous channels.
export const FINISH_ARCHITECTURE_0364=Object.freeze({
 ...F63,version:"0.36.4",bandBefore:7.6,bandAfter:8.2,
 channelOffset:1.05,channelHalf:.28,channelFeather:.24,haloHalf:2.55,
 crownLead:5.25,exitLead:.85,collarDepth:1.12,grooveDepth:.26,
 mainGain:.91,secondaryGain:.68,washGain:.18,
 joints:Object.freeze([8,11,19,22])
});
const F64=FINISH_ARCHITECTURE_0364;
// The previous wide ribbon crossed the opaque central ridge. Give each
// diffuser its own swept surface, with a shallow seat and a clear lens
// face. Both still use the same native arch shader/material/draw batch.
export const FINISH_ARCHITECTURE_0365=Object.freeze({
 ...F64,version:"0.36.5",grooveDepth:1.00,lensClearance:.10,
 exitLead:1.72,mainGain:1.0,secondaryGain:.78,washGain:.15,
 ribbonOffsets:Object.freeze([-1.6,-.8,-.4,-.26,0,.26,.4,.8,1.6])
});
const F65=FINISH_ARCHITECTURE_0365;
const smoother65=(a,b,u)=>{const t=clamp((u-a)/(b-a),0,1);return t*t*t*(t*(t*6-15)+10);};
export function finishArchitecturePlan0365(module,lap){
 return finishArchitecturePlan0364(module,lap).map(b=>({...b,corrected:true}));
}
export function finishChannelFrame0365(u,band){
 const split=band.tail?0:finishChannelSplit0363(u);
 const nativeCenter=clamp(band.portal+ARCH_PROFILE.centerOffset,.65,366.9);
 const crown=band.hero?smoother65(7,12,u)*(1-smoother65(18,23,u)):0;
 const center=nativeCenter-F65.crownLead*crown+(band.hero||band.tail?0:F65.exitLead*split);
 const offset=F65.channelOffset*split;
 return {center,split,main:center-offset,secondary:center+offset,crown};
}
export function finishCollarDepth0365(s,u,band){
 const edge=finishSmooth(0,1.05,Math.min(s-band.from,band.to-s)),f=finishChannelFrame0365(u,band);
 const d=Math.min(Math.abs(s-f.main),Math.abs(s-f.secondary));
 const groove=1-finishSmooth(F65.channelHalf,F65.channelHalf+F65.channelFeather,d);
 const joint=1-finishSmooth(.025,.11,Math.min(...F65.joints.map(x=>Math.abs(u-x))));
 const depth=mix(F65.collarDepth-.12*joint,F65.grooveDepth,groove);
 return mix(F65.baseDepth,band.tail?F65.collarDepth-.12*joint:depth,edge*finishChannelSplit0363(u));
}
function finishRows0365(){
 const us=[5,25];
 for(let u=5;u<25;u+=.25)us.push(u);
 for(const u of F65.joints)us.push(u-.11,u-.025,u,u+.025,u+.11);
 return [...new Set(us)].sort((a,b)=>a-b);
}
export function finishRibbonPoint0365(u,offset,channel,band){
 const f=finishChannelFrame0365(u,band),s=clamp(f[channel]+offset,0,368);
 // A flush diffuser above the maximum adjacent ridge, not down inside
 // the recess where an oblique ray can hit the shoulder before the core.
 // Preserve native L-foot endpoints using the original inset convention.
 const [x,y]=smoothVaultProfile(s,u),inset=ARCH_PROFILE.inset;
 const rounded=u>9.5&&u<20.5;
 const dx=rounded?inset*clamp(x/4.45,-1,1)*(.45+.55*finishSmooth(8,12,Math.abs(x))):Math.sign(x)*inset*(Math.abs(x)>10?1:.45);
 const base=[x-dx,y-(y>12?inset*.7:0)];
 const depth=F65.collarDepth+F65.lensClearance;
 const lens=localPoint(s,u,depth,true);
 return {s,u,x:mix(base[0],lens[0],f.split),y:mix(base[1],lens[1],f.split),distance:s-f[channel],split:f.split};
}
// Explicit variable ranges preserve half cadence even though only the
// two special arches have more vertices. Never divide the new batch into
// equal portal groups: that would silently draw unrelated triangles.
export function finishArchIndices0365(ranges){
 const out=[];
 for(const a of ranges)if(HALF_ARCH_PORTALS.includes(a.portal))for(let i=a.start;i<a.start+a.count;i++)out.push(i);
 return Uint32Array.from(out);
}
function appendFinishRibbons0365(dest,sample,band){
 const rows=finishRows0365(),ranges=[];
 for(const channel of ["main","secondary"]){
  const start=dest.p.length/3,tag=channel==="main"?2:3;
  const v=(u,d)=>{
   const q=finishRibbonPoint0365(u,d,channel,band),p=sample(q.s,q.x,q.y);
   dest.p.push(p.x,p.y,p.z);dest.c.push(tag,1,1);dest.arc.push(q.s);
   dest.uv.push(q.distance,u>=12&&u<=18?1:0);dest.local.push(u,q.s);
  };
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<F65.ribbonOffsets.length-1;j++){
   const a=rows[i],b=rows[i+1],x=F65.ribbonOffsets[j],y=F65.ribbonOffsets[j+1];
   // Module seam clipping can collapse a cell; do not emit zero-area quads.
   const ax=finishRibbonPoint0365(a,x,channel,band),ay=finishRibbonPoint0365(a,y,channel,band);
   const bx=finishRibbonPoint0365(b,x,channel,band),by=finishRibbonPoint0365(b,y,channel,band);
   if(ay.s-ax.s<1e-8&&by.s-bx.s<1e-8)continue;
   for(const [u,d] of [[a,x],[a,y],[b,y],[a,x],[b,y],[b,x]])v(u,d);
  }
  ranges.push({channel,start,count:dest.p.length/3-start,tag});
 }
 return ranges;
}
export function finishArchitecturePlan0364(module,lap){
 return finishArchitecturePlan0363(module,lap).map(b=>({...b,detailed:true,
  ...(b.hero?{from:b.portal-F64.bandBefore,to:b.portal+F64.bandAfter}:b.tail?{}:{to:b.portal+F64.bandAfter})}));
}
export function finishChannelFrame0364(u,band){
 const split=band.tail?0:finishChannelSplit0363(u);
 const nativeCenter=clamp(band.portal+ARCH_PROFILE.centerOffset,.65,366.9);
 const crown=band.hero?finishSmooth(9,12,u)*(1-finishSmooth(18,21,u)):0;
 const center=nativeCenter-F64.crownLead*crown+(band.hero||band.tail?0:F64.exitLead*split);
 const offset=F64.channelOffset*split;
 return {center,split,main:center-offset,secondary:center+offset,crown};
}
// Recesses and light ribbon use the identical local station frame. The
// exit's channels fit wholly inside its own source module.
export function finishCollarDepth0364(s,u,band){
 const edge=finishSmooth(0,1.05,Math.min(s-band.from,band.to-s));
 const frame=finishChannelFrame0364(u,band);
 const d=Math.min(Math.abs(s-frame.main),Math.abs(s-frame.secondary));
 const groove=1-finishSmooth(F64.channelHalf,F64.channelHalf+F64.channelFeather,d);
 const joint=1-finishSmooth(.025,.11,Math.min(...F64.joints.map(x=>Math.abs(u-x))));
 const depth=mix(F64.collarDepth-.12*joint,F64.grooveDepth,groove);
 return mix(F64.baseDepth,band.tail?F64.collarDepth-.12*joint:depth,edge*finishChannelSplit0363(u));
}
export function finishArchSpan0364(u,band){
 const f=finishChannelFrame0364(u,band),half=mix(ARCH_PROFILE.haloWidth/2,F64.haloHalf,f.split);
 return { ...f,a:Math.max(0,f.center-half),b:Math.min(368,f.center+half) };
}
function finishCollarKnots0364(u,band){
 const f=finishChannelFrame0364(u,band);
 const offsets=[-2.85,-1.85,-1.57,-1.33,-1.05,-.77,-.53,0,.53,.77,1.05,1.33,1.57,1.85,2.85];
 return [band.from,...offsets.map(x=>clamp(f.center+x,band.from,band.to)),band.to];
}
const finishSmooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function finishChannelSplit0363(u){return finishSmooth(5,8,u)*(1-finishSmooth(22,25,u));}
export function finishCollarDepth0363(s,u,band){
 const distance=s-(band.portal+ARCH_PROFILE.centerOffset);
 const split=band.hero?finishChannelSplit0363(u):0;
 const edge=finishSmooth(0,1.05,Math.min(s-band.from,band.to-s));
 const sep=F63.channelOffset*split;
 const d=Math.min(Math.abs(distance-sep),Math.abs(distance+sep));
 const groove=1-finishSmooth(F63.channelHalf,F63.channelHalf+F63.channelFeather,d);
 // Native rib remains the channel substrate; raised Satin shoulders,
 // not opaque geometry across the light core. Fade into the aligned foot.
 const depth=mix(F63.collarDepth,F63.grooveDepth,groove);
 return mix(F63.baseDepth,depth,edge*split);
}
export function finishArchitecturePlan0363(module,lap){
 return finishArchitecturePlan0362(module,lap).map(b=>({...b,refined:true,
  ...(b.hero?{from:b.portal-F63.bandBefore,to:b.portal+F63.bandAfter}:{})}));
}
export function finishArchitecturePlan0362(module,lap){
 const bands=[];
 if(Math.abs(module.end-lap)<1e-6){
  bands.push({portal:FA.entryPortal,from:FA.entryPortal-FA.bandBefore,to:FA.entryPortal+FA.bandAfter,hero:true});
  bands.push({portal:module.sourceMeters,from:module.sourceMeters-FA.bandBefore,to:module.sourceMeters,hero:false,tail:true});
 }
 if(Math.abs(module.start)<1e-6)bands.push({portal:FA.exitPortal,from:0,to:FA.bandAfter,hero:false});
 return bands;
}
// Cross-section for the actual crown fascia and its inset display.
export function finishCrown0362(portal=FA.entryPortal,profile=FA){
 const front=portal+profile.crownFront,back=portal+profile.crownBack;
 const [,crown]=localPoint(front,15,.43,true),bottom=crown-profile.crownDrop;
 const margin=profile.signMargin??.30;
 const sign={s:front-.045,bottom:bottom+margin,top:bottom+margin+profile.signHeight,width:profile.signWidth};
 const top=(s,u)=>localPoint(s,u,.43,true);
 return {portal,front,back,bottom,sign,top};
}
export function finishCrown0363(portal=F63.entryPortal){return finishCrown0362(portal,F63);}
export function buildTwinHexData(sample,{hybrid=false,slash=false,half=false,wide=false,wideBays=[],finishBands=[]}={}){
 const panels=empty(),spine=empty(),hex=empty(),arch=empty(),archRanges=[],finishRibbons=[];
 const inlayBays=wide?wideBays:originalHexBays;
 const add=(dest,s,u,depth,color,uv=[0,0])=>{
  const [x,y]=localPoint(s,u,typeof depth==="function"?depth(s,u):depth,wide),p=sample(s,x,y);
  dest.p.push(p.x,p.y,p.z);dest.c.push(...(typeof color==="function"?color(s,u):color));dest.arc.push(s);dest.uv.push(...uv);dest.local.push(u,s);
 };
 const quad=(dest,coords,depth,color,uv)=>{
  for(const i of [0,1,2,0,2,3])add(dest,...coords[i],depth,color,uv(...coords[i]));
 };
 function surface(dest,a,b,lo,hi,depth,color,uv=(s,u)=>[(s-a)/(b-a),(u-lo)/(hi-lo)]){
  const divisions=Math.ceil((b-a)/1.5);
  for(let i=0;i<divisions;i++){
   const x=mix(a,b,i/divisions),y=mix(a,b,(i+1)/divisions);
   for(let j=lo;j<hi-1e-8;){
    const steps=wide?smoothVaultFacetSteps(Math.floor(j+1e-7)):1;
    const end=Math.min(hi,(Math.floor(j*steps+1e-7)+1)/steps);
    quad(dest,[[x,j],[y,j],[y,end],[x,end]],depth,color,uv);j=end;
   }
  }
 }
 // Actual beveled face: the broad center sits inward of the edge, with
 // explicit tessellation at bevel boundaries and a common face UV.
 function panelFace(a,b,lo,hi){
  if(b-a<.8||hi-lo<.15)return;
  const ds=Math.min(.57,(b-a)*.15),du=Math.min(.085,(hi-lo)*.15);
  const ss=hybrid?[a,a+ds*.45,a+ds,b-ds,b-ds*.45,b]:[a,a+ds,b-ds,b],us=hybrid?[lo,lo+du*.45,lo+du,hi-du,hi-du*.45,hi]:[lo,lo+du,hi-du,hi];
  const depth=(s,u)=>{
   const w=clamp(Math.min((s-a)/ds,(b-s)/ds,(u-lo)/du,(hi-u)/du),0,1);
   return hybrid?(w<.45?mix(HYBRID_DEPTH.edge,HYBRID_DEPTH.shoulder,w/.45):mix(HYBRID_DEPTH.shoulder,HYBRID_DEPTH.face,(w-.45)/.55)):mix(PANEL_DEPTH.edge,PANEL_DEPTH.face,w);
  };
  const uv=(s,u)=>[(s-a)/(b-a),(u-lo)/(hi-lo)];
  for(let i=0;i<ss.length-1;i++)for(let j=0;j<us.length-1;j++)
   surface(panels,ss[i],ss[i+1],us[j],us[j+1],depth,panelColor,uv);
 }
 // A single continuous wide source across the native side and crown facets.
 // Same source phase as the foot, but independent color and switches.
 for(const portal of portals){
  const center=clamp(portal+ARCH_PROFILE.centerOffset,.65,366.9);
  const a=Math.max(0,center-ARCH_PROFILE.haloWidth/2),b=Math.min(368,center+ARCH_PROFILE.haloWidth/2);
  const finishBand=finishBands.find(f=>f.detailed&&!f.tail&&f.portal===portal),start=arch.p.length/3;
  if(finishBand?.corrected){
   finishRibbons.push(...appendFinishRibbons0365(arch,sample,finishBand));
   archRanges.push({portal,start,count:arch.p.length/3-start});continue;
  }
  for(let j=5;j<25;j++){
   // Native inset convention seats this on the existing curved rib.
   const v=(s,u)=>{
    const finish=finishBand?finishArchSpan0364(u,finishBand):null;
    const side=finish?(s===a?0:1):0;
    if(finish)s=side?finish.b:finish.a;
    const [x,y]=wide?smoothVaultProfile(s,u):tunnelProfilePoint0211(u,s),inset=ARCH_PROFILE.inset;
    // Avoid reintroducing a sharp notch at the old x=10 inset threshold
    // or centerline when the Wide arch is sampled between native vertices.
    const blend=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
    const roundedInset=wide&&u>9.5&&u<20.5;
    const dx=roundedInset?inset*clamp(x/4.45,-1,1)*(.45+.55*blend((Math.abs(x)-8)/4)):Math.sign(x)*inset*(Math.abs(x)>10?1:.45);
    const base=[x-dx,y-(y>12?inset*.7:0)];
    // Preserve the approved foot at both endpoints. Higher on the
    // vault use the same radial convention as the sculpted collar.
    const insetPoint=finish?localPoint(s,u,.82,wide):base;
    const blendFinish=finish?.split??0;
    const p=sample(s,mix(base[0],insetPoint[0],blendFinish),mix(base[1],insetPoint[1],blendFinish));
    arch.p.push(p.x,p.y,p.z);arch.c.push(finish?2:1,1,1);arch.arc.push(s);
    arch.uv.push((s-(finish?.center??center)),j>=12&&j<=17?1:0);arch.local.push(u,s);
   };
   const steps=wide?smoothVaultFacetSteps(j,true):1;
   for(let k=0;k<steps;k++){const lo=j+k/steps,hi=j+(k+1)/steps;for(const [s,u] of [[a,lo],[b,lo],[b,hi],[a,lo],[b,hi],[a,hi]])v(s,u);}
  }
  archRanges.push({portal,start,count:arch.p.length/3-start});
 }
 const panelColor=(s,u)=>{
  const {arch,spine}=satinSpillWeights(s,u);
  return [1+.025*Math.cos(u*1.7),arch,spine];
 };
 let spineSegments=0;
 const seamSpans=[];
 for(let i=0;i<portals.length-1;i++){
  const a=finishBands.find(f=>f.portal===portals[i])?.to??portals[i]+2.9,b=finishBands.find(f=>f.portal===portals[i+1])?.from??portals[i+1]-1.15;
  if(b<=a)continue;
  for(const [lo,hi] of groups){
   const [panelLo,panelHi]=seamPanelBounds(lo,hi,wide);
   // The two feature windows replace these actual broad panels.
   const inlay=inlayBays.find(x=>x.portal===portals[i]);
    const window=inlay&&(lo===(inlay.hexSide<0?7:21)||(slash&&lo===(inlay.hexSide<0?23:5)))?inlay.span:null;
   if(window){
    panelFace(a,window[0]-.15,panelLo,panelHi);
    panelFace(window[1]+.15,b,panelLo,panelHi);continue;
   }
   const n=Math.ceil((b-a)/22);
   for(let k=0;k<n;k++){
    const start=mix(a,b,k/n)+.13,end=mix(a,b,(k+1)/n)-.13;
    if(end>start)panelFace(start,end,panelLo,panelHi);
   }
  }
  // Dark recessed crown backing with a moderate broad cyan diffuser and
  // thin flanking rails; stop at existing arch joints.
  // One continuous darker overhead service channel links the actual
  // entrance and seam without adding any signposts or lighting fixtures.
  const finishLink=finishBands.some(f=>f.hero&&f.refined&&a>=f.to-1e-6);
  surface(panels,a,b,14.01,15.99,.20,finishLink?[F63.crownTag,.002,.003]:[.22,.002,.003]);
  // Two shorter frosted inserts per bay, a quiet central channel instead
  // of a continuous bright slab; keep the two thin edge lines subdued.
  for(let k=0;k<2;k++){
   const start=mix(a,b,k/2)+.55,end=mix(a,b,(k+1)/2)-.55;
   surface(spine,start,end,14.77,15.23,.47,[.015,0,.82]);
   surface(spine,start,end,14.46,14.54,.46,[0,0,.16]);
   surface(spine,start,end,15.46,15.54,.46,[0,0,.16]);
   spineSegments++;
  }
  // The same side ribbons now occupy the actual continuous panel grooves.
  // Retain original length/cadence unless a short portal bay needs clipping.
  // Slight inward clearance above the beveled lips, not above the full wall.
  const c=(a+b)/2,sa=Math.max(a+.35,c-SEAM_LIGHT.halfLength),sb=Math.min(b-.35,c+SEAM_LIGHT.halfLength);
  if(sb-sa>=.8)for(const u of SEAM_LIGHT.facets){
   surface(spine,sa,sb,u-SEAM_LIGHT.stripHalf,u+SEAM_LIGHT.stripHalf,SEAM_LIGHT.depth,[0,0,LIGHT_HIERARCHY.sideGain*.80]);
   seamSpans.push({u,start:sa,end:sb});
  }
 }
 // The broad satin face now owns the finish collar, with the original
 // retained rib, neon and foot at its center. At .43m the new face is
 // behind the native luminous inset; no separate colored light strips.
 const finishStart=panels.p.length/3;
 for(const band of finishBands){
  if(band.corrected&&!band.tail){
   const rows=finishRows0365();
   const knots=u=>{
    const f=finishChannelFrame0365(u,band);
    // Keep ordered, non-crossing boundaries as the channels join at the foot.
    const offsets=[-2.85,-1.85,-1.57,-1.33,-1.05,-.77,-.53,0,.53,.77,1.05,1.33,1.57,1.85,2.85];
    return [band.from,...offsets.map(x=>clamp(f.center+x,band.from,band.to)),band.to];
   };
   for(let k=0;k<rows.length-1;k++){
    const u=rows[k],v=rows[k+1],a=knots(u),b=knots(v);
    for(let i=0;i<a.length-1;i++){
     if(a[i+1]-a[i]<1e-8&&b[i+1]-b[i]<1e-8)continue;
     quad(panels,[[a[i],u],[a[i+1],u],[b[i+1],v],[b[i],v]],(s,u)=>finishCollarDepth0365(s,u,band),
      (s,u)=>[F65.bodyTag,satinSpillWeights(s,u,true).arch,.008],(s,u)=>[(s-band.from)/(band.to-band.from),(u-5)/20]);
    }
   }
  }else if(band.detailed&&!band.tail){
   // Sweep the actual groove cross-section along the curved channel
   // path. Both roof turns and the side joints have explicit vertices.
   const us=[5,25];
   for(let u=5;u<25;u+=.25)us.push(u);
   for(const u of F64.joints)us.push(u-.11,u-.025,u,u+.025,u+.11);
   const sorted=[...new Set(us)].sort((a,b)=>a-b);
   for(let k=0;k<sorted.length-1;k++){
    const u=sorted[k],v=sorted[k+1],a=finishCollarKnots0364(u,band),b=finishCollarKnots0364(v,band);
    for(let i=0;i<a.length-1;i++){
     if(a[i+1]-a[i]<1e-8&&b[i+1]-b[i]<1e-8)continue;
     quad(panels,[[a[i],u],[a[i+1],u],[b[i+1],v],[b[i],v]],(s,u)=>finishCollarDepth0364(s,u,band),
      (s,u)=>[F64.bodyTag,satinSpillWeights(s,u,true).arch,.008],(s,u)=>[(s-band.from)/(band.to-band.from),(u-5)/20]);
    }
   }
  }else if(band.detailed){
   surface(panels,band.from,band.to,5,25,(s,u)=>finishCollarDepth0364(s,u,band),(s,u)=>[F64.bodyTag,satinSpillWeights(s,u,true).arch,.008]);
  }else if(band.refined){
   // Explicit longitudinal tessellation at both channel edges. No
   // coincident raised lip overlay or extra ring mesh.
   const center=band.portal+ARCH_PROFILE.centerOffset;
   const knots=band.hero?[band.from,...[-3.0,-1.7,-1.08,-.88,-.62,-.36,-.16,0,.16,.36,.62,.88,1.08,1.7,3.0].map(x=>center+x).filter(x=>x>band.from&&x<band.to),band.to]:[band.from,band.to];
   for(let j=0;j<knots.length-1;j++){
    const a=knots[j],b=knots[j+1];
    surface(panels,a,b,5,25,(s,u)=>finishCollarDepth0363(s,u,band),(s,u)=>[F63.bodyTag,satinSpillWeights(s,u,true).arch,.008],
     (s,u)=>[(s-band.from)/(band.to-band.from),(u-5)/20]);
   }
  }else{
   surface(panels,band.from,band.to,5,25,.43,(s,u)=>[.69,satinSpillWeights(s,u,true).arch,.008],
    (s,u)=>[(s-band.from)/(band.to-band.from),(u-5)/20]);
   for(const [a,b] of [[band.from,Math.min(band.from+.55,band.to)],[Math.max(band.from,band.to-.55),band.to]])
    if(b-a>.01)surface(panels,a,b,5,25,(s,u)=>.43+.32*Math.sin(Math.PI*(s-a)/(b-a)),(s,u)=>[.48,satinSpillWeights(s,u,true).arch,.003],
     (s,u)=>[(s-a)/(b-a),(u-5)/20]);
  }
  if(!band.hero)continue;
  const c=band.refined?finishCrown0363(band.portal):finishCrown0362(band.portal),raw=(s,x,y,u,uv)=>{
   const p=sample(s,x,y);panels.p.push(p.x,p.y,p.z);panels.c.push(band.refined?F63.crownTag:.34,.035,.008);panels.arc.push(s);panels.uv.push(...uv);panels.local.push(u,s);
  };
  const top=(s,u)=>{const [x,y]=c.top(s,u);return [s,x,y,u,[(u-12)/6,1]];};
  const base=(s,u)=>{const [x]=c.top(s,u);
   const bevel=band.refined?.56*Math.pow(Math.abs((u-15)/3),4)+.85*finishSmooth(c.front,c.back,s):0;
   return [s,x,c.bottom+bevel,u,[(u-12)/6,0]];
  };
  const face=(a,b,d,e)=>{for(const v of [a,b,d,a,d,e])raw(...v);};
  // Roof-connected solid fascia: front/back, underside, end returns.
  // It shares the actual physical Satin panel batch and ripple attributes.
  for(let i=0;i<24;i++){
   const a=12+i/4,b=a+.25;
   face(base(c.front,a),base(c.front,b),top(c.front,b),top(c.front,a));
   face(top(c.back,a),top(c.back,b),base(c.back,b),base(c.back,a));
   face(base(c.back,a),base(c.back,b),base(c.front,b),base(c.front,a));
  }
  for(const u of [12,18])face(base(c.front,u),top(c.front,u),top(c.back,u),base(c.back,u));
 }
 const finishVertices=panels.p.length/3-finishStart;
 // Fill exposed transverse rib slots with matching panel faces, leaving longitudinal grooves.
 if(half)for(const p of portals.filter((_,i)=>i%2===1&&i<portals.length-1))for(const [lo,hi] of groups){
  const [a,b]=seamPanelBounds(lo,hi,wide);panelFace(p-1.10,p+2.85,a,b);
 }
 // The profile is mirrored about vertex 15. Use a 2-facet tall inset,
 // with large clipped hexes that follow the swept wall, not a flat card.
 let cellsPerSide=0;
 for(const {hexSide:side,span:[a,b]} of inlayBays){
 const mid=(a+b)/2;
 const p0=localPoint(mid,7,0),p1=localPoint(mid,8,0),p2=localPoint(mid,9,0);
 const h0=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),height=h0+Math.hypot(p2[0]-p1[0],p2[1]-p1[1]);
 const bottom=.62,top=height-.62,r=HEX_RADIUS,h=Math.sqrt(3)*r;
 const xlo=a+1.00,xhi=b-1.00;
  const facet=y=>{const u=y<=h0?7+y/h0:8+(y-h0)/(height-h0);return side<0?u:30-u;};
  const u0=facet(bottom),u1=facet(top);
  // Recess surround: a dark four-sided sloping reveal joining the wall
  // face to the aperture. Keep the original dark panel surface behind it.
  const lo=Math.min(u0,u1),hi=Math.max(u0,u1);
  const edgeLo=side<0?7:21;
  const [outerLo,outerHi]=revealBounds(edgeLo,edgeLo+2,wide);
  const outerA=a-.14,outerB=b+.14;
  const reveal=(s,u)=>{
   const w=clamp(Math.min((s-outerA)/(xlo-outerA),(outerB-s)/(outerB-xhi),(u-outerLo)/(lo-outerLo),(outerHi-u)/(outerHi-hi)),0,1);
   return mix(PANEL_DEPTH.face,PANEL_DEPTH.back,w);
  };
  const dark=[.18,.003,.001];
  surface(panels,outerA,xlo,outerLo,outerHi,reveal,dark);
  surface(panels,xhi,outerB,outerLo,outerHi,reveal,dark);
  surface(panels,xlo,xhi,outerLo,lo,reveal,dark);
  surface(panels,xlo,xhi,hi,outerHi,reveal,dark);
  surface(panels,xlo,xhi,lo,hi,PANEL_DEPTH.back,[.055,0,0]);
  // One continuous swept material surface per window. Pattern coordinates
  // are physical source-space metres, shared across every facet/triangle.
  // No thin edge meshes or overlapping cores can alias or z-fight.
  const meters=u=>{const f=side<0?u:30-u;return f<=8?(f-7)*h0:h0+(f-8)*(height-h0);};
  const pitch=Math.sqrt(3)*r;
  // Same transverse/longitudinal ratio as the road shield, enlarged for wall readability.
  const pitchAcross=wide?SHIELD_WALL_HEX.acrossPitch:pitch,pitchAlong=wide?SHIELD_WALL_HEX.alongPitch:pitch;
  surface(hex,xlo,xhi,Math.min(u0,u1),Math.max(u0,u1),PANEL_DEPTH.hex,[1,0,0],
   (s,u)=>[(meters(u)-height*.5)/pitchAcross,(s-mid)/pitchAlong]);
  const cells=wide?Math.ceil((xhi-xlo)/pitchAlong)*Math.ceil((top-bottom)/pitchAcross):Math.ceil((xhi-xlo)/(1.5*r))*Math.ceil((top-bottom)/pitch);
  cellsPerSide=cells;
 }
 // Additional lower-wall windows, separate from the existing hex fields.
 // Same swept inset/reveal construction, one batched emissive surface.
 if(slash)for(const {hexSide,span:[a,b]} of [...inlayBays].sort((a,b)=>b.hexSide-a.hexSide)){
  const side=-hexSide;
  const edgeLo=side<0?5:23;
  const [outerLo,outerHi]=revealBounds(edgeLo,edgeLo+2,wide);
  const lo=edgeLo+.18,hi=edgeLo+2-.18,xlo=a+1.0,xhi=b-1.0;
  const outerA=a-.14,outerB=b+.14;
  const reveal=(s,u)=>{
   const w=clamp(Math.min((s-outerA)/(xlo-outerA),(outerB-s)/(outerB-xhi),(u-outerLo)/(lo-outerLo),(outerHi-u)/(outerHi-hi)),0,1);
   return mix(hybrid?HYBRID_DEPTH.face:SLASH_PROFILE.face,SLASH_PROFILE.back,w);
  };
  const dark=[.18,.003,.001];
  surface(panels,outerA,xlo,outerLo,outerHi,reveal,dark);
  surface(panels,xhi,outerB,outerLo,outerHi,reveal,dark);
  surface(panels,xlo,xhi,outerLo,lo,reveal,dark);
  surface(panels,xlo,xhi,hi,outerHi,reveal,dark);
  surface(panels,xlo,xhi,lo,hi,SLASH_PROFILE.back,[.055,0,0]);
  // Green vertex channel is a pattern tag, not emitted RGB. Shared hex
  // material distinguishes the two inlays without another draw call.
  surface(hex,xlo,xhi,lo,hi,SLASH_PROFILE.depth,[1,1,0],
   (s,u)=>[(s-xlo)/(xhi-xlo),side<0?(u-lo)/(hi-lo):(hi-u)/(hi-lo)]);
 }
 return {panels,spine,hex,arch,archRanges,finishRibbons,finishVertices,fields:inlayBays.length,slashFields:slash?inlayBays.length:0,cellsPerSide,spineSegments,seamSpans};
}
export function installTwinHexConcept(THREE,tunnel,positionAt,lap,inlayPolicy,fixedDesign=null){
 const module=tunnel.modules[0];
 if(tunnel.modules.length!==1||!module)throw Error("Concept 6 needs one mounted Studio module");
 const wideBays=inlayPolicy?.selectedBays??selectWideInlayBays(module,inlayPolicy);
 const frame=createSourceFrameSampler02897(adaptSourcePosition0281(positionAt,module));
 const selectedGuide=inlayPolicy?.selectedGuide;
 if(!selectedGuide||!Array.isArray(selectedGuide.spans))throw Error("Wide concept requires the full-lap guide plan");
 const guideData=buildWideGuideData(frame,selectedGuide.spans);
 const finishBands=inlayPolicy?.finishBands??[],finishRefined=finishBands.some(b=>b.refined),finishHero=finishBands.find(b=>b.refined&&b.hero);
 const finishDetailed=finishBands.some(b=>b.detailed),finishLitBands=finishBands.filter(b=>b.detailed&&!b.tail),finishCorrected=finishBands.some(b=>b.corrected);
 const data=buildTwinHexData(frame,fixedDesign?{hybrid:true,wide:true,slash:fixedDesign.slashPanels,half:fixedDesign.archCadence==="half",wideBays,finishBands}:undefined),hybridPanels=fixedDesign?null:buildTwinHexData(frame,{hybrid:true}).panels;frame.clear();
 const original=[],nativeObsidian=[],nativeCadence=[];
 tunnel.root.traverse(m=>{
  if(!m.isMesh||!m.geometry||!/^(Tunnel \/ CURVED_RIBS|SKYSHIFT 0\.28\.7 \/ original arch foot graphite L mount|SKYSHIFT 0\.28\.1 \/ original joined amber arch feet)$/.test(m.name))return;
  const g=m.geometry,old=g.index;if(old)throw Error("Studio expected native portal triangle soup: "+m.name);
  const count=g.getAttribute("position").count;
  const trim=fixedDesign&&m.name==="SKYSHIFT 0.28.7 / original arch foot graphite L mount";
  const trimSpill=fixedDesign&&m.name==="SKYSHIFT 0.28.1 / original joined amber arch feet";
  if(trimSpill){
   const pos=g.getAttribute("position");
   const aligned=alignWideFootEmitter0356(count,frame,(i,v)=>pos.setXYZ(i,v.x,v.y,v.z));
   g.setAttribute("trackS",new THREE.BufferAttribute(aligned.stations,1));pos.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
  }
  if(trim){
   // Seat the retained upright backing behind the same rib, no wider than
   // the structural portal. The already-removed floor plate stays removed.
   const pos=g.getAttribute("position"),station=new Float32Array(count);
   for(const [pi,portal] of portals.entries())for(const [si,side] of [-1,1].entries()){
    const base=pi*24+si*12,a=portal,b=Math.min(portal+2.1,368);
    station.fill(portal,base,base+12);
    const uv=[[a,4],[a,5],[b,5],[a,4],[b,5],[b,4]];
    for(const [j,[s,u]] of uv.entries()){
     const [x,y]=wideArchFootPoint0356(s,side,u,.36),v=frame(s,x,y);
     pos.setXYZ(base+6+j,v.x,v.y,v.z);station[base+6+j]=s;
    }
   }
   g.setAttribute("trackS",new THREE.BufferAttribute(station,1));pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  }
  nativeCadence.push({m,g,old,half:new THREE.BufferAttribute(trim?wideFootMountIndices0353(count):trimSpill?wideFootEmitterIndices0354(count):halfPortalIndices(count),1),count,trim,trimSpill});
 });
 frame.clear();
 if(nativeCadence.length!==3)throw Error("Studio expected rib, foot mount and foot emitter; got "+nativeCadence.map(x=>x.m.name).join(", "));
 // The native rib PBR coat shares its original geometry. Swap every user
 // together to preserve the same material/optical response and draw count.
 const rib=nativeCadence.find(r=>r.m.name==="Tunnel / CURVED_RIBS");
 rib.users=[];tunnel.root.traverse(m=>{if(m.isMesh&&m.geometry===rib.g)rib.users.push(m);});
 let smoothRib=null,smoothRibHalf=null;
 function applyNativeCadence(half,smooth=false){
  if(smooth&&!smoothRib){
   const data=smoothVaultRibData(rib.g,frame);smoothRib=new THREE.BufferGeometry();
   for(const [k,a] of Object.entries(rib.g.attributes))smoothRib.setAttribute(k,new THREE.BufferAttribute(new a.array.constructor(data[k]),a.itemSize,a.normalized));
   smoothRib.computeVertexNormals();smoothRib.computeBoundingSphere();smoothRibHalf=new THREE.BufferAttribute(fixedDesign?wideRibFootIndices0356(smoothRib.getAttribute("position").count):halfPortalIndices(smoothRib.getAttribute("position").count),1);frame.clear();
  }
  for(const user of rib.users)user.geometry=smooth?smoothRib:rib.g;
  for(const r of nativeCadence){
   const g=r.m.geometry,index=half?(r===rib&&smooth?smoothRibHalf:r.half):r.old;
   if(g.index!==index)g.setIndex(index);
  }
 }
 // The angular shell replaces every native tunnel layer except deck-edge
 // emitters. Do not retain curved ribs or floating native fixtures.
 tunnel.root.traverse(m=>{if(m.isMesh&&!/native straight ONLY cyan edge inlays|Studio \/ Pink hex wall insert/i.test(m.name))nativeObsidian.push({m,visible:m.visible});});
 tunnel.root.traverse(m=>{
  if(m.isMesh&&["Tunnel / HARDSURFACE_PANELS","Tunnel / STRUCTURAL_CONDUITS","SKYSHIFT 0.26.0 P2 / true physical panel"].includes(m.name))original.push({m,visible:m.visible});
 });
 if(!original.some(o=>o.m.name==="Tunnel / HARDSURFACE_PANELS")||!original.some(o=>o.m.name.endsWith("physical panel")))throw Error("Concept 6 original panel and coat not found");
 const reflectionMap=original.find(o=>o.m.name.endsWith("physical panel"))?.m.material?.envMap;
 if(!reflectionMap)throw Error("Hybrid needs existing genuine tunnel PMREM");
 const U={};
 for(const k of ["Primary","Secondary","Highlight"])for(const t of ["From","To"])U["uTwin"+k+t]={value:new THREE.Color()};
 Object.assign(U,{uTwinFront:{value:-10000},uTwinActive:{value:0},uTwinLap:{value:lap},
  uTwinRich0352:{value:0},uTwinSurfaceSat:{value:1},uTwinSourceSat:{value:1},uTwinCore:{value:1},uTwinHalo:{value:1},uTwinRoughResponse:{value:1},uTwinMetalResponse:{value:1},uTwinSpecResponse:{value:1},uTwinHalf:{value:0},uTwinWide:{value:0},uTwinSlash:{value:0},uTwinObsidian:{value:0},uTwinHybrid:{value:0},uTwinCold:{value:0},uTwinWarm:{value:0},uTwinRough:{value:.88},uTwinMetal:{value:.38},uTwinSpec:{value:.32},uTwinArch:{value:1},uTwinCrown:{value:1},uTwinSpine:{value:1},uTwinHex:{value:1}});
 const compiled=[0,0,0,0,0];
 const names=["Studio 1.3 / Broad satin panels","Studio 1.3 / Crown spine","Studio 1.3 / Twin hex cores","Studio 1.3.5 / Unified arch neon","Studio Wide / Harmonized seam guide"];
 function geometry(a,i){
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(a.p,3));
  g.setAttribute("color",new THREE.Float32BufferAttribute(a.c,3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(a.uv,2));
  g.setAttribute("twinLocal",new THREE.Float32BufferAttribute(a.local,2));
  if(i===0)g.computeVertexNormals();
  g.setAttribute("twinArc",new THREE.Float32BufferAttribute(a.arc.map(s=>module.start+s*module.meters/module.sourceMeters),1));
  g.computeBoundingSphere();return g;
 }
 const alternateGeometry=hybridPanels?geometry(hybridPanels,0):null;
 const slashGeometries=new Map();let wideShared=null,wideArchHalf=null;
 function ensureWide(slash,half){
  if(fixedDesign){wideShared??=[conceptGeometries[1],conceptGeometries[3]];return [conceptGeometries[0],conceptGeometries[2],...wideShared];}
  const key=Number(slash)+2*Number(half);
  if(!slashGeometries.has(key)){
   const extra=buildTwinHexData(frame,{hybrid:true,slash,half,wide:true,wideBays});frame.clear();
   wideShared??=[geometry(extra.spine,1),geometry(extra.arch,3)];
   slashGeometries.set(key,[geometry(extra.panels,0),geometry(extra.hex,2)]);
  }
  return [...slashGeometries.get(key),...wideShared];
 }
 let obsidianData=null,obsidianGeometry=null;
 function ensureObsidian(){if(!obsidianGeometry){obsidianData=buildObsidianData(frame);frame.clear();obsidianGeometry=[geometry(obsidianData.panels,0),geometry(obsidianData.spine,1),geometry(obsidianData.arch,3)];}}
 const meshes=[data.panels,data.spine,data.hex,data.arch,guideData].map((a,i)=>{
  const g=geometry(a,i);
  const mat=i===0?new THREE.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,roughness:.88,metalness:.38,clearcoat:.10,clearcoatRoughness:.85}):new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false,...(i===3?{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}:{})});
  mat.onBeforeCompile=shader=>{
   const common="#include <common>",begin="#include <begin_vertex>",color="#include <color_fragment>",out="#include <opaque_fragment>";
   shader.vertexShader=shader.vertexShader.replace(common,common+"\nattribute float twinArc; attribute vec2 twinLocal; varying float vTwinArc; varying vec2 vTwinUV,vTwinLocal;").replace(begin,begin+"\nvTwinArc=twinArc;vTwinUV=uv;vTwinLocal=twinLocal;");
   shader.fragmentShader=shader.fragmentShader.replace(common,common+"\nvarying float vTwinArc; varying vec2 vTwinUV,vTwinLocal;\nuniform vec3 uTwinPrimaryFrom,uTwinPrimaryTo,uTwinSecondaryFrom,uTwinSecondaryTo,uTwinHighlightFrom,uTwinHighlightTo;\nuniform float uTwinFront,uTwinActive,uTwinLap,uTwinRough,uTwinMetal,uTwinSpec,uTwinArch,uTwinCrown,uTwinSpine,uTwinHex,uTwinHalf,uTwinWide,uTwinSlash,uTwinObsidian,uTwinHybrid,uTwinCold,uTwinWarm,uTwinRich0352,uTwinSurfaceSat,uTwinSourceSat,uTwinCore,uTwinHalo,uTwinRoughResponse,uTwinMetalResponse,uTwinSpecResponse;\n"+STUDIO_INLAY_GLSL+"\n"+wideDistanceGLSL(wideBays));
   const terms=[
    "float twinSigned=mod(vTwinArc-uTwinFront+.5*uTwinLap,uTwinLap)-.5*uTwinLap;",
    "float twinMix=uTwinActive*(1.0-smoothstep(-66.0,66.0,twinSigned));",
    "vec3 twinPrimary=mix(uTwinPrimaryFrom,uTwinPrimaryTo,twinMix);",
    "vec3 twinSecondary=mix(uTwinSecondaryFrom,uTwinSecondaryTo,twinMix);",
    "vec3 twinHighlight=mix(uTwinHighlightFrom,uTwinHighlightTo,twinMix);",
    "vec3 twinW=diffuseColor.rgb;",
    i===0?"float chromaticRoof=smoothstep(9.0,13.0,vTwinLocal.x)*(1.0-smoothstep(17.0,21.0,vTwinLocal.x)); vec3 chromaticBody=mix(chromaticSatinHue(twinPrimary),chromaticSatinHue(twinSecondary),mix(.18+.64*chromaticRoof,mix("+RICH_CHROMATIC_0352.wallSecondaryMix.toFixed(3)+","+RICH_CHROMATIC_0352.roofSecondaryMix.toFixed(3)+",chromaticRoof),uTwinRich0352)); diffuseColor.rgb=(vec3(.008,.011,.019)+uTwinWide*chromaticBody*mix(mix("+CHROMATIC_SATIN.wallTint.toFixed(3)+","+CHROMATIC_SATIN.roofTint.toFixed(3)+",chromaticRoof),mix("+RICH_CHROMATIC_0352.wallTint.toFixed(3)+","+RICH_CHROMATIC_0352.roofTint.toFixed(3)+",chromaticRoof),uTwinRich0352))*twinW.r;":i===1?"float seamMarker=1.0-step(.12,min(abs(vTwinLocal.x-11.0),abs(vTwinLocal.x-19.0))); diffuseColor.rgb=studioChroma(studioLinearInlay(vTwinUV,mix(twinSecondary,mix(twinSecondary,vec3(1.0),.88),uTwinObsidian*step(.5,twinW.r)),twinW.b*mix(2.35,3.10,uTwinObsidian)*mix(1.0,"+SEAM_LIGHT.hdrGain.toFixed(2)+",seamMarker)),uTwinSourceSat);":i===2?"diffuseColor.rgb=studioChroma(twinW.g>.5?studioSlashInlay(vTwinUV,twinHighlight):(uTwinWide>.5?studioShieldWallHex(vTwinUV,twinHighlight):studioHexInlay(vTwinUV,twinHighlight)+uTwinHybrid*studioHexGlass(vTwinUV,twinHighlight)),uTwinSourceSat);":i===4?"diffuseColor.rgb=studioChroma(studioGuideInlay(vTwinUV,twinHighlight),uTwinSourceSat);":"diffuseColor.rgb=studioChroma(studioArchInlay(vTwinUV.x,twinPrimary,uTwinHybrid),uTwinSourceSat);"
   ];
   if(i!==0)terms.push("diffuseColor.rgb*=1.0+uTwinWide*"+CHROMATIC_SATIN.sourcePulseGain.toFixed(3)+"*chromaticSatinPulse(twinSigned,uTwinActive);");
   if(i===0&&finishRefined)terms.push("float hgBody0363=step(1.5,twinW.r),hgCrown0363=step(2.5,twinW.r); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.020,.026,.034),vec3(.010,.014,.020),hgCrown0363),hgBody0363);");
   if(i===0&&finishDetailed)terms.push(`
    // Quiet neutral service panels, not another emissive decoration.
    float hgJointD0364=min(min(abs(vTwinLocal.x-8.0),abs(vTwinLocal.x-11.0)),min(abs(vTwinLocal.x-19.0),abs(vTwinLocal.x-22.0)));
    float hgJointAA0364=max(fwidth(hgJointD0364),.004);
    float hgJoint0364=1.0-smoothstep(.025,.10+hgJointAA0364,hgJointD0364);
    float hgLipD0364=min(abs(vTwinUV.x-.055),abs(vTwinUV.x-.945));
    float hgLip0364=1.0-smoothstep(.012,.036+fwidth(hgLipD0364),hgLipD0364);
    vec3 hgBase0364=mix(${finishCorrected?"vec3(.024,.030,.039)":"vec3(.032,.041,.052)"},vec3(.014,.019,.027),hgCrown0363);
    vec3 hgDetail0364=hgBase0364*(1.0-.54*hgJoint0364*(1.0-hgCrown0363))+vec3(.011,.013,.016)*hgLip0364*(1.0-hgCrown0363);
    diffuseColor.rgb=mix(diffuseColor.rgb,hgDetail0364,hgBody0363);
   `);
   if(i===3&&finishCorrected&&finishLitBands.length)terms.push(`
    // UV.x is now the physical signed distance within ONE diffuser.
    // Reuse native core/halo width and coverage, not a squeezed double mask.
    float hgRibbon0365=step(1.5,twinW.r),hgSecond0365=step(2.5,twinW.r);
    float hgSplit0365=smoothstep(5.0,8.0,vTwinLocal.x)*(1.0-smoothstep(22.0,25.0,vTwinLocal.x));
    float hgGain0365=mix(${F65.mainGain.toFixed(3)},${F65.secondaryGain.toFixed(3)}*hgSplit0365,hgSecond0365);
    vec3 hgNeon0365=studioChroma(studioArchInlay(vTwinUV.x,mix(twinPrimary,twinHighlight,hgSecond0365),uTwinHybrid)*hgGain0365,uTwinSourceSat);
    diffuseColor.rgb=mix(diffuseColor.rgb,hgNeon0365,hgRibbon0365);
   `);
   else if(i===3&&finishLitBands.length)terms.push(`
    float hgLocal0364=step(1.5,twinW.r);
    float hgSplit0364=smoothstep(5.0,8.0,vTwinLocal.x)*(1.0-smoothstep(22.0,25.0,vTwinLocal.x));
    float hgOffset0364=${F64.channelOffset.toFixed(3)}*hgSplit0364;
    vec3 hgPrimary0364=studioArchInlay((vTwinUV.x+hgOffset0364)*mix(1.0,1.28,hgSplit0364),twinPrimary,uTwinHybrid);
    vec3 hgSecondary0364=studioArchInlay((vTwinUV.x-hgOffset0364)*1.28,twinHighlight,uTwinHybrid);
    vec3 hgDouble0364=studioChroma(hgPrimary0364*mix(1.0,${F64.mainGain.toFixed(3)},hgSplit0364)+hgSecondary0364*${F64.secondaryGain.toFixed(3)}*hgSplit0364,uTwinSourceSat);
    diffuseColor.rgb=mix(diffuseColor.rgb,hgDouble0364,hgLocal0364);
   `);
   else if(i===3&&finishHero)terms.push(`
    float hgLocal0363=1.0-step(1.62,abs(vTwinLocal.y-${(finishHero.portal+ARCH_PROFILE.centerOffset).toFixed(3)}));
    float hgSplit0363=smoothstep(5.0,8.0,vTwinLocal.x)*(1.0-smoothstep(22.0,25.0,vTwinLocal.x));
    float hgOffset0363=${F63.channelOffset.toFixed(3)}*hgSplit0363;
    vec3 hgPrimary0363=studioArchInlay((vTwinUV.x+hgOffset0363)*mix(1.0,1.22,hgSplit0363),twinPrimary,uTwinHybrid);
    vec3 hgSecondary0363=studioArchInlay((vTwinUV.x-hgOffset0363)*1.22,twinHighlight,uTwinHybrid);
    vec3 hgDouble0363=studioChroma(hgPrimary0363*mix(1.0,${F63.mainGain.toFixed(3)},hgSplit0363)+hgSecondary0363*${F63.secondaryGain.toFixed(3)}*hgSplit0363,uTwinSourceSat);
    diffuseColor.rgb=mix(diffuseColor.rgb,hgDouble0363,hgLocal0363);
   `);
   shader.fragmentShader=shader.fragmentShader.replace(color,color+"\n"+terms.join("\n"));
   if(i===0){
    // Native physical satin surface with a bounded analytic source-response
    // approximation. No actual lamp count or PMREM recapture. Smooth panel
    // edge shadow and normal/view-dependent soft metallic sheen.
    shader.fragmentShader=shader.fragmentShader.replace(out,`
     vec2 edgeDist=min(vTwinUV,1.0-vTwinUV);
     float edgeWidth=min(edgeDist.x,edgeDist.y);
     float edgeAA=max(fwidth(edgeWidth),.002);
     float bevel=smoothstep(0.0,.062+edgeAA,edgeWidth);
     float resolved=1.0-smoothstep(.018,.075,edgeAA);
     float facing=clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
     float grazing=pow(1.0-facing,2.0);
     float satinLobe=pow(max(facing,.001),mix(8.0,1.3,uTwinRough));
     float crownMask=step(12.0,vTwinLocal.x)*step(vTwinLocal.x,18.0);
     float hexLo=mix(165.0,207.0,step(15.0,vTwinLocal.x));
     float hexHi=mix(189.5,231.5,step(15.0,vTwinLocal.x));
     float hexDS=mix(max(max(hexLo-vTwinLocal.y,0.0),vTwinLocal.y-hexHi),wideInlayDistance(vTwinLocal.y,vTwinLocal.x<15.0?-1.0:1.0),uTwinWide);
     float hexDU=min(max(max(7.0-vTwinLocal.x,0.0),vTwinLocal.x-9.0),max(max(21.0-vTwinLocal.x,0.0),vTwinLocal.x-23.0));
     float hexFalloff=exp(-pow(hexDS/2.6,2.0)-pow(hexDU/.60,2.0));
     // Palette-normalized but bounded soft surface response from each
     // enabled fixture family. No global colored ambient or extra lights.
     float halfArchD=1000.0;
     ${halfArchDistanceGLSL}
     float halfArchWash=exp(-pow(halfArchD/3.8,2.0))*.148+exp(-pow(halfArchD/8.0,2.0))*.009;
     vec3 archWash=studioEnergy(twinPrimary)*mix(twinW.g,halfArchWash,uTwinHalf)*mix(uTwinArch,uTwinCrown,crownMask);
     vec3 spineTint=mix(twinSecondary,mix(twinSecondary,vec3(1.0),.72),uTwinObsidian*step(13.0,vTwinLocal.x)*step(vTwinLocal.x,17.0));
     vec3 spineWash=studioEnergy(spineTint)*twinW.b*uTwinSpine;
     vec3 hexWash=studioEnergy(twinHighlight)*hexFalloff*.029*uTwinHex*mix(.24,1.0,smoothstep(.15,.80,twinW.r));
     float slashLo=mix(${SLASH_SPANS.left[0].toFixed(1)},${SLASH_SPANS.right[0].toFixed(1)},step(15.0,vTwinLocal.x));
     float slashHi=mix(${SLASH_SPANS.left[1].toFixed(1)},${SLASH_SPANS.right[1].toFixed(1)},step(15.0,vTwinLocal.x));
     float slashDS=mix(max(max(slashLo-vTwinLocal.y,0.0),vTwinLocal.y-slashHi),wideInlayDistance(vTwinLocal.y,vTwinLocal.x<15.0?1.0:-1.0),uTwinWide);
     float slashDU=min(max(max(5.0-vTwinLocal.x,0.0),vTwinLocal.x-7.0),max(max(23.0-vTwinLocal.x,0.0),vTwinLocal.x-25.0));
     vec3 slashWash=studioEnergy(twinHighlight)*exp(-pow(slashDS/2.6,2.0)-pow(slashDU/.65,2.0))*.020*uTwinSlash;
     vec3 wash=(archWash+spineWash+hexWash+slashWash)*mix(1.0,${RICH_CHROMATIC_0352.localWashGain.toFixed(3)},uTwinRich0352);
     vec3 satinBase=diffuseColor.rgb*(.72+.28*facing);
     // A single traveling, colored pulse and bounded wake on the existing satin face.
     // No extra pass, white flash, new geometry or independent wave timer.
     satinBase+=uTwinWide*chromaticBody*(${CHROMATIC_SATIN.frontEnergy.toFixed(3)}*chromaticSatinPulse(twinSigned,uTwinActive)+${CHROMATIC_SATIN.afterglowEnergy.toFixed(3)}*chromaticSatinTrail(twinSigned,uTwinActive))*(.72+.28*facing);
     vec3 softSpec=wash*(.22+.78*uTwinSpec)*(.30+.70*uTwinMetal)*(satinLobe+.65*grazing)*uTwinRoughResponse*uTwinMetalResponse*uTwinSpecResponse;
     // Bounded satin response only where a fixture already lights the face.
     vec3 grazingSatin=wash*.16*pow(1.0-facing,3.0)*uTwinSpec;
     float edgeSheen=exp(-pow(abs(edgeWidth-.054)/.026,2.0));
     // Hybrid uses the native captured GGX-filtered environment, plus
     // a bounded view-dependent satin lobe keyed to the live wave colors.
     // Local highlights follow the actual illuminated bevels, not ambient.
     float lobe=pow(max(facing,.001),mix(12.0,3.0,uTwinRough));
     vec3 hybridLocal=(archWash*uTwinWarm+spineWash*uTwinCold)*(.25+.50*lobe+.35*grazing)*uTwinSpec*uTwinMetal*uTwinRoughResponse*uTwinMetalResponse*uTwinSpecResponse;
     vec3 hybridShoulder=wash*edgeSheen*resolved*.24;
     ${finishRefined?"vec3 hgPbr0363=outgoingLight;":""}
     outgoingLight=studioChroma((satinBase+wash+softSpec+grazingSatin+wash*.19*edgeSheen*resolved+uTwinHybrid*(hybridLocal+hybridShoulder)+outgoingLight*mix(.12,.55,uTwinHybrid))*mix(1.0,mix(.19,1.0,bevel),resolved),uTwinSurfaceSat);
     ${finishRefined?`vec3 hgSatin0363=diffuseColor.rgb*(.76+.24*facing)+hgPbr0363*.22+wash*${(finishCorrected?F65:finishDetailed?F64:F63).washGain.toFixed(3)}*(.72+.28*grazing);
     ${finishDetailed?(finishCorrected?"hgSatin0363+=vec3(.009,.011,.014)*hgLip0364*(.45+.55*grazing)*(1.0-hgCrown0363);":"hgSatin0363+=vec3(.014,.017,.021)*hgLip0364*(.45+.55*grazing)*(1.0-hgCrown0363);"):""}
     outgoingLight=mix(outgoingLight,hgSatin0363,hgBody0363);`:""}
    `+"\n"+out);
   }
   Object.assign(shader.uniforms,U);compiled[i]++;
  };
  mat.customProgramCacheKey=()=>"studio-twin-hex-1324-"+i+"-"+wideBays.map(b=>b.portal+":"+b.hexSide).join(",")+(finishRefined?(finishCorrected?"-finish0365-":finishDetailed?"-finish0364-":"-finish0363-")+(finishHero?.portal??"exit"):"");
  const mesh=new THREE.Mesh(g,mat);mesh.name=names[i];if(i===3)mesh.renderOrder=3;mesh.visible=false;tunnel.root.add(mesh);return mesh;
 });
 const conceptGeometries=meshes.map(m=>m.geometry),conceptGeometry=conceptGeometries[0];
 // Inspect the mounted pattern buffers rather than just the requested plan.
 function inlayGeometrySides(){
  const g=meshes[2].geometry,local=g.getAttribute("twinLocal"),color=g.getAttribute("color");
  const counts={hex:{left:0,right:0},slash:{left:0,right:0}};
  for(let i=0;i<local.count;i++)counts[color.getY(i)>.5?"slash":"hex"][local.getX(i)<15?"left":"right"]++;
  return counts;
 }
 // Racing keeps only mounted typed GPU buffers, not alternate lab data.
 if(fixedDesign)for(const a of [data.panels,data.spine,data.hex,data.arch,guideData])for(const k of ["p","c","arc","uv","local"])a[k]=[];
 let active=false,stage=0,hybrid=false,obsidian=false,half=false,slash=false,wide=false;
 function restoreObsidian(){if(!obsidian)return;for(const o of nativeObsidian)o.m.visible=o.visible;obsidian=false;}
 const updateWave=wave=>{
  stage=wave.shaderBaseStage;
  for(const role of ["primary","secondary","highlight"]){
   const p=zoneRolePair(wave,role,true),key=role[0].toUpperCase()+role.slice(1);
   U["uTwin"+key+"From"].value.setHex(p.from);U["uTwin"+key+"To"].value.setHex(p.to);
   U.uTwinFront.value=p.front;U.uTwinActive.value=p.active;
  }
 };
 // Smoke-test diagnostic on the actual mounted (including deformed Wide)
 // buffers. Shoot through the road-side view toward three distinct portions
 // of each selected ribbon. Panel material is DoubleSide; any earlier
 // panel hit is real geometric occlusion, not a checkbox/uniform assertion.
 function seamVisibility(){
  const g=meshes[1].geometry,local=g.getAttribute("twinLocal"),pos=g.getAttribute("position"),arc=g.getAttribute("twinArc");
  const ray=new THREE.Raycaster(),samples=[];
  tunnel.root.updateMatrixWorld(true);
  for(const u of SEAM_LIGHT.facets){
   const spans=data.seamSpans.filter(x=>x.u===u).sort((a,b)=>Math.abs((a.start+a.end)/2-125)-Math.abs((b.start+b.end)/2-125));
   const span=spans[0];
   if(!span)throw Error("Missing seam span");
   for(const fraction of [.20,.50,.80]){
    const targetS=mix(span.start,span.end,fraction);let idx=-1,best=Infinity;
    for(let i=0;i<pos.count;i+=3){
     const f=(local.getX(i)+local.getX(i+1)+local.getX(i+2))/3;
     if(Math.abs(f-u)>SEAM_LIGHT.stripHalf+1e-4)continue;
     const s=(local.getY(i)+local.getY(i+1)+local.getY(i+2))/3;
     if(s<span.start||s>span.end)continue;
     const error=Math.abs(s-targetS);if(error<best){best=error;idx=i;}
    }
    if(idx<0)throw Error("Missing seam triangle");
    const point=new THREE.Vector3();
    for(let j=idx;j<idx+3;j++)point.add(new THREE.Vector3().fromBufferAttribute(pos,j));
    point.multiplyScalar(1/3).applyMatrix4(meshes[1].matrixWorld);
    const station=(arc.getX(idx)+arc.getX(idx+1)+arc.getX(idx+2))/3;
    const origin=positionAt(station-8,0,3.8),from=new THREE.Vector3(origin.x,origin.y,origin.z),delta=point.clone().sub(from),distance=delta.length();
    ray.set(from,delta.normalize());ray.near=0;ray.far=Math.max(0,distance-.035);
    const hits=ray.intersectObject(meshes[0],false);
    samples.push({u,fraction,station,triangle:idx/3,clear:hits.length===0,obstacle:hits[0]?.distance??null});
   }
  }
  return samples;
 }
 // Explicit smoke-only ray audit on the mounted, Wide-deformed CPU
 // geometry at rest. Test both sides and crown, from perpendicular and
 // approach views. Does not claim GPU wave displacement visibility.
 function finishVisibility(){
  if(!finishCorrected||!data.finishRibbons.length)return [];
  const g=meshes[3].geometry,local=g.getAttribute("twinLocal"),uv=g.getAttribute("uv"),arc=g.getAttribute("twinArc"),pos=g.getAttribute("position");
  const ray=new THREE.Raycaster(),samples=[];
  tunnel.root.updateMatrixWorld(true);
  for(const ribbon of data.finishRibbons)for(const u of [8,11,15,19,22]){
   let idx=-1,best=Infinity;
   for(let i=ribbon.start;i<ribbon.start+ribbon.count;i++){
    const error=Math.abs(local.getX(i)-u)*10+Math.abs(uv.getX(i));
    if(error<best){best=error;idx=i;}
   }
   if(idx<0||best>1e-4)throw Error("Missing mounted Hyper Gate core sample");
   const point=new THREE.Vector3().fromBufferAttribute(pos,idx).applyMatrix4(meshes[3].matrixWorld),station=arc.getX(idx);
   for(const [lead,lateral] of [[0,0],[20,-4],[20,4]]){
    const s=((station-lead)%lap+lap)%lap,o=positionAt(s,lateral,8);
    const from=new THREE.Vector3(o.x,o.y,o.z),delta=point.clone().sub(from),distance=delta.length();
    ray.set(from,delta.normalize());ray.near=0;ray.far=Math.max(0,distance-.045);
    const hits=ray.intersectObjects([meshes[0],rib.m],false);
    samples.push({portal:finishLitBands[0].portal,channel:ribbon.channel,u,lead,lateral,clear:hits.length===0,obstacle:hits[0]?.object.name??null,distanceToCore: hits.length?distance-hits[0].distance:null});
   }
  }
  return samples;
 }
 return {focusStation:module.start+125*module.meters/module.sourceMeters,updateWave,seamVisibility,finishVisibility,restoreObsidian,
  setRichAtmosphere(on){U.uTwinRich0352.value=on?1:0;U.uTwinSurfaceSat.value=on?RICH_CHROMATIC_0352.tunnelSaturation/1.12:1;},
  apply(on,design){
   const nextObsidian=on&&isObsidian(design.concept);
   if(!nextObsidian)restoreObsidian();
   if(nextObsidian)ensureObsidian();
   obsidian=nextObsidian;active=on;hybrid=on&&isHybrid(design.concept);
   U.uTwinObsidian.value=obsidian?1:0;
   wide=on&&design.concept==="wide-vault";
    half=wide&&design.archCadence==="half";
   slash=wide&&design.slashPanels;
   applyNativeCadence(half,wide);const extra=wide?ensureWide(slash,half):null;U.uTwinWide.value=wide?1:0;U.uTwinHalf.value=half?1:0;U.uTwinSlash.value=slash&&design.lights.conceptSlash?design.sourceGain:0;
   U.uTwinHybrid.value=hybrid?1:0;U.uTwinCold.value=hybrid&&design.lights.coldGGX?1:0;U.uTwinWarm.value=hybrid&&design.lights.warmGGX?1:0;
   meshes[0].geometry=obsidian?obsidianGeometry[0]:extra?extra[0]:hybrid?alternateGeometry:conceptGeometry;
   meshes[2].geometry=wide?extra[1]:conceptGeometries[2];
   meshes[1].geometry=obsidian?obsidianGeometry[1]:extra?extra[2]:conceptGeometries[1];
   meshes[3].geometry=obsidian?obsidianGeometry[2]:extra?extra[3]:conceptGeometries[3];
   if(wide){wideArchHalf??=new THREE.BufferAttribute(finishCorrected?finishArchIndices0365(data.archRanges):halfPortalIndices(meshes[3].geometry.getAttribute("position").count),1);meshes[3].geometry.setIndex(half?wideArchHalf:null);}
   const material=meshes[0].material,map=hybrid?reflectionMap:null;
   if(material.envMap!==map){material.envMap=map;material.needsUpdate=true;}
   material.envMapIntensity=hybrid&&design.lights.pmrem?design.material.tunnelPmrem*.55:0;
   U.uTwinSurfaceSat.value=design.material.tunnelSaturation/1.12;U.uTwinSourceSat.value=design.material.sourceSaturation/(hybrid?1.20:1.12);
   U.uTwinCore.value=design.material.neonCore;U.uTwinHalo.value=design.material.neonHalo;
   // Neutral at approved defaults, stronger controllable response away from them.
   U.uTwinRoughResponse.value=(1.1-design.material.tunnelRoughness)/(1.1-(hybrid?.69:.82));
   U.uTwinMetalResponse.value=(.25+design.material.tunnelMetalness)/(.25+(hybrid?.56:.42));
   U.uTwinSpecResponse.value=(.15+design.material.tunnelDirectSpecular)/(.15+(hybrid?.55:.40));
   U.uTwinRough.value=design.material.tunnelRoughness;U.uTwinMetal.value=design.material.tunnelMetalness;U.uTwinSpec.value=design.material.tunnelDirectSpecular;
   U.uTwinArch.value=design.lights.arch?design.sourceGain:0;U.uTwinCrown.value=design.lights.crown?design.sourceGain:0;U.uTwinSpine.value=design.lights.conceptSpine?design.sourceGain:0;U.uTwinHex.value=design.lights.conceptHex?design.sourceGain:0;
   if(meshes[0].material.isMeshPhysicalMaterial){meshes[0].material.roughness=U.uTwinRough.value;meshes[0].material.metalness=U.uTwinMetal.value;}
   for(const o of original)o.m.visible=on?false:o.visible;
   if(obsidian)for(const o of nativeObsidian)o.m.visible=false;
   meshes[0].visible=on&&design.lights.conceptSurface;
   meshes[1].visible=on&&design.lights.conceptSpine;
   meshes[2].visible=on&&!obsidian&&(!wide||wideBays.length>0)&&(design.lights.conceptHex||(slash&&design.lights.conceptSlash));
   meshes[3].visible=on&&(design.lights.arch||design.lights.crown);
   meshes[4].visible=wide&&design.lights.guide&&guideData.spans.length>0;
  },
  stats:()=>({active,stage,finishArchitecture:{bands:finishBands,vertices:data.finishVertices,sharedPanelBatch:true,sharedNativeNeon:true,refined:finishRefined,dualChannel:!!finishHero||finishLitBands.length>0,bodyTag:finishRefined?F63.bodyTag:null,washGain:finishRefined?(finishCorrected?F65:finishDetailed?F64:F63).washGain:null,detailed:finishDetailed,corrected:finishCorrected,separateRibbons:data.finishRibbons.map(a=>({channel:a.channel,vertices:a.count})),archRanges:data.archRanges.map(a=>({...a})),lensClearance:finishCorrected?F65.lensClearance:null,channelSeparation:finishLitBands.length?2*F64.channelOffset:null,crownContinuity:!!finishHero&&finishDetailed,matchingExit:finishLitBands.some(b=>!b.hero)},smoothVault:{enabled:wide,profile:SMOOTH_VAULT,archVertices:meshes[3].geometry.getAttribute("position").count,ribVertices:rib.m.geometry.getAttribute("position").count,ribCoatShared:rib.users.every(m=>m.geometry===rib.m.geometry),addedDrawBatches:0},chromatic:{enabled:wide,profile:CHROMATIC_SATIN,richAtmosphere:U.uTwinRich0352.value,richProfile:RICH_CHROMATIC_0352,front:U.uTwinFront.value,waveActive:U.uTwinActive.value,primaryFrom:U.uTwinPrimaryFrom.value.getHex(),primaryTo:U.uTwinPrimaryTo.value.getHex(),secondaryFrom:U.uTwinSecondaryFrom.value.getHex(),highlightFrom:U.uTwinHighlightFrom.value.getHex(),addedLights:0,addedPasses:0},inlayGeometrySides:inlayGeometrySides(),wallHex:{profile:wide?"shield-hollow":"original",...(wide?SHIELD_WALL_HEX:{})},guide:{active:meshes[4].visible,facets:[...WIDE_GUIDE_SEAM.facets],spans:guideData.spans,vertices:meshes[4].geometry.getAttribute("position").count,colorRole:"highlight",glow:"shared-hex-stroke",policy:"relaxed-grade-chord-accent-exclusion",cadence:"half-lap",eligibleCount:selectedGuide.eligibleCount,newDrawBatches:meshes[4].visible?1:0},cadence:{alignedFoot:wide&&half&&nativeCadence.some(r=>r.trimSpill&&r.m.geometry.getAttribute("trackS")),trimmedRibFoot:wide&&half&&!!fixedDesign&&rib.m.geometry.index?.count===HALF_ARCH_PORTALS.length*(372-12),trimmedFootSpill:wide&&half&&nativeCadence.some(r=>r.trimSpill),trimmedFloorMount:wide&&half&&nativeCadence.some(r=>r.trim),mode:half?"half":"full",sourceArches:portals.length,drawnArches:half?HALF_ARCH_PORTALS.length:portals.length,indexCount:meshes[3].geometry.index?.count??meshes[3].geometry.getAttribute("position").count,footUnchanged:!half,nativeBatches:nativeCadence.map(r=>({name:r.m.name,full:r.m.geometry.getAttribute("position").count,drawn:r.m.geometry.index?.count??r.m.geometry.getAttribute("position").count}))},slash:{active:slash,fields:slash?wideBays.length:0,spans:SLASH_SPANS,bays:wide?wideBays:[],strokes:SLASH_PROFILE.count,gain:U.uTwinSlash.value,sharedBatch:true},obsidian:{active:obsidian,profile:OBSIDIAN_STYLE,allocated:!!obsidianGeometry,fixtures:obsidianData?.fixtures.length??0,whiteFixtures:obsidianData?.fixtures.filter(f=>f.white).length??0,shellQuads:obsidianData?.shellQuads??0,nativeHidden:obsidian&&nativeObsidian.every(o=>!o.m.visible),hexVisible:meshes[2].visible,archVisible:meshes[3].visible},hybrid:{active:hybrid,profile:HYBRID_DEPTH,originalPmrem:hybrid&&meshes[0].material.envMap===reflectionMap,pmremIntensity:meshes[0].material.envMapIntensity,cold:U.uTwinCold.value,warm:U.uTwinWarm.value,panelTriangles:meshes[0].geometry.getAttribute("position").count/3},shader:"skyshield-0305-surface-transfer",wallMaterial:meshes[0].material.type,compiled:compiled.slice(),surfaceUV:true,lightHierarchy:"local-satin-137",hexRadius:HEX_RADIUS,neonHarmonized:true,archProfile:{...ARCH_PROFILE,glow:{...ARCH_GLOW},active:meshes[3].visible,footUnchanged:!half},recessedReveal:true,recessDepth:PANEL_DEPTH.face-PANEL_DEPTH.hex,beveledPanels:true,distanceFiltering:"coverage-lod",hexSpans:[CONCEPT_HEX_SPAN,RIGHT_HEX_SPAN],spillGates:{arch:U.uTwinArch.value,crown:U.uTwinCrown.value,spine:U.uTwinSpine.value,hex:U.uTwinHex.value},wallRoughness:U.uTwinRough.value,materialResponse:Object.fromEntries(["uTwinSurfaceSat","uTwinSourceSat","uTwinCore","uTwinHalo","uTwinRoughResponse","uTwinMetalResponse","uTwinSpecResponse"].map(k=>[k,U[k].value])),fields:wide?wideBays.length:data.fields,cellsPerSide:data.cellsPerSide,spineSegments:data.spineSegments,seam:{...SEAM_LIGHT,spans:data.seamSpans.length,longest:Math.max(...data.seamSpans.map(x=>x.end-x.start))},meshes:meshes.length-(wide?0:1),triangles:meshes.filter((_,i)=>wide||i!==4).reduce((n,m)=>n+m.geometry.getAttribute("position").count/3,0),originalHidden:original.every(o=>!o.m.visible),originalRestored:original.every(o=>o.m.visible===o.visible),newDynamicLights:0,newRenderPasses:0}),
  dispose(){applyNativeCadence(false);smoothRib?.dispose();if(!fixedDesign)for(const g of wideShared??[])g.dispose();restoreObsidian();for(const o of original)o.m.visible=o.visible;for(let i=0;i<meshes.length;i++)meshes[i].geometry=conceptGeometries[i];alternateGeometry?.dispose();for(const g of obsidianGeometry??[])g.dispose();for(const pair of slashGeometries.values())for(const g of pair)g?.dispose();for(const m of meshes){m.removeFromParent();m.geometry.dispose();m.material.dispose();}}
 };
}
