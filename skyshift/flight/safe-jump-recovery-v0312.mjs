// Vault-only retry policy; no change to takeoff, steering or shield damage.
export const SAFE_JUMP_RECOVERY_0312=Object.freeze({leadSeconds:2.2,minimumLeadMeters:108,postLandingWindowMeters:180});
export function safeVaultRecovery0312({crashS,checkpoint,lapLength,raceLength,jump,cruiseSpeed,maxCruiseSpeed,onRoad}){
 const old=Math.min(raceLength-.5,checkpoint+8);
 const lap=Math.floor(crashS/lapLength),start=lap*lapLength+jump.start,end=lap*lapLength+jump.end;
 const inJump=crashS>=start&&crashS<=end+SAFE_JUMP_RECOVERY_0312.postLandingWindowMeters;
 // Also protect against a checkpoint which is itself in the gap.
 if(!inJump&&(onRoad(old,0)||old<start||old>end))return old;
 const lead=Math.max(SAFE_JUMP_RECOVERY_0312.minimumLeadMeters,SAFE_JUMP_RECOVERY_0312.leadSeconds*Math.max(cruiseSpeed,maxCruiseSpeed));
 const floor=lap*lapLength+5;
 let target=Math.max(floor,Math.min(old,start-lead));
 // Require the whole first few metres of solid centerline, not a pit edge.
 for(;target>=floor;target-=2)if(target<crashS&&target+4<start&&[0,2,4].every(d=>onRoad(target+d,0)))return target;
 return old; // Never invent a route if the authored geometry is unavailable.
}
