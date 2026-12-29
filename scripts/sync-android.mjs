import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const srcFirebasePath = path.join(root, 'firebase-applet-config.json');
const destDir = path.join(root, 'android', 'app', 'src', 'main', 'assets', 'www');

// 1. Build the modern Vite/React web app with relative asset paths so WebViewAssetLoader
//    resolves every script, stylesheet, and asset under /assets/www/.
execSync('npx vite build --base=./', {
  cwd: root,
  stdio: 'inherit',
});

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  throw new Error('No se generó dist/index.html al compilar la app web.');
}

// 2. Replace Android assets/www cleanly with the complete modern build output.
fs.rmSync(destDir, { recursive: true, force: true });
fs.mkdirSync(destDir, { recursive: true });
fs.cpSync(distDir, destDir, { recursive: true, force: true });

// 3. Copy Firebase client config for Auth/Firestore/Online P2P signaling.
if (fs.existsSync(srcFirebasePath)) {
  fs.copyFileSync(srcFirebasePath, path.join(destDir, 'firebase-applet-config.json'));
}

console.log('Android assets synced from Vite build:', destDir);
