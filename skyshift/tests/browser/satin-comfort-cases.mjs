// Keep each same-camera reference family together; no case is removed.
export const SATIN_GROUPS=Object.freeze(["vault-8gb","vault-4gb","rift-4gb"]);
export const SATIN_MODES=Object.freeze(["classic","satin","soft-satin","zone","satin-light","default"]);
export function satinCases(group="all"){
 if(group!=="all"&&!SATIN_GROUPS.includes(group))throw Error("Unknown Satin comparison group: "+group);
 return SATIN_GROUPS.filter(key=>group==="all"||key===group).flatMap(key=>{
  const [track,memory]=key.split("-");
  return SATIN_MODES.map(mode=>[track,Number.parseInt(memory,10),mode]);
 });
}
// Evidence collector fails closed on omissions, duplicates and unexpected cases.
export function combineSatinReports(reports){
 const expected=satinCases(),key=([track,memory,mode])=>[track,memory,mode].join("/");
 const entries=new Map();
 for(const report of reports){
  if(!Array.isArray(report))throw Error("Invalid Satin report");
  for(const row of report){
   const id=key([row.track,row.memory,row.mode]);
   if(entries.has(id))throw Error("Duplicate Satin evidence: "+id);
   if(!row.proof||!row.pose)throw Error("Incomplete Satin evidence: "+id);
   entries.set(id,row);
  }
 }
 if(entries.size!==expected.length||expected.some(c=>!entries.has(key(c))))throw Error("Incomplete Satin comparison matrix");
 return expected.map(c=>entries.get(key(c)));
}
