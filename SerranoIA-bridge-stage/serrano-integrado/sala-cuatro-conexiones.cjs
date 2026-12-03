'use strict';
const {makeChatGPTDestination}=require('./chatgpt-existente.cjs');
const {makeApprovedAgentDestination}=require('./grupo-destinos.cjs');
const {createExternalSends}=require('./envios-externos.cjs');

// Solo para el candidato supervisado. Los nombres reales de las rutas se
// suministran desde la configuración local: no se registra un destino ficticio.
function createFourAgentPilot({chatgptHandler,jarvisGroupHandler,jarvisRoute,codexGroupDestination,codexRoute,
  isAllowed, journal, now=Date.now, timeoutMs=60000}={}) {
 if(typeof chatgptHandler!=='function'||typeof jarvisGroupHandler!=='function'||
    typeof jarvisRoute!=='string'||!jarvisRoute.trim()||typeof codexRoute!=='string'||!codexRoute.trim()||
    typeof codexGroupDestination?.send!=='function'||typeof isAllowed!=='function'||!journal)
  throw new TypeError('Faltan transportes supervisados o destinos exactos');
 const permitted=key=>{try{return isAllowed(key)===true;}catch{return false;}};
 const chatgpt=makeChatGPTDestination({handler:chatgptHandler,groupAllowed:()=>permitted('chatgpt')});
 const jarvis=makeApprovedAgentDestination({destination:'jarvis',getApprovedHandler:()=>jarvisGroupHandler,
   groupAllowed:()=>permitted('jarvis')});
 const offered=new Set();
 function route(key,label,adapter){
  return Object.freeze({label,async send(info){
    if(info.text!=='Responde solo OK'||!permitted(key)||offered.has(key)||!info.canStart())
      return {id:info.id,destination:key,state:'not_sent'};
    offered.add(key); // No volver a ofrecer el mismo destino durante el piloto, incluso con entrega incierta.
    return adapter.send({...info,canStart:()=>info.canStart()&&permitted(key)});
  }});
 }
 return createExternalSends({journal,now,timeoutMs,hourlyLimit:3,destinations:{
  chatgpt:route('chatgpt','ChatGPT',chatgpt),
  jarvis:route('jarvis','Jarvis vía Slack: '+jarvisRoute,jarvis),
  codex:route('codex','Codex: '+codexRoute,codexGroupDestination)
 }});
}
module.exports={createFourAgentPilot};
