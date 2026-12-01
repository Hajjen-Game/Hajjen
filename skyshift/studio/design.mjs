import {SOFT_SATIN_03101} from "../rendering/cinematic-satin-comfort-v0310.mjs";
export const STUDIO_VERSION="1.3";
export const SOURCE_ROLES=Object.freeze(["arch","crown","guide","roof","wall","practical","edge","foot"]);
export const SUBSTRATE_ROLES=Object.freeze(["base","roofBounce","wallBounce","portalBounce","coveBounce"]);
export const REFLECTION_ROLES=Object.freeze(["coldGGX","warmGGX","pmrem","roadNative","roadArch","roadCeiling","roadSpill","roadCinematic"]);
export const ROAD_ROLES=Object.freeze(["roadBase","roadEmission"]);
export const CONCEPT_ROLES=Object.freeze(["conceptSurface","conceptSpine","conceptHex"]);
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
export const MATERIAL_FIELDS=Object.freeze({tunnelRoughness:[.1,1],tunnelMetalness:[0,1],tunnelDirectSpecular:[0,1],tunnelPmrem:[0,1],tunnelSaturation:[.5,1.8],sourceSaturation:[.5,1.8],bloomStrength:[0,1.5],bloomRadius:[.5,2],bloomThreshold:[.5,1.6]});
const bound=(n,min,max,fallback)=>typeof n==="number"&&Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
export function defaultDesign(){return {schema:4,studio:STUDIO_VERSION,base:"soft-satin-0.30.10.1",section:"entry",zone:0,concept:"original",layout:{openRoof:false,hexWall:false},lights:Object.fromEntries(LIGHT_ROLES.map(k=>[k,true])),sourceGain:1,material:Object.fromEntries(Object.keys(MATERIAL_FIELDS).map(k=>[k,SOFT_SATIN_03101[k]]))};}
export function normalizeDesign(raw={}){
 const d=defaultDesign();
 if(!raw||typeof raw!=="object")return d;
 if(SECTIONS.some(s=>s.id===raw.section))d.section=raw.section;
 d.zone=Math.round(bound(raw.zone,0,8,0));
 if(raw.concept==="twin-hex")d.concept="twin-hex";
 for(const k of Object.keys(d.layout))if(typeof raw.layout?.[k]==="boolean")d.layout[k]=raw.layout[k];
 for(const k of LIGHT_ROLES)if(typeof raw.lights?.[k]==="boolean")d.lights[k]=raw.lights[k];
 // In v1.0 the top of an arch was controlled by the arch switch.
 if(typeof raw.lights?.crown!=="boolean"&&typeof raw.lights?.arch==="boolean")d.lights.crown=raw.lights.arch;
 d.sourceGain=bound(raw.sourceGain,0,2,1);
 for(const [k,[a,b]] of Object.entries(MATERIAL_FIELDS))d.material[k]=bound(raw.material?.[k],a,b,d.material[k]);
 return d;
}
export function materialProfile(design){return {...SOFT_SATIN_03101,...normalizeDesign(design).material};}
export const STORAGE_KEY="skyshift-tunnel-studio-1-design";
export function readDesign(storage){try{return normalizeDesign(JSON.parse(storage?.getItem(STORAGE_KEY)??"null"));}catch{return defaultDesign();}}
export function saveDesign(storage,design){try{if(!storage)return false;storage.setItem(STORAGE_KEY,JSON.stringify(normalizeDesign(design)));return true;}catch{return false;}}
