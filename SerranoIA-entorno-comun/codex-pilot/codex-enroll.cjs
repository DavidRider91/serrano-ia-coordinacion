'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
function dpapi(data,mode){
 const method=mode==='seal'?'Protect':mode==='open'?'Unprotect':null;
 if(!method||!Buffer.isBuffer(data)||data.length>10000)throw Error('invalid protected payload');
 const script="$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $in=[Convert]::FromBase64String([Console]::In.ReadToEnd().Trim()); $out=[Security.Cryptography.ProtectedData]::"+method+"($in,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::Write([Convert]::ToBase64String($out));";
 const process=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{input:data.toString('base64'),encoding:'utf8',timeout:10000,windowsHide:true,maxBuffer:30000});
 if(process.status!==0||!/^[A-Za-z0-9+/]+=*$/.test(process.stdout||''))throw Error('Windows DPAPI unavailable');
 return Buffer.from(process.stdout,'base64');
}
function protectFile(file,data){fs.writeFileSync(file,dpapi(data,'seal'),{flag:'wx',mode:0o600});}
function openFile(file){return dpapi(fs.readFileSync(file),'open');}
const oaep={padding:crypto.constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256',oaepLabel:Buffer.from('SerranoIA-Codex-Pilot-v1')};
function buildEnrollment({protect=protectFile,unprotect=openFile}={}){
 return {
  createClient(dir){
   fs.mkdirSync(dir,{recursive:true});
   const {publicKey,privateKey}=crypto.generateKeyPairSync('rsa',{modulusLength:3072,publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'der'}});
   try{protect(path.join(dir,'client-key.dpapi'),privateKey);}finally{privateKey.fill(0);}
   return publicKey;
  },
  createServer(dir,pem){
   const pub=crypto.createPublicKey(pem);
   if(pub.asymmetricKeyType!=='rsa'||pub.asymmetricKeyDetails?.modulusLength<3072)throw Error('invalid enrollment public key');
   fs.mkdirSync(dir,{recursive:true});
   const token=crypto.randomBytes(32),spoolKey=crypto.randomBytes(32);
   const data=Buffer.concat([token,spoolKey]);
   try{const capsule=crypto.publicEncrypt({...oaep,key:pub},token);protect(path.join(dir,'server-secrets.dpapi'),data);return capsule;}
   finally{data.fill(0);token.fill(0);spoolKey.fill(0);}
  },
  importClient(dir,capsule){
   if(!Buffer.isBuffer(capsule)||capsule.length!==384)throw Error('invalid enrollment capsule');
   const key=unprotect(path.join(dir,'client-key.dpapi'));
   let token;
   try{token=crypto.privateDecrypt({...oaep,key:crypto.createPrivateKey({key,format:'der',type:'pkcs8'})},capsule);
       if(token.length!==32)throw Error('invalid worker token');
       protect(path.join(dir,'client-token.dpapi'),token);
   }finally{key.fill(0);token?.fill(0);}
  }
 };
}
module.exports={buildEnrollment,protectFile,openFile};
