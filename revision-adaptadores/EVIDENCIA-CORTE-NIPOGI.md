# Evidencia del corte de envíos en la copia del NiPoGi

Inspección de solo lectura de los archivos de la copia aislada preparada para el iPad. Complementa el dictamen `4af6c25` sobre `bf39096`. No es una prueba de entrega ni sustituye una revisión reproducible de los archivos completos. No se arrancó el piloto ni se envió nada.

## Huellas SHA-256 de los archivos exactos

- `codex/codex-nipogi-direct-runner.cjs`: `97b403104f9943d6015f6431a18fb0d0d60ce402d6bb43e392776d2fc728164f`
- `jarvis/jarvis-ipad-handler.candidate.cjs`: `4cf4777dcffd6dfe52c91fe8c3aeeb8ed42f3d5857be1cb733f947c32396b9d6`
- `jarvis/jarvis-slack-transport.candidate.cjs`: `bcece535b34cab324c96c0ea00b7771aba64327ac369f81dea0b280df9d76653`
- `jarvis/jarvis-windows-runtime.candidate.cjs`: `ff76ef10b981a6bdf1ef4e967de93caeeacbb93353a888427941db77e6780e6e`

## Líneas relevantes del código local

```text
codex\codex-nipogi-direct-runner.cjs:46 if(groupOnly&&!groupGate.consume({jobId:id,payload:job.prompt,workerThreadId:threadId})){
codex\codex-nipogi-direct-runner.cjs:50 const a=await session.begin({threadId,input:marker+'\n'+job.prompt});
jarvis\jarvis-ipad-handler.candidate.cjs:54 if(approved&&(approved.destination!=='jarvis'||typeof approved.claim!=='function'))return send(res,403,{error:'Destino no autorizado'});
jarvis\jarvis-ipad-handler.candidate.cjs:65 const answer=await transport(packet,approved ? () => approved.claim(exact===exact.trim()?exact:null) : undefined);
jarvis\jarvis-slack-transport.candidate.cjs:19 return async function transport(packet,beforePost){
jarvis\jarvis-slack-transport.candidate.cjs:22 const file=path.join(directory,k+'.intent.json');
jarvis\jarvis-slack-transport.candidate.cjs:24 if(beforePost!==undefined && (typeof beforePost!=='function'||beforePost()!==true))throw Error('[cancelación antes de publicar]');
jarvis\jarvis-slack-transport.candidate.cjs:25 const sent=await api('chat.postMessage',userToken,packet.post);
jarvis\jarvis-windows-runtime.candidate.cjs:70 return {ready:true,key:publicKey(key),handler:createHandler({authorized:authorize,expectedOrigin:origin,recover,transport:(packet,beforePost)=>relay(signedRequest(key,packet),beforePost)})};
```

La tarea habitual `SerranoIA-iPad-Bridge` se comprobó en vivo en solo lectura: estaba en ejecución y su acción no tenía argumentos adicionales después de `ipad-gateway.cjs`. Esta comprobación es independiente de la de Claude del NiPoGi. La copia sigue sin armar. Permanece pendiente compartir un diff reproducible libre de datos privados, obtener dictamen y realizar la prueba supervisada en Safari.
