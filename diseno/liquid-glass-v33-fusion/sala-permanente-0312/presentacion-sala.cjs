'use strict';
const fs=require('node:fs');
const path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'liquid-glass.css'),'utf8');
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
 if(req.method==='POST')return u==='/consultar'?['Qwen','/sesion/ollama']:u==='/historial/buscar'?['Historial','/historial']:u==='/grupo-jarvis'?['Sala','/grupo-jarvis',true]:null;
 if(req.method!=='GET')return null;
 if(u==='/')return ['Portada','/'];
 if(u==='/historial')return ['Historial','/historial'];
 if(u==='/herramientas')return ['Herramientas','/herramientas'];
 if(u==='/destinos')return ['Conversaciones','/destinos'];
 // The native app can also serve the Sala in its legacy shell; frame it too.
 if(u==='/grupo-jarvis')return ['Sala','/grupo-jarvis',true];
 if(/^\/grupo-jarvis\/[a-f0-9]{32}$/.test(u))return ['Sala','/grupo-jarvis',false];
 if(u==='/sesion/ollama'||/^\/(?:sesion\/ollama)?\?/.test(u)||/^\/estado\/[a-f0-9]{48}$/.test(u))return ['Qwen','/sesion/ollama'];
 if(direct[u])return direct[u];
 return /^\/sesion\/(equipo|work)$/.test(u)?['Conversación','/destinos']:null;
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
 const compact=active==='/sesion/jarvis'||active==='/sesion/chatgpt';
 const status=options.chatStatus||'';
 const home=active==='/';
 const group=active==='/grupo-jarvis', display=title==='Sala'&&options.groupChat===false?false:group&&options.groupChat!==false;
 // The Portada tiles list every destination, so no page shows the side menu:
 // each page has the whole width and a «Portada» button to go back.
 return '<div class="fondo" aria-hidden="true"></div>'+
 '<div class="app lg-app lg-sin-menu'+(home?' lg-portada':'')+'"><main class="principal vidrio flotante lg-main"><header class="barra lg-barra">'+
 '<div class="titulo"><h2>'+esc(home?'Serrano IA':title)+'</h2><p>'+esc(subtitles[active]||'Serrano IA')+'</p></div>'+
 ((compact||status)?'<div class="lg-chat-corner">'+(status?'<div class="icono lg-head-status">'+status+'</div>':'')+'<nav class="lg-chat-nav" aria-label="Navegaci&oacute;n del chat"><a class="icono lg-home" href="/" aria-label="Portada">Portada</a></nav></div>':display?'<div class="lg-chat-corner"><nav class="lg-chat-nav" aria-label="Navegaci&oacute;n de la Sala"><a class="icono lg-home lg-escribir" href="#grupo-form" aria-label="Ir al mensaje nuevo">Escribir</a><a class="icono lg-home" href="/" aria-label="Portada">Portada</a></nav></div>':active==='/'?'':'<a class="icono lg-home" href="/" aria-label="Portada">Portada</a>')+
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
// Portada: each shortcut becomes a tile with the sidebar icon, a role line and a coloured status.
// Links and their targets are kept; unknown shortcuts are left as they are.
const tiles={
 '/grupo-jarvis':['sala','S','Sala','Qwen, Jarvis, ChatGPT y Codex en una conversación'],
 '/sesion/ollama':['qwen','Q','Qwen','Local · no sale del NiPoGi'],
 '/sesion/jarvis':['jarvis','J','Jarvis','Canal privado de Slack · con autorización'],
 '/sesion/chatgpt':['chatgpt','G','ChatGPT','API de OpenAI · con autorización'],
 '/sesion/codex':['codex','X','Codex','Lenovo · con autorización'],
 '/historial':['hist','H','Historial','Búsqueda local cifrada']
};
// Herramientas was only in the side menu, which no page shows now.
const toolsTile='<a class="shortcut lg-tile lg-tile-herr" href="/herramientas"><span class="avatar av-hist" aria-hidden="true">+</span><span class="shortcut-label">Herramientas</span><span class="lg-rol">Utilidades del NiPoGi</span></a>';
function homeTiles(html){
 const out=html.replace(/<a class="shortcut( tool)?" href="([^"]+)"><span class="shortcut-label">[^<]*(?:<small>([^<]*)<\/small>)?<\/span><\/a>/g,(tag,tool,href,state)=>{
  const t=tiles[href];if(!t)return tag;
  const tone=state==='Disponible'?' lg-ok':state?' lg-off':'';
  return '<a class="shortcut lg-tile lg-tile-'+t[0]+'" href="'+href+'"><span class="avatar av-'+t[0]+'" aria-hidden="true">'+t[1]+'</span>'+
   '<span class="shortcut-label">'+esc(t[2])+(state?'<small class="lg-estado'+tone+'">'+esc(state)+'</small>':'')+'</span><span class="lg-rol">'+esc(t[3])+'</span></a>';
 });
 if(/href="\/herramientas"/.test(out))return out;
 return out.replace(/(<a class="shortcut lg-tile lg-tile-hist" href="\/historial">[\s\S]*?<\/a>)/,'$1'+toolsTile);
}
function translateNative(html,active){
 if(active==='/')return homeTiles(html.replace(/>Ollama(<| local<)/g,'>Qwen$1').replace(/>Online</g,'>Disponible<').replace(/>Offline</g,'>Desconectado<'));
 if(active==='/'||active==='/destinos')return html.replace(/>Ollama(<| local<)/g,'>Qwen$1').replace('Ollama funciona en local','Qwen funciona en local').replace(/>Online</g,'>Disponible<').replace(/>Offline</g,'>Desconectado<');
 if(active==='/sesion/ollama')return html.replace('<h1>Ollama local</h1>','<h1>Qwen local</h1>').replace('placeholder="Escribe a Ollama"','placeholder="Escribe a Qwen"').replace('>Enviar a Ollama</button>','>Enviar a Qwen</button>');
 return html;
}
function compactCodex(inner,showTools){
 inner=inner.replace(/<div class="top">([\s\S]*?)<\/div>/i,(top,content)=>{
  const status=content.match(/<span\b[^>]*\bclass="[^"]*\bpill\b[^"]*"[^>]*>[\s\S]*?<\/span>/i);
  if(!status||!/<h1>Codex(?:\s|<)/i.test(content))return top;
  return '<div class="top lg-codex-status">'+status[0]+'</div>';
 });
 return showTools?inner.replace('<h2>Herramientas</h2>',''):inner;
}
function compactChat(inner,agent){
 const title=agent==='jarvis'?'Jarvis':'ChatGPT';
 const head=inner.match(/<header(?:\s[^>]*)?>\s*<a(?:\s[^>]*)?\s+href="\/"[^>]*>[^<]*<\/a>\s*<h1>\s*(Jarvis|ChatGPT)\s*<\/h1>\s*<p class="(?:sub|subtitle)">[^<]*<\/p>\s*<\/header>/i);
 if(!head||head[1]!==title||!/<\/form>/i.test(inner))return inner;
 const note=agent==='jarvis'?'Canal privado de Slack. No se env&iacute;an historial ni adjuntos.':'API de OpenAI. Solo se env&iacute;a el mensaje nuevo.';
 return inner.replace(head[0],'').replace(/<\/form>/i,'</form><p class="lg-chat-note">'+note+'</p>');
}
// The legacy shell wraps the group page in <main><nav>…</nav><h1>…</h1>…</main>:
// keep only the group content and frame it as renderSala does.
function nativeSala(inner,info){
 const m=/^([\s\S]*?)<main\b[^>]*>[\s\S]*?<\/h1\s*>([\s\S]*)<\/main\s*>([\s\S]*)$/i.exec(inner);
 if(!m||m[1].replace(/<header\b[\s\S]*?<\/header\s*>/i,'').trim())return null;
 const main=info[2]===true;
 return frame('Sala','/grupo-jarvis',main?salaColumns(m[2]):m[2],{groupChat:main})+m[3];
}
function decorateHtml(html,info,from,presentation){
 const i=/<body(?:\s[^<>]*)?>/i.exec(html);
 const end=/<\/body\s*>\s*<\/html\s*>\s*$/i.exec(html);
 if(!i||!end||i.index+i[0].length>end.index||!/<\/head\s*>/i.test(html)||/<main\b[^>]*\blg-main\b/i.test(html))return html;
 const h=html.slice(0,i.index);
 const fill=/^\/(?:sesion\/(?:codex|jarvis|chatgpt))$/.test(info[1])&&info[0]!=='Herramientas de Codex';
 const decoratedHead=presentation==='inline'?h.replace(/<\/head\s*>/i,'<style>'+css+'</style></head>'):h;
 const head=fill?decoratedHead.replace(/<html([^>]*)>/i,(tag,attrs)=>/\bclass=(["'])/.test(attrs)?tag.replace(/\bclass=(["'])(.*?)\1/i,(_,quote,str)=>'class='+quote+str+' lg-screen'+quote):'<html'+attrs+' class="lg-screen">'):decoratedHead;
 const open=i[0].replace(/\bclass=(["'])(.*?)\1/i,(_,quote,str)=>'class='+quote+str+' lg-wide'+quote);
 const body=/<body(?:\s[^<>]*)?>/i.test(open)&&/\bclass=/i.test(open)?open:open.slice(0,-1)+' class="lg-wide">';
 let inner=html.slice(i.index+i[0].length,end.index);
 if(info[1]==='/grupo-jarvis'&&from==='native'){
  const sala=nativeSala(inner,info);
  // Drop the legacy shell's own rules (they pad the header and the form) and
  // keep the group styles, which start at «.grupo-chat{», as renderSala does.
  // If they cannot be told apart, «lg-wide» lets the frame override them.
  if(sala===null)return html;
  const salaHead=decoratedHead.replace(/<style>[^<]*?(\.grupo-chat\{)/i,'<style>$1');
  return salaHead+(salaHead===decoratedHead?body:'<body>')+sala+html.slice(end.index);
 }
 const codex=info[1]==='/sesion/codex';
 const agent=info[1]==='/sesion/jarvis'?'jarvis':info[1]==='/sesion/chatgpt'?'chatgpt':'';
 if(codex)inner=compactCodex(inner,info[0]!=='Codex');
 if(agent)inner=compactChat(inner,agent);
 let chatStatus='';
 const match=agent==='jarvis'
  ?inner.match(/<p\s+id="jarvis-state"[^>]*>[^<]*<\/p>/i)
  :agent==='chatgpt'
  ?inner.match(/<div\s+class="statusline">\s*<span\s+id="state"[^>]*>[^<]*<\/span>\s*<\/div>/i)
  :codex?inner.match(/<div\s+class="top lg-codex-status">\s*<span\b[^>]*>[^<]*<\/span>\s*<\/div>/i):null;
 if(match){chatStatus=match[0];inner=inner.replace(match[0],'');}
 return head+(codex||agent?body.replace(/\blg-wide\b/,'lg-wide lg-chat-fit lg-'+(codex?'codex':agent)+(fill?' lg-chat-fill':'')):body)+frame(info[0],info[1],from==='native'?translateNative(inner,info[1]):inner,{chatStatus})+html.slice(end.index);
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
