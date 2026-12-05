// SKYSHIFT 0.36.0 — render-only start/finish architecture for Wide Vault.
// Actual race/lap crossing remains owned by the flight engine.
import {smoothVaultProfile,widePoint,wideRoadShoulderOffset0350} from "./wide-vault.mjs";
import {zoneRolePair,roleWaveMix} from "../../core/zone-wave.mjs";
export const HYPER_GATE_0360=Object.freeze({
 version:"0.36.0",offsets:Object.freeze([-31,-19,-7]),depths:Object.freeze([2.5,1.8,1.5]),
 widths:Object.freeze([1.85,1.40,1.15]),inset:.52,steps:108,
 signWidth:18,signHeight:3.7,checkerRows:2,checkerColumns:16,lineDepth:2.2,
 lineHeight:.065,bodyRoughness:.76,bodyMetalness:.55
});
const P=HYPER_GATE_0360;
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
export function buildHyperGate0360({positionAt,lap,widthAt,wide,extraRoadHalfWidth}){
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
   strip(foot?highlight:primary,a,b,P.inset+.13,P.inset+.39,front-.035);
   strip(foot?primary:highlight,a,b,P.inset+band-.22,P.inset+band-.09,front-.035);
  }
  for(const u of [3,27])quad(body,point(front,u,P.inset),point(front,u,P.inset+band),point(back,u,P.inset+band),point(back,u,P.inset));
  // Three short diagonal inset slashes per side, high enough not to
  // compete with the floor/telemetry. Same two materials as the ring.
  for(const side of [-1,1])for(let n=0;n<3;n++){
   const u=side<0?6.6+n*.52:23.4-n*.52;
   const a=u-.12,b=u+.12;
   quad(highlight,point(front-.05,a,P.inset+band*.32),point(front-.05,b,P.inset+band*.55),point(front-.05,b+.14,P.inset+band*.78),point(front-.05,a+.14,P.inset+band*.55));
  }
  if(minFoot<widthAt(wrap(station,lap))/2+.65)throw Error("Hyper Gate enters drive envelope");
  rings.push({station:wrap(station,lap),depth,width:band,minFoot,maxY});
 }
 // Sign is attached to the first ring, not an independent old billboard.
 const signStation=P.offsets[0]-P.depths[0]/2-.10;
 const crown=hyperGatePoint0360(signStation,15,P.inset+P.widths[0],options)[1];
 const bottom=crown-P.signHeight,top=crown-.15,w=P.signWidth/2;
 const sign={positions:[],uv:[0,0,1,0,1,1,0,0,1,1,0,1],station:wrap(signStation,lap),bottom,top,width:P.signWidth};
 quad(sign.positions,world(signStation,-w,bottom),world(signStation,w,bottom),world(signStation,w,top),world(signStation,-w,top));
 // A flush two-row checker at the real lap seam, not the former -13m
 // decor position. Wrap each sample across the closed route continuously.
 const line=make("Hyper Gate / finish threshold","primary",0);
 const lineDark=make("Hyper Gate / dark checker cells","body",0);
 const half=widthAt(0)/2-.5;
 for(let row=0;row<P.checkerRows;row++)for(let col=0;col<P.checkerColumns;col++){
  const a=-P.lineDepth/2+row*P.lineDepth/P.checkerRows,b=a+P.lineDepth/P.checkerRows;
  const x=lerp(-half,half,col/P.checkerColumns),y=lerp(-half,half,(col+1)/P.checkerColumns);
  const out=(row+col)%2===0?line:lineDark;
  quad(out,world(a,x,P.lineHeight),world(a,y,P.lineHeight),world(b,y,P.lineHeight),world(b,x,P.lineHeight));
 }
 return {batches,rings,sign,localPoints,line:{station:0,depth:P.lineDepth,width:2*half,rows:P.checkerRows,columns:P.checkerColumns,litCells:P.checkerRows*P.checkerColumns/2}};
}
export function installHyperGate0360(THREE,world,options){
 const data=buildHyperGate0360(options),root=new THREE.Group(),meshes=[],emitters=[];
 root.name="SKYSHIFT / Hyper Gate 0.36.0";
 const body=new THREE.MeshStandardMaterial({color:0x233440,emissive:0x101b23,emissiveIntensity:.42,roughness:P.bodyRoughness,metalness:P.bodyMetalness,side:THREE.DoubleSide});
 const dark=new THREE.MeshBasicMaterial({color:0x0b141a,side:THREE.DoubleSide});
 const from=new THREE.Color(),to=new THREE.Color();
 const geometry=(positions,uv)=>{
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  if(uv)g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();g.computeBoundingSphere();return g;
 };
 function add(name,g,m){const mesh=new THREE.Mesh(g,m);mesh.name=name;root.add(mesh);meshes.push(mesh);return mesh;}
 for(const b of data.batches){
  let material=body;
  if(b.name.includes("dark checker"))material=dark;
  else if(b.role!=="body"){
   material=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:THREE.DoubleSide});
   emitters.push({material,role:b.role,station:b.station,gain:b.name.includes("threshold")?1.18:b.role==="primary"?1.65:1.35});
  }
  add(b.name,geometry(b.positions),material);
 }
 const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=256;
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Hyper Gate sign canvas unavailable");
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const signMaterial=new THREE.MeshBasicMaterial({map:texture,alphaTest:.5,side:THREE.DoubleSide,toneMapped:false});
 const sign=add("Hyper Gate / integrated race display",geometry(data.sign.positions,data.sign.uv),signMaterial);
 let label="",updates=0,lastWave=null;
 function setLabel(next){
  if(next===label)return;label=next;updates++;
  ctx.clearRect(0,0,1024,256);
  ctx.beginPath();ctx.moveTo(70,0);ctx.lineTo(954,0);ctx.lineTo(1024,65);ctx.lineTo(974,248);ctx.lineTo(50,248);ctx.lineTo(0,65);ctx.closePath();
  ctx.fillStyle="#101c25";ctx.fill();ctx.strokeStyle="#425866";ctx.lineWidth=7;ctx.stroke();
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="500 37px Arial, sans-serif";ctx.fillStyle="#a5d6e0";ctx.fillText("S K Y S H I F T",512,49);
  ctx.font="italic 900 101px Arial, sans-serif";ctx.fillStyle="#f2f7f8";ctx.fillText(next,512,151,675);
  for(const side of [0,1])for(let row=0;row<2;row++)for(let col=0;col<4;col++)if((row+col)%2===0){
   ctx.fillStyle="#97ccd8";const x=(side?858:68)+col*23,y=117+row*24;
   ctx.beginPath();ctx.moveTo(x+7,y);ctx.lineTo(x+23,y);ctx.lineTo(x+16,y+18);ctx.lineTo(x,y+18);ctx.closePath();ctx.fill();
  }
  ctx.fillStyle="#668a96";ctx.fillRect(85,57,195,3);ctx.fillRect(744,57,195,3);
  texture.needsUpdate=true;
 }
 function update(wave,flight){
  setLabel(hyperGateLabel0360(flight,options.lap,options.laps));
  const mixAt=s=>roleWaveMix(s,wave,options.lap);
  for(const e of emitters){
   const pair=zoneRolePair(wave,e.role);
   e.material.color.copy(from.setHex(pair.from)).lerp(to.setHex(pair.to),mixAt(e.station)).multiplyScalar(e.gain);
  }
  lastWave={primary:zoneRolePair(wave,"primary"),highlight:zoneRolePair(wave,"highlight")};
 }
 world.add(root);update(options.initialWave,null);
 return {update,stats:()=>({version:P.version,rings:data.rings,line:data.line,sign:{label,updates,...Object.fromEntries(["station","width","bottom","top"].map(k=>[k,data.sign[k]])),visible:sign.visible},wave:lastWave,meshes:meshes.length,triangles:meshes.reduce((n,m)=>n+m.geometry.getAttribute("position").count/3,0),addedLights:0,addedPasses:0,addedColliders:0,bodyRoughness:P.bodyRoughness})};
 // World scene resource owner releases all geometries/materials/CanvasTexture.
}
