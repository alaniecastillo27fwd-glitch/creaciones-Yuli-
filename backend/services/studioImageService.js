import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BG_WORKER_PATH = path.join(__dirname, 'bgRemoveWorker.mjs');

const FRONTEND_PUBLIC_DIR = path.resolve(__dirname, '../../frontend/public');
const PORTADAS_OUT_DIR = path.join(FRONTEND_PUBLIC_DIR, 'assets', 'creaciones', 'portadas-ia');

/**
 * Paletas oficiales de Creaciones Yuli para los fondos de estudio generados:
 * Turquesa (#00778B), Fucsia Fiesta (#D11D78), Crema Cálido (#FFF8F3) y Dorado Festivo (#F4B400).
 */
export const PALETAS_MARCA = {
  crema_dorado: {
    id: 'crema_dorado',
    nombre: 'Crema Artesanal y Dorado Creaciones Yuli',
    bgTop: '#FFF8F3',
    bgMid: '#FBECE2',
    bgBottom: '#F5DFD2',
    glowCenter: '#FFFFFF',
    accent1: '#00778B',
    accent2: '#D11D78',
    accent3: '#F4B400',
    pedestal: '#EED0BE'
  },
  turquesa_marca: {
    id: 'turquesa_marca',
    nombre: 'Turquesa Oficial Creaciones Yuli',
    bgTop: '#006A7C',
    bgMid: '#008EA4',
    bgBottom: '#DDF4F7',
    glowCenter: '#F0FBFC',
    accent1: '#D11D78',
    accent2: '#F4B400',
    accent3: '#FFFFFF',
    pedestal: '#AEE1EA'
  },
  fucsia_fiesta: {
    id: 'fucsia_fiesta',
    nombre: 'Fucsia Fiesta Creaciones Yuli',
    bgTop: '#B51565',
    bgMid: '#E3398E',
    bgBottom: '#FCE7F2',
    glowCenter: '#FFF4FA',
    accent1: '#00778B',
    accent2: '#F4B400',
    accent3: '#FFFFFF',
    pedestal: '#F4B9D8'
  },
  atelier_combinado: {
    id: 'atelier_combinado',
    nombre: 'Estudio Combinado (Turquesa, Crema y Fucsia)',
    bgTop: '#00778B',
    bgMid: '#FFF8F3',
    bgBottom: '#F9D6E8',
    glowCenter: '#FFFFFF',
    accent1: '#D11D78',
    accent2: '#00778B',
    accent3: '#F4B400',
    pedestal: '#F0BFD8'
  }
};

const rgbToHex = (r, g, b) =>
  `#${[r, g, b]
    .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;

/**
 * Resuelve la imagen real de una publicación a un Buffer listo para procesar con sharp.
 */
export const cargarBufferImagenReal = async (imagenFuente) => {
  const src = String(imagenFuente || '').trim();
  if (!src) {
    throw new Error('La publicación no tiene una imagen original registrada.');
  }

  if (src.startsWith('data:image/')) {
    const idx = src.indexOf(',');
    if (idx === -1) throw new Error('Formato de imagen base64 inválido.');
    return Buffer.from(src.slice(idx + 1), 'base64');
  }

  if (src.startsWith('/')) {
    const rel = src.replace(/^\/+/, '');
    const fullPath = path.resolve(FRONTEND_PUBLIC_DIR, rel);
    if (!fullPath.startsWith(FRONTEND_PUBLIC_DIR) || !fs.existsSync(fullPath)) {
      throw new Error(`No se encontró la fotografía original en el proyecto (${src}).`);
    }
    return fs.readFileSync(fullPath);
  }

  if (/^https?:\/\//i.test(src)) {
    const resp = await fetch(src);
    if (!resp.ok) throw new Error(`No se pudo descargar la imagen original (${resp.status}).`);
    return Buffer.from(await resp.arrayBuffer());
  }

  throw new Error('Origen de imagen no soportado.');
};

/**
 * Analiza los colores reales del objeto central y del fondo original
 * y recomienda la paleta de Creaciones Yuli que mejor resalta la pieza artesanal.
 */
export const analizarImagenReal = async (imagenFuente) => {
  const inputBuffer = await cargarBufferImagenReal(imagenFuente);
  const meta = await sharp(inputBuffer).metadata();

  const size = 120;
  const { data } = await sharp(inputBuffer)
    .rotate()
    .resize(size, size, { fit: 'cover' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let cR = 0, cG = 0, cB = 0, cCount = 0;
  let bR = 0, bG = 0, bB = 0, bCount = 0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 3;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const esCentro = x >= 30 && x <= 90 && y >= 30 && y <= 90;
      const esBorde = x < 12 || x >= size - 12 || y < 12 || y >= size - 12;
      if (esCentro) {
        cR += r; cG += g; cB += b; cCount++;
      }
      if (esBorde) {
        bR += r; bG += g; bB += b; bCount++;
      }
    }
  }

  const objR = cR / Math.max(1, cCount);
  const objG = cG / Math.max(1, cCount);
  const objB = cB / Math.max(1, cCount);
  const bgR = bR / Math.max(1, bCount);
  const bgG = bG / Math.max(1, bCount);
  const bgB = bB / Math.max(1, bCount);

  const brilloObjeto = Math.round(0.299 * objR + 0.587 * objG + 0.114 * objB);
  const esObjetoCalidoRosa = objR > objB + 22 && objR > 130;
  const esObjetoAzulVerde = objB > objR + 18 || objG > objR + 18;

  let paletaRecomendada = 'crema_dorado';
  let motivoPaleta =
    'El fondo crema cálido con acentos turquesa, fucsia y dorado crea máximo contraste con el colorido del objeto.';

  if (brilloObjeto > 185) {
    paletaRecomendada = esObjetoAzulVerde ? 'fucsia_fiesta' : 'turquesa_marca';
    motivoPaleta =
      'El objeto tiene tonos claros/pastel; un fondo de marca vibrante en turquesa o fucsia hace resaltar cada detalle artesanal.';
  } else if (esObjetoCalidoRosa) {
    paletaRecomendada = 'turquesa_marca';
    motivoPaleta =
      'Predominan tonos rosados/rojos/cálidos en el objeto; el fondo Turquesa Creaciones Yuli aporta contraste complementario ideal.';
  } else if (esObjetoAzulVerde) {
    paletaRecomendada = 'atelier_combinado';
    motivoPaleta =
      'Predominan tonos azules/verdes en la pieza; el fondo combinado Crema + Fucsia + Turquesa de la página realza sus contornos.';
  }

  return {
    ancho: meta.width || 0,
    alto: meta.height || 0,
    formato: meta.format || 'jpeg',
    color_dominante_objeto: rgbToHex(objR, objG, objB),
    color_dominante_fondo_original: rgbToHex(bgR, bgG, bgB),
    brillo_objeto: brilloObjeto,
    paleta_recomendada: paletaRecomendada,
    motivo_paleta: motivoPaleta
  };
};

/**
 * Extrae el objeto o decoración real de la fotografía mediante segmentación neuronal
 * (@imgly/background-removal-node), eliminando cortinas, mesas y fondos originales
 * mientras mantiene intacta la pieza artesanal real.
 */
const extraerObjetoRealConIA = async (inputBuffer) => {
  const prePng = await sharp(inputBuffer)
    .rotate()
    .resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();

  const tmpTag = `cy_studio_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const tmpIn = path.join(os.tmpdir(), `${tmpTag}_in.png`);
  const tmpOut = path.join(os.tmpdir(), `${tmpTag}_out.png`);

  try {
    fs.writeFileSync(tmpIn, prePng);
    await execFileAsync(process.execPath, [BG_WORKER_PATH, tmpIn, tmpOut], {
      cwd: path.resolve(__dirname, '..'),
      timeout: 90000,
      windowsHide: true
    });
    const cutoutBuffer = fs.readFileSync(tmpOut);

    // Recortar bordes transparentes vacíos para centrar exactamente el objeto real en el estudio
    const recortado = await sharp(cutoutBuffer)
      .trim({ threshold: 10 })
      .resize(840, 840, { fit: 'inside', withoutEnlargement: false })
      .modulate({ brightness: 1.03, saturation: 1.08 })
      .sharpen({ sigma: 0.7 })
      .png()
      .toBuffer({ resolveWithObject: true });

    return {
      buffer: recortado.data,
      width: recortado.info.width,
      height: recortado.info.height,
      metodo: 'segmentacion_neuronal_ia'
    };
  } catch (err) {
    console.warn('[Estudio IA] Respaldo editorial limpio:', err.message);
    const base = await sharp(prePng)
      .resize(820, 820, { fit: 'inside', withoutEnlargement: false })
      .modulate({ brightness: 1.03, saturation: 1.08 })
      .sharpen({ sigma: 0.7 })
      .png()
      .toBuffer({ resolveWithObject: true });

    const w = base.info.width;
    const h = base.info.height;
    const maskSvg = Buffer.from(
      `<svg width="${w}" height="${h}"><rect x="0" y="0" width="${w}" height="${h}" rx="42" ry="42" fill="#fff"/></svg>`
    );

    const rounded = await sharp(base.data)
      .composite([{ input: maskSvg, blend: 'dest-in' }])
      .png()
      .toBuffer({ resolveWithObject: true });

    return {
      buffer: rounded.data,
      width: rounded.info.width,
      height: rounded.info.height,
      metodo: 'encuadre_editorial_marca'
    };
  } finally {
    try { fs.unlinkSync(tmpIn); } catch {}
    try { fs.unlinkSync(tmpOut); } catch {}
  }
};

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

      <!-- Destellos decorativos suaves con la paleta oficial de Creaciones Yuli -->
      <circle cx="150" cy="145" r="210" fill="${p.accent1}" opacity="0.16" />
      <circle cx="945" cy="175" r="230" fill="${p.accent2}" opacity="0.15" />
      <circle cx="885" cy="910" r="210" fill="${p.accent3}" opacity="0.18" />
      <circle cx="170" cy="890" r="180" fill="${p.accent1}" opacity="0.14" />

      <!-- Arco suave de estudio fotográfico -->
      <path d="M 110 1080 L 110 470 A 430 430 0 0 1 970 470 L 970 1080 Z"
            fill="${p.glowCenter}" opacity="0.24" />

      <!-- Luz radial central -->
      <rect width="${width}" height="${height}" fill="url(#spotLight)" />

      <!-- Base de estudio -->
      <ellipse cx="540" cy="940" rx="430" ry="96" fill="url(#floorGlow)" />

      <!-- Acentos minimalistas de marca en esquinas -->
      <circle cx="96" cy="96" r="18" fill="${p.accent1}" opacity="0.32" />
      <circle cx="136" cy="78" r="11" fill="${p.accent2}" opacity="0.36" />
      <circle cx="972" cy="96" r="15" fill="${p.accent3}" opacity="0.40" />
    </svg>
  `);
};

/**
 * Genera una portada de estudio real basada en la fotografía original de la publicación:
 * conserva el objeto/decoración real idéntico al original, elimina el fondo original con IA neuronal,
 * mejora iluminación y lo compone sobre un fondo con los colores oficiales de Creaciones Yuli.
 */
export const generarPortadaEstudioMarca = async ({
  idPublicacion,
  imagenOriginal,
  paletaSolicitada = 'auto'
}) => {
  const analisis = await analizarImagenReal(imagenOriginal);
  const paletaKey =
    paletaSolicitada && paletaSolicitada !== 'auto' && PALETAS_MARCA[paletaSolicitada]
      ? paletaSolicitada
      : analisis.paleta_recomendada;
  const paletaCfg = PALETAS_MARCA[paletaKey] || PALETAS_MARCA.crema_dorado;

  const inputBuffer = await cargarBufferImagenReal(imagenOriginal);
  const objetoAislado = await extraerObjetoRealConIA(inputBuffer);

  const finalObjW = objetoAislado.width;
  const finalObjH = objetoAislado.height;

  const sombraSvg = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <radialGradient id="objShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#1A2B32" stop-opacity="0.28" />
          <stop offset="65%" stop-color="#1A2B32" stop-opacity="0.10" />
          <stop offset="100%" stop-color="#1A2B32" stop-opacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="540" cy="${Math.min(990, Math.round(540 + finalObjH * 0.45))}"
               rx="${Math.round(finalObjW * 0.40)}"
               ry="${Math.max(28, Math.round(finalObjH * 0.075))}"
               fill="url(#objShadow)" />
    </svg>
  `);

  const fondoSvg = construirFondoEstudioSVG(paletaCfg, 1080, 1080);

  if (!fs.existsSync(PORTADAS_OUT_DIR)) {
    fs.mkdirSync(PORTADAS_OUT_DIR, { recursive: true });
  }

  const fileName = `portada-pub-${Number(idPublicacion) || 'custom'}-${Date.now()}.jpg`;
  const outputPath = path.join(PORTADAS_OUT_DIR, fileName);
  const publicUrl = `/assets/creaciones/portadas-ia/${fileName}`;

  const leftPos = Math.round((1080 - finalObjW) / 2);
  const topPos = Math.round((1040 - finalObjH) / 2);

  await sharp(fondoSvg)
    .composite([
      { input: sombraSvg, left: 0, top: 0 },
      { input: objetoAislado.buffer, left: leftPos, top: topPos }
    ])
    .jpeg({ quality: 92, mozjpeg: true })
    .toFile(outputPath);

  return {
    imagen_portada_ia: publicUrl,
    archivo_generado: fileName,
    metodo_segmentacion: objetoAislado.metodo,
    paleta_aplicada: {
      id: paletaCfg.id,
      nombre: paletaCfg.nombre,
      colores: [paletaCfg.bgTop, paletaCfg.accent1, paletaCfg.accent2, paletaCfg.accent3]
    },
    analisis_visual: analisis
  };
};
