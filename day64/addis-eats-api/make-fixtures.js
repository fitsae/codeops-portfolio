// Creates the five upload fixtures used by curl-tests-day64.bat.
const fs = require('fs');
const crypto = require('crypto');
const sharp = require('sharp');

fs.mkdirSync('fixtures', { recursive: true });

async function main() {
  // Small real JPEG and PNG (noise pattern, 800x600).
  const small = crypto.randomBytes(800 * 600 * 3);
  const raw = { raw: { width: 800, height: 600, channels: 3 } };
  await sharp(small, raw).jpeg().toFile('fixtures/photo.jpg');
  await sharp(small, raw).png().toFile('fixtures/photo.png');

  // Real JPEG over 2 MB (3000x2000 noise at high quality).
  const big = crypto.randomBytes(3000 * 2000 * 3);
  await sharp(big, { raw: { width: 3000, height: 2000, channels: 3 } })
    .jpeg({ quality: 100 })
    .toFile('fixtures/large.jpg');

  // A PDF and a PHP file, to be sent renamed to .jpg.
  fs.writeFileSync('fixtures/doc.pdf', '%PDF-1.4\n%fixture only\n');
  fs.writeFileSync('fixtures/shell.php', '<?php system($_GET["c"]); ?>\n');

  for (const f of fs.readdirSync('fixtures')) {
    console.log(f.padEnd(14), fs.statSync('fixtures/' + f).size, 'bytes');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
