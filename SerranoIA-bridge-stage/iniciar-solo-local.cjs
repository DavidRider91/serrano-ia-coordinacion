'use strict';
// Entrada dedicada. Nunca importa el gateway habitual.
if(require.main===module){
 if(process.argv.length!==2){
  process.exitCode=2;
  console.error('Uso: node iniciar-solo-local.cjs (sin argumentos).');
 }else{
  require('./ipad-gateway-solo-local.cjs').start();
 }
}
