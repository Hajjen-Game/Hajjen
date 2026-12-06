// SKYSHIFT 0.36.0 — render-only start/finish architecture for Wide Vault.
// Actual race/lap crossing remains owned by the flight engine.
import {smoothVaultProfile,widePoint,wideRoadShoulderOffset0350} from "./wide-vault.mjs";
import {zoneRolePair,roleWaveMix} from "../../core/zone-wave.mjs";
import {FINISH_ARCHITECTURE_0365,finishCrown0363,ARCH_PROFILE,HALF_ARCH_PORTALS} from "./twin-hex.mjs";
import {adaptSourcePosition0281} from "../true-shared-tunnel-renderer-v0281.mjs";
export const HYPER_GATE_0360=Object.freeze({
 version:"0.36.0",offsets:Object.freeze([-31,-19,-7]),depths:Object.freeze([2.5,1.8,1.5]),
 widths:Object.freeze([1.85,1.40,1.15]),inset:.52,steps:108,
 signWidth:18,signHeight:3.7,checkerRows:2,checkerColumns:16,lineDepth:2.2,
 lineHeight:.065,bodyRoughness:.76,bodyMetalness:.55
});
const P=HYPER_GATE_0360;
// The selected concept has a dominant entrance, wider luminous insets
// and a readable crown, not three thin unlit structural ribs.
export const HYPER_GATE_0361=Object.freeze({
 ...P,version:"0.36.1",offsets:Object.freeze([-31,-20,-9]),depths:Object.freeze([3.4,2.4,2.0]),
 widths:Object.freeze([3.8,2.7,2.25]),signWidth:24,signHeight:5.2,
 checkerRows:3,checkerColumns:16,lineDepth:6.6,bodyRoughness:.76,
 primaryGain:2.65,highlightGain:2.2,signFont:144,finishGain:1.55,
 integratedLine:true,signBrand:false
});
export function hyperGateChecker0361(s,x,lap=3400,width=31.32,profile=HYPER_GATE_0361){
 const d=((s+lap/2)%lap+lap)%lap-lap/2,half=width/2-.5;
 if(Math.abs(d)>=profile.lineDepth/2||Math.abs(x)>=half)return null;
 const row=Math.floor((d+profile.lineDepth/2)/profile.lineDepth*profile.checkerRows);
 const col=Math.floor((x+half)/(2*half)*profile.checkerColumns);
 return (row+col)%2===0?1:0;
}
// Paint the checker into the authoritative road shader, rather than a
// separate floating mesh which can intersect the moving ripple deck.
export function patchHyperGateFinish0361(fragment,lap,width){
 const common="#include <common>",opaque="#include <opaque_fragment>";
 if(!fragment.includes(common)||!fragment.includes(opaque)||!fragment.includes("vTrackCoord"))throw Error("Hyper Gate finish paint anchors missing");
 const f=n=>n.toFixed(5),half=width/2-.5,depth=HYPER_GATE_0361.lineDepth;
 return fragment.replace(common,common+"\nuniform vec3 uHyperGateFinish0361;")
 .replace(opaque,`
// Independent local marking; no roughness, reflectivity or global bloom change.
float hgD=mod(vTrackCoord.x+${f(lap/2)},${f(lap)})-${f(lap/2)};
vec2 hgCell=vec2((vTrackCoord.y+${f(half)})/${f(2*half)}*16.0,(hgD+${f(depth/2)})/${f(depth)}*3.0);
vec2 hgSin=sin(hgCell*3.14159265);
vec2 hgAA=max(fwidth(hgSin),vec2(.001));
vec2 hgParity=smoothstep(-hgAA,hgAA,hgSin)*2.0-1.0;
float hgChecker=.5+.5*hgParity.x*hgParity.y;
float hgMask=(1.0-smoothstep(${f(depth/2)}-.08,${f(depth/2)}+.08,abs(hgD)))*(1.0-smoothstep(${f(half)}-.06,${f(half)}+.06,abs(vTrackCoord.y)));
vec3 hgLit=mix(uHyperGateFinish0361,vec3(1.0),.16)*${f(HYPER_GATE_0361.finishGain)};
outgoingLight=mix(outgoingLight,mix(vec3(.012,.019,.024),hgLit,hgChecker),hgMask);
`+opaque);
}
const wrap=(s,lap)=>((s%lap)+lap)%lap;
const lerp=(a,b,t)=>a+(b-a)*t;
export function hyperGateLabel0360(flight,lap=3400,laps=3){
 if(!flight||flight.finished||flight.lapsCompleted>=laps)return flight?.finished||flight?.lapsCompleted>=laps?"FINISH":"START";
 const n=Math.max(0,Math.min(laps-1,flight.lapsCompleted||0));
 if(n===0&&flight.s<20)return "START";
 return n===laps-1?"FINISH":n===laps-2?"FINAL LAP":"LAP "+(n+2);
}
// All points are authored in the existing banked road frame. The ring
// follows the same smooth, lowered/widened vault as ordinary arch neon.
export function hyperGatePoint0360(station,u,inset,{lap,wide,extraRoadHalfWidth}){
 const s=wrap(station,lap),moduleMeters=lap/10,local=(s%moduleMeters)*368/moduleMeters;
 const [x,y]=smoothVaultProfile(local,u),[a,b]=widePoint(x,y,wide);
 // Radial inward offset follows the shell, fading vertical movement
 // toward the floor so the short feet remain seated on the shoulder.
 const floor=Math.min(1,Math.max(0,(b-.7)/4));
 return [a+wideRoadShoulderOffset0350(x,y,extraRoadHalfWidth)-inset*a/32,
  Math.max(.18,b-inset*floor*b/28)];
}
const quad=(out,a,b,c,d)=>out.push(...a,...b,...c,...a,...c,...d);
export function buildHyperGate0360({positionAt,lap,widthAt,wide,extraRoadHalfWidth},P=HYPER_GATE_0360){
 if(!(lap>100)||typeof positionAt!=="function"||typeof widthAt!=="function")throw Error("Hyper Gate needs a closed banked route");
 const options={lap,wide,extraRoadHalfWidth};
 const batches=[],localPoints=[];
 const world=(s,x,y)=>{const p=positionAt(wrap(s,lap),x,y);return [p.x,p.y,p.z];};
 const make=(name,role,station)=>{const b={name,role,station:wrap(station,lap),positions:[]};batches.push(b);return b.positions;};
 const body=make("Hyper Gate / satin portal bodies","body",0);
 const rings=[];
 for(const [i,station] of P.offsets.entries()){
  const depth=P.depths[i],band=P.widths[i],front=station-depth/2,back=station+depth/2;
  const primary=make("Hyper Gate / crown neon "+i,"primary",station);
  const highlight=make("Hyper Gate / inset accents "+i,"highlight",station);
  const point=(s,u,inset)=>{const [x,y]=hyperGatePoint0360(s,u,inset,options);return world(s,x,y);};
  const strip=(out,a,b,inner,outer,s)=>quad(out,point(s,a,inner),point(s,b,inner),point(s,b,outer),point(s,a,outer));
  let minFoot=Infinity,maxY=0;
  for(let k=0;k<=P.steps;k++){
   const u=3+24*k/P.steps,[x,y]=hyperGatePoint0360(station,u,P.inset+band,options);
   localPoints.push({ring:i,u,x,y});
   if(y<8)minFoot=Math.min(minFoot,Math.abs(x));
   maxY=Math.max(maxY,y);
  }
  for(let k=0;k<P.steps;k++){
   const a=3+24*k/P.steps,b=3+24*(k+1)/P.steps,m=(a+b)/2;
   strip(body,a,b,P.inset,P.inset+band,front);
   strip(body,a,b,P.inset+band,P.inset,back);
   for(const edge of [P.inset,P.inset+band])
    quad(body,point(front,a,edge),point(back,a,edge),point(back,b,edge),point(front,b,edge));
   // Outer main stroke and inner fine stroke, warm/cool foot separation.
   const foot=m<5.2||m>24.8;
   if(P.integratedLine){
    // Wide source strokes on the face, two tones from the same spatial
    // palette, with a larger crown on the hero ring.
    const outer=foot?highlight:primary,inner=foot?primary:highlight;
    strip(outer,a,b,P.inset+.12,P.inset+(i===0?.73:.56),front-.085);
    strip(inner,a,b,P.inset+band-.48,P.inset+band-.12,front-.085);
   }else{
    strip(foot?highlight:primary,a,b,P.inset+.13,P.inset+.39,front-.035);
    strip(foot?primary:highlight,a,b,P.inset+band-.22,P.inset+band-.09,front-.035);
   }
  }
  for(const u of [3,27])quad(body,point(front,u,P.inset),point(front,u,P.inset+band),point(back,u,P.inset+band),point(back,u,P.inset));
  // Three short diagonal inset slashes per side, high enough not to
  // compete with the floor/telemetry. Same two materials as the ring.
  for(const side of [-1,1])for(let n=0;n<3;n++){
   if(P.integratedLine){
    // Long diagonal upper slashes and three readable lower horizontal
    // insets, clipped to the actual portal face.
    const u=side<0?9.0+n*.58:21.0-n*.58,dir=side<0?1:-1;
    quad(primary,point(front-.10,u,P.inset+band*.28),point(front-.10,u+dir*.28,P.inset+band*.70),point(front-.10,u+dir*.42,P.inset+band*.70),point(front-.10,u+dir*.14,P.inset+band*.28));
    const v=side<0?5.9+n*.34:24.1-n*.34;
    strip(highlight,v-.10,v+.10,P.inset+band*.27,P.inset+band*.73,front-.10);
   }else{
    const u=side<0?6.6+n*.52:23.4-n*.52;
    const a=u-.12,b=u+.12;
    quad(highlight,point(front-.05,a,P.inset+band*.32),point(front-.05,b,P.inset+band*.55),point(front-.05,b+.14,P.inset+band*.78),point(front-.05,a+.14,P.inset+band*.55));
   }
  }
  if(minFoot<widthAt(wrap(station,lap))/2+.65)throw Error("Hyper Gate enters drive envelope");
  rings.push({station:wrap(station,lap),depth,width:band,minFoot,maxY});
 }
 // Sign is attached to the first ring, not an independent old billboard.
 const signStation=P.offsets[0]-P.depths[0]/2-.10;
 const crown=hyperGatePoint0360(signStation,15,P.inset+P.widths[0],options)[1];
 const bottom=crown-P.signHeight,top=crown+(P.integratedLine?.35:-.15),w=P.signWidth/2;
 const sign={positions:[],uv:[0,0,1,0,1,1,0,0,1,1,0,1],station:wrap(signStation,lap),bottom,top,width:P.signWidth};
 quad(sign.positions,world(signStation,-w,bottom),world(signStation,w,bottom),world(signStation,w,top),world(signStation,-w,top));
 // A flush two-row checker at the real lap seam, not the former -13m
 // decor position. Wrap each sample across the closed route continuously.
 const half=widthAt(0)/2-.5;
 if(!P.integratedLine){
 const line=make("Hyper Gate / finish threshold","primary",0);
 const lineDark=make("Hyper Gate / dark checker cells","body",0);
 for(let row=0;row<P.checkerRows;row++)for(let col=0;col<P.checkerColumns;col++){
  const a=-P.lineDepth/2+row*P.lineDepth/P.checkerRows,b=a+P.lineDepth/P.checkerRows;
  const x=lerp(-half,half,col/P.checkerColumns),y=lerp(-half,half,(col+1)/P.checkerColumns);
  const out=(row+col)%2===0?line:lineDark;
  quad(out,world(a,x,P.lineHeight),world(a,y,P.lineHeight),world(b,y,P.lineHeight),world(b,x,P.lineHeight));
 }
 }
 return {batches,rings,sign,localPoints,line:{station:0,depth:P.lineDepth,width:2*half,rows:P.checkerRows,columns:P.checkerColumns,litCells:P.checkerRows*P.checkerColumns/2,integrated:!!P.integratedLine}};
}
// The old freestanding ring builders above are retained only for geometry
// regression tests. Production uses the native panel/arch architecture.
export function installIntegratedHyperGate0365(THREE,root,{module,modules,sourcePositionAt,lap,laps,initialWave,widthAt,tunnelRoughness}){
 const P=FINISH_ARCHITECTURE_0365,c=finishCrown0363(),sample=adaptSourcePosition0281(sourcePositionAt,module);
 const positions=[],arcs=[],s=c.sign.s,w=c.sign.width/2;
 const station=module.start+s*module.meters/module.sourceMeters;
 for(const [x,y] of [[-w,c.sign.bottom],[w,c.sign.bottom],[w,c.sign.top],[-w,c.sign.bottom],[w,c.sign.top],[-w,c.sign.top]]){
  const v=sample(s,x,y);positions.push(v.x,v.y,v.z);arcs.push(station);
 }
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute("uv",new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));
 g.setAttribute("twinArc",new THREE.Float32BufferAttribute(arcs,1));g.computeBoundingSphere();
 const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=256;
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Hyper Gate sign canvas unavailable");
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 // A dark inset glass display on the actual crown face. The narrow
 // transparent edge is part of the existing single texture, not a plaque.
 const material=new THREE.MeshBasicMaterial({map:texture,alphaTest:.42,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const sign=new THREE.Mesh(g,material);sign.name="Hyper Gate / crown inset lettering";root.add(sign);
 const from=new THREE.Color(),to=new THREE.Color(),finishUniform={value:new THREE.Color()};
 let label="",updates=0,lastWave=null,finishCompiled=0,road=null,previousCompile=null,previousKey=null,disposed=false;
 function setLabel(next){
  if(next===label)return;label=next;updates++;ctx.clearRect(0,0,1024,256);
  // Recessed neutral black glass. Chamfered ends leave the Satin
  // fascia visible around it, independent of zone-colored wash.
  ctx.beginPath();ctx.moveTo(42,12);ctx.lineTo(982,12);ctx.lineTo(1012,44);ctx.lineTo(982,244);ctx.lineTo(42,244);ctx.lineTo(12,212);ctx.lineTo(12,44);ctx.closePath();
  ctx.fillStyle="#080e15";ctx.fill();ctx.strokeStyle="#33434c";ctx.lineWidth=7;ctx.stroke();
  ctx.fillStyle="#52616a";ctx.fillRect(70,23,884,2);
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="italic 900 152px Arial, sans-serif";ctx.fillStyle="#f1f5f7";ctx.fillText(next,512,128,740);
  for(const side of [0,1])for(let row=0;row<2;row++)for(let col=0;col<3;col++)if((row+col)%2===0){
   ctx.fillStyle="#b6dde4";const x=(side?895:65)+col*23,y=101+row*27;
   ctx.beginPath();ctx.moveTo(x+7,y);ctx.lineTo(x+23,y);ctx.lineTo(x+16,y+18);ctx.lineTo(x,y+18);ctx.closePath();ctx.fill();
  }
  texture.needsUpdate=true;
 }
 function update(wave,flight){
  setLabel(hyperGateLabel0360(flight,lap,laps));
  lastWave={primary:zoneRolePair(wave,"primary"),highlight:zoneRolePair(wave,"highlight")};
  finishUniform.value.copy(from.setHex(lastWave.primary.from)).lerp(to.setHex(lastWave.primary.to),roleWaveMix(0,wave,lap));
 }
 function bindRoad(roadMesh){
  road=roadMesh.material;previousCompile=road.onBeforeCompile;previousKey=road.customProgramCacheKey;
  road.onBeforeCompile=function(shader,renderer){previousCompile.call(this,shader,renderer);shader.fragmentShader=patchHyperGateFinish0361(shader.fragmentShader,lap,widthAt(0));shader.uniforms.uHyperGateFinish0361=finishUniform;finishCompiled++;};
  road.customProgramCacheKey=function(){return previousKey.call(this)+"|hyper-gate-finish-0361";};road.needsUpdate=true;
 }
 const entry=module.start+(P.entryPortal+ARCH_PROFILE.centerOffset)*module.meters/module.sourceMeters;
 const exit=modules[0].start+(P.exitPortal+ARCH_PROFILE.centerOffset)*modules[0].meters/modules[0].sourceMeters;
 if(!HALF_ARCH_PORTALS.includes(P.entryPortal)||!HALF_ARCH_PORTALS.includes(P.exitPortal))throw Error("Hyper Gate must reuse retained native rib slots");
 update(initialWave,null);
 return {sign,bindRoad,update,dispose(){if(disposed)return;disposed=true;if(road){road.onBeforeCompile=previousCompile;road.customProgramCacheKey=previousKey;road.needsUpdate=true;}sign.removeFromParent();g.dispose();material.dispose();texture.dispose();},
 stats:()=>({version:P.version,architecture:"native-satin-independent-neon",rings:[{station:entry,sourcePortal:P.entryPortal,role:"entry"},{station:exit,sourcePortal:P.exitPortal,role:"exit"}],nativeRingsReused:2,standaloneRings:0,channels:2,independentRibbons:true,channelSeparation:2*P.channelOffset,matchingExit:true,crownContinuity:true,
 line:{station:0,depth:HYPER_GATE_0361.lineDepth,width:widthAt(0)-1,rows:3,columns:16,litCells:24,integrated:true,compiled:finishCompiled},
 sign:{label,updates,brand:false,font:152,darkGlass:true,width:c.sign.width,bottom:c.sign.bottom,top:c.sign.top,station,visible:sign.visible,inset:true,ripple:!!g.getAttribute("surfaceRipple0331")},wave:lastWave,meshes:1,triangles:g.getAttribute("position").count/3,addedLights:0,addedPasses:0,addedColliders:0,bodyRoughness:tunnelRoughness})};
}
