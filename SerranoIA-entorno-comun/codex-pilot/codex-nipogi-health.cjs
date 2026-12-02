'use strict';
function makeHealthSupervisor({checkSession,heartbeat,report=()=>{},localFailureLimit=2}){
 if(typeof checkSession!=='function'||typeof heartbeat!=='function'||!Number.isInteger(localFailureLimit)||localFailureLimit<1)throw Error('invalid health supervisor');
 let localFailures=0,reachable=false,v2=false,probing=false;
 async function probe(){
  if(probing)return;
  probing=true;
  try{
   try{if(!await checkSession())throw Error('unverified local session');localFailures=0;}
   catch(e){reachable=false;localFailures++;report('local-health',e);return;}
   try{
    if((await heartbeat())?.online!==true)throw Error('invalid heartbeat');
    v2=true;reachable=true;report('heartbeat',{status:200});
   }catch(e){
    if(e.status===404&&!v2){reachable=true;return;} // older gateway before a verified v2 handshake
    reachable=false;report('heartbeat',e);
   }
  }finally{probing=false;}
 }
 return {probe,canClaim:()=>!probing&&reachable&&localFailures===0,needsRestart:()=>localFailures>=localFailureLimit,supportsV2:()=>v2};
}
module.exports={makeHealthSupervisor};