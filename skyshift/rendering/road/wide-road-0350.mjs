// 0.35.0: the central chevrons are part of the existing PBR deck, not
// a second road, a boost pad, geometry, or a blur-exempt HUD overlay.
import {WIDE_ROAD_0350 as P} from "../../tracks/shared/production-catalog.mjs";
const g=n=>Number(n).toFixed(4);
const scale=g(P.scale);
// Physical track and saved record identity stay on 0.35.0. Only the
// painted cross-section is redistributed: larger clean central deck,
// compact readable instruments, and a defined outer edge.
export const WIDE_READABILITY_0351=Object.freeze({
 version:"0.35.1",innerGuide:6.4,outerGuide:11.6,halfWidth:P.widthMeters/2,
 arrowEmission:.85,arrowWhiteMix:.22,arrowStroke:.16,deckBody:.008,edgeEnergy:.085
});
const R=WIDE_READABILITY_0351;
export function widePaintCoordinate0351(lateral,enabled=true){
 const a=Math.abs(lateral),old=a/P.scale;
 if(!enabled)return lateral/P.scale;
 const x=a<=R.innerGuide?4*a/R.innerGuide:
  a<=R.outerGuide?4+4.8*(a-R.innerGuide)/(R.outerGuide-R.innerGuide):
  8.8+2.8*(a-R.outerGuide)/(R.halfWidth-R.outerGuide);
 return Math.sign(lateral)*x;
}
const READABILITY_GLSL=[
 "uniform float uWideReadability0351;",
 "float widePaint0351(float lateral){",
 " float a=abs(lateral);",
 " float x=a<="+g(R.innerGuide)+"?4.0*a/"+g(R.innerGuide)+":a<="+g(R.outerGuide)+"?4.0+4.8*(a-"+g(R.innerGuide)+")/"+g(R.outerGuide-R.innerGuide)+":8.8+2.8*(a-"+g(R.outerGuide)+")/"+g(R.halfWidth-R.outerGuide)+";",
 " return mix(lateral/"+scale+",sign(lateral)*x,uWideReadability0351);",
 "}"
].join("\n");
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
// Compose after the existing wide shader, without changing its boost
// coordinate exceptions, optical source masks or wave/physics coordinates.
export function patchWideReadability0351(fragment){
 let source=patchWideRoad0350(fragment);
 function required(a,b){if(!source.includes(a))throw Error("Wide readability 0.35.1 missing "+a);source=source.replace(a,b);}
 required("#include <common>","#include <common>\n"+READABILITY_GLSL);
 required("float absL = abs(trackL)/"+scale+";","float absL = abs(widePaint0351(trackL));");
 for(const n of ["4.0","8.8"])required("trackStripe(abs(vTrackCoord.y)/"+scale+", "+n,"trackStripe(abs(widePaint0351(vTrackCoord.y)), "+n);
 const uv="vec2(vTrackCoord.x,vTrackCoord.y/"+scale+")",newUv="vec2(vTrackCoord.x,widePaint0351(vTrackCoord.y))";
 required("skyshieldSurface("+uv+", outgoingLight)","skyshieldSurface("+newUv+", outgoingLight)");
 if(source.includes("skyshieldMask("+uv+")"))required("skyshieldMask("+uv+")","skyshieldMask("+newUv+")");
 // Leave the actual 20m rhythm and 1.9m arrow width intact. Improve
 // the luminous core without raising global bloom or the white crest.
 required("float stroke=1.0-smoothstep("+g(P.chevronStrokeMeters)+","+g(P.chevronStrokeMeters)+"+aa,d);",
  "float strokeWidth=mix("+g(P.chevronStrokeMeters)+","+g(R.arrowStroke)+",uWideReadability0351);\n float stroke=1.0-smoothstep(strokeWidth,strokeWidth+aa,d);");
 required("road=mix(road,wideArrowTint0350,wideArrow0350*.68);",[
  "vec3 wideHue0351=wideArrowTint0350/max(.001,max(wideArrowTint0350.r,max(wideArrowTint0350.g,wideArrowTint0350.b)));",
  "vec3 wideCore0351=mix(wideHue0351,vec3(1.0),"+g(R.arrowWhiteMix)+");",
  "float wideNoPad0351=1.0-smoothstep(0.0,.1,padCoverage);",
  "float wideEdge0351=trackStripe(abs(trackL),"+g(R.halfWidth-.42)+",.075,.13)*wideNoPad0351;",
  "float wideDeck0351=(1.0-smoothstep("+g(R.innerGuide-.5)+","+g(R.innerGuide+.25)+",abs(trackL)))*wideNoPad0351;",
  "road+=uWideReadability0351*(vec3(.006,.007,.010)+wideHue0351*"+g(R.deckBody)+")*wideDeck0351;",
  "road=mix(road,wideHue0351,.24*wideEdge0351*uWideReadability0351);",
  "road=mix(road,mix(wideArrowTint0350,wideCore0351,uWideReadability0351),wideArrow0350*.68);"
 ].join("\n"));
 required("totalEmissiveRadiance += wideArrowTint0350*wideArrow0350*.32;",
  "totalEmissiveRadiance += mix(wideArrowTint0350*.32,wideCore0351*"+g(R.arrowEmission)+",uWideReadability0351)*wideArrow0350+wideHue0351*wideEdge0351*"+g(R.edgeEnergy)+"*uWideReadability0351;");
 return source;
}
export function installWideRoad0350(material,{readability=false}={}){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey;
 let compiled=0,disposed=false;const U={uWideReadability0351:{value:readability?1:0}};
 material.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);
  shader.fragmentShader=readability?patchWideReadability0351(shader.fragmentShader):patchWideRoad0350(shader.fragmentShader);if(readability)Object.assign(shader.uniforms,U);compiled++;
 };
 material.customProgramCacheKey=function(){return key.call(this)+(readability?"|wide-road-readability-0351":"|wide-road-chevron-0350");};
 material.needsUpdate=true;
 return {setReadability(on){U.uWideReadability0351.value=on?1:0;},stats:()=>({version:readability?R.version:P.version,readability:U.uWideReadability0351.value,innerGuide:U.uWideReadability0351.value?R.innerGuide:4*P.scale,outerGuide:U.uWideReadability0351.value?R.outerGuide:8.8*P.scale,centerWidth:2*(U.uWideReadability0351.value?R.innerGuide:4*P.scale),width:P.widthMeters,scale:P.scale,chevronPitch:P.chevronPitchMeters,
  chevronWidth:2*P.chevronHalfWidthMeters,compiled,addedDrawBatches:0,addedTriangles:0,addedPasses:0}),
  dispose(){if(disposed)return;disposed=true;material.onBeforeCompile=before;material.customProgramCacheKey=key;material.needsUpdate=true;}};
}
