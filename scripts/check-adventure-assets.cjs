const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const gameFile = path.join(root, 'games/aobee_star_adventure_v01.html');
const html = fs.readFileSync(gameFile, 'utf8');
const assetPattern = /(?:\.\.\/)?assets\/[A-Za-z0-9._\/-]+\.(?:png|webp|jpe?g)/gi;
const assets = [...new Set(html.match(assetPattern) || [])]
  .map(relative => relative.replace(/^\.\.\//, ''))
  .sort();

if (!assets.length) {
  console.error('NG no image references found in adventure HTML');
  process.exit(1);
}

let failed = false;
for (const relative of assets) {
  const file = path.join(root, relative);
  if (!fs.existsSync(file)) {
    console.error(`NG ${relative} (missing)`);
    failed = true;
    continue;
  }

  const data = fs.readFileSync(file);
  const isPng = data.length >= 20 && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isWebp = data.length >= 12 && data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP';
  const isJpeg = data.length >= 4 && data[0] === 0xff && data[1] === 0xd8;
  const completePng = isPng && data.subarray(-12, -8).readUInt32BE(0) === 0 && data.subarray(-8, -4).toString() === 'IEND';
  const declaredWebpSize = isWebp ? data.readUInt32LE(4) + 8 : 0;
  const completeWebp = isWebp && declaredWebpSize === data.length;
  const completeJpeg = isJpeg && data[data.length - 2] === 0xff && data[data.length - 1] === 0xd9;
  const ok = completePng || completeWebp || completeJpeg;

  console.log(`${ok ? 'OK' : 'NG'} ${relative} (${data.length} bytes)`);
  failed ||= !ok;
}

console.log(`Checked ${assets.length} image assets referenced by games/aobee_star_adventure_v01.html`);
if (failed) process.exitCode = 1;
