const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
test('formulario, historial y restauración después de reiniciar un proceso real',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'serrano-loop-history-'));t.after(()=>fs.rmSync(dir,{recursive:true}));
 const code=String.raw`
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {listenHistory}=require('./history-chat.cjs'),{openHistory,dpapiKey}=require('./history.cjs');
(async()=>{
 const dir=process.env.HISTORY_TEST_DIR, key='a'.repeat(64), history=openHistory(path.join(dir,'archive'),dpapiKey(path.join(dir,'key.dpapi')));
 const s=await listenHistory({history,key,fixture:async(q,ctx,a)=>a?'Prueba de archivo: recibido.':'Hoy es el día de la prueba.'});
 try{
  const url='http://127.0.0.1:'+s.address().port, headers={'x-serrano-proxy':key};
  assert.equal((await fetch(url+'/historial')).status,403);
  const home=await(await fetch(url,{headers})).text();
  assert.match(home,/Historial local cifrado/);
  assert.match(home,/Ollama procesa las consultas aquí/);
  const panel=home.match(/<nav class="home-shortcuts"[\s\S]*?<\/nav>/)[0];
  for(const href of ['#q','/sesion/codex','/sesion/chatgpt','/sesion/work','/sesion/jarvis','/sesion/equipo','/historial','#attachment','/herramientas#seguimiento']){
    assert.ok(panel.includes('href="'+href+'"'),href);
  }
  assert.equal(panel.split('<small>Pendiente</small>').length-1,6);
  assert.doesNotMatch(panel,/<(?:details|script|select)\b/);
  assert.ok(home.indexOf(panel)<home.indexOf('<form '));
  const toolPage=await(await fetch(url+'/herramientas',{headers})).text();
  assert.match(toolPage,/id="seguimiento"/);
  if(process.env.CREATE_HISTORY==='1'){
    const token=home.match(/name="token" value="([a-f0-9]+)"/)[1];
    const chat=home.match(/name="chat" value="([a-f0-9]+)"/)[1];
    const form=new URLSearchParams({token,chat,q:'qué día es hoy'});
    const result=await fetch(url+'/consultar',{method:'POST',headers,body:form});
    assert.equal(result.status,200);
    assert.match(await result.text(),/Hoy es/);
    const v=fs.readFileSync(path.join(dir,'archive',chat+'.enc'));
    assert.equal(v.includes('Hoy es'),false);

    const f=new FormData();f.append('token',token);f.append('chat',chat);f.append('q','Prueba de adjunto');
    f.append('attachment',new Blob(['Adjunto ficticio, sin datos reales.'],{type:'text/plain'}),'prueba.txt');
    const up=await fetch(url+'/consultar',{method:'POST',headers,body:f});
    assert.equal(up.status,200);assert.match(await up.text(),/prueba\.txt/);
    const attDir=path.join(dir,'archive','attachments');
    const files=fs.readdirSync(attDir);assert.equal(files.length,1);
    assert.equal(fs.readFileSync(path.join(attDir,files[0])).includes('Adjunto ficticio'),false);

    process.stdout.write(chat);
  }else{
    const list=await fetch(url+'/historial',{headers}); assert.equal(list.status,200);
    assert.match(await list.clone().text(),new RegExp(process.env.TEST_CHAT));
    const read=await fetch(url+'/?chat='+process.env.TEST_CHAT,{headers});
    assert.equal(read.status,200);assert.match(await read.text(),/Hoy es/);


    const saved=await(await fetch(url+'/?chat='+process.env.TEST_CHAT,{headers})).text();
    const dl=saved.match(/href="(\/adjunto\/[a-f0-9]{48}\/[a-f0-9]{48})"/)[1];
    assert.equal((await fetch(url+dl)).status,403);
    assert.equal((await fetch(url+dl.replace(process.env.TEST_CHAT,'e'.repeat(48)),{headers})).status,404);
    const get=await fetch(url+dl,{headers});assert.equal(get.status,200);
    assert.match(get.headers.get('content-disposition'),/^attachment/);
    assert.equal(await get.text(),'Adjunto ficticio, sin datos reales.');

    const nav=await(await fetch(url+'/destinos',{headers})).text();
    for(const x of ['codex','chatgpt','work','jarvis','equipo']){
      assert.match(nav,new RegExp('/sesion/'+x));
      const target=await(await fetch(url+'/sesion/'+x,{headers})).text();
      assert.match(target,/no puede enviar mensajes/);
      assert.doesNotMatch(target,/<form\b/);
    }
    const tools=await(await fetch(url+'/herramientas',{headers})).text();
    assert.match(tools,/Historial cifrado y búsqueda/);
    const t=(await list.clone().text()).match(/name="token" value="([a-f0-9]+)"/)[1];
    const found=await fetch(url+'/historial/buscar',{method:'POST',headers,body:new URLSearchParams({token:t,q:'que dia'})});
    assert.equal(found.status,200);assert.match(await found.text(),new RegExp(process.env.TEST_CHAT));
    const denied=await fetch(url+'/historial/buscar',{method:'POST',headers,body:new URLSearchParams({token:'bad',q:'hoy'})});assert.equal(denied.status,400);

  }
 }finally{s.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1});
`;
 const run=(create,id)=>spawnSync(process.execPath,['-e',code],{encoding:'utf8',timeout:25000,env:{...process.env,HISTORY_TEST_DIR:dir,CREATE_HISTORY:create?'1':'0',TEST_CHAT:id||''}});
 const a=run(true);assert.equal(a.status,0,a.stderr);const id=a.stdout.trim();assert.match(id,/^[a-f0-9]{48}$/);
 const b=run(false,id);assert.equal(b.status,0,b.stderr);
});
