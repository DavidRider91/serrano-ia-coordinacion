'use strict';
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {spawn}=require('node:child_process');
const root=__dirname, creds=path.join(root,'remote-private'), localPort=18445;
const remote='example.invalid';
const ssh=path.join(process.env.SystemRoot||'C:\\Windows','System32','OpenSSH','ssh.exe');
const files=[ssh,path.join(creds,'id_ed25519'),path.join(creds,'known_hosts'),path.join(creds,'relay.key')];
function check(){
 for(const f of files){try{if(!fs.lstatSync(f).isFile())throw Error();}catch{throw Error('Falta o no es accesible el archivo '+path.basename(f));}}
 if(!/^[a-f0-9]{64}$/.test(fs.readFileSync(files[3],'utf8').trim()))throw Error('Clave interna inválida');
 if(!fs.readFileSync(files[2],'utf8').split(/\r?\n/).some(x=>x.startsWith(remote+' ssh-ed25519 ')))throw Error('Falta identificación fija del VPS');
}
async function run(){
 check();
 if(process.argv.includes('--check')){console.log('SERRANO_REMOTE_PREFLIGHT_OK');return;}
 const secret=fs.readFileSync(files[3],'utf8').trim();
 const app=await require('./remote-app.cjs').start({secret,port:localPort});
 const args=['-n','-N','-T','-F','NUL','-o','BatchMode=yes','-o','IdentitiesOnly=yes','-o','StrictHostKeyChecking=yes','-o','GlobalKnownHostsFile=NUL','-o','UserKnownHostsFile='+files[2],'-o','ExitOnForwardFailure=yes','-o','ConnectTimeout=10','-o','ServerAliveInterval=20','-o','ServerAliveCountMax=3','-i',files[1],'-R','127.0.0.1:18444:127.0.0.1:'+localPort,'serrano-relay@'+remote];
 let child,timer,ending=false,delay=3000;
 function stop(){
  if(ending)return;
  ending=true;clearTimeout(timer);if(child)child.kill();
  app.closeAllConnections();app.close();
 }
 app.on('error',()=>{process.exitCode=1;stop();});
 process.once('SIGINT',stop);process.once('SIGTERM',stop);
 function connect(){
  if(ending)return;
  const since=Date.now();
  child=spawn(ssh,args,{windowsHide:true,stdio:'ignore'});
  child.on('error',()=>{});
  child.once('close',code=>{
   child=null;if(ending)return;
   delay=Date.now()-since>60000?3000:Math.min(delay*2,60000);
   console.error('Serrano: túnel cerrado ('+String(code)+'); nuevo intento en '+delay+' ms.');
   timer=setTimeout(connect,delay);
  });
 }
 // Verify our listener accepts the authenticated route before opening the tunnel.
 const req=http.get({host:'127.0.0.1',port:localPort,path:'/sesion/ollama',headers:{'X-Serrano-Relay-Key':secret},timeout:5000},r=>{
  r.resume(); if(r.statusCode===200)connect(); else {process.exitCode=1;stop();}
 });
 req.on('timeout',()=>req.destroy());req.on('error',()=>{process.exitCode=1;stop();});
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
