// Owner export skyshift-tunnel-design (6).json, Studio 1.3.16;
// 0.31.4: owner-approved harmonized longitudinal guide enabled.
 // Zone and camera are lab state, not race settings.
export const WIDE_RACING_VERSION="0.31.5.1";
export const WIDE_RACING_PROFILE=Object.freeze({
 schema:5,concept:"wide-vault",archCadence:"half",slashPanels:true,
 wide:Object.freeze({width:120,height:85,flat:30}),
 layout:Object.freeze({openRoof:false,hexWall:false}),
 lights:Object.freeze({arch:true,crown:true,guide:true,roof:false,wall:false,practical:false,edge:true,foot:true,base:true,roofBounce:false,wallBounce:true,portalBounce:true,coveBounce:false,coldGGX:true,warmGGX:true,pmrem:true,roadNative:true,roadArch:true,roadCeiling:true,roadSpill:true,roadCinematic:true,roadBase:true,roadEmission:true,conceptSurface:true,conceptSpine:true,conceptHex:true,conceptSlash:true,other:false,bloom:true,grade:true}),
 sourceGain:1,
 material:Object.freeze({tunnelRoughness:.69,tunnelMetalness:.56,tunnelDirectSpecular:.55,tunnelPmrem:.48,tunnelSaturation:1.12,sourceSaturation:1.2,bloomStrength:.5,bloomRadius:1,bloomThreshold:1.08,roadRoughness:.84,roadMetalness:.78,roadDirectSpecular:.64,roadIndirectSpecular:.7,roadSaturation:1.12,neonCore:1,neonHalo:1})
});
export function wideRacingDesign(){
 const p=WIDE_RACING_PROFILE;
 return {...p,wide:{...p.wide},layout:{...p.layout},lights:{...p.lights},material:{...p.material}};
}
// Bound the actual local quintic grade, not equality of elevation key values.
// gradeAt uses 30*t^2*(1-t)^2*dy/length. At t=.5 its peak is 1.875*dy/length.
// Only permit complete inlay windows in the resulting low-grade intervals.
export const WIDE_INLAY_MAX_GRADE=.02;
export const WIDE_GUIDE_MAX_GRADE=.04;
export function wideGentleGradeRanges(elevationKeys,maxGrade=WIDE_INLAY_MAX_GRADE){
 const ranges=[];
 const add=(from,to)=>{
  if(to<=from)return;
  if(ranges.at(-1)?.to===from)ranges.at(-1).to=to;
  else ranges.push({from,to});
 };
 for(let i=0;i<elevationKeys.length-1;i++){
  const [from,y]=elevationKeys[i],[to,nextY]=elevationKeys[i+1];
  const length=to-from,rise=Math.abs(nextY-y);
  if(!(length>0))throw Error("Wide inlay elevation keys must be increasing");
  if(1.875*rise/length<=maxGrade){add(from,to);continue;}
  if(maxGrade<=0)continue;
  const edge=(1-Math.sqrt(Math.max(0,1-4*Math.sqrt(maxGrade*length/(30*rise)))))/2;
  add(from,from+edge*length);add(to-edge*length,to);
 }
 return ranges;
}
export function wideInlayPolicy(straightRanges,elevationKeys,jump,{maxGrade=WIDE_INLAY_MAX_GRADE,minSpacing}={}){
 return {straightRanges,flatRanges:wideGentleGradeRanges(elevationKeys,maxGrade),guideGradeRanges:wideGentleGradeRanges(elevationKeys,WIDE_GUIDE_MAX_GRADE),minSpacing,
  excludedRanges:[{from:Math.min(jump.approachStart,jump.chamberStart),to:jump.chamberEnd}]};
}

export const wideBloomBase=lowMemory=>lowMemory?{strength:.44,radius:.21,threshold:1.38}:{strength:.52,radius:.25,threshold:1.28};
