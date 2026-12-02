const {test}=require('node:test');const assert=require('node:assert/strict');const {createHash}=require('node:crypto');const {authorize}=require('./ipad-gateway.cjs');
test('solo el iPad autenticado, rutas de usuario, POST del mismo origen',()=>{
 const c={host:'192.0.2.10:12785',ipadIp:'192.0.2.10',passHash:createHash('sha256').update('test:fiction').digest()};
 const auth='Basic '+Buffer.from('test:fiction').toString('base64');
 const r=(url,method,headers={},ip=c.ipadIp)=>({url,method,socket:{remoteAddress:ip},headers:{host:c.host,authorization:auth,...headers}});
 assert.equal(authorize(r('/','GET'),c),200);
 assert.equal(authorize(r('/','GET',{authorization:''}),c),401);
 assert.equal(authorize(r('/','GET',{},'192.0.2.11'),c),403);
 assert.equal(authorize(r('/','GET',{host:'example.invalid'}),c),403);
 assert.equal(authorize(r('/worker/claim','POST'),c),404);
 assert.equal(authorize(r('/consultar','POST',{'content-length':'200',referer:'https://'+c.host+'/'}),c),200);
 assert.equal(authorize(r('/consultar','POST',{'content-length':'3000000'}),c),413);
 assert.equal(authorize(r('/estado/'+'a'.repeat(48),'GET'),c),200);
 assert.equal(authorize(r('/puente/','GET'),c),200);
 const good={'content-type':'application/json','x-serrano-stage':'1',referer:'https://'+c.host+'/'};
 assert.equal(authorize(r('/puente/local','POST',good),c),200);
 assert.equal(authorize(r('/puente/jobs','POST',{...good,origin:'https://another.invalid'}),c),403);
 assert.equal(authorize(r('/puente/jobs','POST',{...good,'x-serrano-stage':''}),c),403);
 assert.equal(authorize(r('/puente/jobs','POST',{...good,referer:'https://'+c.host+'.invalid/'}),c),403);
});


test('la vista original usa el HTML completo del mismo servidor local sin pasar credenciales',async(t)=>{
 const http=require('node:http'), {proxyNative}=require('./ipad-gateway.cjs');
 const listen=async(s)=>{await new Promise((r,j)=>s.once('error',j).listen(0,'127.0.0.1',r));t.after(()=>s.close());return s.address().port;};
 const p=await listen(http.createServer((req,res)=>{
   assert.equal(req.headers.authorization,undefined);
   res.setHeader('Content-Security-Policy',"default-src 'none'"); 
   if(req.method==='POST'){assert.equal(req.headers.origin,'http://127.0.0.1:'+p);req.resume();return res.writeHead(303,{Location:'/estado/'+'a'.repeat(48)}).end();}
   if(req.url==='/bad'){return res.writeHead(302,{Location:'https://example.invalid/'}).end();}
   res.end('<form method="post" action="/consultar"><textarea></textarea></form>');
 }));
 const q=await listen(http.createServer((req,res)=>proxyNative(req,res,(status,msg)=>res.writeHead(status).end(msg),p)));
 const from='http://127.0.0.1:'+p,to='http://127.0.0.1:'+q;
 const a=await fetch(from), b=await fetch(to,{headers:{Authorization:'Basic fictitious'}});
 assert.equal(await b.text(),await a.text());assert.equal(b.headers.get('content-security-policy'),a.headers.get('content-security-policy'));
 const post=await fetch(to+'/consultar',{method:'POST',headers:{Origin:'https://192.0.2.10:12785'},body:'texto=ficticio',redirect:'manual'});
 assert.equal(post.status,303);assert.match(post.headers.get('location'),/^\/estado\//);
 assert.equal((await fetch(to+'/bad',{redirect:'manual'})).status,502);
});