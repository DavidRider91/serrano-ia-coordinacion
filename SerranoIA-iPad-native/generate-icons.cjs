const fs = require("node:fs");
const zlib = require("node:zlib");
function chunk(type,data){
 const core=Buffer.concat([Buffer.from(type),data]);
 let crc=0xffffffff;
 for(const b of core){crc ^= b;for(let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
 const n=Buffer.alloc(4), c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE((crc^0xffffffff)>>>0);return Buffer.concat([n,core,c]);
}
for(const [filename,n] of [["AppIcon76.png",76],["usuario@example.invalid",152],["usuario@example.invalid",167]]){
 const header=Buffer.alloc(13), data=Buffer.alloc(n*(1+3*n));header.writeUInt32BE(n);header.writeUInt32BE(n,4);header[8]=8;header[9]=2;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n, i=y*(1+3*n)+1+3*x;
  const green=(u>.26&&u<.34&&v>.29&&v<.71)||(u>.46&&u<.75&&v>.30&&v<.38)||(u>.44&&u<.52&&v>.35&&v<.71)||(u>.68&&u<.76&&v>.35&&v<.71)||(u>.49&&u<.72&&v>.51&&v<.58);
  const rgb=green?[139,246,191]:[13,Math.round(25+18*v),Math.round(40+19*u)];
  data.set(rgb,i);
 }
 fs.writeFileSync(filename,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",zlib.deflateSync(data)),chunk("IEND",Buffer.alloc(0))]));
}
