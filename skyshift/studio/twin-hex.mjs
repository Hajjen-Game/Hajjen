// Concept 6: one alternative art profile on the real shared source module.
// No replacement track, dynamic lamps, postprocess pass or game imports.
import {TUNNEL_PORTALS_0211,tunnelProfilePoint0211} from "../tunnel/tunnel-megastructure-v0211.mjs";
import {adaptSourcePosition0281,createSourceFrameSampler02897} from "../tunnel/true-shared-tunnel-renderer-v0281.mjs";
import {zoneRolePair} from "../core/zone-wave.mjs";
export const HEX_RADIUS=3.10;
export const CONCEPT_HEX_SPAN=Object.freeze([165.0,189.5]);
const groups=[[5,7],[7,9],[9,11],[11,14],[16,19],[19,21],[21,23],[23,25]];
const mix=(a,b,t)=>a+(b-a)*t;
const empty=()=>({p:[],c:[],arc:[]});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const portals=TUNNEL_PORTALS_0211;
// Interpolate the canonical profile continuously across adjacent facets;
// radial inset avoids open cracks at the broad panel's internal facet joins.
function localPoint(s,u,depth){
 const j=Math.min(29,Math.floor(u)),t=u-j;
 const a=tunnelProfilePoint0211(j,s),b=tunnelProfilePoint0211(j+1,s);
 const x=mix(a[0],b[0],t),y=mix(a[1],b[1],t),n=Math.hypot(x,y-8);
 return [x-depth*x/n,y-depth*(y-8)/n];
}
export function buildTwinHexData(sample){
 const panels=empty(),spine=empty(),hex=empty();
 const add=(dest,s,u,depth,color)=>{
  const [x,y]=localPoint(s,u,depth),p=sample(s,x,y);
  dest.p.push(p.x,p.y,p.z);dest.c.push(...(typeof color==="function"?color(s,u):color));dest.arc.push(s);
 };
 const quad=(dest,coords,depth,color)=>{
  for(const i of [0,1,2,0,2,3])add(dest,...coords[i],depth,color);
 };
 function surface(dest,a,b,lo,hi,depth,color){
  const divisions=Math.ceil((b-a)/1.5);
  for(let i=0;i<divisions;i++){
   const x=mix(a,b,i/divisions),y=mix(a,b,(i+1)/divisions);
   for(let j=lo;j<hi-1e-8;){
    const end=Math.min(hi,Math.floor(j+1e-7)+1);
    quad(dest,[[x,j],[y,j],[y,end],[x,end]],depth,color);j=end;
   }
  }
 }
 const panelColor=(s,u)=>{
  const d=Math.min(...portals.map(p=>Math.abs(p+.6-s)));
  const arch=Math.exp(-((d/6.5)**2));
  const crown=Math.exp(-(((u-15)/3.2)**2));
  // Linear RGB weights, not a baked fixed color: dark satin face + local
  // primary arch wash, secondary overhead wash. No high-frequency noise.
  return [1+.025*Math.cos(u*1.7),.005+.082*arch,.005+.022*crown];
 };
 let spineSegments=0;
 for(let i=0;i<portals.length-1;i++){
  const a=portals[i]+2.9,b=portals[i+1]-1.15;
  if(b<=a)continue;
  for(const [lo,hi] of groups){
   // The two feature windows replace these actual broad panels.
   if(portals[i]===156&&(lo===7||lo===21)){
    surface(panels,a,CONCEPT_HEX_SPAN[0]-.12,lo+.026,hi-.026,.39,panelColor);
    surface(panels,CONCEPT_HEX_SPAN[1]+.12,b,lo+.026,hi-.026,.39,panelColor);continue;
   }
   const n=Math.ceil((b-a)/22);
   for(let k=0;k<n;k++){
    const start=mix(a,b,k/n)+.13,end=mix(a,b,(k+1)/n)-.13;
    if(end>start)surface(panels,start,end,lo+.026,hi-.026,.39,panelColor);
   }
  }
  // Dark recessed crown backing with a moderate broad cyan diffuser and
  // thin flanking rails; stop at existing arch joints.
  surface(panels,a,b,14.01,15.99,.20,[.21,.002,.003]);
  // Two shorter frosted inserts per bay, a quiet central channel instead
  // of a continuous bright slab; keep the two thin edge lines subdued.
  for(let k=0;k<2;k++){
   const start=mix(a,b,k/2)+.55,end=mix(a,b,(k+1)/2)-.55;
   surface(spine,start,end,14.81,15.19,.47,[.015,0,.72]);
   surface(spine,start,end,14.48,14.52,.46,[0,0,.34]);
   surface(spine,start,end,15.48,15.52,.46,[0,0,.34]);
   spineSegments++;
  }
  // Restrained upper wall markers belong to the concept, not the old
  // floating guide/fixture family; no crossing lines over the hex fields.
  const c=(a+b)/2;
  for(const u of [11.25,18.75])surface(spine,c-3.4,c+3.4,u-.038,u+.038,.55,[0,0,.62]);
 }
 // The profile is mirrored about vertex 15. Use a 2-facet tall inset,
 // with large clipped hexes that follow the swept wall, not a flat card.
 const [a,b]=CONCEPT_HEX_SPAN,mid=(a+b)/2;
 const p0=localPoint(mid,7,0),p1=localPoint(mid,8,0),p2=localPoint(mid,9,0);
 const h0=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),height=h0+Math.hypot(p2[0]-p1[0],p2[1]-p1[1]);
 const bottom=.15,top=height-.15,r=HEX_RADIUS,h=Math.sqrt(3)*r;
 const xlo=a+.18,xhi=b-.18;
 let cellsPerSide=0;
 for(const side of [-1,1]){
  const facet=y=>{const u=y<=h0?7+y/h0:8+(y-h0)/(height-h0);return side<0?u:30-u;};
  const u0=facet(bottom),u1=facet(top);
  surface(panels,a,b,Math.min(u0,u1),Math.max(u0,u1),.32,[.24,.006,.003]);
  const seen=new Set();let cells=0;
  // Clip each honeycomb edge to the inset bounds. Deduplicate shared edges.
  function clip(p,q){
   let l=0,t=1;const dx=q[0]-p[0],dy=q[1]-p[1];
   for(const [v,w] of [[-dx,p[0]-xlo],[dx,xhi-p[0]],[-dy,p[1]-bottom],[dy,top-p[1]]]){
    if(Math.abs(v)<1e-9){if(w<0)return null;continue;}
    const z=w/v;if(v<0)l=Math.max(l,z);else t=Math.min(t,z);if(l>t)return null;
   }
   return [[mix(p[0],q[0],l),mix(p[1],q[1],l)],[mix(p[0],q[0],t),mix(p[1],q[1],t)]];
  }
  function line(p,q,width,depth,weight){
   const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);
   if(len<.02)return;
   const nx=-dy/len*width/2,ny=dx/len*width/2;
   const n=Math.ceil(len/.35);
   const v=(t,sign)=>[clamp(mix(p[0],q[0],t)+nx*sign,xlo,xhi),facet(clamp(mix(p[1],q[1],t)+ny*sign,bottom,top))];
   // A single coplanar ribbon, with a bright core and interpolated
   // shoulders instead of overlapping thin strips at competing depths.
   const cross=(t,f)=>v(t,f);
   for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n;
    for(const [l,r,wl,wr] of [[-1,-.28,0,weight],[-.28,.28,weight,weight],[.28,1,weight,0]]){
     const coords=[cross(a,l),cross(b,l),cross(b,r),cross(a,r)];
     for(const j of [0,1,2,0,2,3])add(hex,...coords[j],depth,[j<2?wl:wr,0,0]);
    }
   }
  }
  for(let col=0;a+1+col*1.5*r<b+r;col++){
   const x=a+1+col*1.5*r;
   for(let row=-1;row<=Math.ceil(height/h);row++){
    const y=h/2+row*h+(col%2)*h/2;
    const points=Array.from({length:6},(_,k)=>[x+r*Math.cos(k*Math.PI/3),y+r*Math.sin(k*Math.PI/3)]);
    let visible=false;
    for(let k=0;k<6;k++){
     const p=points[k],q=points[(k+1)%6],clipped=clip(p,q);if(!clipped)continue;
     visible=true;
     const key=[p,q].map(v=>v.map(n=>n.toFixed(4)).join(",")).sort().join("|");
     if(seen.has(key))continue;seen.add(key);
     line(...clipped,.36,.66,1.80);
    }
    if(visible)cells++;
   }
  }
  cellsPerSide=cells;
 }
 return {panels,spine,hex,fields:2,cellsPerSide,spineSegments};
}
export function installTwinHexConcept(THREE,tunnel,positionAt,lap){
 const module=tunnel.modules[0];
 if(tunnel.modules.length!==1||!module)throw Error("Concept 6 needs one mounted Studio module");
 const frame=createSourceFrameSampler02897(adaptSourcePosition0281(positionAt,module));
 const data=buildTwinHexData(frame);frame.clear();
 const original=[];
 tunnel.root.traverse(m=>{
  if(m.isMesh&&["Tunnel / HARDSURFACE_PANELS","Tunnel / STRUCTURAL_CONDUITS","SKYSHIFT 0.26.0 P2 / true physical panel"].includes(m.name))original.push({m,visible:m.visible});
 });
 if(!original.some(o=>o.m.name==="Tunnel / HARDSURFACE_PANELS")||!original.some(o=>o.m.name.endsWith("physical panel")))throw Error("Concept 6 original panel and coat not found");
 const U={};
 for(const k of ["Primary","Secondary","Highlight"])for(const t of ["From","To"])U["uTwin"+k+t]={value:new THREE.Color()};
 Object.assign(U,{uTwinFront:{value:-10000},uTwinActive:{value:0},uTwinLap:{value:lap}});
 const names=["Studio 1.3 / Broad satin panels","Studio 1.3 / Crown spine","Studio 1.3 / Twin hex cores"];
 const meshes=[data.panels,data.spine,data.hex].map((a,i)=>{
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(a.p,3));
  g.setAttribute("color",new THREE.Float32BufferAttribute(a.c,3));
  g.setAttribute("twinArc",new THREE.Float32BufferAttribute(a.arc.map(s=>module.start+s*module.meters/module.sourceMeters),1));
  g.computeBoundingSphere();
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:i===0});
  mat.onBeforeCompile=shader=>{
   const common="#include <common>",begin="#include <begin_vertex>",color="#include <color_fragment>";
   shader.vertexShader=shader.vertexShader.replace(common,common+"\nattribute float twinArc; varying float vTwinArc;").replace(begin,begin+"\nvTwinArc=twinArc;");
   shader.fragmentShader=shader.fragmentShader.replace(common,common+"\nvarying float vTwinArc;\nuniform vec3 uTwinPrimaryFrom,uTwinPrimaryTo,uTwinSecondaryFrom,uTwinSecondaryTo,uTwinHighlightFrom,uTwinHighlightTo;\nuniform float uTwinFront,uTwinActive,uTwinLap;");
   const terms=[
    "float twinSigned=mod(vTwinArc-uTwinFront+.5*uTwinLap,uTwinLap)-.5*uTwinLap;",
    "float twinMix=uTwinActive*(1.0-smoothstep(-66.0,66.0,twinSigned));",
    "vec3 twinPrimary=mix(uTwinPrimaryFrom,uTwinPrimaryTo,twinMix);",
    "vec3 twinSecondary=mix(uTwinSecondaryFrom,uTwinSecondaryTo,twinMix);",
    "vec3 twinHighlight=mix(uTwinHighlightFrom,uTwinHighlightTo,twinMix);",
    "vec3 twinW=diffuseColor.rgb;",
    i===0?"diffuseColor.rgb=vec3(.007,.010,.019)*twinW.r+twinPrimary*twinW.g+twinSecondary*twinW.b;":i===1?"diffuseColor.rgb=vec3(.10,.16,.19)*twinW.r+twinSecondary*twinW.b;":"diffuseColor.rgb=mix(twinHighlight,vec3(1.0),.08)*twinW.r;"
   ];
   shader.fragmentShader=shader.fragmentShader.replace(color,color+"\n"+terms.join("\n"));Object.assign(shader.uniforms,U);
  };
  mat.customProgramCacheKey=()=>"studio-twin-hex-131-"+i;
  const mesh=new THREE.Mesh(g,mat);mesh.name=names[i];mesh.visible=false;tunnel.root.add(mesh);return mesh;
 });
 let active=false,stage=0;
 const updateWave=wave=>{
  stage=wave.shaderBaseStage;
  for(const role of ["primary","secondary","highlight"]){
   const p=zoneRolePair(wave,role,true),key=role[0].toUpperCase()+role.slice(1);
   U["uTwin"+key+"From"].value.setHex(p.from);U["uTwin"+key+"To"].value.setHex(p.to);
   U.uTwinFront.value=p.front;U.uTwinActive.value=p.active;
  }
 };
 return {focusStation:module.start+125*module.meters/module.sourceMeters,updateWave,
  apply(on,design){
   active=on;
   for(const o of original)o.m.visible=on?false:o.visible;
   meshes[0].visible=on&&design.lights.conceptSurface;
   meshes[1].visible=on&&design.lights.conceptSpine;
   meshes[2].visible=on&&design.lights.conceptHex;
  },
  stats:()=>({active,stage,fields:data.fields,cellsPerSide:data.cellsPerSide,spineSegments:data.spineSegments,meshes:meshes.length,triangles:meshes.reduce((n,m)=>n+m.geometry.getAttribute("position").count/3,0),originalHidden:original.every(o=>!o.m.visible),originalRestored:original.every(o=>o.m.visible===o.visible),newDynamicLights:0,newRenderPasses:0}),
  dispose(){for(const o of original)o.m.visible=o.visible;for(const m of meshes){m.removeFromParent();m.geometry.dispose();m.material.dispose();}}
 };
}
