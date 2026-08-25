/**
 * Generates the PWA icon set in public/ from the source art in assets/.
 * Run with: npm run icons
 *
 * Uses jimp-compact, which already ships with the Expo toolchain — no extra
 * dependency needed.
 */
const path = require('path');
const Jimp = require('jimp-compact');

const ASSETS = path.join(__dirname, '..', 'assets');
const PUBLIC = path.join(__dirname, '..', 'public');

async function main() {
  const icon = await Jimp.read(path.join(ASSETS, 'icon.png'));

  for (const [size, name] of [
    [192, 'icon-192.png'],
    [512, 'icon-512.png'],
    [180, 'apple-touch-icon.png'],
  ]) {
    await icon.clone().resize(size, size).writeAsync(path.join(PUBLIC, name));
    console.log(`wrote public/${name}`);
  }

  // Maskable icon: compose the Android adaptive layers (background + foreground)
  // so the safe zone survives any platform mask shape.
  const bg = await Jimp.read(path.join(ASSETS, 'android-icon-background.png'));
  const fg = await Jimp.read(path.join(ASSETS, 'android-icon-foreground.png'));
  await bg
    .clone()
    .resize(512, 512)
    .composite(fg.clone().resize(512, 512), 0, 0)
    .writeAsync(path.join(PUBLIC, 'icon-maskable-512.png'));
  console.log('wrote public/icon-maskable-512.png');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
