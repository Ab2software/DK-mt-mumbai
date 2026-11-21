const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const candidateLogos = [
  '/Users/anilrathore/.gemini/antigravity/brain/54c36f16-287f-4e3f-a71a-b94f47c6c8f0/.user_uploaded/media_1795242519796_31918d8a.jpg',
  '/Users/anilrathore/.gemini/antigravity/brain/54c36f16-287f-4e3f-a71a-b94f47c6c8f0/.user_uploaded/media_1794298081749_28a492f6.jpg',
  '/Users/anilrathore/Documents/Project/Dk Sharma/frontend/public/img/logo.png'
];
const rawSourceLogo = candidateLogos.find(p => fs.existsSync(p));
const rootDir = '/Users/anilrathore/Documents/Project/Dk Sharma';

console.log('Verifying source logo exists:', !!rawSourceLogo, rawSourceLogo);
if (!rawSourceLogo || !fs.existsSync(rawSourceLogo)) {
  console.error('Source logo does not exist!');
  process.exit(1);
}

// 0. Generate framed 1024x1024 master PNG from center crop so logo text is prominent and sharp
const masterLogoPng = path.join(rootDir, 'frontend/public/img/logo.png');
try {
  execSync(`sips -c 640 640 -s format png "${rawSourceLogo}" --out "${masterLogoPng}"`);
  execSync(`sips -z 1024 1024 "${masterLogoPng}" --out "${masterLogoPng}"`);
  console.log(`Generated high-res master logo at ${masterLogoPng}`);
} catch (e) {
  console.warn('Fallback to direct copy:', e.message);
  fs.copyFileSync(rawSourceLogo, masterLogoPng);
}

const sourceLogo = masterLogoPng;

// 1. Copy to frontend/public/img/
const frontendImgDir = path.join(rootDir, 'frontend/public/img');
const frontendTargets = [
  'logo.png',
  'logo.jpg',
  'fav.png',
  'lucky-matka-logo.png',
  'tara-baba-logo.png'
];

frontendTargets.forEach(filename => {
  const dest = path.join(frontendImgDir, filename);
  if (filename.endsWith('.jpg')) {
    try {
      execSync(`sips -s format jpeg "${sourceLogo}" --out "${dest}"`);
    } catch {
      fs.copyFileSync(sourceLogo, dest);
    }
  } else {
    fs.copyFileSync(sourceLogo, dest);
  }
  console.log(`Copied to frontend: ${dest}`);
});

// Also copy to frontend/public/assets/images/logo1.png (admin fallback)
const logo1Dest = path.join(rootDir, 'frontend/public/assets/images/logo1.png');
fs.copyFileSync(sourceLogo, logo1Dest);
console.log(`Copied to frontend fallback: ${logo1Dest}`);

// 2. Landing page images
const landingImgDir = path.join(rootDir, 'landing/img');
const landingTargets = [
  'logo.png',
  'fav.png',
  'tara-baba-logo.png'
];

landingTargets.forEach(filename => {
  const dest = path.join(landingImgDir, filename);
  fs.copyFileSync(sourceLogo, dest);
  console.log(`Copied to landing: ${dest}`);
});

// Update landing/img/fav.svg with embedded base64 of 128x128 logo
try {
  const fav128Png = path.join(landingImgDir, 'fav_128_temp.png');
  execSync(`sips -z 128 128 "${sourceLogo}" --out "${fav128Png}"`);
  const b64 = fs.readFileSync(fav128Png).toString('base64');
  if (fs.existsSync(fav128Png)) fs.unlinkSync(fav128Png);
  const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">\n  <rect width="128" height="128" rx="24" fill="#ffffff"/>\n  <image href="data:image/png;base64,${b64}" width="128" height="128"/>\n</svg>\n`;
  fs.writeFileSync(path.join(landingImgDir, 'fav.svg'), svgContent);
  console.log('Updated landing/img/fav.svg with new embedded logo');
} catch (e) {
  console.warn('Could not update fav.svg:', e.message);
}

// 3. PlayStore images
const playstoreLogo = path.join(rootDir, 'PlayStore/assets/logo.png');
fs.copyFileSync(sourceLogo, playstoreLogo);
console.log(`Copied to PlayStore: ${playstoreLogo}`);

// 4. Android App mipmaps
// macOS sips tool converts and resizes image
const androidResDir = path.join(rootDir, 'Application/app/src/main/res');
const mipmapSizes = [
  { dir: 'mipmap-mdpi', size: 48 },
  { dir: 'mipmap-hdpi', size: 72 },
  { dir: 'mipmap-xhdpi', size: 96 },
  { dir: 'mipmap-xxhdpi', size: 144 },
  { dir: 'mipmap-xxxhdpi', size: 192 }
];

mipmapSizes.forEach(({ dir, size }) => {
  const targetDir = path.join(androidResDir, dir);
  if (fs.existsSync(targetDir)) {
    const tempPng = path.join(targetDir, 'temp_icon.png');
    const targetWebp = path.join(targetDir, 'ic_launcher.webp');
    try {
      execSync(`sips -z ${size} ${size} "${sourceLogo}" --out "${tempPng}"`);
      let converted = false;
      try {
        const cwebpBin = fs.existsSync('/opt/homebrew/bin/cwebp') ? '/opt/homebrew/bin/cwebp' : 'cwebp';
        execSync(`"${cwebpBin}" -q 95 "${tempPng}" -o "${targetWebp}" 2>/dev/null`);
        converted = true;
      } catch {
        try {
          execSync(`python3 -c 'from PIL import Image; Image.open("${tempPng}").save("${targetWebp}", "WEBP", quality=95)'`);
          converted = true;
        } catch (e2) {
          console.warn(`Could not convert to webp: ${e2.message}`);
        }
      }
      if (converted && fs.existsSync(targetWebp)) {
        fs.copyFileSync(targetWebp, path.join(targetDir, 'ic_launcher_round.webp'));
        fs.copyFileSync(targetWebp, path.join(targetDir, 'ic_launcher_foreground.webp'));
        console.log(`Updated Android mipmap in ${dir} to ${size}x${size} (webp)`);
      }
      if (fs.existsSync(tempPng)) fs.unlinkSync(tempPng);
    } catch (e) {
      console.warn(`Could not resize for ${dir}:`, e.message);
    }
  }
});

console.log('Logo copying and updating completed successfully!');
