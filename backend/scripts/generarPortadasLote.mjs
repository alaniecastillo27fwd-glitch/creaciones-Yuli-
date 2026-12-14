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
  cargarBufferImagenReal,
  componerPortadaEstudioDesdeBuffers
} from '../services/studioImageService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const FRONTEND_PUBLIC_DIR = path.resolve(__dirname, '../../frontend/public');
const PORTADAS_OUT_DIR = path.join(FRONTEND_PUBLIC_DIR, 'assets', 'creaciones', 'portadas-ia');
const CATALOGO_JSON_PATH = path.join(FRONTEND_PUBLIC_DIR, 'catalogo-creaciones.json');
const SEED_SQL_OUT_PATH = path.resolve(__dirname, '../../database/04_seed_portadas_ia_postgres.sql');
const BATCH_WORKER_PATH = path.join(__dirname, 'bgBatchWorker.mjs');

// Carpeta temporal dedicada v2 (modelo 'medium' + refinamiento y auditoría QA)
const TMP_DIR = path.join(os.tmpdir(), 'cy_portadas_ia_v2_medium');
const TMP_IN_DIR = path.join(TMP_DIR, 'in');
const TMP_CUT_DIR = path.join(TMP_DIR, 'cut');

const BACKEND_ROOT = path.resolve(__dirname, '..');
const FORCE_REGEN = process.argv.includes('--force');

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

  let pubs = [];
  let pgDisponible = false;
  try {
    const client = new pg.Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '1234',
      database: process.env.DB_NAME || 'creaciones_yuli',
      connectionTimeoutMillis: 3000
    });
    await client.connect();
    await client.query('ALTER TABLE publicaciones ADD COLUMN IF NOT EXISTS imagen_portada_ia TEXT NULL;');
    const res = await client.query(
      'SELECT id_publicacion, titulo, imagen, imagen_portada_ia FROM publicaciones WHERE activa = TRUE ORDER BY id_publicacion ASC;'
    );
    await client.end();
    pubs = res.rows;
    pgDisponible = true;
  } catch (pgErr) {
    console.warn(`[LOTE IA v2] PostgreSQL local no disponible (${pgErr.message}); usando catalogo-creaciones.json como fuente.`);
    const rawCatalogo = JSON.parse(fs.readFileSync(CATALOGO_JSON_PATH, 'utf8'));
    pubs = (rawCatalogo.publicaciones || []).map((p) => ({
      id_publicacion: Number(p.id_publicacion || p.id),
      titulo: p.titulo || p.nombre || `Publicación #${p.id_publicacion || p.id}`,
      imagen: p.imagen || p.imagen_url || null,
      imagen_portada_ia: p.imagen_portada_ia || null
    }));
  }
  console.log(`[LOTE IA v2] Publicaciones activas encontradas: ${pubs.length} (force=${FORCE_REGEN}, pg=${pgDisponible})`);

  // 1. Preparar imágenes de entrada normalizadas en PNG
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

    if (!pub.imagen) continue;

    try {
      const buf = await cargarBufferImagenReal(pub.imagen);
      const inputPath = path.join(TMP_IN_DIR, `pub-${id}.png`);
      const cutoutPath = path.join(TMP_CUT_DIR, `pub-${id}.png`);

      if (!fs.existsSync(inputPath)) {
        await sharp(buf)
          .rotate()
          .resize(900, 900, { fit: 'inside', withoutEnlargement: true })
          .png()
          .toFile(inputPath);
      }

      if (FORCE_REGEN || !fs.existsSync(cutoutPath) || fs.statSync(cutoutPath).size <= 1500) {
        tareasPendientes.push({ id_publicacion: id, inputPath, cutoutPath });
      }
    } catch (err) {
      console.warn(`[LOTE IA v2] Omitida preparación pub #${id}: ${err.message}`);
    }
  }

  console.log(`[LOTE IA v2] Pendientes de segmentación neuronal (modelo medium): ${tareasPendientes.length}`);

  // 2. Ejecutar 2 workers neuronales en paralelo con modelo 'medium'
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

  // 3. Refinar máscaras, auditar calidad visual y componer las 154 portadas 1200x900
  const mapaPortadas = new Map();
  const sqlLines = [
    '-- =============================================================================',
    '-- PROYECTO: Creaciones Yuli — Portadas Estudio IA v2 (modelo medium + auditoría QA)',
    '-- Generado automáticamente sobre las fotografías reales del taller.',
    '-- =============================================================================',
    ''
  ];

  let countRecorteAprobado = 0;
  let countEncuadrePremium = 0;
  let sumaPuntajes = 0;
  const rescatadas = [];

  for (const pub of pubs) {
    const id = Number(pub.id_publicacion);
    const info = metaPorId.get(id);
    if (!info || !pub.imagen) continue;

    try {
      const analisis = await analizarImagenReal(pub.imagen);
      const paletaCfg = PALETAS_MARCA[analisis.paleta_recomendada] || PALETAS_MARCA.crema_dorado;
      const inputBuffer = await cargarBufferImagenReal(pub.imagen);
      const cutoutPath = path.join(TMP_CUT_DIR, `pub-${id}.png`);
      const cutoutBuffer =
        fs.existsSync(cutoutPath) && fs.statSync(cutoutPath).size > 1500
          ? fs.readFileSync(cutoutPath)
          : null;

      const composicion = await componerPortadaEstudioDesdeBuffers({
        inputBuffer,
        cutoutBuffer,
        paletaCfg
      });

      fs.writeFileSync(info.rutaSalida, composicion.jpegBuffer);

      const puntaje = composicion.auditoria?.puntaje_calidad ?? 0;
      sumaPuntajes += puntaje;

      if (composicion.metodo === 'segmentacion_neuronal_auditada') {
        countRecorteAprobado++;
      } else {
        countEncuadrePremium++;
        rescatadas.push({
          id,
          titulo: pub.titulo,
          puntaje,
          motivos: composicion.auditoria?.motivos_rechazo || []
        });
      }

      mapaPortadas.set(id, info.urlPublica);
      sqlLines.push(
        `UPDATE publicaciones SET imagen_portada_ia = '${info.urlPublica}' WHERE id_publicacion = ${id};`
      );
    } catch (err) {
      console.warn(`[LOTE IA v2] Error componiendo pub #${id}: ${err.message}`);
    }
  }

  // 4. Actualizar PostgreSQL si está disponible
  if (pgDisponible) {
    try {
      const pgUpd = new pg.Client({
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '1234',
        database: process.env.DB_NAME || 'creaciones_yuli',
        connectionTimeoutMillis: 3000
      });
      await pgUpd.connect();
      for (const [id, url] of mapaPortadas.entries()) {
        await pgUpd.query('UPDATE publicaciones SET imagen_portada_ia = $1 WHERE id_publicacion = $2;', [
          url,
          id
        ]);
      }
      await pgUpd.end();
    } catch (err) {
      console.warn(`[LOTE IA v2] Aviso al sincronizar PostgreSQL: ${err.message}`);
    }
  }

  // 5. Sincronizar catalogo-creaciones.json y archivo SQL de seed
  if (fs.existsSync(CATALOGO_JSON_PATH)) {
    const rawJson = JSON.parse(fs.readFileSync(CATALOGO_JSON_PATH, 'utf8'));
    if (Array.isArray(rawJson.publicaciones)) {
      rawJson.publicaciones = rawJson.publicaciones.map((item) => {
        const idNum = Number(item.id_publicacion || item.id);
        return {
          ...item,
          imagen_portada_ia: mapaPortadas.get(idNum) || item.imagen_portada_ia || null
        };
      });
    }
    if (Array.isArray(rawJson.productos)) {
      rawJson.productos = rawJson.productos.map((prod) => {
        const idNum = Number(prod.id_publicacion || String(prod.id_producto || '').replace(/^pub-/, ''));
        return {
          ...prod,
          imagen_portada_ia: mapaPortadas.get(idNum) || prod.imagen_portada_ia || null
        };
      });
    }
    fs.writeFileSync(CATALOGO_JSON_PATH, JSON.stringify(rawJson, null, 2), 'utf8');
  }

  fs.writeFileSync(SEED_SQL_OUT_PATH, `${sqlLines.join('\n')}\n`, 'utf8');

  const totalProcesadas = countRecorteAprobado + countEncuadrePremium;
  console.log(`\n[LOTE IA v2] RESUMEN FINAL DE CALIDAD:`);
  console.log(`  - Total portadas regeneradas (1200x900 4:3): ${totalProcesadas}/${pubs.length}`);
  console.log(`  - Segmentación neuronal limpia aprobada (modelo medium): ${countRecorteAprobado}`);
  console.log(`  - Rescatadas con Encuadre de Estudio Premium (sin recortes rotos): ${countEncuadrePremium}`);
  console.log(
    `  - Puntaje promedio de segmentación: ${totalProcesadas > 0 ? Math.round(sumaPuntajes / totalProcesadas) : 0}/100`
  );
  if (rescatadas.length > 0) {
    console.log(`  - Muestra de piezas protegidas automáticamente contra recorte defectuoso:`);
    for (const r of rescatadas.slice(0, 12)) {
      console.log(`      • Pub #${r.id} (${r.titulo}) [score=${r.puntaje}]: ${r.motivos.join('; ')}`);
    }
  }
};

main().catch((err) => {
  console.error('[LOTE IA v2] Error fatal:', err);
  process.exit(1);
});
