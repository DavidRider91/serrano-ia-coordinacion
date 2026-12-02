'use strict';
const fs=require('node:fs');
const {randomBytes,createPrivateKey,createPublicKey,generateKeyPairSync,sign,verify}=require('node:crypto');
const path=require('node:path');
const fmt=/^SERRANOIA\/2 ([a-f0-9]{32}) (\d{13}) ([A-Za-z0-9_-]{1,2700}) ([A-Za-z0-9_-]{86})$/;
function loadOrCreate(dir){
 const file=path.join(dir,'relay-ed25519.pem');
 try{return createPrivateKey(fs.readFileSync(file));}catch(e){if(e.code!=='ENOENT')throw e;}
 const {privateKey}=generateKeyPairSync('ed25519');
 const bytes=privateKey.export({format:'pem',type:'pkcs8'});
 try{fs.writeFileSync(file,bytes,{flag:'wx',mode:0o600});return privateKey;}
 catch(e){if(e.code!=='EEXIST')throw e;return createPrivateKey(fs.readFileSync(file));}
}
function publicKey(key){return createPublicKey(key).export({format:'der',type:'spki'}).toString('base64url');}
function signedRequest(privateKey,packet){
 const {key,createdAt}=packet.intent;
 const message=packet.post.text.split('\n').slice(1).join('\n').replace(/&(?:lt|gt|amp);/g,x=>({'&lt;':'<','&gt;':'>','&amp;':'&'})[x]);
 const base='SERRANOIA/2 '+key+' '+createdAt+' '+Buffer.from(message,'utf8').toString('base64url');
 return {...packet,post:{...packet.post,text:base+' '+sign(null,Buffer.from(base),privateKey).toString('base64url')}};
}
function verifyRequest(pub,wire,now=Date.now()){
 const m=typeof wire==='string'&&fmt.exec(wire);
 if(!m||typeof pub!=='string'||!/^[A-Za-z0-9_-]{59}$/.test(pub))return null;
 const age=now-Number(m[2]);
 if(!Number.isFinite(age)||age < -30000||age > 600000)return null;
 try{
  const k=createPublicKey({key:Buffer.from(pub,'base64url'),format:'der',type:'spki'});
  if(k.asymmetricKeyType!=='ed25519'||!verify(null,Buffer.from(wire.slice(0,wire.lastIndexOf(' '))),k,Buffer.from(m[4],'base64url')))return null;
  const bytes=Buffer.from(m[3],'base64url');
  if(bytes.length>2000||bytes.toString('base64url')!==m[3])return null;
  return {key:m[1],text:bytes.toString('utf8')};
 }catch{return null;}
}
module.exports={loadOrCreate,publicKey,signedRequest,verifyRequest};
