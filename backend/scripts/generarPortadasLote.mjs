import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import pg from 'pg';
import sharp from 'sharp';
import {
  PALETAS_MARCA,
  analizarImagenReal,
  cargarBufferImagenReal
} from '../services/studioImageService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const FRONTEND_PUBLIC_DIR = path.resolve(__dirname, '../../frontend/public');
const PORTADAS_OUT_DIR = path.join(FRONTEND_PUBLIC_DIR, 'assets', 'creaciones', 'portadas-ia');
const CATALOGO_JSON_PATH = path.join(FRONTEND_PUBLIC_DIR, 'catalogo-creaciones.json');
const SEED_SQL_OUT_PATH = path.resolve(__dirname, '../../database/04_seed_portadas_ia_postgres.sql');
const BATCH_WORKER_PATH = path.join(__dirname, 'bgBatchWorker.mjs');

const TMP_DIR = path.join(os.tmpdir(), 'cy_portadas_ia_batch');
const TMP_IN_DIR = path.join(TMP_DIR, 'in');
const TMP_CUT_DIR = path.join(TMP_DIR, 'cut');

const construirFondoEstudioSVG = (paletaCfg, width = 1080, height = 1080) => {
  const p = paletaCfg || PALETAS_MARCA.crema_dorado;
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="studioBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${p.bgTop}" />
          <stop offset="52%" stop-color="${p.bgMid}" />
          <stop offset="100%" stop-color="${p.bgBottom}" />
        </linearGradient>
        <radialGradient id="spotLight" cx="50%" cy="46%" r="56%">
          <stop offset="0%" stop-color="${p.glowCenter}" stop-opacity="0.90" />
          <stop offset="58%" stop-color="${p.glowCenter}" stop-opacity="0.30" />
          <stop offset="100%" stop-color="${p.glowCenter}" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="floorGlow" cx="50%" cy="88%" r="48%">
          <stop offset="0%" stop-color="${p.pedestal}" stop-opacity="0.85" />
          <stop offset="100%" stop-color="${p.pedestal}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#studioBg)" />
      <circle cx="150" cy="145" r="210" fill="${p.accent1}" opacity="0.16" />
      <circle cx="945" cy="175" r="230" fill="${p.accent2}" opacity="0.15" />
      <circle cx="885" cy="910" r="210" fill="${p.accent3}" opacity="0.18" />
      <circle cx="170" cy="890" r="180" fill="${p.accent1}" opacity="0.14" />
      <path d="M 110 1080 L 110 470 A 430 430 0 0 1 970 470 L 970 1080 Z" fill="${p.glowCenter}" opacity="0.24" />
      <rect width="${width}" height="${height}" fill="url(#spotLight)" />
      <ellipse cx="540" cy="940" rx="430" ry="96" fill="url(#floorGlow)" />
      <circle cx="96" cy="96" r="18" fill="${p.accent1}" opacity="0.32" />
      <circle cx="136" cy="78" r="11" fill="${p.accent2}" opacity="0.36" />
      <circle cx="972" cy="96" r="15" fill="${p.accent3}" opacity="0.40" />
    </svg>
  `);
};

const BACKEND_ROOT = path.resolve(__dirname, '..');
const runWorker = (manifestPath, label) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [BATCH_WORKER_PATH, manifestPath, label], {
      cwd: BACKEND_ROOT,
      stdio: 'inherit',
      windowsHide: true
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Worker ${label} salió con código ${code}`));
    });
  });

const main = async () => {
  fs.mkdirSync(PORTADAS_OUT_DIR, { recursive: true });
  fs.mkdirSync(TMP_IN_DIR, { recursive: true });
  fs.mkdirSync(TMP_CUT_DIR, { recursive: true });

  const client = new pg.Client({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'creaciones_yuli'
  });

  await client.connect();
  await client.query('ALTER TABLE publicaciones ADD COLUMN IF NOT EXISTS imagen_portada_ia TEXT NULL;');

  const res = await client.query(
    'SELECT id_publicacion, titulo, imagen, imagen_portada_ia FROM publicaciones WHERE activa = TRUE ORDER BY id_publicacion ASC;'
  );
  await client.end();
  const pubs = res.rows;
  console.log(`[LOTE IA] Publicaciones activas encontradas: ${pubs.length}`);

  // 1. Preparar imágenes de entrada normalizadas en PNG (rápido con sharp)
  const tareasPendientes = [];
  const metaPorId = new Map();

  for (const pub of pubs) {
    const id = Number(pub.id_publicacion);
    const nombreArchivo = `portada-pub-${id}.jpg`;
    const rutaSalida = path.join(PORTADAS_OUT_DIR, nombreArchivo);
    const urlPublica = `/assets/creaciones/portadas-ia/${nombreArchivo}`;

    metaPorId.set(id, {
      id_publicacion: id,
      titulo: pub.titulo,
      imagen: pub.imagen,
      rutaSalida,
      urlPublica
    });

    if (fs.existsSync(rutaSalida) && fs.statSync(rutaSalida).size > 12000) {
      continue;
    }

    if (!pub.imagen) continue;

    try {
      const buf = await cargarBufferImagenReal(pub.imagen);
      const inputPath = path.join(TMP_IN_DIR, `pub-${id}.png`);
      const cutoutPath = path.join(TMP_CUT_DIR, `pub-${id}.png`);

      if (!fs.existsSync(inputPath)) {
        await sharp(buf)
          .rotate()
          .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
          .png()
          .toFile(inputPath);
      }

      tareasPendientes.push({ id_publicacion: id, inputPath, cutoutPath });
    } catch (err) {
      console.warn(`[LOTE IA] Omitida preparación pub #${id}: ${err.message}`);
    }
  }

  console.log(`[LOTE IA] Pendientes de segmentación neuronal: ${tareasPendientes.length}`);

  // 2. Ejecutar 2 workers neuronales en paralelo (modelo cargado 1 vez por worker)
  if (tareasPendientes.length > 0) {
    const mitad = Math.ceil(tareasPendientes.length / 2);
    const lote1 = tareasPendientes.slice(0, mitad);
    const lote2 = tareasPendientes.slice(mitad);

    const m1 = path.join(TMP_DIR, 'manifest_1.json');
    const m2 = path.join(TMP_DIR, 'manifest_2.json');
    fs.writeFileSync(m1, JSON.stringify(lote1));
    fs.writeFileSync(m2, JSON.stringify(lote2));

    const promesas = [runWorker(m1, 'W1')];
    if (lote2.length > 0) promesas.push(runWorker(m2, 'W2'));
    await Promise.all(promesas);
  }

  // 3. Componer todas las portadas sobre fondos oficiales de Creaciones Yuli y actualizar PostgreSQL
  const mapaPortadas = new Map();
  const sqlLines = [
    '-- =============================================================================',
    '-- PROYECTO: Creaciones Yuli — Portadas Estudio IA generadas con fondo de marca',
    '-- Generado automáticamente sobre las fotografías reales del taller.',
    '-- =============================================================================',
    ''
  ];

  let generadasAhora = 0;

  for (const pub of pubs) {
    const id = Number(pub.id_publicacion);
    const info = metaPorId.get(id);
    if (!info || !pub.imagen) continue;

    if (!fs.existsSync(info.rutaSalida) || fs.statSync(info.rutaSalida).size <= 12000) {
      try {
        const analisis = await analizarImagenReal(pub.imagen);
        const paletaCfg = PALETAS_MARCA[analisis.paleta_recomendada] || PALETAS_MARCA.crema_dorado;
        const cutoutPath = path.join(TMP_CUT_DIR, `pub-${id}.png`);
        const inputPath = path.join(TMP_IN_DIR, `pub-${id}.png`);

        let objetoFinal;
        if (fs.existsSync(cutoutPath) && fs.statSync(cutoutPath).size > 1000) {
          try {
            objetoFinal = await sharp(cutoutPath)
              .trim({ threshold: 10 })
              .resize(840, 840, { fit: 'inside', withoutEnlargement: false })
              .modulate({ brightness: 1.03, saturation: 1.08 })
              .sharpen({ sigma: 0.7 })
              .png()
              .toBuffer({ resolveWithObject: true });
          } catch {
            objetoFinal = await sharp(cutoutPath)
              .resize(840, 840, { fit: 'inside', withoutEnlargement: false })
              .png()
              .toBuffer({ resolveWithObject: true });
          }
        } else {
          const base = await sharp(inputPath)
            .resize(820, 820, { fit: 'inside', withoutEnlargement: false })
            .modulate({ brightness: 1.03, saturation: 1.08 })
            .png()
            .toBuffer({ resolveWithObject: true });
          const w = base.info.width;
          const h = base.info.height;
          const maskSvg = Buffer.from(
            `<svg width="${w}" height="${h}"><rect x="0" y="0" width="${w}" height="${h}" rx="42" ry="42" fill="#fff"/></svg>`
          );
          objetoFinal = await sharp(base.data)
            .composite([{ input: maskSvg, blend: 'dest-in' }])
            .png()
            .toBuffer({ resolveWithObject: true });
        }

        const fw = objetoFinal.info.width;
        const fh = objetoFinal.info.height;
        const sombraSvg = Buffer.from(`
          <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
            <defs>
              <radialGradient id="objShadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#1A2B32" stop-opacity="0.28" />
                <stop offset="65%" stop-color="#1A2B32" stop-opacity="0.10" />
                <stop offset="100%" stop-color="#1A2B32" stop-opacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx="540" cy="${Math.min(990, Math.round(540 + fh * 0.45))}"
                     rx="${Math.round(fw * 0.40)}"
                     ry="${Math.max(28, Math.round(fh * 0.075))}"
                     fill="url(#objShadow)" />
          </svg>
        `);

        const fondoSvg = construirFondoEstudioSVG(paletaCfg, 1080, 1080);
        const leftPos = Math.round((1080 - fw) / 2);
        const topPos = Math.round((1040 - fh) / 2);

        await sharp(fondoSvg)
          .composite([
            { input: sombraSvg, left: 0, top: 0 },
            { input: objetoFinal.data, left: leftPos, top: topPos }
          ])
          .jpeg({ quality: 86, mozjpeg: true })
          .toFile(info.rutaSalida);

        generadasAhora++;
      } catch (err) {
        console.warn(`[LOTE IA] Error componiendo pub #${id}: ${err.message}`);
        continue;
      }
    }

    mapaPortadas.set(id, info.urlPublica);
    sqlLines.push(
      `UPDATE publicaciones SET imagen_portada_ia = '${info.urlPublica}' WHERE id_publicacion = ${id};`
    );
  }

  // Actualizar PostgreSQL con una conexión fresca (evita ECONNRESET tras procesamiento en lote)
  const updateClient = new pg.Client({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'creaciones_yuli'
  });
  await updateClient.connect();
  for (const [id, urlPublica] of mapaPortadas.entries()) {
    await updateClient.query(
      'UPDATE publicaciones SET imagen_portada_ia = $1 WHERE id_publicacion = $2;',
      [urlPublica, id]
    );
  }
  await updateClient.end();

  // Limpiar archivo de prueba anterior con timestamp si existe
  for (const f of fs.readdirSync(PORTADAS_OUT_DIR)) {
    if (/^portada-pub-\d+-\d+\.jpg$/.test(f)) {
      try { fs.unlinkSync(path.join(PORTADAS_OUT_DIR, f)); } catch {}
    }
  }

  // 4. Sincronizar catalogo-creaciones.json para Vercel / respaldo estático
  if (fs.existsSync(CATALOGO_JSON_PATH)) {
    const catJson = JSON.parse(fs.readFileSync(CATALOGO_JSON_PATH, 'utf8'));
    if (Array.isArray(catJson.publicaciones)) {
      catJson.publicaciones = catJson.publicaciones.map((p) => {
        const pid = Number(p.id_publicacion || p.id);
        const portada = mapaPortadas.get(pid);
        return portada ? { ...p, imagen_portada_ia: portada } : p;
      });
    }
    fs.writeFileSync(CATALOGO_JSON_PATH, JSON.stringify(catJson, null, 2), 'utf8');
  }

  // 5. Escribir seed SQL para replicar las 154 portadas en Render / despliegues nuevos
  fs.writeFileSync(SEED_SQL_OUT_PATH, `${sqlLines.join('\n')}\n`, 'utf8');

  // Limpiar temporales
  try { fs.rmSync(TMP_DIR, { recursive: true, force: true }); } catch {}

  console.log(
    `[OK LOTE IA] Total con portada IA activa: ${mapaPortadas.size}/${pubs.length} (nuevas en esta corrida: ${generadasAhora}).`
  );
};

main().catch((err) => {
  console.error('[ERROR LOTE IA]:', err);
  process.exit(1);
});
