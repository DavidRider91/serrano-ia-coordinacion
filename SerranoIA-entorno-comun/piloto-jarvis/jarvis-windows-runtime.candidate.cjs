'use strict';
const path=require('node:path');
const fs=require('node:fs');
const {spawnSync}=require('node:child_process');
const {fixed}=require('./jarvis-slack-contract.cjs');
const {makeSlackApi,buildTransport}=require('./jarvis-slack-transport.candidate.cjs');
const {createHandler}=require('./jarvis-ipad-handler.candidate.cjs');
const {loadOrCreate,publicKey,signedRequest}=require('./jarvis-signed-relay.cjs');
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
async function initialize({authorize,origin},{allow=false}={}){
 const fail=()=>createHandler({authorized:authorize,expectedOrigin:origin});
 if(!allow)return {handler:fail(),ready:false};
 const dir=path.join(process.env.LOCALAPPDATA,'SerranoIA-Jarvis-Private');
 const key=loadOrCreate(dir);
 const credentials=readDpapi();
 const api=makeSlackApi();
 const [u,b]=await Promise.all([api('auth.test',credentials.user),api('auth.test',credentials.bot)]);
 if(!u?.ok||!b?.ok||u.team_id!==fixed.team||b.team_id!==fixed.team||u.user_id!==fixed.owner||u.bot_id||b.user_id!=='00000000-0000-4000-8000-000000000001'||!b.bot_id)throw Error('Identidad Slack no verificada');
 const privateQueue=path.join(dir,'requests');
 fs.mkdirSync(privateQueue,{recursive:true});
 const relay=buildTransport({directory:privateQueue,userToken:credentials.user,botToken:credentials.bot,api});
 return {ready:true,key:publicKey(key),handler:createHandler({authorized:authorize,expectedOrigin:origin,transport:packet=>relay(signedRequest(key,packet))})};
}
module.exports={readDpapi,initialize};
