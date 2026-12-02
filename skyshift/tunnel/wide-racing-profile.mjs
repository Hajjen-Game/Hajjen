// Active values from owner export skyshift-tunnel-design (6).json, Studio 1.3.16.
 // Zone and camera are lab state, not race settings.
export const WIDE_RACING_VERSION="0.31.0";
export const WIDE_RACING_PROFILE=Object.freeze({
 schema:5,concept:"wide-vault",archCadence:"half",slashPanels:true,
 wide:Object.freeze({width:120,height:85,flat:30}),
 layout:Object.freeze({openRoof:false,hexWall:false}),
 lights:Object.freeze({arch:true,crown:true,guide:false,roof:false,wall:false,practical:false,edge:true,foot:true,base:true,roofBounce:false,wallBounce:true,portalBounce:true,coveBounce:false,coldGGX:true,warmGGX:true,pmrem:true,roadNative:true,roadArch:true,roadCeiling:true,roadSpill:true,roadCinematic:true,roadBase:true,roadEmission:true,conceptSurface:true,conceptSpine:true,conceptHex:true,conceptSlash:true,other:false,bloom:true,grade:true}),
 sourceGain:1,
 material:Object.freeze({tunnelRoughness:.69,tunnelMetalness:.56,tunnelDirectSpecular:.55,tunnelPmrem:.48,tunnelSaturation:1.12,sourceSaturation:1.2,bloomStrength:.5,bloomRadius:1,bloomThreshold:1.08,roadRoughness:.84,roadMetalness:.78,roadDirectSpecular:.64,roadIndirectSpecular:.7,roadSaturation:1.12,neonCore:1,neonHalo:1})
});
export function wideRacingDesign(){
 const p=WIDE_RACING_PROFILE;
 return {...p,wide:{...p.wide},layout:{...p.layout},lights:{...p.lights},material:{...p.material}};
}
export function wideInlayPolicy(straightRanges,elevationKeys,jump){
 return {straightRanges,flatRanges:elevationKeys.slice(0,-1).flatMap(([from,y],i)=>{
  const [to,nextY]=elevationKeys[i+1];return y===nextY?[{from,to}]:[];
 }),excludedRanges:[{from:Math.min(jump.approachStart,jump.chamberStart),to:jump.chamberEnd}]};
}

export const wideBloomBase=lowMemory=>lowMemory?{strength:.44,radius:.21,threshold:1.38}:{strength:.52,radius:.25,threshold:1.28};
