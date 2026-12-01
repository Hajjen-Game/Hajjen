// Studio transfer of the actual 0.30.5 Skyshield surface shader.
// The staggered lattice below is verbatim from rendering/road/skyshield-surface.mjs.
// Keep the road shader unchanged. Adapt its nested distance masks to luminous rims.
export const SKYSHIELD_HEX_GLSL=`
vec2 skyshieldHex(vec2 p){
 // Two staggered sublattices make a continuous hex grid.
 vec2 period=vec2(1.0,1.7320508);
 vec2 a=mod(p+period*.5,period)-period*.5;
 vec2 b=mod(p,period)-period*.5;
 return dot(a,a)<dot(b,b)?a:b;
}
`;
export const STUDIO_INLAY_GLSL=SKYSHIELD_HEX_GLSL+`
vec3 studioEnergy(vec3 tint){
 vec3 e=max(tint,vec3(0.0));
 return vec3(.018)+.94*e/max(.001,max(e.r,max(e.g,e.b)));
}
vec3 studioHexInlay(vec2 p,vec3 tint){
 vec2 h=skyshieldHex(p);
 float dist=max(abs(h.x),dot(abs(h),vec2(.5,.8660254)));
 float aa=clamp(max(fwidth(p.x),fwidth(p.y))*.65,.006,.22);
 // Skyshield 0.30.5 uses nested cell/core masks; for a wall outline
 // invert their interior, keeping the luminous energy on the shared edges.
 float cell=1.0-smoothstep(.445-aa,.445+aa,dist);
 float core=1.0-smoothstep(.36-aa,.36+aa,dist);
 float rim=smoothstep(.445-aa,.445+aa,dist);
 float hot=smoothstep(.480-aa,.480+aa,dist);
 float halo=1.0-core;
 vec3 e=studioEnergy(tint);
 vec3 glass=vec3(.006,.009,.017)+e*(.012+.055*halo+.025*cell);
 return glass+e*(.47*rim+.48*hot+.12*halo)*1.65;
}
vec3 studioLinearInlay(vec2 p,vec3 tint,float strength){
 float dist=max(abs(p.x-.5),abs(p.y-.5));
 float aa=clamp(max(fwidth(p.x),fwidth(p.y))*.65,.006,.20);
 float cell=1.0-smoothstep(.445-aa,.445+aa,dist);
 float core=1.0-smoothstep(.36-aa,.36+aa,dist);
 vec3 e=studioEnergy(tint);
 return vec3(.005,.010,.015)+e*(.47+.48*core)*cell*strength;
}
`;
// CPU reference for the same two staggered lattices (test periodicity and bounds).
export function hexDistance(x,y){
 const mod=(a,b)=>((a%b)+b)%b,py=1.7320508;
 const a=[mod(x+.5,1)-.5,mod(y+py*.5,py)-py*.5],b=[mod(x,1)-.5,mod(y,py)-py*.5];
 const h=a[0]**2+a[1]**2<b[0]**2+b[1]**2?a:b;
 return Math.max(Math.abs(h[0]),Math.abs(h[0])*.5+Math.abs(h[1])*.8660254);
}
