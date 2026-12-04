// 0.35.0: the central chevrons are part of the existing PBR deck, not
// a second road, a boost pad, geometry, or a blur-exempt HUD overlay.
import {WIDE_ROAD_0350 as P} from "../../tracks/shared/production-catalog.mjs";
const g=n=>Number(n).toFixed(4);
const scale=g(P.scale);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function wideChevronMask0350(s,lateral,padCoverage=0){
 const phase=((s%P.chevronPitchMeters)+P.chevronPitchMeters)%P.chevronPitchMeters-P.chevronPitchMeters*.5;
 const x=Math.abs(lateral),d=Math.abs(phase+P.chevronSlope*x);
 return (1-smooth(P.chevronStrokeMeters,P.chevronStrokeMeters+.08,d))*
 (1-smooth(P.chevronHalfWidthMeters-.08,P.chevronHalfWidthMeters,x))*(1-smooth(0,.1,padCoverage));
}
const GLSL=[
 "float wideChevron0350(float s,float lateral){",
 " float phase=mod(s,"+g(P.chevronPitchMeters)+")-"+g(P.chevronPitchMeters*.5)+";",
 " float x=abs(lateral);",
 " float d=abs(phase+"+g(P.chevronSlope)+"*x);",
 " float aa=clamp(.65*(fwidth(s)+"+g(P.chevronSlope)+"*fwidth(lateral)),.04,.55);",
 " float edge=clamp(.65*fwidth(lateral),.04,.45);",
 " float stroke=1.0-smoothstep("+g(P.chevronStrokeMeters)+","+g(P.chevronStrokeMeters)+"+aa,d);",
 " float arms=1.0-smoothstep("+g(P.chevronHalfWidthMeters)+"-edge,"+g(P.chevronHalfWidthMeters)+"+edge,x);",
 " return stroke*arms*(1.0-smoothstep(1.2,3.0,fwidth(s)));",
 "}"
].join("\n");
export function patchWideRoad0350(fragment){
 const common="#include <common>",center="  float crestEnergy =",
  abs="float absL = abs(trackL);",emission="totalEmissiveRadiance += zoneGuide *";
 let source=fragment;
 function required(from,to){
  if(!source.includes(from))throw Error("Wide road 0.35.0 missing shader anchor: "+from);
  source=source.replace(from,to);
 }
 required(common,common+"\n"+GLSL);
 // Actual metres (trackL) remain authoritative for boost coverage and
 // spectral source positions; only painted guide/telemetry lanes scale.
 required(abs,"float absL = abs(trackL)/"+scale+";");
 source=source.replace("padCoverage*smoothstep(3.55,4.05,absL)*","padCoverage*smoothstep(3.55,4.05,abs(trackL))*")
  .replace("smoothstep(4.22,4.58,absL)","smoothstep(4.22,4.58,abs(trackL))");
 required("trackStripe(abs(vTrackCoord.y), 4.0","trackStripe(abs(vTrackCoord.y)/"+scale+", 4.0");
 required("trackStripe(abs(vTrackCoord.y), 8.8","trackStripe(abs(vTrackCoord.y)/"+scale+", 8.8");
 const uv="vec2(vTrackCoord.x,vTrackCoord.y/"+scale+")";
 required("skyshieldSurface(vTrackCoord, outgoingLight)","skyshieldSurface("+uv+", outgoingLight)");
 // Same remap for blur tag, so enlarged visual telemetry stays sharp.
 if(source.includes("skyshieldMask(vTrackCoord)"))required("skyshieldMask(vTrackCoord)","skyshieldMask("+uv+")");
 // Existing analytic shoulder masks follow the new deck edge, not source
 // positions or distances (those retain actual geometry coordinates).
 for(const id of ["a93L","u94Lateral","s95RoadSide"])source=source.replace("float "+id+"=abs(vTrackCoord.y);","float "+id+"=abs(vTrackCoord.y)/"+scale+";");
 required(center,"  float wideArrow0350=wideChevron0350(trackS,trackL)*(1.0-smoothstep(0.0,.1,padCoverage));\n  vec3 wideArrowTint0350=mix(zoneAccent,zoneGuide,.34);\n  road=mix(road,wideArrowTint0350,wideArrow0350*.68);\n"+center);
 required(emission,"totalEmissiveRadiance += wideArrowTint0350*wideArrow0350*.32;\n"+emission);
 return source;
}
export function installWideRoad0350(material){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey;
 let compiled=0,disposed=false;
 material.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);
  shader.fragmentShader=patchWideRoad0350(shader.fragmentShader);compiled++;
 };
 material.customProgramCacheKey=function(){return key.call(this)+"|wide-road-chevron-0350";};
 material.needsUpdate=true;
 return {stats:()=>({version:P.version,width:P.widthMeters,scale:P.scale,chevronPitch:P.chevronPitchMeters,
  chevronWidth:2*P.chevronHalfWidthMeters,compiled,addedDrawBatches:0,addedTriangles:0,addedPasses:0}),
  dispose(){if(disposed)return;disposed=true;material.onBeforeCompile=before;material.customProgramCacheKey=key;material.needsUpdate=true;}};
}
