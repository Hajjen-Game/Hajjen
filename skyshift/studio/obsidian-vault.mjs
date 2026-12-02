// Studio art profile on the real shared banked source sampler.
// A polygonal closed shell, not a rescaled round vault or separate track.
export const OBSIDIAN_PROFILE=Object.freeze([
 [0,-12.25,.075],[5,-28,.075],[7,-28,8],[10,-23,20],[13,-17,25],[15,0,25],
 [17,17,25],[20,23,20],[23,28,8],[25,28,.075],[30,12.25,.075]
].map(Object.freeze));
export const OBSIDIAN_STYLE=Object.freeze({width:56,height:25,flatRoofWidth:34,bay:24,face:.46,shoulder:.24,fixtureDepth:.57,roofHalf:.022,sideHalf:.026});
const mix=(a,b,t)=>a+(b-a)*t;
const empty=()=>({p:[],c:[],arc:[],uv:[],local:[]});
const strips=Object.freeze({3:{center:.45,white:false},4:{center:.18,white:true},5:{center:.82,white:true},6:{center:.55,white:false}});
export function obsidianPoint(f,t,depth=0){
 const a=OBSIDIAN_PROFILE[f],b=OBSIDIAN_PROFILE[f+1],dx=b[1]-a[1],dy=b[2]-a[2],n=Math.hypot(dx,dy);
 return [mix(a[1],b[1],t)+depth*dy/n,mix(a[2],b[2],t)-depth*dx/n];
}
export function buildObsidianData(sample){
 const panels=empty(),spine=empty(),arch=empty(),fixtures=[];
 let shellQuads=0;
 function surface(dest,f,s0,s1,t0,t1,depth,color,uv=(s,t)=>[(s-s0)/(s1-s0),(t-t0)/(t1-t0)]){
  if(s1-s0<1e-6||t1-t0<1e-6)return;
  const n=Math.ceil((s1-s0)/1.5),a=OBSIDIAN_PROFILE[f],b=OBSIDIAN_PROFILE[f+1];
  for(let i=0;i<n;i++){
   const x=mix(s0,s1,i/n),y=mix(s0,s1,(i+1)/n);
   for(const [s,t] of [[x,t0],[y,t0],[y,t1],[x,t0],[y,t1],[x,t1]]){
    const p=sample(s,...obsidianPoint(f,t,typeof depth==="function"?depth(s,t):depth));
    dest.p.push(p.x,p.y,p.z);dest.c.push(...(typeof color==="function"?color(s,t):color));dest.arc.push(s);dest.uv.push(...uv(s,t));dest.local.push(mix(a[0],b[0],t),s);
   }
  }
 }
 for(let f=0;f<OBSIDIAN_PROFILE.length-1;f++){
  const floor=f===0||f===9,strip=strips[f],roof=f===4||f===5;
  // Continuous backing spans every facet including the road shoulders.
  // Separate relief surfaces sit in front; gaps never expose the exterior.
  surface(panels,f,0,368,0,1,0,[floor?.42:.28,0,floor?.008:.012]);shellQuads+=Math.ceil(368/1.5);
  if(floor)continue;
  const half=roof?OBSIDIAN_STYLE.roofHalf:OBSIDIAN_STYLE.sideHalf,gap=half+.028;
  const bands=strip?[[.018,strip.center-gap],[strip.center+gap,.982]]:[[.018,.982]];
  const bays=Math.ceil(368/OBSIDIAN_STYLE.bay);
  for(let i=0;i<bays;i++){
   const from=368*i/bays,to=368*(i+1)/bays,a=from+1.0,b=to-1.0;
   // Dark transverse structural frames rather than luminous round hoops.
   surface(panels,f,from+.12,from+.88,.012,.988,.64,[.46,.01,.016]);
   for(const [lo,hi] of bands){
    const ts=[lo,lo+(hi-lo)*.055,hi-(hi-lo)*.055,hi],ss=[a,a+.6,b-.6,b];
    const depth=(s,t)=>{const w=Math.max(0,Math.min(1,(s-a)/.6,(b-s)/.6,(t-lo)/((hi-lo)*.055),(hi-t)/((hi-lo)*.055)));return mix(OBSIDIAN_STYLE.shoulder,OBSIDIAN_STYLE.face,w);};
    const uv=(s,t)=>[(s-a)/(b-a),(t-lo)/(hi-lo)];
    const color=(s,t)=>{
     const light=strip?Math.exp(-((Math.abs(t-strip.center)/.24)**2))*.105:.018;
     return [roof?.84:1.04,.012,light+.012];
    };
    for(let j=0;j<3;j++)for(let k=0;k<3;k++)surface(panels,f,ss[j],ss[j+1],ts[k],ts[k+1],depth,color,uv);
   }
   if(strip){
    // Long inset fixture in its own real slot. White roof core and
    // zone-colored shoulder strips use the shared HDR inlay shader.
    const lo=strip.center-half,hi=strip.center+half;
    surface(panels,f,a+.24,b-.24,strip.center-gap*.88,strip.center+gap*.88,.31,[.18,0,.014]);
    surface(spine,f,a+.42,b-.42,lo,hi,OBSIDIAN_STYLE.fixtureDepth,[strip.white?1:0,0,strip.white?1.18:.82]);
    fixtures.push({f,start:a+.42,end:b-.42,lo,hi,white:strip.white});
   }
   // Optional zone-colored angular cross-beams using the existing arch
   // control, deliberately disabled in the initial Obsidian preset.
   const c=from+.5,lo=Math.max(0,c-1.6),hi=Math.min(368,c+1.6);
   surface(arch,f,lo,hi,.008,.992,.78,[1,1,1],(s,t)=>[s-c,roof?1:0]);
  }
 }
 return {panels,spine,arch,fixtures,shellQuads};
}
