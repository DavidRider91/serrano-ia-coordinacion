'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const MAX_WAV = 8 * 1024 * 1024;
function makeVoice({ piper, model, dir, speaker = 0, timeoutMs = 25000 }) {
  if (![piper, model, dir].every(p => typeof p === 'string' && path.isAbsolute(p)) || ![0, 1].includes(speaker)) throw new Error('Configuración de Piper no válida');
  let busy = false;
  return async function speak(input) {
    const phrase = typeof input === 'string' ? input.replace(/[\x00-\x1f\x7f]+/g, ' ').trim() : '';
    if (!phrase || phrase.length > 500) throw new Error('La lectura requiere de 1 a 500 caracteres');
    if (busy) throw new Error('Ya se está preparando otro audio');
    busy = true;
    let scratch;
    try {
      scratch = await fs.mkdtemp(path.join(dir, 'voz-'));
      const wav = path.join(scratch, 'salida.wav');
      const start = Date.now();
      await new Promise((resolve, reject) => {
        const child = spawn(piper, ['--model', model, '--speaker', String(speaker), '--output_file', wav], { cwd: path.dirname(piper), shell: false, windowsHide: true, stdio: ['pipe', 'ignore', 'ignore'] });
        const timer = setTimeout(() => child.kill(), timeoutMs);
        child.stdin.on('error', () => {});
        child.once('error', () => { clearTimeout(timer); reject(new Error('No se pudo iniciar Piper')); });
        child.once('close', code => { clearTimeout(timer); if (code === 0) resolve(); else reject(new Error('Piper no generó el audio')); });
        child.stdin.end(phrase + '\n', 'utf8');
      });
      const stat = await fs.stat(wav);
      if (stat.size <= 44 || stat.size > MAX_WAV) throw new Error('Tamaño WAV no válido');
      const audio = await fs.readFile(wav);
      if (audio.toString('ascii', 0, 4) !== 'RIFF' || audio.toString('ascii', 8, 12) !== 'WAVE') throw new Error('Piper no produjo un WAV válido');
      return {audio, ms: Date.now() - start};
    } finally {
      try { if (scratch) await fs.rm(path.join(scratch, 'salida.wav'), {force:true}); if (scratch) await fs.rmdir(scratch); } finally { busy = false; }
    }
  };
}
module.exports = { makeVoice };
if (require.main === module) (async () => {
  const dir = __dirname;
  const speak = makeVoice({ dir, piper: path.join(dir,'piper','piper.exe'), model: path.join(dir,'es_ES-mls_9972-low.onnx') });
  const result = await speak('Hola, David. Esta es una prueba de voz local de Serrano IA.');
  await fs.writeFile(path.join(dir,'muestra-castellana.wav'),result.audio);
  console.log(JSON.stringify({wavBytes:result.audio.length,ms:result.ms}));
})().catch(err => {console.error(err.message); process.exitCode = 1;});
