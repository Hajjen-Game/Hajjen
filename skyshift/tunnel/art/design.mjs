import {SOFT_SATIN_03101} from "../../rendering/cinematic-satin-comfort-v0310.mjs";
import {WIDE_DEFAULT,normalizeWide} from "./wide-vault.mjs";
export const STUDIO_VERSION="1.3.21";
export const SOURCE_ROLES=Object.freeze(["arch","crown","guide","roof","wall","practical","edge","foot"]);
export const SUBSTRATE_ROLES=Object.freeze(["base","roofBounce","wallBounce","portalBounce","coveBounce"]);
export const REFLECTION_ROLES=Object.freeze(["coldGGX","warmGGX","pmrem","roadNative","roadArch","roadCeiling","roadSpill","roadCinematic"]);
export const ROAD_ROLES=Object.freeze(["roadBase","roadEmission"]);
export const CONCEPT_ROLES=Object.freeze(["conceptSurface","conceptSpine","conceptHex","conceptSlash"]);
export const LIGHT_ROLES=Object.freeze([...SOURCE_ROLES,...SUBSTRATE_ROLES,...REFLECTION_ROLES,...ROAD_ROLES,...CONCEPT_ROLES,"other","bloom","grade"]);
// Temporary inspection modes do not overwrite a saved design.
export function isolatedDesign(design,mode="normal"){
 const d=normalizeDesign(design);
 if(mode==="normal")return d;
 if(mode!=="off"&&!LIGHT_ROLES.includes(mode))throw Error("unknown Studio isolation layer");
 for(const k of LIGHT_ROLES)d.lights[k]=k===mode;
 return d;
}
export const SECTIONS=Object.freeze([{id:"entry",label:"Vault · 0–340 m",start:0,end:340},{id:"bend",label:"Vault · 340–680 m",start:340,end:680},{id:"jump",label:"Vault · jump chamber",start:1020,end:1360}]);
export const MATERIAL_FIELDS=Object.freeze({tunnelRoughness:[.1,1],tunnelMetalness:[0,1],tunnelDirectSpecular:[0,1],tunnelPmrem:[0,1],tunnelSaturation:[.5,1.8],sourceSaturation:[.5,1.8],bloomStrength:[0,1.5],bloomRadius:[.5,2],bloomThreshold:[.5,1.6],roadRoughness:[.1,1],roadMetalness:[0,1],roadDirectSpecular:[0,1.5],roadIndirectSpecular:[0,1.5],roadSaturation:[.5,1.8],neonCore:[0,2],neonHalo:[0,2]});
export const HYBRID_ROAD_MATERIAL=Object.freeze({roadRoughness:.55,roadMetalness:.78,roadDirectSpecular:.64,roadIndirectSpecular:.70});
const EXTRA_DEFAULT=Object.freeze({neonCore:1,neonHalo:1});
const bound=(n,min,max,fallback)=>typeof n==="number"&&Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
export function defaultDesign(){return {schema:5,studio:STUDIO_VERSION,base:"soft-satin-0.30.10.1",section:"entry",zone:0,concept:"original",archCadence:"full",slashPanels:false,originalOptics:null,variantOptics:{},wide:{...WIDE_DEFAULT},layout:{openRoof:false,hexWall:false},lights:Object.fromEntries(LIGHT_ROLES.map(k=>[k,k!=="conceptSlash"])),sourceGain:1,material:Object.fromEntries(Object.keys(MATERIAL_FIELDS).map(k=>[k,EXTRA_DEFAULT[k]??SOFT_SATIN_03101[k]]))};}
export const CONCEPT_OFF=Object.freeze(["guide","roof","wall","practical","roofBounce","wallBounce","portalBounce","coveBounce","coldGGX","warmGGX","pmrem","roadNative","roadCeiling","roadCinematic","other"]);
export const CONCEPT_GAIN=.76;
export const CONCEPT_MATERIAL=Object.freeze({tunnelRoughness:.82,tunnelMetalness:.42,tunnelDirectSpecular:.40,tunnelPmrem:.22,tunnelSaturation:1.12,sourceSaturation:1.12,bloomStrength:.50,bloomRadius:1.0,bloomThreshold:1.08});
export const HYBRID_MATERIAL=Object.freeze({...CONCEPT_MATERIAL,tunnelRoughness:.69,tunnelMetalness:.56,tunnelDirectSpecular:.55,tunnelPmrem:.48,sourceSaturation:1.20});
export const HYBRID_ROAD=Object.freeze({native:.32,ceiling:.28,cinematic:.22,arch:1,spill:1});
export const isObsidian=id=>id==="obsidian-vault";
export const OBSIDIAN_UNAVAILABLE=Object.freeze(["guide","roof","wall","practical","foot","base","roofBounce","wallBounce","portalBounce","coveBounce","other","conceptHex","conceptSlash","roadArch","roadCeiling"]);
export const isHybrid=id=>id==="hybrid-satin"||id==="wide-vault"||isObsidian(id);
export const isConcept=id=>id==="twin-hex"||isHybrid(id);
function optics(raw={},fallback=defaultDesign()){
 const lights=Object.fromEntries(LIGHT_ROLES.map(k=>[k,typeof raw?.lights?.[k]==="boolean"?raw.lights[k]:fallback.lights[k]]));
 if(typeof raw?.lights?.crown!=="boolean"&&typeof raw?.lights?.arch==="boolean")lights.crown=raw.lights.arch;
 return {lights,archCadence:["full","half"].includes(raw?.archCadence)?raw.archCadence:fallback.archCadence,slashPanels:typeof raw?.slashPanels==="boolean"?raw.slashPanels:fallback.slashPanels,sourceGain:bound(raw?.sourceGain,0,2,fallback.sourceGain),
  material:Object.fromEntries(Object.entries(MATERIAL_FIELDS).map(([k,[a,b]])=>[k,bound(raw?.material?.[k],a,b,fallback.material[k])]))};
}
export function conceptPreset(){
 const p=optics();for(const k of CONCEPT_OFF)p.lights[k]=false;
 p.sourceGain=CONCEPT_GAIN;Object.assign(p.material,CONCEPT_MATERIAL);return p;
}
export function hybridPreset(){
 const p=conceptPreset();for(const k of ["pmrem","coldGGX","warmGGX","roadNative","roadCeiling","roadCinematic"])p.lights[k]=true;
 Object.assign(p.material,HYBRID_MATERIAL,HYBRID_ROAD_MATERIAL);return p;
}
export function obsidianPreset(){
 const p=hybridPreset();for(const k of [...OBSIDIAN_UNAVAILABLE,"arch","crown","roadCinematic"])p.lights[k]=false;
 p.sourceGain=.90;Object.assign(p.material,{tunnelRoughness:.57,tunnelMetalness:.68,tunnelDirectSpecular:.65,tunnelPmrem:.52,roadRoughness:.48,roadMetalness:.78,roadDirectSpecular:.64,roadIndirectSpecular:.70,bloomStrength:.46,bloomRadius:1,bloomThreshold:1.08});return p;
}
export function widePreset(){const p=hybridPreset();p.archCadence="half";p.slashPanels=true;p.lights.conceptSlash=true;return p;}
const preset=id=>isObsidian(id)?obsidianPreset():id==="wide-vault"?widePreset():isHybrid(id)?hybridPreset():conceptPreset();
// Original optics and both alternatives remain independent. Switching
// retains edits; explicit reset resets only the selected alternative.
export function selectConcept(design,id,{reset=false}={}){
 if(id!=="original"&&!isConcept(id))throw Error("unknown Studio concept");
 design.variantOptics??={};
 const before=design.concept;
 if(before===id){if(reset&&isConcept(id))Object.assign(design,preset(id));return design;}
 if(isConcept(before))design.variantOptics[before]=optics(design);
 else if(isConcept(id))design.originalOptics=optics(design);
 if(id==="original"){
  Object.assign(design,optics(design.originalOptics??defaultDesign()));design.originalOptics=null;
 }else Object.assign(design,reset?preset(id):optics(design.variantOptics[id]??preset(id)));
 // Active profile is stored in the main design; only inactive variants
 // belong in the saved alternate profile map.
 delete design.variantOptics[id];design.concept=id;return design;
}
export function normalizeDesign(raw={}){
 const d=defaultDesign();
 if(!raw||typeof raw!=="object")return d;
 if(SECTIONS.some(s=>s.id===raw.section))d.section=raw.section;
 d.zone=Math.round(bound(raw.zone,0,8,0));
 if(isConcept(raw.concept))d.concept=raw.concept;
 d.wide=normalizeWide(raw.wide);
 for(const id of ["twin-hex","hybrid-satin","wide-vault","obsidian-vault"])if(id!==d.concept&&raw.variantOptics?.[id])d.variantOptics[id]=optics(raw.variantOptics[id],preset(id));
 for(const k of Object.keys(d.layout))if(typeof raw.layout?.[k]==="boolean")d.layout[k]=raw.layout[k];
 Object.assign(d,optics(raw,d.concept==="wide-vault"?widePreset():isHybrid(d.concept)?{...defaultDesign(),material:{...defaultDesign().material,...HYBRID_ROAD_MATERIAL}}:defaultDesign()));
 if(isObsidian(d.concept))for(const k of OBSIDIAN_UNAVAILABLE)d.lights[k]=false;
 if(d.concept!=="wide-vault"){d.archCadence="full";d.slashPanels=false;d.lights.conceptSlash=false;}else if(!d.slashPanels)d.lights.conceptSlash=false;
 if(isConcept(d.concept)){
  if(raw.schema===5&&raw.originalOptics){d.originalOptics=optics(raw.originalOptics);}
  else{const id=d.concept;d.concept="original";selectConcept(d,id,{reset:true});}
 }
 return d;
}
export function materialProfile(design){const {neonCore,neonHalo,...material}=normalizeDesign(design).material;return {...SOFT_SATIN_03101,...material};}
// Exact active optics and geometry from the owner-exported 1.3.9 JSON (5).
// Keep current section/camera and inactive profiles; reference selects Z08.
export function applyWideReference(d){
 selectConcept(d,"wide-vault");d.zone=7;d.archCadence="full";d.slashPanels=false;d.wide={width:120,height:85,flat:30};d.layout={openRoof:false,hexWall:false};
 d.lights=Object.fromEntries(LIGHT_ROLES.map(k=>[k,!["guide","roof","wall","practical","roofBounce","coveBounce","other","conceptSlash"].includes(k)]));
 d.sourceGain=1.2;d.material={...hybridPreset().material,tunnelRoughness:.69,tunnelMetalness:.56,tunnelDirectSpecular:.55,tunnelPmrem:.48,tunnelSaturation:1.12,sourceSaturation:1.2,bloomStrength:.5,bloomRadius:1,bloomThreshold:1.08};return d;
}
export const STORAGE_KEY="skyshift-tunnel-studio-1-design";
export function readDesign(storage){try{return normalizeDesign(JSON.parse(storage?.getItem(STORAGE_KEY)??"null"));}catch{return defaultDesign();}}
export function saveDesign(storage,design){try{if(!storage)return false;storage.setItem(STORAGE_KEY,JSON.stringify(normalizeDesign(design)));return true;}catch{return false;}}
