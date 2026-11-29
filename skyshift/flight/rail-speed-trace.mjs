// Extend bounded rail diagnostics. No per-tick allocation outside contact/recovery.
const kmh=v=>Math.round(v*36)/10;
const seconds=v=>Math.round(v*1000)/1000;
export function recordRailSpeedTrace(st,{contacted,started,dt,before,actual,reference}){
 if(started){
  if(st.railSpeedTrace)st.railSpeedTrace.recoveryStatus="next-contact";
  const row=st.railContactDiagnostics.at(-1);
  if(!row)return;
  st.railSpeedTrace=row;
  Object.assign(row,{speedBeforeKmh:kmh(before),minimumContactKmh:kmh(actual),
   minimumUntilRecoveryKmh:kmh(actual),contactSeconds:0,contactTicks:0,
   recoverySeconds:null,recoveryElapsedSeconds:0,recoveryTicks:0,
   speedAtReleaseKmh:null,recoveryStatus:"contact",peakRailPenaltyPercent:0});
 }
 const row=st.railSpeedTrace;
 if(!row)return;
 row.minimumUntilRecoveryKmh=Math.min(row.minimumUntilRecoveryKmh,kmh(actual));
 row.peakRailPenaltyPercent=Math.max(row.peakRailPenaltyPercent,reference>0?Math.round((1-actual/reference)*10000)/100:0);
 if(contacted){
  row.contactTicks++;row.contactSeconds=seconds(row.contactTicks*dt);
  row.minimumContactKmh=Math.min(row.minimumContactKmh,kmh(actual));
  return;
 }
 if(row.recoveryStatus==="contact"){
  row.speedAtReleaseKmh=kmh(actual);row.recoveryStatus="recovering";
 }
 row.recoveryTicks++;row.recoveryElapsedSeconds=seconds(row.recoveryTicks*dt);
 // >=99% of current rail-free speed at the same GRIP/boost state.
 if(reference<=0||actual>=reference*.99){
  row.recoverySeconds=row.recoveryElapsedSeconds;row.recoveryStatus="recovered";
  st.railSpeedTrace=null;
 }
}
