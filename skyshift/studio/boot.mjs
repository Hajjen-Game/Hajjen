// Shared art has historical URL-resolved palette/road constants. Resolve
// the accepted art release before importing those modules, without game boot.
const u=new URL(location.href);
u.searchParams.set("track","vault");u.searchParams.set("v","0.30.8");u.searchParams.set("vaultJump","1");
u.searchParams.set("visualComfort","soft-satin");
history.replaceState(null,"",u.href);
import("./studio.mjs").then(m=>m.startStudio()).catch(e=>{
 const status=document.getElementById("status");status.hidden=false;status.textContent="Studio kunde inte starta: "+e.message;console.error(e);
});
