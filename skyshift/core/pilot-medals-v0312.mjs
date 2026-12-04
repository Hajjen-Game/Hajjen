// Independent shield achievement, persisted per course; never overwrites ghost.
export const PILOT_MEDALS_0312=Object.freeze({gold:80,silver:50,bronze:20});
export function pilotRating0312(shield,completed){
 if(!completed||!Number.isFinite(shield)||shield<0||shield>100)return null;
 return shield>=80?"gold":shield>=50?"silver":shield>=20?"bronze":"clear";
}
const key=rift=>"skyshift-pilot-medal-"+(rift==="wide-0353"?"wide-vault-0353":rift==="wide-0350"?"wide-vault-0350":rift==="wide"?"wide-vault":rift?"rift":"vault")+"-0312";
export function readPilotMedal0312(storage,rift=false){
 try{const shield=JSON.parse(storage?.getItem(key(rift))??"null");const medal=pilotRating0312(shield,true);return medal?{shield,medal}:null;}catch{return null;}
}
export function recordPilotMedal0312(storage,rift,{won,shield,laps}){
 const previous=readPilotMedal0312(storage,rift);
 const medal=pilotRating0312(shield,won===true&&laps===3);
 if(!medal)return {medal:null,best:previous,improved:false,saved:false};
 const improved=!previous||shield>previous.shield;
 if(!improved)return {medal,best:previous,improved:false,saved:false};
 try{if(!storage)throw Error("no storage");storage.setItem(key(rift),JSON.stringify(shield));return {medal,best:{shield,medal},improved:true,saved:true};}catch{return {medal,best:previous,improved:false,saved:false};}
}
export const pilotMedalText0312=rating=>rating?(rating.medal==="clear"?"FULL CLEAR":rating.medal.toUpperCase()+" MEDAL")+" · "+Math.floor(rating.shield)+"% SHIELD":"NO MEDAL YET";
