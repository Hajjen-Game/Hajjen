import test from 'node:test';
import assert from 'node:assert/strict';
import {trueVelocityResponse,cameraHistoryValid,TRUE_VELOCITY_SHADER,sharpTelemetryBlurFragment} from '../../rendering/true-velocity-motion-blur.mjs';
test('every mode is zero at and below launch speed, even with boost',()=>{
 for(const mode of ['off','low','medium','high','ultra','extreme'])for(const speedMultiplier of [0,.5,1])
  assert.equal(trueVelocityResponse({mode,playing:true,speedMultiplier,boostMultiplier:1.4}).gain,0);
 assert.equal(trueVelocityResponse({mode:'extreme',playing:false,speedMultiplier:3}).gain,0);
});
test('progressive response follows actual speed; quality and shutter normalization are bounded',()=>{
 const f={playing:true,mode:'high'};
 const values=[1,1.2,1.6,2,2.5,3.15].map(speedMultiplier=>trueVelocityResponse({...f,speedMultiplier}).gain);
 assert.equal(values[0],0);assert.ok(values.slice(1).every((v,i)=>v>values[i]));
 const high={...f,speedMultiplier:3},a=trueVelocityResponse(high);
 assert.ok(trueVelocityResponse({...high,mode:'ultra'}).gain>a.gain);
 assert.ok(trueVelocityResponse({...high,boostMultiplier:1.4}).gain>a.gain);
 assert.equal(trueVelocityResponse({...high,dt:1/30}).exposure,a.exposure/2);
 assert.equal(trueVelocityResponse({...high,dt:1/120}).exposure,a.exposure*2);
 assert.equal(trueVelocityResponse({...high,comparison:0}).gain,0);
 const reduced=trueVelocityResponse({...high,adaptiveLevel:2});
 assert.equal(reduced.samples,3);assert.ok(reduced.maxSpan<a.maxSpan&&reduced.gain<a.gain);
 assert.equal(trueVelocityResponse({...high,adaptiveLevel:1}).samples,5);
});
test('history rejects cuts, stalls and large rotation, allows genuine frame translation',()=>{
 const matrix=(x=0)=>({elements:[1,0,0,0,0,1,0,0,0,0,1,0,x,0,0,1]});
 assert.equal(cameraHistoryValid(null,matrix(),1/60),false);
 assert.equal(cameraHistoryValid(matrix(),matrix(2),1/60),true);
 assert.equal(cameraHistoryValid(matrix(),matrix(30),1/60),false);
 assert.equal(cameraHistoryValid(matrix(),matrix(2),.2),false);
 const rotated=matrix();rotated.elements[0]=-1;rotated.elements[10]=-1;
 assert.equal(cameraHistoryValid(matrix(),rotated,1/60),false);
});
test('shader uses real depth and previous clip, rejects cross-depth samples and protects craft',()=>{
 const s=TRUE_VELOCITY_SHADER.fragmentShader;
 assert.match(s,/texture2D\(tDepth,vUv\)/);assert.match(s,/uPreviousClipFromView\*view/);
 assert.match(s,/linearDepth\(d\)/);assert.match(s,/1\.0-protect\(uv\)/);
 assert.ok(!s.includes('vec2(0.5,0.55)'));
});

test("sharp telemetry bypasses center and rejects marked shutter taps, original shader retained",()=>{
 const original=TRUE_VELOCITY_SHADER.fragmentShader,sharp=sharpTelemetryBlurFragment(original);
 assert.ok(sharp.indexOf("if(clean.a<0.999)")<sharp.indexOf("texture2D(tDepth,vUv)"));
 assert.match(sharp,/if\(tap\.a>=0\.999\)/);
 assert.match(sharp,/texelFetch\(tDiffuse,ivec2\(gl_FragCoord\.xy\),0\)/);
 assert.match(sharp,/uniform highp sampler2D tDiffuse/);
 assert.doesNotMatch(original,/texelFetch/);
 assert.doesNotMatch(original,/clean\.a<0\.999/);
 assert.match(sharp,/uPreviousClipFromView\*view/);
});

import {cinematicShutterPairs,CINEMATIC_SHUTTER,TRUE_VELOCITY} from '../../rendering/true-velocity-motion-blur.mjs';
test('cinematic shutter retains sample budget, endpoints, weight sum and short-span taps',()=>{
 for(const samples of [3,5,7]){
  const n=(samples-1)/2,old=Array.from({length:n},(_,k)=>({offset:(k+1)/n*.5,weight:1-.8*((k+1)/n*.5)}));
  for(const phase of [-1,-.5,0,.5,1]){
   const short=cinematicShutterPairs(samples,.01,phase),long=cinematicShutterPairs(samples,.12,phase);
   assert.equal(long.length,n);assert.equal(long.at(-1).offset,.5);
   for(let i=0;i<n;i++){
    assert.ok(Math.abs(short[i].offset-old[i].offset)<1e-12);
    assert.ok(Math.abs(long[i].weight-old[i].weight)<1e-12);
    assert.ok(long[i].offset>0&&long[i].offset<=.5);
    if(i>0)assert.ok(long[i].offset>long[i-1].offset);
   }
   if(samples===3)assert.deepEqual(long,short);
   const rms=p=>Math.sqrt(2*p.reduce((s,t)=>s+t.weight*t.offset**2,0)/(1+2*p.reduce((s,t)=>s+t.weight,0)));
   assert.ok(Math.abs(rms(long)/rms(old)-1)<.09);
  }
  if(samples>3)assert.notDeepEqual(cinematicShutterPairs(samples,.12,-1),cinematicShutterPairs(samples,.12,1));
 }
 assert.equal(CINEMATIC_SHUTTER.version,'0.31.8');
 assert.equal(TRUE_VELOCITY.maxSamples,7);
});
test('existing exposure and span for every quality and mode stay on approved response at representative speeds',()=>{
 for(const kmh of [200,400,600,800,1000,1200])for(const mode of Object.keys(TRUE_VELOCITY.modes))for(const adaptiveLevel of [0,1,2]){
  const t=Math.max(0,Math.min(1,(kmh/3.6/44-1)/2.15)),q=[1,.82,.65][adaptiveLevel],m=TRUE_VELOCITY.modes[mode];
  const r=trueVelocityResponse({playing:true,mode,speedMultiplier:kmh/3.6/44,adaptiveLevel});
  assert.ok(Math.abs(r.gain-t*t*(3-2*t)*m[0]*q)<1e-12);
  assert.equal(r.maxSpan,m[1]*q);assert.equal(r.samples,[7,5,3][adaptiveLevel]);
 }
});
test('shader retains symmetric depth-aware gather and stable screen phase',()=>{
 const s=TRUE_VELOCITY_SHADER.fragmentShader;
 assert.match(s,/floor\(gl_FragCoord\.xy\)/);
 assert.match(s,/smoothstep\(0\.018,0\.065,boundedSpan\)/);
 assert.match(s,/if\(i<\(uSamples-1\)\/2\)/);
 assert.match(s,/signIndex==0\?-1\.0:1\.0/);
 assert.match(s,/smoothstep\(0\.08,0\.32,relative\)/);
 assert.match(s,/1\.0-0\.8\*nominal/);
 assert.doesNotMatch(s,/uniform\s+float\s+uTime/);
});
