// 0.35.0: the central chevrons are part of the existing PBR deck, not
// a second road, a boost pad, geometry, or a blur-exempt HUD overlay.
import {WIDE_ROAD_0350 as P,WIDE_ROAD_0353} from "../../tracks/shared/production-catalog.mjs";
import {zoneRolePair} from "../../core/zone-wave.mjs";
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
export const WIDE_FINISH_0352=Object.freeze({
 version:"0.35.2",innerGuide:7.8,outerGuide:12.2,halfWidth:P.widthMeters/2,
 deckBody:.016,arrowEmission:1.04,arrowWhiteMix:.12,shoulderSpill:.026
});
const F=WIDE_FINISH_0352;
export const WIDE_TELEMETRY_0353=Object.freeze({
 version:"0.35.3",innerGuide:7.8,outerGuide:13.8,halfWidth:WIDE_ROAD_0353.widthMeters/2,
 arrowColorRole:"highlight",arrowEmission:1.04
});
const T=WIDE_TELEMETRY_0353;
export const WIDE_EDGE_SPILL_0354=Object.freeze({
 version:"0.35.4",edgeCenter:T.halfWidth-(11.6-10.4),edgeRadius:1.75,
 frameHex:0xffbc67
});
const E=WIDE_EDGE_SPILL_0354;
// Paint only: a more legible road language without raising the deck BRDF,
// global bloom, reflected light, ambient tint or changing the hex palette.
export const WIDE_ROAD_LANGUAGE_0355=Object.freeze({
 version:"0.35.5",pitch:13.6,halfWidth:1.40,stroke:.22,emission:1.24,paintMix:.82
});
const L=WIDE_ROAD_LANGUAGE_0355;
export const WIDE_CADENCE_0356=Object.freeze({
 ...L,version:"0.35.6",pitch:2*L.pitch,phaseOffset:L.pitch*.5,boostFrameRole:"highlight"
});
const C=WIDE_CADENCE_0356;
export const WIDE_EDGE_RESTORE_0357=Object.freeze({
 version:"0.35.7",center:E.edgeCenter,radius:3.05,innerFade:8.8,innerFull:10.5,gain:1.2
});
const S=WIDE_EDGE_RESTORE_0357;
export function wideEdgeSpill0357(lateral,straight=1,pulse=1,tunnel=1,guideSafe=1){
 const x=Math.abs(lateral);
 return Math.exp(-Math.pow((x-S.center)/S.radius,2))*smooth(S.innerFade,S.innerFull,x)*straight*pulse*tunnel*guideSafe*S.gain;
}
export function wideChevronMask0356(s,lateral,padCoverage=0){
 const phase=(((s+C.phaseOffset)%C.pitch)+C.pitch)%C.pitch-C.pitch*.5;
 const x=Math.abs(lateral),d=Math.abs(phase+P.chevronSlope*x);
 return (1-smooth(C.stroke,C.stroke+.08,d))*
 (1-smooth(C.halfWidth-.08,C.halfWidth,x))*(1-smooth(0,.1,padCoverage));
}
export function wideChevronMask0355(s,lateral,padCoverage=0){
 const phase=((s%L.pitch)+L.pitch)%L.pitch-L.pitch*.5;
 const x=Math.abs(lateral),d=Math.abs(phase+P.chevronSlope*x);
 return (1-smooth(L.stroke,L.stroke+.08,d))*
 (1-smooth(L.halfWidth-.08,L.halfWidth,x))*(1-smooth(0,.1,padCoverage));
}
export function wideEdgeSpill0354(lateral){
 return Math.exp(-Math.pow((Math.abs(lateral)-E.edgeCenter)/E.edgeRadius,2));
}
export function widePaintCoordinate0353(lateral){
 const a=Math.abs(lateral),x=a<=T.innerGuide?4*a/T.innerGuide:
  a<=T.outerGuide?4+4.8*(a-T.innerGuide)/(T.outerGuide-T.innerGuide):
  8.8+2.8*(a-T.outerGuide)/(T.halfWidth-T.outerGuide);
 return Math.sign(lateral)*x;
}
export function chevronColorPair0353(wave){return zoneRolePair(wave,"highlight",true);}
export function widePaintCoordinate0352(lateral,enabled=true){
 if(!enabled)return widePaintCoordinate0351(lateral);
 const a=Math.abs(lateral),x=a<=F.innerGuide?4*a/F.innerGuide:
  a<=F.outerGuide?4+4.8*(a-F.innerGuide)/(F.outerGuide-F.innerGuide):
  8.8+2.8*(a-F.outerGuide)/(F.halfWidth-F.outerGuide);
 return Math.sign(lateral)*x;
}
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
// Final visual finish is a QA-switchable extension of the same shader.
export function patchWideFinish0352(fragment){
 let source=patchWideReadability0351(fragment);
 function required(a,b){if(!source.includes(a))throw Error("Wide finish 0.35.2 missing "+a);source=source.replace(a,b);}
 required("uniform float uWideReadability0351;","uniform float uWideReadability0351,uWideFinish0352;");
 required(" return mix(lateral/"+scale+",sign(lateral)*x,uWideReadability0351);",
  " float finalX=a<="+g(F.innerGuide)+"?4.0*a/"+g(F.innerGuide)+":a<="+g(F.outerGuide)+"?4.0+4.8*(a-"+g(F.innerGuide)+")/"+g(F.outerGuide-F.innerGuide)+":8.8+2.8*(a-"+g(F.outerGuide)+")/"+g(F.halfWidth-F.outerGuide)+";\n return mix(lateral/"+scale+",sign(lateral)*mix(x,finalX,uWideFinish0352),uWideReadability0351);");
 required("vec3 wideCore0351=mix(wideHue0351,vec3(1.0),"+g(R.arrowWhiteMix)+");",
  "float finish0352=uWideReadability0351*uWideFinish0352;\n vec3 wideAccent0352=zoneAccent/max(.001,max(zoneAccent.r,max(zoneAccent.g,zoneAccent.b)));\n wideHue0351=mix(wideHue0351,mix(wideHue0351,wideAccent0352,.72),finish0352);\n vec3 wideCore0351=mix(wideHue0351,vec3(1.0),mix("+g(R.arrowWhiteMix)+","+g(F.arrowWhiteMix)+",finish0352));");
 required("float wideDeck0351=(1.0-smoothstep("+g(R.innerGuide-.5)+","+g(R.innerGuide+.25)+",abs(trackL)))*wideNoPad0351;",
  "float wideInner0352=mix("+g(R.innerGuide)+","+g(F.innerGuide)+",finish0352);\n float wideDeck0351=(1.0-smoothstep(wideInner0352-.5,wideInner0352+.25,abs(trackL)))*wideNoPad0351;");
 required("wideHue0351*"+g(R.deckBody)+")*wideDeck0351;",
  "wideHue0351*mix("+g(R.deckBody)+","+g(F.deckBody)+",finish0352))*wideDeck0351;\n float wideSpill0352=smoothstep(wideInner0352-1.6,wideInner0352+.5,abs(trackL))*(1.0-smoothstep("+g(F.halfWidth-1.5)+","+g(F.halfWidth)+",abs(trackL)));\n road+=wideHue0351*"+g(F.shoulderSpill)+"*wideSpill0352*wideNoPad0351*finish0352;");
 required("wideCore0351*"+g(R.arrowEmission)+",uWideReadability0351)","wideCore0351*mix("+g(R.arrowEmission)+","+g(F.arrowEmission)+",finish0352),uWideReadability0351)");
 return source;
}
// Preserve the earlier paint comparison modes, but use actual new width
// for native road spill, perimeter and the finished telemetry layout.
export function patchWideTelemetry0353(fragment){
 let source=patchWideFinish0352(fragment);
 function required(a,b){if(!source.includes(a))throw Error("Wide telemetry 0.35.3 missing "+a);source=source.replace(a,b);}
 required("uniform float uWideReadability0351,uWideFinish0352;","uniform float uWideReadability0351,uWideFinish0352;\nuniform vec3 uWideHexFrom0353,uWideHexTo0353;\nuniform float uWideHexFront0353,uWideHexActive0353;");
 required(" float finalX=a<="+g(F.innerGuide)+"?4.0*a/"+g(F.innerGuide)+":a<="+g(F.outerGuide)+"?4.0+4.8*(a-"+g(F.innerGuide)+")/"+g(F.outerGuide-F.innerGuide)+":8.8+2.8*(a-"+g(F.outerGuide)+")/"+g(F.halfWidth-F.outerGuide)+";",
  " float finalX=a<="+g(T.innerGuide)+"?4.0*a/"+g(T.innerGuide)+":a<="+g(T.outerGuide)+"?4.0+4.8*(a-"+g(T.innerGuide)+")/"+g(T.outerGuide-T.innerGuide)+":8.8+2.8*(a-"+g(T.outerGuide)+")/"+g(T.halfWidth-T.outerGuide)+";");
 required("vec3 wideCore0351=mix(wideHue0351,vec3(1.0),mix("+g(R.arrowWhiteMix)+","+g(F.arrowWhiteMix)+",finish0352));",
  "float wideHexSigned0353=mod(trackS-uWideHexFront0353+.5*uCircuitLength,uCircuitLength)-.5*uCircuitLength;\n float wideHexMix0353=uWideHexActive0353*(1.0-smoothstep(-66.0,66.0,wideHexSigned0353));\n vec3 wideHex0353=mix(uWideHexFrom0353,uWideHexTo0353,wideHexMix0353);\n vec3 wideHexHue0353=wideHex0353/max(.001,max(wideHex0353.r,max(wideHex0353.g,wideHex0353.b)));\n vec3 wideCore0351=mix(mix(wideHue0351,vec3(1.0),"+g(R.arrowWhiteMix)+"),wideHexHue0353,finish0352);");
 // Only the arrow inherits the wall hex role. Preserve approved road body hue.
 required("float wideEdge0351=trackStripe(abs(trackL),"+g(R.halfWidth-.42)+",.075,.13)","float wideEdge0351=trackStripe(abs(trackL),"+g(T.halfWidth-.42)+",.075,.13)");
 required("smoothstep("+g(F.halfWidth-1.5)+","+g(F.halfWidth)+",abs(trackL))","smoothstep("+g(T.halfWidth-1.5)+","+g(T.halfWidth)+",abs(trackL))");
 for(const id of ["a93L","u94Lateral","s95RoadSide"])source=source.replace("float "+id+"=abs(vTrackCoord.y)/"+scale+";","float "+id+"=abs(vTrackCoord.y)/"+g(WIDE_ROAD_0353.scale)+";");
 // 0.35.4: native emitter already follows widthAt; use physical metres
 // and the same distance from the edge rather than a stretched old mask.
 // Earlier shader comparisons and the non-Wide route remain unchanged.
 source=source.replace("float s95RoadSide=abs(vTrackCoord.y)/"+g(WIDE_ROAD_0353.scale)+";","float s95RoadSide=abs(vTrackCoord.y);")
  .replace("float s95Across=exp(-pow((s95RoadSide-10.4)/3.05,2.0));","float s95Across=exp(-pow((s95RoadSide-"+g(E.edgeCenter)+")/"+g(E.edgeRadius)+",2.0));");
 // The legacy pad palette is zone-coupled. Isolate only its rim in the
 // approved warm amber; inner pad arrows and ordinary road chevrons retain
 // their own existing palette/wave. Linear RGB for sRGB #ffbc67.
 source=source.replace("road=mix(road,zoneBoost,clamp(boostArrows*.97+\n    vaultHalo0283*.23+vaultRim0283*.58,0.0,1.0));",
  "vec3 widePadFrame0354=vec3(1.0,.503,.136);\n  road=mix(road,zoneBoost,clamp(boostArrows*.97+vaultHalo0283*.23,0.0,1.0));\n  road=mix(road,widePadFrame0354,vaultRim0283*.58);")
  .replace("vaultHalo0283*.46+vaultRim0283*.21+padCoverage*.035)","vaultHalo0283*.46+padCoverage*.035)+widePadFrame0354*vaultRim0283*.21");
 return source;
}
// Independent QA toggle keeps an exact same-camera 0.35.4 comparison.
export function patchWideRoadLanguage0355(fragment){
 let source=patchWideTelemetry0353(fragment);
 function required(a,b){if(!source.includes(a))throw Error("Wide language 0.35.5 missing "+a);source=source.replace(a,b);}
 required("uniform float uWideReadability0351,uWideFinish0352;","uniform float uWideReadability0351,uWideFinish0352,uWideRoadLanguage0355;");
 required(" float phase=mod(s,"+g(P.chevronPitchMeters)+")-"+g(P.chevronPitchMeters*.5)+";",
  " float language0355=uWideRoadLanguage0355*uWideReadability0351*uWideFinish0352;\n float pitch0355=mix("+g(P.chevronPitchMeters)+","+g(L.pitch)+",language0355);\n float phase=mod(s,pitch0355)-pitch0355*.5;");
 required("float strokeWidth=mix("+g(P.chevronStrokeMeters)+","+g(R.arrowStroke)+",uWideReadability0351);",
  "float strokeWidth=mix(mix("+g(P.chevronStrokeMeters)+","+g(R.arrowStroke)+",uWideReadability0351),"+g(L.stroke)+",language0355);");
 required("float arms=1.0-smoothstep("+g(P.chevronHalfWidthMeters)+"-edge,"+g(P.chevronHalfWidthMeters)+"+edge,x);",
  "float halfWidth0355=mix("+g(P.chevronHalfWidthMeters)+","+g(L.halfWidth)+",language0355);\n float arms=1.0-smoothstep(halfWidth0355-edge,halfWidth0355+edge,x);");
 required("wideArrow0350*.68);","wideArrow0350*mix(.68,"+g(L.paintMix)+",uWideRoadLanguage0355*finish0352));");
 required("wideCore0351*mix("+g(R.arrowEmission)+","+g(F.arrowEmission)+",finish0352)",
  "wideCore0351*mix("+g(R.arrowEmission)+",mix("+g(F.arrowEmission)+","+g(L.emission)+",uWideRoadLanguage0355),finish0352)");
 return source;
}
// Preserve every other 0.35.5 arrow at its original station. The current
// boost frame and inner arrows use the very same unperturbed highlight wave.
export function patchWideCadence0356(fragment){
 let source=patchWideRoadLanguage0355(fragment);
 function required(a,b){if(!source.includes(a))throw Error("Wide cadence 0.35.6 missing "+a);source=source.replace(a,b);}
 required("pitch0355=mix("+g(P.chevronPitchMeters)+","+g(L.pitch)+",language0355)","pitch0355=mix("+g(P.chevronPitchMeters)+","+g(C.pitch)+",language0355)");
 required("float phase=mod(s,pitch0355)-pitch0355*.5;","float phase=mod(s+"+g(C.phaseOffset)+"*language0355,pitch0355)-pitch0355*.5;");
 // Move the existing hex wave calculation ahead of boost paint. No second
 // wave or new palette. Retain the old boost frame in QA comparison mode.
 const start=source.indexOf("float wideHexSigned0353="),end=source.indexOf("vec3 wideCore0351=",start);
 if(start<0||end<=start)throw Error("Wide cadence missing hex wave");
 const wave=source.slice(start,end);
 source=source.slice(0,start)+source.slice(end);
 required("float padCoverage =",wave+"zoneBoost=mix(zoneBoost,wideHex0353,uWideRoadLanguage0355*uWideReadability0351*uWideFinish0352);\n  float padCoverage =");
 // Non-Vault test fixtures do not compile the actual main pad shader.
 source=source.replace("vec3 widePadFrame0354=vec3(1.0,.503,.136);","vec3 widePadFrame0354=mix(vec3(1.0,.503,.136),zoneBoost,uWideRoadLanguage0355*uWideReadability0351*uWideFinish0352);");
 return source;
}
// The native GGX r263Keep includes a legacy absolute 11.75m road-edge
// cutoff. At 14.46m the moved spill was multiplied by zero. Do not widen
// that native mask; only S95 receives its own physical edge support.
export function patchWideEdgeRestore0357(fragment){
 let source=patchWideCadence0356(fragment);
 if(!source.includes("float s95Energy="))return source;
 function required(a,b){if(!source.includes(a))throw Error("Wide edge restore 0.35.7 missing "+a);source=source.replace(a,b);}
 required("#include <common>","#include <common>\nuniform float uWideEdgeRestore0357;");
 required("float s95Across=exp(-pow((s95RoadSide-"+g(E.edgeCenter)+")/"+g(E.edgeRadius)+",2.0));",
  "float s95Across=exp(-pow((s95RoadSide-"+g(S.center)+")/mix("+g(E.edgeRadius)+","+g(S.radius)+",uWideEdgeRestore0357),2.0));");
 required("float s95Finish=s95Energy*s95GuideSafe*r263Keep;",
  "float s95WideKeep0357=r263Tunnel*smoothstep("+g(S.innerFade)+","+g(S.innerFull)+",s95RoadSide)*"+g(S.gain)+";\n float s95Finish=s95Energy*s95GuideSafe*mix(r263Keep,s95WideKeep0357,uWideEdgeRestore0357);");
 return source;
}
export function installWideRoad0350(material,{readability=false,finish=false,rebalance=false,roadLanguage=false,cadenceSync=false,edgeRestore=false,THREE=null}={}){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey;
 let compiled=0,disposed=false;const U={uWideReadability0351:{value:readability?1:0},uWideFinish0352:{value:finish?1:0}}; if(finish&&!readability)throw Error("Wide finish requires readability");
 if(rebalance){if(!finish||!THREE?.Color)throw Error("Wide rebalance requires finish and Color");Object.assign(U,{uWideHexFrom0353:{value:new THREE.Color()},uWideHexTo0353:{value:new THREE.Color()},uWideHexFront0353:{value:-10000},uWideHexActive0353:{value:0}});}
 if(edgeRestore){if(!cadenceSync)throw Error("Wide edge restoration requires cadence sync");U.uWideEdgeRestore0357={value:1};}
 if(cadenceSync&&!roadLanguage)throw Error("Wide cadence requires road language");
 if(roadLanguage){if(!rebalance)throw Error("Wide road language requires rebalance");U.uWideRoadLanguage0355={value:1};}
 material.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);
  shader.fragmentShader=edgeRestore?patchWideEdgeRestore0357(shader.fragmentShader):cadenceSync?patchWideCadence0356(shader.fragmentShader):roadLanguage?patchWideRoadLanguage0355(shader.fragmentShader):rebalance?patchWideTelemetry0353(shader.fragmentShader):finish?patchWideFinish0352(shader.fragmentShader):readability?patchWideReadability0351(shader.fragmentShader):patchWideRoad0350(shader.fragmentShader);if(readability)Object.assign(shader.uniforms,U);compiled++;
 };
 material.customProgramCacheKey=function(){return key.call(this)+(edgeRestore?"|wide-edge-restore-0357":cadenceSync?"|wide-road-cadence-0356":roadLanguage?"|wide-road-language-0355":rebalance?"|wide-road-telemetry-0354":finish?"|wide-road-finish-0352":readability?"|wide-road-readability-0351":"|wide-road-chevron-0350");};
 material.needsUpdate=true;
 const languageActive=()=>!!(roadLanguage&&U.uWideRoadLanguage0355.value&&U.uWideReadability0351.value&&U.uWideFinish0352.value);
 const activeProfile=()=>U.uWideFinish0352.value?(rebalance?T:F):R;
 return {updateWave(wave){if(!rebalance)return;const p=chevronColorPair0353(wave);U.uWideHexFrom0353.value.setHex(p.from);U.uWideHexTo0353.value.setHex(p.to);U.uWideHexFront0353.value=p.front;U.uWideHexActive0353.value=p.active;},setEdgeRestore(on){if(edgeRestore)U.uWideEdgeRestore0357.value=on?1:0;},setRoadLanguage(on){if(roadLanguage)U.uWideRoadLanguage0355.value=on?1:0;},setReadability(on){U.uWideReadability0351.value=on?1:0;},setFinish(on){U.uWideFinish0352.value=finish&&on?1:0;},stats:()=>({version:edgeRestore?S.version:cadenceSync?C.version:roadLanguage?L.version:rebalance?E.version:finish?F.version:readability?R.version:P.version,arrowColorRole:rebalance?T.arrowColorRole:"accent",...(rebalance?{edgeSpillCenter:E.edgeCenter,edgeSpillRadius:edgeRestore&&U.uWideEdgeRestore0357.value?S.radius:E.edgeRadius,edgeSpillRestored:edgeRestore?U.uWideEdgeRestore0357.value:0,edgeSpillGain:edgeRestore&&U.uWideEdgeRestore0357.value?S.gain:1,boostFrameHex:cadenceSync&&languageActive()?U.uWideHexFrom0353.value.getHex():E.frameHex,boostFrameRole:cadenceSync&&languageActive()?C.boostFrameRole:"fixed-amber"}:{}),...(rebalance?{hexFrom:U.uWideHexFrom0353.value.getHex(),hexTo:U.uWideHexTo0353.value.getHex(),hexFront:U.uWideHexFront0353.value,hexActive:U.uWideHexActive0353.value}:{}),readability:U.uWideReadability0351.value,finish:U.uWideFinish0352.value,innerGuide:U.uWideReadability0351.value?activeProfile().innerGuide:4*P.scale,outerGuide:U.uWideReadability0351.value?activeProfile().outerGuide:8.8*P.scale,centerWidth:2*(U.uWideReadability0351.value?activeProfile().innerGuide:4*P.scale),width:rebalance?WIDE_ROAD_0353.widthMeters:P.widthMeters,scale:rebalance?WIDE_ROAD_0353.scale:P.scale,chevronPitch:languageActive()?(cadenceSync?C.pitch:L.pitch):P.chevronPitchMeters,
  chevronWidth:2*(languageActive()?L.halfWidth:P.chevronHalfWidthMeters),roadLanguage:languageActive()?1:0,chevronEmission:languageActive()?L.emission:U.uWideReadability0351.value?(U.uWideFinish0352.value?F.arrowEmission:R.arrowEmission):.32,compiled,addedDrawBatches:0,addedTriangles:0,addedPasses:0}),
  dispose(){if(disposed)return;disposed=true;material.onBeforeCompile=before;material.customProgramCacheKey=key;material.needsUpdate=true;}};
}
