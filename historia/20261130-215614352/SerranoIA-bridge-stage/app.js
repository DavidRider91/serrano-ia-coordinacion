(function(){
 var id=null, get=function(k){return document.getElementById(k);};
 function req(method,path,payload,callback){
   var x=new XMLHttpRequest(); x.open(method,path);x.timeout=160000;
   x.setRequestHeader('Authorization','Bearer '+get('token').value);
   if(payload)x.setRequestHeader('Content-Type','application/json');
   x.onload=function(){try{var p=JSON.parse(x.responseText);if(p.error){get('status').textContent=p.error;}else{callback(p);}}catch(e){get('status').textContent='Respuesta inesperada.';}};
   x.onerror=x.ontimeout=function(){get('status').textContent='No se pudo conectar.';};
   get('status').textContent='Esperando...';x.send(payload?JSON.stringify(payload):null);
 }
 get('local').onclick=function(){req('POST','/local',{text:get('msg').value},function(p){get('status').textContent=p.answer;});};
 get('queue').onclick=function(){if(!window.confirm('¿Poner solo este texto en la cola de trabajo?'))return;req('POST','/jobs',{text:get('msg').value,confirm:true},function(p){id=p.id;get('status').textContent='En cola: '+id;});};
 get('check').onclick=function(){if(!id)return;req('GET','/jobs/'+id,null,function(p){get('status').textContent=p.state+(p.result?'\n'+p.result:'');});};
}());