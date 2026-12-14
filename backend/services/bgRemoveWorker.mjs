import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { removeBackground } from '@imgly/background-removal-node';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IMGLY_DIST_DIR = path.resolve(__dirname, '../node_modules/@imgly/background-removal-node/dist');
const PUBLIC_PATH_URL = `${pathToFileURL(IMGLY_DIST_DIR).href.replace(/\/+$/, '')}/`;

const [, , inputPath, outputPath] = process.argv;

if (!inputPath || !outputPath) {
  console.error('Uso: node bgRemoveWorker.mjs <input.png> <output.png>');
  process.exit(1);
}

try {
  const inputUrl = pathToFileURL(inputPath).href;
  const blobSalida = await removeBackground(inputUrl, {
    publicPath: PUBLIC_PATH_URL,
    model: 'medium',
    output: { format: 'image/png', quality: 0.96 }
  });
  const outBuf = Buffer.from(await blobSalida.arrayBuffer());
  fs.writeFileSync(outputPath, outBuf);
  process.exit(0);
} catch (err) {
  console.error(err?.message || String(err));
  process.exit(1);
}
