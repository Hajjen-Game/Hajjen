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
 float aa=clamp(max(fwidth(p.x),fwidth(p.y))*.65,.0025,.18);
 // Distance from the shared edge, not distance from the cell center.
 // Thin bright core, distinct saturated rim, broad but low-energy halo.
 float edge=max(0.0,.5-dist);
 float hot=1.0-smoothstep(.010-aa,.010+aa,edge);
 float rim=1.0-smoothstep(.027-aa,.027+aa,edge);
 float halo=exp(-pow(edge/.072,2.0));
 vec3 e=studioEnergy(tint);
 vec3 glass=vec3(.004,.006,.011)+e*(.012+.105*halo);
 return glass+e*(.47*rim+.48*hot)*1.42+mix(e,vec3(1.0),.40)*hot*.48;
}
vec3 studioLinearInlay(vec2 p,vec3 tint,float strength){
 // Separate axis derivatives: a foreshortened segment should not
 // make the whole thin transverse light blurry.
 vec2 q=abs(p-.5);
 vec2 aa=clamp(fwidth(p)*.65,vec2(.0025),vec2(.20));
 vec2 cell=1.0-smoothstep(vec2(.46)-aa,vec2(.46)+aa,q);
 vec2 core=1.0-smoothstep(vec2(.32,.40)-aa,vec2(.32,.40)+aa,q);
 float halo=exp(-pow(q.y/.37,2.0))*cell.x;
 vec3 e=studioEnergy(tint);
 return vec3(.004,.007,.012)+e*(.47*cell.x*cell.y+.48*core.x*core.y+.055*halo)*strength;
}
`;
// CPU reference for the same two staggered lattices (test periodicity and bounds).
export function hexDistance(x,y){
 const mod=(a,b)=>((a%b)+b)%b,py=1.7320508;
 const a=[mod(x+.5,1)-.5,mod(y+py*.5,py)-py*.5],b=[mod(x,1)-.5,mod(y,py)-py*.5];
 const h=a[0]**2+a[1]**2<b[0]**2+b[1]**2?a:b;
 return Math.max(Math.abs(h[0]),Math.abs(h[0])*.5+Math.abs(h[1])*.8660254);
}
