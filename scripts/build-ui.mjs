/**
 * Zero-dependency Custom UI & GitHub Pages Builder for BioTrace CAPA.
 * Syncs ui/ + src/core/ + manifest-bundle.js into BOTH static/dashboard-ui/ and docs/.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const uiDir = path.join(root, 'ui');
const coreDir = path.join(root, 'src', 'core');
const manifestPath = path.join(root, 'manifest.yml');

const targets = [
  path.join(root, 'static', 'dashboard-ui'),
  path.join(root, 'docs')
];

const manifestText = fs.readFileSync(manifestPath, 'utf8');
const manifestBundleJs = `// Auto-generated from manifest.yml by scripts/build-ui.mjs\nexport const MANIFEST_YML = ${JSON.stringify(manifestText)};\n`;

for (const target of targets) {
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(path.join(target, 'core'), { recursive: true });

  for (const file of ['index.html', 'styles.css', 'app.js', 'icon.svg']) {
    fs.copyFileSync(path.join(uiDir, file), path.join(target, file));
  }
  for (const file of ['engine.js', 'datasets.js']) {
    fs.copyFileSync(path.join(coreDir, file), path.join(target, 'core', file));
  }
  fs.writeFileSync(path.join(target, 'manifest-bundle.js'), manifestBundleJs, 'utf8');

  if (path.basename(target) === 'docs') {
    fs.writeFileSync(path.join(target, '.nojekyll'), '', 'utf8');
  }
}

console.log('Built BioTrace CAPA UI cleanly -> static/dashboard-ui/ and docs/ (0 external runtime deps)');
