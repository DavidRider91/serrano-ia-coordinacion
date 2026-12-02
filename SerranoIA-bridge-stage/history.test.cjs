const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {openHistory,dpapiKey}=require('./history.cjs');
test('persiste cifrado; otra clave, manipulación y traslado de registros no permiten leer',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'serrano-hist-'));t.after(()=>fs.rmSync(dir,{recursive:true}));
 const k=crypto.randomBytes(32),id='a'.repeat(48),other='b'.repeat(48),f=path.join(dir,id+'.enc');
 const q='Texto ficticio solo de este test';
 openHistory(dir,k).save(id,[{q,a:'Respuesta ficticia',image:'No guardar'}]);
 const bytes=fs.readFileSync(f);
 assert.equal(bytes.includes(q),false);assert.equal(bytes.includes('Respuesta ficticia'),false);
 assert.deepEqual(openHistory(dir,k).read(id).turns,[{q,a:'Respuesta ficticia'}]);
 assert.equal(openHistory(dir,k).list()[0].title,q);
 assert.throws(()=>openHistory(dir,crypto.randomBytes(32)).read(id));
 fs.copyFileSync(f,path.join(dir,other+'.enc'));assert.throws(()=>openHistory(dir,k).read(other));
 bytes[bytes.length-1]^=1;fs.writeFileSync(f,bytes);assert.throws(()=>openHistory(dir,k).read(id));
});
test('DPAPI de Windows conserva la clave entre dos procesos separados', {skip:process.platform!=='win32'},t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'serrano-dpapi-'));t.after(()=>fs.rmSync(dir,{recursive:true}));
 const file=path.join(dir,'test.dpapi');
 const a=dpapiKey(file),b=dpapiKey(file);
 assert.equal(a.length,32);assert.deepEqual(a,b);assert.equal(fs.readFileSync(file).includes(a),false);
});
