// Studio-only reversible topology experiments on the original panel batch.
// The closed shell, native light meshes and game importer are never modified.
import {TUNNEL_PROFILE_0211,tunnelProfilePoint0211} from "../tunnel/tunnel-megastructure-v0211.mjs";
import {sampleStructuralFacet} from "../tunnel/structural-tunnel-v0213.mjs";
import {adaptSourcePosition0281} from "../tunnel/true-shared-tunnel-renderer-v0281.mjs";
export const HEX_SPAN=Object.freeze([158.85,176.4]);
export const HEX_FACET=7;
export const roofRows=low=>low?[14,16]:[13,16];
// Use original local arc + section coordinates, never world Y or camera angle.
export function nearestFacet(s,x,y){
 const p=TUNNEL_PROFILE_0211.map((_,j)=>tunnelProfilePoint0211(j,s));
 let best=-1,distance=Infinity;
 for(let j=0;j<p.length-1;j++){
  const [a,b]=p[j],[c,d]=p[j+1],dx=c-a,dy=d-b;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
  const e=(x-a-t*dx)**2+(y-b-t*dy)**2;
  if(e<distance){distance=e;best=j;}
 }
 return best;
}
export function makePanelIndices(local,arc,rows,openRoof,hexWall,glow){
 if(!local||!arc||local.count!==arc.count||local.count%3)throw Error("Studio layout needs original nonindexed panel attributes");
 const indices=[];let roofRemoved=0,hexRemoved=0;
 for(let i=0;i<arc.count;i+=3){
  const s=(arc.getX(i)+arc.getX(i+1)+arc.getX(i+2))/3;
  const x=(local.getX(i)+local.getX(i+1)+local.getX(i+2))/3;
  const y=(local.getY(i)+local.getY(i+1)+local.getY(i+2))/3;
  // Secondary support faces remain in place. Skip unrelated regions.
  const g=glow?.getX(i),support=Math.abs(g-.011)<1e-5||Math.abs(g-.007)<1e-5;
  const roofCandidate=openRoof&&y>24,hexCandidate=hexWall&&s>=HEX_SPAN[0]&&s<=HEX_SPAN[1]&&x<0&&y<18;
  const facet=!support&&(roofCandidate||hexCandidate)?nearestFacet(s,x,y):-1;
  if(roofCandidate&&rows.includes(facet)){roofRemoved++;continue;}
  if(hexCandidate&&facet===HEX_FACET){hexRemoved++;continue;}
  indices.push(i,i+1,i+2);
 }
 return {indices:new Uint32Array(indices),roofRemoved,hexRemoved};
}
function createHexInsert(THREE,sample){
 const positions=[],colors=[];
 function vertex(s,t,depth,col){
  const [,x,y]=sampleStructuralFacet(s,HEX_FACET,t,depth);
  const p=sample(s,x,y);positions.push(p.x,p.y,p.z);colors.push(...col);
 }
 function quad(a,b,c,d,depth,col){
  for(const [s,t] of [a,b,c,a,c,d])vertex(s,t,depth,col);
 }
 const lo=HEX_SPAN[0]+.12,hi=HEX_SPAN[1]-.12,tl=.025,th=.975;
 const mid=(lo+hi)/2,[ax,ay]=tunnelProfilePoint0211(HEX_FACET,mid),[bx,by]=tunnelProfilePoint0211(HEX_FACET+1,mid),height=Math.hypot(bx-ax,by-ay);
 // Dark inset face, tessellated along the real curved section.
 const steps=Math.ceil(hi-lo);
 for(let i=0;i<steps;i++){
  const a=lo+(hi-lo)*i/steps,b=lo+(hi-lo)*(i+1)/steps;
  quad([a,tl],[b,tl],[b,th],[a,th],.14,[.017,.008,.024]);
 }
 const r=.82,h=Math.sqrt(3)*r,edges=new Set();let cells=0;
 function line(a,b,width,col,depth){
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l*width/2,ny=dx/l*width/2;
  const p=(v,sign)=>[v[0]+nx*sign,(v[1]+ny*sign)/height];
  quad(p(a,1),p(b,1),p(b,-1),p(a,-1),depth,col);
 }
 for(let column=0;lo+r+.2+column*1.5*r+r<hi-.12;column++){
  const s=lo+r+.2+column*1.5*r;
  for(let row=0;;row++){
   const y=.18+h/2+row*h+(column%2)*h/2;
   if(y+h/2>height-.18)break;
   const corners=Array.from({length:6},(_,k)=>[s+r*Math.cos(k*Math.PI/3),y+r*Math.sin(k*Math.PI/3)]);
   cells++;
   for(let k=0;k<6;k++){
    const a=corners[k],b=corners[(k+1)%6],key=[a,b].map(v=>v.map(n=>n.toFixed(4)).join(",")).sort().join("|");
    if(edges.has(key))continue;edges.add(key);
    line(a,b,.15,[.25,.012,.06],.185);
    line(a,b,.055,[2.8,.10,.55],.205);
   }
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));geometry.computeBoundingSphere();
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false}));
 mesh.name="Studio / Pink hex wall insert";mesh.visible=false;
 return {mesh,cells};
}
export function installStudioLayout(THREE,tunnel,positionAt,{lowMemory=false}={}){
 const panel=tunnel.root.getObjectByName("Tunnel / HARDSURFACE_PANELS"),coat=tunnel.root.getObjectByName("SKYSHIFT 0.26.0 P2 / true physical panel");
 if(!panel||!coat||panel.geometry!==coat.geometry||tunnel.modules.length!==1)throw Error("Studio layout requires one original shared panel/coat geometry");
 const geometry=panel.geometry,original=geometry.index,rows=roofRows(lowMemory);
 if(original)throw Error("Studio layout source topology changed");
 const module=tunnel.modules[0],sample=adaptSourcePosition0281(positionAt,module);
 const {mesh,cells}=createHexInsert(THREE,sample);tunnel.root.add(mesh);
 const local=geometry.getAttribute("neonLocalSection"),arc=geometry.getAttribute("trackS"),glow=geometry.getAttribute("glowWeight");
 const variants=new Map();let key="",current={roofRemoved:0,hexRemoved:0};
 function apply(layout,visible=true){
  const next=String(Number(layout.openRoof))+String(Number(layout.hexWall));
  if(next!==key){
   if(next==="00"){geometry.setIndex(original);current={roofRemoved:0,hexRemoved:0};}
   else{
    if(!variants.has(next)){
     const result=makePanelIndices(local,arc,rows,layout.openRoof,layout.hexWall,glow);
     variants.set(next,{...result,index:new THREE.BufferAttribute(result.indices,1)});
    }
    current=variants.get(next);geometry.setIndex(current.index);
   }
   key=next;
  }
  mesh.visible=layout.hexWall&&visible;
 }
 const sourceArc=(HEX_SPAN[0]+HEX_SPAN[1])/2;
 const [,x,y]=sampleStructuralFacet(sourceArc,HEX_FACET,.5,.2);
 const global=s=>module.start+s*module.meters/module.sourceMeters;
 return {apply,focus:{station:global(HEX_SPAN[0]-18),targetArc:global(sourceArc),x,y},
  stats:()=>({openRoof:key[0]==="1",roofRows:rows,roofRemoved:current.roofRemoved,hexRemoved:current.hexRemoved,hexVisible:mesh.visible,hexCells:cells,sharedCoat:panel.geometry===coat.geometry,originalIndex:geometry.index===original}),
  dispose(){geometry.setIndex(original);mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();variants.clear();}
 };
}
