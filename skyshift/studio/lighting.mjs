// Studio-only wrapper over real shared emitter meshes. Never changes the
// source renderer or baked GGX; visible emissions and indirect light are separate.
export function classifySource(mesh){
 const n=mesh.name??"",g=mesh.geometry;
 if(g?.getAttribute("fixtureWarm02892"))return "fixture";
 if(n==="Tunnel / INTEGRATED_LIGHT"&&g?.getAttribute("archCoreMask02893"))return "arch-guide";
 if(n==="Tunnel / HALO")return "arch-halo";
 if(n.includes("native straight ONLY cyan edge inlays"))return "edge";
 if(n.includes("original joined amber arch feet"))return "foot";
 return null;
}
export function installStudioLighting(root,design){
 const uniforms={uStudioArch:{value:1},uStudioGuide:{value:1},uStudioRoof:{value:1},uStudioWall:{value:1},uStudioEdge:{value:1},uStudioFoot:{value:1},uStudioGain:{value:1}};
 const counts={arch:0,guide:0,roof:0,wall:0,edge:0,foot:0},compiled={};
 const entries=[],seen=new Set();
 root.traverse(mesh=>{
  const role=mesh.isMesh&&classifySource(mesh);if(!role)return;
  for(const k of role==="fixture"?["roof","wall"]:role==="arch-guide"?["arch","guide"]:role==="arch-halo"?["arch"]:[role])counts[k]++;
  const m=mesh.material;if(seen.has(m))throw Error("Studio shared emitter material cannot be classified independently");seen.add(m);
  const old=m.onBeforeCompile,key=m.customProgramCacheKey;
  const mask=role==="fixture"?"mix(uStudioRoof,uStudioWall,vF92Warm)":role==="arch-guide"?"mix(uStudioGuide,uStudioArch,vA93Shape)":role==="arch-halo"?"uStudioArch":role==="edge"?"uStudioEdge":"uStudioFoot";
  m.onBeforeCompile=function(shader,renderer){
   old.call(this,shader,renderer);
   const anchor="#include <opaque_fragment>",common="#include <common>";
   if(!shader.fragmentShader.includes(anchor)||!shader.fragmentShader.includes(common))throw Error("Studio source shader anchors unavailable: "+role);
   shader.fragmentShader=shader.fragmentShader.replace(common,common+"\n"+Object.keys(uniforms).map(k=>"uniform float "+k+";").join("\n")).replace(anchor,"float studioVisible="+mask+";\nif(studioVisible<.5||uStudioGain<.001)discard;\noutgoingLight*=uStudioGain;\n"+anchor);
   Object.assign(shader.uniforms,uniforms);compiled[role]=(compiled[role]??0)+1;
  };
  m.customProgramCacheKey=function(){return key.call(this)+"|studio-source-"+role;};
  m.needsUpdate=true;entries.push(()=>{m.onBeforeCompile=old;m.customProgramCacheKey=key;m.needsUpdate=true;});
 });
 function apply(d){
  for(const role of Object.keys(counts)){const k="uStudio"+role[0].toUpperCase()+role.slice(1);uniforms[k].value=d.lights[role]?1:0;}
  uniforms.uStudioGain.value=d.sourceGain;
 }
 apply(design);
 return {apply,counts,stats:()=>({counts:{...counts},compiled:{...compiled},uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,v])=>[k,v.value]))}),dispose(){for(const f of entries.reverse())f();}};
}
