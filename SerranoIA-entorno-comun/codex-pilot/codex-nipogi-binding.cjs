'use strict';
const fs=require('node:fs'),path=require('node:path'),readline=require('node:readline'),{spawn}=require('node:child_process');
const {classifyRpc}=require('./codex-nipogi-diagnostics.cjs');
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const title='Serrano IA - Codex del iPad (NiPoGi)';
const exeRe=/^[A-Z]:\\Program Files\\WindowsApps\\OpenAI\.Codex_[0-9.]+_x64__2p2nqsd0c76g0\\app\\resources\\codex\.exe$/i;
function checkExe(value){if(typeof value!=='string'||!exeRe.test(value)||!fs.statSync(value).isFile())throw Error('El binario local de Codex no existe o no es del paquete oficial.');return value;}
function readBinding(folder){
 const f=path.join(folder,'local-codex-binding.json');
 let text;try{text=fs.readFileSync(f,'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}
 const x=JSON.parse(text);
 if(x.schema!==1||x.mode!=='nipogi-loopback' || x.title!==title||!uuid.test(x.threadId)||typeof x.exe!=='string'||!exeRe.test(x.exe))throw Error('Vinculación local inválida.');
 return x;
}
function connect(exe,cwd){
 const child=spawn(checkExe(exe),['app-server','--listen','stdio://'],{cwd,stdio:['pipe','pipe','ignore'],windowsHide:true});
 const rl=readline.createInterface({input:child.stdout}),calls=new Map();
 let seq=0,stopped=false,closed=false;
 function finish(){if(closed)return;closed=true;rl.close();for(const a of calls.values()){clearTimeout(a.timer);a.reject(Error('Codex IPC cerrada'));}calls.clear();}
 child.once('error',finish);child.once('exit',finish);child.stdin.on('error',finish);
 function write(x){if(closed)throw Error('Codex IPC cerrada');child.stdin.write(JSON.stringify(x)+'\n');}
 rl.on('line',line=>{
  let x;try{x=JSON.parse(line);}catch{return;}
  if(x.method&&x.id!==undefined){try{write({id:x.id,error:{code:-32601,message:'Interactive callbacks are disabled'}});}catch{}return;}
  const a=calls.get(x.id);if(!a)return;calls.delete(x.id);clearTimeout(a.timer);
  if(x.error)a.reject(Object.assign(Error(a.method+' RPC '+x.error.code),{diagnostic:classifyRpc(x.error.message)}));else a.resolve(x.result);
 });
 function rpc(method,params={},timeout=15000){return new Promise((resolve,reject)=>{
  const id=++seq,timer=setTimeout(()=>{calls.delete(id);reject(Error(method+' timeout'));},timeout);calls.set(id,{method,resolve,reject,timer});
  try{write({id,method,params});}catch(e){calls.delete(id);clearTimeout(timer);reject(e);}
 });}
 return {rpc,async init(){await rpc('initialize',{clientInfo:{name:'serrano_nipogi_local',title:'Serrano IA NiPoGi',version:'1.0.0'}});write({method:'initialized'});},
 stop(){if(stopped)return;stopped=true;finish();child.stdin.end();child.kill();}};
}
async function auth(c){
 const a=await c.rpc('account/read',{refreshToken:false},10000);
 if(a?.account?.type!=='chatgpt')throw Error('La cuenta Windows actual no tiene una sesión ChatGPT utilizable por Codex.');
}
module.exports={title,uuid,checkExe,readBinding,connect,auth};