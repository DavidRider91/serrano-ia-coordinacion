'use strict';
const fs=require('node:fs');
const path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'liquid-glass.css'),'utf8');
const menu=fs.readFileSync(path.join(__dirname,'liquid-glass-nav.html'),'utf8');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const direct={
 '/sesion/jarvis':['Jarvis','/sesion/jarvis'],
 '/sesion/chatgpt':['ChatGPT','/sesion/chatgpt'],
 '/sesion/codex':['Codex','/sesion/codex'],
 '/sesion/codex/herramientas':['Herramientas de Codex','/sesion/codex']
};
function pageFor(req,source){
 const u=req.url||'';
 if(source==='direct')return req.method==='GET'?direct[u]:null;
 if(req.method==='POST')return u==='/consultar'?['Qwen','/sesion/ollama']:u==='/historial/buscar'?['Historial','/historial']:null;
 if(req.method!=='GET')return null;
 if(u==='/')return ['Portada','/'];
 if(u==='/historial')return ['Historial','/historial'];
 if(u==='/herramientas')return ['Herramientas','/herramientas'];
 if(u==='/destinos')return ['Conversaciones','/destinos'];
 if(u==='/sesion/ollama'||/^\/(?:sesion\/ollama)?\?/.test(u)||/^\/estado\/[a-f0-9]{48}$/.test(u))return ['Qwen','/sesion/ollama'];
 if(direct[u])return direct[u];
 return /^\/sesion\/(equipo|work)$/.test(u)?['Conversación','/destinos']:null;
}
function navigation(active){
 return menu.replace(/<a class="item" href="([^"]+)">/g,(tag,href)=>href===active?'<a class="item activo" href="'+href+'" aria-current="page">':tag);
}
const subtitles={
 '/':'NiPoGi · IA local',
 '/sesion/ollama':'Local · no sale del NiPoGi',
 '/grupo-jarvis':'Qwen, Jarvis, ChatGPT y Codex',
 '/sesion/jarvis':'Destino con autorización',
 '/sesion/chatgpt':'Destino con autorización',
 '/sesion/codex':'Destino con autorización',
 '/historial':'Búsqueda local cifrada',
 '/herramientas':'Utilidades del NiPoGi',
 '/destinos':'Estado de cada conexión'
};
function frame(title,active,html,options={}){
 const group=active==='/grupo-jarvis', display=title==='Sala'&&options.groupChat===false?false:group&&options.groupChat!==false;
 return '<div class="fondo" aria-hidden="true"></div>'+navigation(active)+'<a class="velo" href="#" aria-label="Cerrar conversaciones"></a>'+
 '<div class="app lg-app"><main class="principal vidrio flotante lg-main"><header class="barra lg-barra"><a class="icono abrir-menu" href="#menu" aria-label="Abrir navegación">Men&uacute;</a>'+
 '<div class="titulo"><h2>'+esc(title)+'</h2><p>'+esc(subtitles[active]||'Serrano IA')+'</p></div>'+
 (display?'<a class="icono lg-home" href="#grupo-form" aria-label="Ir al mensaje nuevo">Escribir</a>':active==='/'?'':'<a class="icono lg-home" href="/" aria-label="Portada">Portada</a>')+
 '</header><div class="lg-contenido'+(group&&!display?' lg-revision':'')+'">'+html+'</div></main></div>';
}
function renderSala(title,html,options={}){
 return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><meta name="apple-mobile-web-app-capable" content="yes"><title>'+esc(title)+'</title><style>'+(options.css||'')+css+'</style></head><body>'+
 frame(options.groupChat?'Sala':title,'/grupo-jarvis',options.groupChat?salaColumns(html):html,{groupChat:options.groupChat===true})+
 (options.groupChat?'<script defer src="/grupo-jarvis/cliente.js"></script>':'')+'</body></html>';
}
// Sala layout: wrap the thread + composer and the external-send forms in two columns.
// Markup is only wrapped, never changed; if the expected structure is missing, the HTML is returned as is.
function salaColumns(html){
 const start=html.indexOf('<div id="grupo-hilo"');
 const form=html.indexOf('id="grupo-form"');
 const formEnd=form<0?-1:html.indexOf('</form>',form);
 const end=html.lastIndexOf('</div>');
 if(start<0||formEnd<0||end<formEnd||html.indexOf('lg-sala-')>=0)return html;
 const cut=formEnd+'</form>'.length;
 const rest=html.slice(cut,end);
 const side=rest.trim()?'<div class="lg-sala-externos" role="region" aria-label="Envíos externos"><p class="lg-sala-titulo">Envíos externos</p>'+rest+'</div>':'';
 return html.slice(0,start)+'<div class="lg-sala-columnas"><div class="lg-sala-conversacion">'+html.slice(start,cut)+'</div>'+side+'</div>'+html.slice(end);
}
function translateNative(html,active){
 if(active==='/'||active==='/destinos')return html.replace(/>Ollama(<| local<)/g,'>Qwen$1').replace('Ollama funciona en local','Qwen funciona en local').replace(/>Online</g,'>Disponible<').replace(/>Offline</g,'>Desconectado<');
 if(active==='/sesion/ollama')return html.replace('<h1>Ollama local</h1>','<h1>Qwen local</h1>').replace('placeholder="Escribe a Ollama"','placeholder="Escribe a Qwen"').replace('>Enviar a Ollama</button>','>Enviar a Qwen</button>');
 return html;
}
// The sidebar already returns to the start: drop the in-page back link, whatever the source.
function dropBackLink(html,active){
 return active==='/sesion/jarvis'?html.replace('<p><a href="/">Volver a Serrano IA</a></p>',''):html;
}
// Some views (Jarvis) send <!doctype><html><meta><title><style>... with no <head>/<body>.
// Make both explicit, without touching their content, so the frame can be applied.
function explicitBody(html){
 if(/<body[\s>]/i.test(html)||/<\/head\s*>/i.test(html))return html;
 const lead=/^\s*(?:<!doctype[^>]*>\s*)?(?:<html[^>]*>\s*)?(?:(?:<meta[^>]*>|<link[^>]*>|<title>[\s\S]*?<\/title>|<style[^>]*>[\s\S]*?<\/style>)\s*)*/i.exec(html);
 const tail=/<\/html\s*>\s*$/i.exec(html);
 if(!lead||!lead[0]||!/<html/i.test(lead[0])||!tail)return html;
 return lead[0]+'</head><body>'+html.slice(lead[0].length,tail.index)+'</body></html>';
}
function decorateHtml(html,info,from,presentation){
 html=explicitBody(html);
 const i=/<body(?:\s[^<>]*)?>/i.exec(html);
 const end=/<\/body\s*>\s*<\/html\s*>\s*$/i.exec(html);
 if(!i||!end||i.index+i[0].length>end.index||!/<\/head\s*>/i.test(html)||/<main\b[^>]*\blg-main\b/i.test(html))return html;
 const h=html.slice(0,i.index);
 const head=presentation==='inline'?h.replace(/<\/head\s*>/i,'<style>'+css+'</style></head>'):h;
 const open=i[0].replace(/\bclass=(["'])(.*?)\1/i,(_,quote,str)=>'class='+quote+str+' lg-wide'+quote);
 const body=/<body(?:\s[^<>]*)?>/i.test(open)&&/\bclass=/i.test(open)?open:open.slice(0,-1)+' class="lg-wide">';
 const inner=html.slice(i.index+i[0].length,end.index);
 return head+body+frame(info[0],info[1],dropBackLink(from==='native'?translateNative(inner,info[1]):inner,info[1]))+html.slice(end.index);
}
function skinResponse(req,res,source){
 const info=pageFor(req,source);
 if(!info)return;
 const head=res.writeHead,end=res.end,write=res.write;
 let pending=null;
 function header(headers,key){
  const k=Object.keys(headers||{}).find(k=>k.toLowerCase()===key);
  return k?headers[k]:res.getHeader(key);
 }
 function flush(){
  if(!pending)return;
  const h=pending;pending=null;head.apply(res,h);
 }
 res.writeHead=function(status,a,b){
  const hdr=typeof a==='string'?b:a;
  const csp=String(header(hdr,'content-security-policy')||'');
  const styleRule=(csp.match(/(?:^|;)\s*style-src\s+([^;]+)/i)||[])[1]||'';
  const chat=info[1]==='/sesion/chatgpt'&&source==='direct';
  const html=/^text\/html\b/i.test(String(header(hdr,'content-type')));
  const allowed=chat?styleRule.includes("'self'"):!csp||styleRule.includes("'unsafe-inline'");
  if(!html||!allowed||header(hdr,'content-encoding')||header(hdr,'content-disposition')||status<200||status>=300||status===204||status===205||status===206)
   return head.apply(this,arguments);
  pending=Array.from(arguments);return this;
 };
 res.write=function(){flush();return write.apply(this,arguments);};
 res.end=function(chunk,encoding){
  if(!pending)return end.apply(this,arguments);
  if(typeof chunk==='string'||Buffer.isBuffer(chunk)){
   const raw=Buffer.isBuffer(chunk)?chunk.toString('utf8'):chunk;
   const body=Buffer.byteLength(raw,'utf8')<=1024*1024?decorateHtml(raw,info,source,info[1]==='/sesion/chatgpt'&&source==='direct'?'external':'inline'):raw;
   if(body!==raw){
    const headers=typeof pending[1]==='string'?pending[2]:pending[1];
    const safe={...headers};
    for(const name of ['content-length','etag','content-md5','digest','content-digest','repr-digest','accept-ranges'])res.removeHeader(name);
    for(const k of Object.keys(safe))if(/^(content-length|etag|content-md5|digest|content-digest|repr-digest|accept-ranges)$/i.test(k))delete safe[k];
    if(typeof pending[1]==='string')pending[2]=safe;else pending[1]=safe;
    flush();
    return end.call(this,body,'utf8',typeof encoding==='function'?encoding:arguments[2]);
   }
  }
  flush();return end.apply(this,arguments);
 };
}
module.exports={css,renderSala,skinResponse,decorateHtml};
