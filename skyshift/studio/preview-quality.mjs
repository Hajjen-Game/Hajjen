// Studio-only pixel budget: the inspection scene renders on demand.
// No effect on race resolution, performance policy or quality selection.
export function previewPixelRatio(dpr,width,height,lowMemory=false){
 const ratio=Number.isFinite(dpr)&&dpr>0?dpr:1;
 const area=Math.max(1,width)*Math.max(1,height);
 const cap=lowMemory?1.5:2;
 const budget=lowMemory?850000:1600000;
 return Math.min(ratio,cap,Math.sqrt(budget/area));
}
