// Concept 6: one alternative art profile on the real shared source module.
// No replacement track, dynamic lamps, postprocess pass or game imports.
import {TUNNEL_PORTALS_0211,tunnelProfilePoint0211} from "../tunnel/tunnel-megastructure-v0211.mjs";
import {adaptSourcePosition0281,createSourceFrameSampler02897} from "../tunnel/true-shared-tunnel-renderer-v0281.mjs";
import {zoneRolePair} from "../core/zone-wave.mjs";
import {STUDIO_INLAY_GLSL} from "./emissive-inlay.mjs";
export const HEX_RADIUS=3.10;
export const CONCEPT_HEX_SPAN=Object.freeze([165.0,189.5]);
const groups=[[5,7],[7,9],[9,11],[11,14],[16,19],[19,21],[21,23],[23,25]];
const mix=(a,b,t)=>a+(b-a)*t;
const empty=()=>({p:[],c:[],arc:[],uv:[]});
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
 const add=(dest,s,u,depth,color,uv=[0,0])=>{
  const [x,y]=localPoint(s,u,depth),p=sample(s,x,y);
  dest.p.push(p.x,p.y,p.z);dest.c.push(...(typeof color==="function"?color(s,u):color));dest.arc.push(s);dest.uv.push(...uv);
 };
 const quad=(dest,coords,depth,color,uv)=>{
  for(const i of [0,1,2,0,2,3])add(dest,...coords[i],depth,color,uv(...coords[i]));
 };
 function surface(dest,a,b,lo,hi,depth,color,uv=(s,u)=>[(s-a)/(b-a),(u-lo)/(hi-lo)]){
  const divisions=Math.ceil((b-a)/1.5);
  for(let i=0;i<divisions;i++){
   const x=mix(a,b,i/divisions),y=mix(a,b,(i+1)/divisions);
   for(let j=lo;j<hi-1e-8;){
    const end=Math.min(hi,Math.floor(j+1e-7)+1);
    quad(dest,[[x,j],[y,j],[y,end],[x,end]],depth,color,uv);j=end;
   }
  }
 }
 const panelColor=(s,u)=>{
  const d=Math.min(...portals.map(p=>Math.abs(p+.6-s)));
  const arch=Math.exp(-((d/6.5)**2));
  const crown=Math.exp(-(((u-15)/3.2)**2));
  // Linear RGB weights, not a baked fixed color: dark satin face + local
  // primary arch wash, secondary overhead wash. No high-frequency noise.
  return [1+.025*Math.cos(u*1.7),.004+.105*arch,.004+.028*crown];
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
  // One continuous swept material surface per window. Pattern coordinates
  // are physical source-space metres, shared across every facet/triangle.
  // No thin edge meshes or overlapping cores can alias or z-fight.
  const meters=u=>{const f=side<0?u:30-u;return f<=8?(f-7)*h0:h0+(f-8)*(height-h0);};
  const pitch=Math.sqrt(3)*r;
  surface(hex,xlo,xhi,Math.min(u0,u1),Math.max(u0,u1),.66,[1,0,0],
   (s,u)=>[(meters(u)-height*.5)/pitch,(s-mid)/pitch]);
  const cells=Math.ceil((xhi-xlo)/(1.5*r))*Math.ceil((top-bottom)/pitch);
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
 Object.assign(U,{uTwinFront:{value:-10000},uTwinActive:{value:0},uTwinLap:{value:lap},
  uTwinRough:{value:.88},uTwinMetal:{value:.38},uTwinSpec:{value:.32},uTwinArch:{value:1},uTwinSpine:{value:1},uTwinHex:{value:1}});
 const compiled=[0,0,0];
 const names=["Studio 1.3 / Broad satin panels","Studio 1.3 / Crown spine","Studio 1.3 / Twin hex cores"];
 const meshes=[data.panels,data.spine,data.hex].map((a,i)=>{
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(a.p,3));
  g.setAttribute("color",new THREE.Float32BufferAttribute(a.c,3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(a.uv,2));
  if(i===0)g.computeVertexNormals();
  g.setAttribute("twinArc",new THREE.Float32BufferAttribute(a.arc.map(s=>module.start+s*module.meters/module.sourceMeters),1));
  g.computeBoundingSphere();
  const mat=i===0?new THREE.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,roughness:.88,metalness:.38,clearcoat:.10,clearcoatRoughness:.85}):new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false});
  mat.onBeforeCompile=shader=>{
   const common="#include <common>",begin="#include <begin_vertex>",color="#include <color_fragment>",out="#include <opaque_fragment>";
   shader.vertexShader=shader.vertexShader.replace(common,common+"\nattribute float twinArc; varying float vTwinArc; varying vec2 vTwinUV;").replace(begin,begin+"\nvTwinArc=twinArc;vTwinUV=uv;");
   shader.fragmentShader=shader.fragmentShader.replace(common,common+"\nvarying float vTwinArc; varying vec2 vTwinUV;\nuniform vec3 uTwinPrimaryFrom,uTwinPrimaryTo,uTwinSecondaryFrom,uTwinSecondaryTo,uTwinHighlightFrom,uTwinHighlightTo;\nuniform float uTwinFront,uTwinActive,uTwinLap,uTwinRough,uTwinMetal,uTwinSpec,uTwinArch,uTwinSpine,uTwinHex;\n"+STUDIO_INLAY_GLSL);
   const terms=[
    "float twinSigned=mod(vTwinArc-uTwinFront+.5*uTwinLap,uTwinLap)-.5*uTwinLap;",
    "float twinMix=uTwinActive*(1.0-smoothstep(-66.0,66.0,twinSigned));",
    "vec3 twinPrimary=mix(uTwinPrimaryFrom,uTwinPrimaryTo,twinMix);",
    "vec3 twinSecondary=mix(uTwinSecondaryFrom,uTwinSecondaryTo,twinMix);",
    "vec3 twinHighlight=mix(uTwinHighlightFrom,uTwinHighlightTo,twinMix);",
    "vec3 twinW=diffuseColor.rgb;",
    i===0?"diffuseColor.rgb=vec3(.012,.017,.028)*twinW.r;":i===1?"diffuseColor.rgb=studioLinearInlay(vTwinUV,twinSecondary,twinW.b*2.15);":"diffuseColor.rgb=studioHexInlay(vTwinUV,twinHighlight);"
   ];
   shader.fragmentShader=shader.fragmentShader.replace(color,color+"\n"+terms.join("\n"));
   if(i===0){
    // Native physical satin surface with a bounded analytic source-response
    // approximation. No actual lamp count or PMREM recapture. Smooth panel
    // edge shadow and normal/view-dependent soft metallic sheen.
    shader.fragmentShader=shader.fragmentShader.replace(out,`
     vec2 edgeDist=min(vTwinUV,1.0-vTwinUV);
     float bevel=smoothstep(0.0,.045,min(edgeDist.x,edgeDist.y));
     float facing=clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
     float grazing=pow(1.0-facing,2.0);
     float satinLobe=pow(max(facing,.001),mix(8.0,1.3,uTwinRough));
     vec3 archWash=twinPrimary*twinW.g*uTwinArch;
     vec3 spineWash=twinSecondary*twinW.b*uTwinSpine;
     vec3 wash=archWash+spineWash;
     vec3 satinBase=diffuseColor.rgb*(.78+.22*facing);
     vec3 softSpec=wash*(.18+.65*uTwinSpec)*(.25+.75*uTwinMetal)*(satinLobe+.40*grazing);
     outgoingLight=(satinBase+wash+softSpec+outgoingLight*.20)*mix(.36,1.0,bevel);
    `+"\n"+out);
   }
   Object.assign(shader.uniforms,U);compiled[i]++;
  };
  mat.customProgramCacheKey=()=>"studio-twin-hex-132-"+i;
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
   U.uTwinRough.value=design.material.tunnelRoughness;U.uTwinMetal.value=design.material.tunnelMetalness;U.uTwinSpec.value=design.material.tunnelDirectSpecular;
   U.uTwinArch.value=design.lights.arch||design.lights.crown?design.sourceGain:0;U.uTwinSpine.value=design.lights.conceptSpine?design.sourceGain:0;U.uTwinHex.value=design.lights.conceptHex?design.sourceGain:0;
   if(meshes[0].material.isMeshPhysicalMaterial){meshes[0].material.roughness=U.uTwinRough.value;meshes[0].material.metalness=U.uTwinMetal.value;}
   for(const o of original)o.m.visible=on?false:o.visible;
   meshes[0].visible=on&&design.lights.conceptSurface;
   meshes[1].visible=on&&design.lights.conceptSpine;
   meshes[2].visible=on&&design.lights.conceptHex;
  },
  stats:()=>({active,stage,shader:"skyshield-0305-surface-transfer",wallMaterial:meshes[0].material.type,compiled:compiled.slice(),surfaceUV:true,wallRoughness:U.uTwinRough.value,fields:data.fields,cellsPerSide:data.cellsPerSide,spineSegments:data.spineSegments,meshes:meshes.length,triangles:meshes.reduce((n,m)=>n+m.geometry.getAttribute("position").count/3,0),originalHidden:original.every(o=>!o.m.visible),originalRestored:original.every(o=>o.m.visible===o.visible),newDynamicLights:0,newRenderPasses:0}),
  dispose(){for(const o of original)o.m.visible=o.visible;for(const m of meshes){m.removeFromParent();m.geometry.dispose();m.material.dispose();}}
 };
}
