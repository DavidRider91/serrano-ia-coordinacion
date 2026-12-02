const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const roles=new Set(['Jarvis','ChatGPT','Work','Codex']);
const ids=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const clean=(text,max)=>typeof text==='string'&&text.trim().length>0&&text.length<=max;
function openWorkspace(root){
 fs.mkdirSync(root,{recursive:true});
 const base=fs.realpathSync(root);
 const file=(id,phase)=>{if(!ids.test(id))throw Error('Identificador incorrecto.');return path.join(base,id+'.'+phase+'.json');};
 function get(id,phase){
   const p=file(id,phase);if(!fs.existsSync(p))return null;
   const st=fs.lstatSync(p);if(!st.isFile()||st.isSymbolicLink()||st.size>80000)throw Error('Registro no válido');
   return JSON.parse(fs.readFileSync(p,'utf8'));
 }
 function put(id,phase,payload){
   const target=file(id,phase), tmp=file(randomUUID(),'tmp'), lock=file(id,phase+'-lock');
   const handle=fs.openSync(lock,'wx',0o600);
   try{
     if(fs.existsSync(target))throw Error('Esta fase ya existe.');
     fs.writeFileSync(tmp,JSON.stringify(payload)+'\n',{flag:'wx',mode:0o600});
     fs.renameSync(tmp,target);
   } finally {
     fs.closeSync(handle);
     if(fs.existsSync(tmp))fs.unlinkSync(tmp);
     fs.unlinkSync(lock);
   }
 }
 function submit({text,approval,origin='ipad'}){
   if(approval!==true||!clean(text,4000)||origin!=='ipad')throw Error('El reenvío requiere un texto aprobado explícitamente.');
   const id=randomUUID();
   put(id,'request',{id,origin,text,approved:true,created:new Date().toISOString(),destination:'ipad'});
   return {id,state:'queued'};
 }
 function status(id){
   if(!get(id,'request'))return null;
   const completed=get(id,'result');
   return completed?{id,state:completed.state,result:completed.result}:{id,state:get(id,'dispatch')?'running':'queued',result:null};
 }
 function dispatch(id,role){
   if(!roles.has(role))throw Error('Participante no reconocido.');
   const item=get(id,'request');if(!item)throw Error('No existe el encargo.');
   put(id,'dispatch',{id,role,at:new Date().toISOString()});
   return {id,role,text:item.text,returnTo:item.destination};
 }
 function finish(id,role,result,state='done'){
   const d=get(id,'dispatch');if(!d||d.role!==role||!clean(result,12000)||!['done','failed'].includes(state))throw Error('El resultado no coincide con un encargo asignado a este participante.');
   put(id,'result',{id,role,result,state,at:new Date().toISOString()});
   return status(id);
 }
 return {submit,status,dispatch,finish};
}
module.exports={openWorkspace};
