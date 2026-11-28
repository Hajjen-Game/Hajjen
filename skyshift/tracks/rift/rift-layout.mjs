// NEON RIFT: independent route data, shared tunnel, road sampler and physics.
// Half-turn-symmetric horizontal halves close mathematically; elevation is asymmetric.
const rad=d=>d*Math.PI/180;
const half=[
 ["rift-launch-climb",250,0,0],["rift-left-hook",135,-45,25],
 ["rift-right-hook",155,45,30],["rift-leap-straight",330,0,0],
 ["rift-grip-apex",175,90,35],["rift-ridge-run",395,0,0],
 ["rift-banked-sweep",260,90,45]
];
export const RIFT_SECTIONS=Object.freeze([0,1].flatMap(h=>half.map(([id,len,deg,entry])=>Object.freeze([id+(h?"-return":""),len,rad(deg),entry]))));
export const RIFT_ELEVATION_KEYS=Object.freeze([
 [0,0],[250,25],[540,-4],[870,-4],[1045,12],[1280,30],[1440,16],[1700,0],
 [1950,-20],[2240,5],[2570,5],[2745,-10],[2980,-20],[3140,-8],[3400,0]
].map(Object.freeze));
export const RIFT_SECTORS=Object.freeze([
 {id:"rift-climb",name:"RIFT ASCENT",start:0,end:540},
 {id:"rift-drop",name:"RIFT DROP & CARVE",start:540,end:1700},
 {id:"rift-valley",name:"ABYSSAL VALLEY",start:1700,end:2240},
 {id:"rift-finale",name:"RIFT FINALE",start:2240,end:3400}
].map(Object.freeze));
export const RIFT_BANK_DEGREES=Object.freeze(Object.fromEntries([0,1].flatMap(h=>[["rift-left-hook",18],["rift-right-hook",20],["rift-grip-apex",28],["rift-banked-sweep",24]].map(([id,d])=>[id+(h?"-return":""),d]))));
export const RIFT_APEX_PULSES=Object.freeze({"rift-grip-apex":.0022,"rift-grip-apex-return":.0022});
export const RIFT_GRIP_APEXES=Object.freeze([0,1700].map((o,i)=>Object.freeze({
 id:"rift-grip-"+(i+1),name:"RIFT GRIP APEX",funnelStart:o+870,throatStart:o+905,throatEnd:o+1010,funnelEnd:o+1045,
 minWidthMeters:19.2,normalWidthMeters:23.2,peakCurvature:Math.PI/2/140+.0011,fullGripRequiredAtFastestZone:true
})));
export const RIFT_JUMPS=Object.freeze([625,2325].map((start,i)=>Object.freeze({
 id:"rift-leap-"+(i+1),name:i?"ABYSS LEAP":"RIFT LEAP",
 start,end:start+54.4,lipMeters:start,approachStart:start-46,
 landingClearance:54.4,launchVelocity:15.6,gravity:22,autoLaunch:true,minTakeoffSpeed:40,widthMeters:23.2,
 chamberStart:start-80,chamberFullStart:start,chamberFullEnd:start+165,chamberEnd:start+240,
 rampRise:7.5,pitDepth:8,upperWidthScale:1.28,roofScale:1.7
})));
export const RIFT_BOOST_PADS=Object.freeze([[58,90],[1120,1155],[1300,1340],[1758,1790],[2820,2855]].map(([start,end],i)=>Object.freeze({
 id:"rift-boost-"+(i+1),group:"rift-boost-"+(i+1),kind:"boost",start,end,lateralMin:-4.55,lateralMax:4.55,multiplier:1.4,durationSeconds:.92,direction:"CENTER"
})));
export const RIFT_RACE_BOOST_PADS=Object.freeze(Array.from({length:3},(_,lap)=>RIFT_BOOST_PADS.map(p=>Object.freeze({...p,id:p.id+"-lap"+(lap+1),group:p.group+"-lap"+(lap+1),start:p.start+lap*3400,end:p.end+lap*3400}))).flat());
