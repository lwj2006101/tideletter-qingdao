/**
 * 潮汐来信 · TideLetter (青岛山海校园版)
 * 零依赖单页 HTML 构建脚本 (build.mjs)
 *
 * 将所有模块化源码打包为一个 100% 离线自包含、可直接双击打开 (file:// 与 http:// 均可) 的 dist/index.html，
 * 同时同步输出至 submission/index.html 供 AIPC26 竞赛直接提交。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = __dirname;

const jsFiles = [
  'src/vendor/three-r187.js',
  'src/config/campus-config.js',
  'src/shared/nano-art-assets.js',
  'src/shared/embedded-bgm.js',
  'src/shared/ocean-elements.js',
  'src/shared/upc-landmarks.js',
  'src/audio/foley-sfx-engine.js',
  'src/audio/lofi-ocean-synth.js',
  'src/ui/finale-ocean.js',
  'src/ui/sea-map.js',
  'src/ui/campus-guide.js',
  'src/ui/sky-notes-share.js',
  'src/ui/sea-cover.js',
  'src/ui/cinema-atmosphere.js',
  'src/ui/photo-snapshot.js',
  'src/core/engine-and-chapters.js'
];

console.log('Checking syntax of every module with node --check ...');
const parts = [];
for (const rel of jsFiles) {
  const full = path.join(root, rel);
  execFileSync(process.execPath, ['--check', full], { stdio: 'inherit' });
  const content = fs.readFileSync(full, 'utf8');
  console.log(`  [OK] ${rel.padEnd(36)} ${(content.length / 1024).toFixed(1)} KB`);
  // Prevent accidental </script> sequence inside inline script block
  const safeContent = content.replace(/<\/script>/gi, '<\\/script>');
  parts.push(`/* ===== ${rel} ===== */\n${safeContent}`);
}

const combinedJs = parts.join('\n\n');
const tmpCheck = path.join(root, 'dist', 'bundle.check.js');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(tmpCheck, combinedJs, 'utf8');
execFileSync(process.execPath, ['--check', tmpCheck], { stdio: 'inherit' });
fs.unlinkSync(tmpCheck);

const template = fs.readFileSync(path.join(root, 'src/index.template.html'), 'utf8');
const marker = '<!-- INJECT_BUNDLE_SCRIPT -->';
if (!template.includes(marker)) {
  throw new Error('Template missing INJECT_BUNDLE_SCRIPT marker');
}

const finalHtml = template.replace(marker, () => `<script>\n${combinedJs}\n</script>`);

const distHtml = path.join(root, 'dist/index.html');
const subHtml = path.join(root, 'submission/index.html');
const rootHtml = path.join(root, 'index.html');
fs.mkdirSync(path.join(root, 'submission'), { recursive: true });
fs.writeFileSync(distHtml, finalHtml, 'utf8');
fs.writeFileSync(subHtml, finalHtml, 'utf8');
fs.writeFileSync(rootHtml, finalHtml, 'utf8');

console.log(`\nBuild complete!`);
console.log(`  index.html            : ${(finalHtml.length / 1024).toFixed(1)} KB (GitHub Pages root)`);
console.log(`  dist/index.html       : ${(finalHtml.length / 1024).toFixed(1)} KB (100% self-contained, zero external requests)`);
console.log(`  submission/index.html : ${(finalHtml.length / 1024).toFixed(1)} KB`);
