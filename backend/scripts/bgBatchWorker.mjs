import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { removeBackground } from '@imgly/background-removal-node';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IMGLY_DIST_DIR = path.resolve(__dirname, '../node_modules/@imgly/background-removal-node/dist');
const PUBLIC_PATH_URL = `${pathToFileURL(IMGLY_DIST_DIR).href.replace(/\/+$/, '')}/`;

const [, , manifestPath, workerLabel = 'W1'] = process.argv;
if (!manifestPath || !fs.existsSync(manifestPath)) {
  console.error('Uso: node bgBatchWorker.mjs <manifest.json> [label]');
  process.exit(1);
}

const items = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
let ok = 0;
let fail = 0;

for (let idx = 0; idx < items.length; idx++) {
  const item = items[idx];
  if (fs.existsSync(item.cutoutPath) && fs.statSync(item.cutoutPath).size > 1500) {
    ok++;
    continue;
  }

  try {
    const inputUrl = pathToFileURL(item.inputPath).href;
    const blobSalida = await removeBackground(inputUrl, {
      publicPath: PUBLIC_PATH_URL,
      model: 'medium',
      output: { format: 'image/png', quality: 0.95 }
    });
    const buf = Buffer.from(await blobSalida.arrayBuffer());
    fs.writeFileSync(item.cutoutPath, buf);
    ok++;
  } catch (err) {
    fail++;
    console.warn(`[${workerLabel}] Falló pub #${item.id_publicacion}: ${err?.message || err}`);
  }

  if ((idx + 1) % 10 === 0 || idx === items.length - 1) {
    console.log(`[${workerLabel}] Progreso: ${idx + 1}/${items.length} (ok=${ok}, fail=${fail})`);
  }
}

console.log(`[${workerLabel}] Terminado: ok=${ok}, fail=${fail}`);
process.exit(0);
