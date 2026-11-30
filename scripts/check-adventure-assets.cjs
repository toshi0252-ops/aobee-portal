const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const assets = [
  'assets/characters/aobee-front-v1.png',
  'assets/characters/kororin-walk-v2.webp',
  'assets/characters/beginning-hill-atlas-v2.webp',
  'assets/characters/grandomole-boss-v2.webp',
  'assets/characters/world1-mid-enemies-v2.webp',
  'assets/characters/world1-mid-environments-v2.webp',
];

let failed = false;
for (const relative of assets) {
  const file = path.join(root, relative);
  const data = fs.readFileSync(file);
  const isPng = data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isWebp = data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP';
  const completePng = isPng && data.subarray(-8, -4).toString() === 'IEND';
  const declaredWebpSize = isWebp ? data.readUInt32LE(4) + 8 : 0;
  const completeWebp = isWebp && declaredWebpSize === data.length;
  const ok = completePng || completeWebp;
  console.log(`${ok ? 'OK' : 'NG'} ${relative} (${data.length} bytes)`);
  failed ||= !ok;
}

if (failed) process.exitCode = 1;
