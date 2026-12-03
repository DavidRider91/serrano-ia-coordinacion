'use strict';
const path=require('node:path');
const fs=require('node:fs');
const {spawnSync}=require('node:child_process');
const {fixed,findReply}=require('./jarvis-slack-contract.cjs');
const {makeSlackApi,buildTransport}=require('./jarvis-slack-transport.candidate.cjs');
const {createHandler}=require('./jarvis-ipad-handler.candidate.cjs');
const {loadOrCreate,publicKey,signedRequest,verifyRequest}=require('./jarvis-signed-relay.cjs');
const ps = String.raw`
$ErrorActionPreference='Stop'
$f=Join-Path $env:LOCALAPPDATA 'SerranoIA-Jarvis-Private\slack.dpapi.json'
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$v=[IO.File]::ReadAllText($f)|ConvertFrom-Json
if($v.windowsSid -ne $sid){exit 7}
function Decode([string]$x){
 $s=ConvertTo-SecureString -String $x
 $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
 try{[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr);$s.Dispose()}
}
@{user=(Decode $v.user);bot=(Decode $v.bot)}|ConvertTo-Json -Compress
`;
function readDpapi(){
 const win=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>k.toLowerCase()!=='psmodulepath'));
 const r=spawnSync(win,['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],{env,windowsHide:true,encoding:'utf8',timeout:12000,maxBuffer:16000});
 if(r.status!==0){const e=Error('No se pudo abrir la credencial local');e.child={status:r.status,error:r.error?.code||'',principalMismatch:r.status===7,stderrHasError:!!r.stderr,stderrClass:(String(r.stderr).match(/ItemNotFoundException|UnauthorizedAccessException|CryptographicException|CommandNotFoundException|FullyQualifiedErrorId[^\r\n]{0,20}/)||[])[0]||''};throw e;}
 const v=JSON.parse(r.stdout);
 if(!/^xoxp-[A-Za-z0-9-]+$/.test(v.user||'')||!/^xoxb-[A-Za-z0-9-]+$/.test(v.bot||''))throw Error('Credenciales no validas');
 return v;
}
async function initialize({authorize,origin,groupQueue},{allow=false}={}){
 const fail=()=>createHandler({authorized:authorize,expectedOrigin:origin});
 if(!allow)return {handler:fail(),ready:false};
 const dir=path.join(process.env.LOCALAPPDATA,'SerranoIA-Jarvis-Private');
 if(groupQueue&&!fs.existsSync(path.join(dir,'relay-ed25519.pem')))throw Error('Firma existente no disponible');
 const key=loadOrCreate(dir);
 const credentials=readDpapi();
 const api=makeSlackApi();
 const [u,b]=await Promise.all([api('auth.test',credentials.user),api('auth.test',credentials.bot)]);
 if(!u?.ok||!b?.ok||u.team_id!==fixed.team||b.team_id!==fixed.team||u.user_id!==fixed.owner||u.bot_id||b.user_id!=='UREVIEWBOT0'||!b.bot_id)throw Error('Identidad Slack no verificada');
 const privateQueue=groupQueue||path.join(dir,'requests');
 fs.mkdirSync(privateQueue,{recursive:true});
 const relay=buildTransport({directory:privateQueue,userToken:credentials.user,botToken:credentials.bot,api});
 const restoredCache=new Map();
 let restoreLatest=null;
 async function recover(id){
  try{
   if(!id){
    if(restoreLatest&&Date.now()-restoreLatest.at<15000)return restoreLatest.value;
    const files=fs.readdirSync(privateQueue).filter(n=>/^[a-f0-9]{32}\.parent\.json$/.test(n)).map(n=>({n,ms:fs.statSync(path.join(privateQueue,n)).mtimeMs})).sort((a,b)=>b.ms-a.ms);
    const out=files[0]&&Date.now()-files[0].ms<3600000?await recover(files[0].n.slice(0,32)):null;
    restoreLatest={at:Date.now(),value:out};return out;
   }
   if(!/^[a-f0-9]{32}$/.test(id))return null;
   const old=restoredCache.get(id);
   if(old&&Date.now()-old.at<15000)return old.value;
   if(restoredCache.size>=32)restoredCache.delete(restoredCache.keys().next().value);
   restoredCache.set(id,{at:Date.now(),value:null});
   const intent=JSON.parse(fs.readFileSync(path.join(privateQueue,id+'.intent.json'),'utf8'));
   const record=JSON.parse(fs.readFileSync(path.join(privateQueue,id+'.parent.json'),'utf8'));
   if(intent.key!==id||!Number.isSafeInteger(intent.createdAt)||Date.now()-intent.createdAt>3600000||Date.now()<intent.createdAt||!/^[0-9]{10,12}\.[0-9]{6}$/.test(record.parentTs||''))return null;
   const p=await api('conversations.replies',credentials.bot,{channel:fixed.channel,ts:record.parentTs,limit:'12'});
   const parent=p.messages?.find(x=>x.ts===record.parentTs&&x.user===fixed.owner);
   const request=parent&&verifyRequest(publicKey(key),parent.text,intent.createdAt);
   const got=findReply(p,record.parentTs,id);
   const value=request?.key===id&&got?{id,state:'done',question:request.text,answer:got.text}:null;
   restoredCache.set(id,{at:Date.now(),value});return value;
  }catch{return null;}
 }
 return {ready:true,key:publicKey(key),handler:createHandler({authorized:authorize,expectedOrigin:origin,recover,transport:(packet,beforePost)=>relay(signedRequest(key,packet),beforePost)})};
}
module.exports={readDpapi,initialize};
