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

export const STUDIO_WIDTH = 1200;
export const STUDIO_HEIGHT = 900;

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
 * Analiza los colores reales, contraste objeto/fondo y luminosidad de la fotografía original
 * para seleccionar la paleta oficial de Creaciones Yuli que mejor resalta la pieza artesanal.
 */
export const analizarImagenReal = async (imagenFuente) => {
  const inputBuffer = await cargarBufferImagenReal(imagenFuente);
  const meta = await sharp(inputBuffer).metadata();

  const size = 128;
  const { data } = await sharp(inputBuffer)
    .rotate()
    .resize(size, size, { fit: 'cover' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let cR = 0, cG = 0, cB = 0, cCount = 0;
  let bR = 0, bG = 0, bB = 0, bCount = 0;
  let satSum = 0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 3;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const esCentro = x >= 28 && x <= 100 && y >= 28 && y <= 100;
      const esBorde = x < 12 || x >= size - 12 || y < 12 || y >= size - 12;
      if (esCentro) {
        cR += r; cG += g; cB += b; cCount++;
        const mx = Math.max(r, g, b);
        const mn = Math.min(r, g, b);
        satSum += mx > 0 ? (mx - mn) / mx : 0;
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
  const saturacionMedia = Number((satSum / Math.max(1, cCount)).toFixed(2));
  const distanciaFondo = Math.round(
    Math.hypot(objR - bgR, objG - bgG, objB - bgB)
  );
  const esObjetoCalidoRosa = objR > objB + 20 && objR > 125;
  const esObjetoAzulVerde = objB > objR + 18 || objG > objR + 18;

  let paletaRecomendada = 'crema_dorado';
  let motivoPaleta =
    'El fondo crema cálido con acentos turquesa, fucsia y dorado crea máximo contraste con el colorido del objeto.';

  if (brilloObjeto > 180 || (brilloObjeto > 160 && saturacionMedia < 0.22)) {
    paletaRecomendada = esObjetoAzulVerde ? 'fucsia_fiesta' : 'turquesa_marca';
    motivoPaleta =
      'El objeto tiene tonos claros o pastel; un fondo de marca vibrante en turquesa o fucsia hace resaltar cada detalle artesanal.';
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
    saturacion_media: saturacionMedia,
    contraste_objeto_fondo: distanciaFondo,
    paleta_recomendada: paletaRecomendada,
    motivo_paleta: motivoPaleta
  };
};

/**
 * Refina la máscara alfa generada por la IA neuronal y ejecuta una auditoría estricta
 * de calidad visual (integridad central, niebla semitransparente, fragmentación y solidez)
 * para garantizar que ninguna pieza salga cortada, borrosa ni parcialmente borrada.
 */
export const refinarYAuditarRecorteIA = async (cutoutBuffer, originalBuffer = null) => {
  const { data: rgba, info } = await sharp(cutoutBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const width = info.width;
  const height = info.height;
  const totalPixels = width * height;

  // Si tenemos la imagen original, alineamos sus píxeles RGB para recuperar zonas sólidas sin halos
  let origRgb = null;
  if (originalBuffer) {
    try {
      const aligned = await sharp(originalBuffer)
        .rotate()
        .resize(width, height, { fit: 'fill' })
        .removeAlpha()
        .raw()
        .toBuffer();
      if (aligned.length === totalPixels * 3) {
        origRgb = aligned;
      }
    } catch {
      origRgb = null;
    }
  }

  // 1. Medir calidad cruda de la segmentación neuronal (antes de endurecer alfa)
  let rawForeground = 0;
  let rawFog = 0;
  let rawSolid = 0;
  let centerTotal = 0;
  let centerSolid = 0;
  let centerUncertain = 0;

  const cx0 = Math.floor(width * 0.26);
  const cx1 = Math.ceil(width * 0.74);
  const cy0 = Math.floor(height * 0.26);
  const cy1 = Math.ceil(height * 0.74);

  const binMask = new Uint8Array(totalPixels);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const a = rgba[idx * 4 + 3];
      const inCenter = x >= cx0 && x < cx1 && y >= cy0 && y < cy1;

      if (inCenter) centerTotal++;
      if (a > 24) {
        rawForeground++;
        if (a >= 195) {
          rawSolid++;
          if (inCenter) centerSolid++;
        } else if (a >= 35) {
          rawFog++;
          if (inCenter) centerUncertain++;
        }
      }

      if (a >= 130) {
        binMask[idx] = 1;
      }
    }
  }

  const ratioNiebla = rawForeground > 0 ? rawFog / rawForeground : 1;
  const integridadCentro = centerTotal > 0 ? centerSolid / centerTotal : 0;
  const nieblaCentro = centerTotal > 0 ? centerUncertain / centerTotal : 0;

  // 2. Análisis de componentes conectados sobre la máscara binaria (eliminar motas sueltas + medir fragmentación)
  const labels = new Int32Array(totalPixels);
  const compSizes = [0]; // 1-indexed
  let currentLabel = 0;
  const queue = new Int32Array(totalPixels);

  for (let i = 0; i < totalPixels; i++) {
    if (binMask[i] !== 1 || labels[i] !== 0) continue;
    currentLabel++;
    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    labels[i] = currentLabel;
    let count = 0;

    while (head < tail) {
      const curr = queue[head++];
      count++;
      const cx = curr % width;
      const cy = (curr - cx) / width;

      if (cx > 0) {
        const n = curr - 1;
        if (binMask[n] === 1 && labels[n] === 0) {
          labels[n] = currentLabel;
          queue[tail++] = n;
        }
      }
      if (cx + 1 < width) {
        const n = curr + 1;
        if (binMask[n] === 1 && labels[n] === 0) {
          labels[n] = currentLabel;
          queue[tail++] = n;
        }
      }
      if (cy > 0) {
        const n = curr - width;
        if (binMask[n] === 1 && labels[n] === 0) {
          labels[n] = currentLabel;
          queue[tail++] = n;
        }
      }
      if (cy + 1 < height) {
        const n = curr + width;
        if (binMask[n] === 1 && labels[n] === 0) {
          labels[n] = currentLabel;
          queue[tail++] = n;
        }
      }
    }
    compSizes.push(count);
  }

  let maxCompSize = 0;
  let maxCompLabel = 0;
  for (let lbl = 1; lbl <= currentLabel; lbl++) {
    if (compSizes[lbl] > maxCompSize) {
      maxCompSize = compSizes[lbl];
      maxCompLabel = lbl;
    }
  }

  // Conservar el objeto principal y piezas secundarias significativas (>= 6% del principal); eliminar polvo suelto
  const keepLabel = new Uint8Array(currentLabel + 1);
  let componentesGrandes = 0;
  let keptPixels = 0;
  for (let lbl = 1; lbl <= currentLabel; lbl++) {
    const sz = compSizes[lbl];
    if (sz >= totalPixels * 0.018) componentesGrandes++;
    if (lbl === maxCompLabel || (maxCompSize > 0 && sz >= Math.max(totalPixels * 0.008, maxCompSize * 0.06))) {
      keepLabel[lbl] = 1;
      keptPixels += sz;
    }
  }

  // 3. Relleno inteligente de huecos pequeños/medianos encerrados dentro de la pieza (BFS desde los bordes)
  const outerBg = new Uint8Array(totalPixels);
  let bHead = 0;
  let bTail = 0;
  const tryPushBg = (idx) => {
    if (outerBg[idx] === 0 && (binMask[idx] === 0 || keepLabel[labels[idx]] === 0)) {
      outerBg[idx] = 1;
      queue[bTail++] = idx;
    }
  };
  for (let x = 0; x < width; x++) {
    tryPushBg(x);
    tryPushBg((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    tryPushBg(y * width);
    tryPushBg(y * width + (width - 1));
  }
  while (bHead < bTail) {
    const curr = queue[bHead++];
    const cx = curr % width;
    const cy = (curr - cx) / width;
    if (cx > 0) tryPushBg(curr - 1);
    if (cx + 1 < width) tryPushBg(curr + 1);
    if (cy > 0) tryPushBg(curr - width);
    if (cy + 1 < height) tryPushBg(curr + width);
  }

  // Etiquetar huecos internos y rellenar SOLO los menores al 6% del objeto (preserva huecos intencionales grandes como marcos selfie)
  const holeLabels = new Int32Array(totalPixels);
  const holeSizes = [0];
  let holeCount = 0;
  for (let i = 0; i < totalPixels; i++) {
    if (outerBg[i] === 1 || (binMask[i] === 1 && keepLabel[labels[i]] === 1) || holeLabels[i] !== 0) {
      continue;
    }
    holeCount++;
    let hHead = 0;
    let hTail = 0;
    queue[hTail++] = i;
    holeLabels[i] = holeCount;
    let sz = 0;
    while (hHead < hTail) {
      const curr = queue[hHead++];
      sz++;
      const cx = curr % width;
      const cy = (curr - cx) / width;
      const checkHole = (n) => {
        if (outerBg[n] === 0 && !(binMask[n] === 1 && keepLabel[labels[n]] === 1) && holeLabels[n] === 0) {
          holeLabels[n] = holeCount;
          queue[hTail++] = n;
        }
      };
      if (cx > 0) checkHole(curr - 1);
      if (cx + 1 < width) checkHole(curr + 1);
      if (cy > 0) checkHole(curr - width);
      if (cy + 1 < height) checkHole(curr + width);
    }
    holeSizes.push(sz);
  }

  const maxFillHole = Math.max(400, Math.floor(keptPixels * 0.06));
  const fillHole = new Uint8Array(holeCount + 1);
  for (let h = 1; h <= holeCount; h++) {
    if (holeSizes[h] <= maxFillHole) fillHole[h] = 1;
  }

  // 4. Construir RGBA refinado (bordes limpios, cero halos fantasma, interiores 100% opacos) + medir bounding box
  const cleaned = Buffer.alloc(totalPixels * 4);
  let minX = width, minY = height, maxX = -1, maxY = -1;
  let finalOpaque = 0;
  let borderTouches = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const p4 = idx * 4;
      const p3 = idx * 3;
      const origA = rgba[p4 + 3];

      const isKeptSolid = binMask[idx] === 1 && keepLabel[labels[idx]] === 1;
      const isFilledHole = holeLabels[idx] > 0 && fillHole[holeLabels[idx]] === 1;

      let newA = 0;
      if (isFilledHole) {
        newA = 255;
      } else if (isKeptSolid) {
        // Sólido real: endurecer rápidamente a 255 para evitar transparencias lavadas
        newA = origA >= 175 ? 255 : Math.min(255, Math.round(((origA - 110) / 65) * 255));
      } else if (origA > 48 && origA < 130) {
        // Solo conservar suavizado fino si está pegado a un píxel sólido (anti-aliasing de contorno)
        const hasKeptNeighbor =
          (x > 0 && keepLabel[labels[idx - 1]] === 1) ||
          (x + 1 < width && keepLabel[labels[idx + 1]] === 1) ||
          (y > 0 && keepLabel[labels[idx - width]] === 1) ||
          (y + 1 < height && keepLabel[labels[idx + width]] === 1);
        newA = hasKeptNeighbor ? Math.round(((origA - 48) / 82) * 190) : 0;
      }

      if (newA >= 180) {
        finalOpaque++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (x === 0 || x === width - 1 || y === 0 || y === height - 1) borderTouches++;
      }

      if (newA > 0) {
        if (origRgb) {
          cleaned[p4] = origRgb[p3];
          cleaned[p4 + 1] = origRgb[p3 + 1];
          cleaned[p4 + 2] = origRgb[p3 + 2];
        } else {
          cleaned[p4] = rgba[p4];
          cleaned[p4 + 1] = rgba[p4 + 1];
          cleaned[p4 + 2] = rgba[p4 + 2];
        }
        cleaned[p4 + 3] = newA;
      }
    }
  }

  const bboxW = maxX >= minX ? maxX - minX + 1 : 0;
  const bboxH = maxY >= minY ? maxY - minY + 1 : 0;
  const bboxArea = Math.max(1, bboxW * bboxH);
  const cobertura = finalOpaque / totalPixels;
  const solidez = finalOpaque / bboxArea;
  const ratioPerimetroBorde = borderTouches / Math.max(1, 2 * (width + height));

  // Detectar mordeduras cóncavas o borrado parcial en la franja superior/central
  // (ej. cielos claros o rótulos blancos en maquetas que la IA recorta de más entre bordes laterales sólidos)
  let filasMordidas = 0;
  const topBandEnd = Math.min(maxY, minY + Math.floor(bboxH * 0.35));
  const topBandRows = Math.max(1, topBandEnd - minY + 1);
  if (bboxW > 20 && bboxH > 20) {
    for (let y = minY; y <= topBandEnd; y++) {
      let rowLeft = -1;
      let rowRight = -1;
      let rowOpaque = 0;
      for (let x = minX; x <= maxX; x++) {
        if (cleaned[(y * width + x) * 4 + 3] >= 180) {
          if (rowLeft === -1) rowLeft = x;
          rowRight = x;
          rowOpaque++;
        }
      }
      if (rowLeft !== -1 && rowRight - rowLeft > bboxW * 0.52) {
        const span = rowRight - rowLeft + 1;
        const gapRatio = 1 - rowOpaque / span;
        if (gapRatio > 0.22) filasMordidas++;
      }
    }
  }
  const ratioMordeduraSuperior = filasMordidas / topBandRows;

  // 5. Puntaje objetivo de calidad de recorte (0 - 100) y motivos de rechazo automático
  let puntaje = 100;
  const motivosRechazo = [];

  if (cobertura < 0.14) {
    puntaje -= 55;
    motivosRechazo.push('El objeto recortado es demasiado pequeño (posible borrado excesivo)');
  } else if (cobertura > 0.91) {
    puntaje -= 35;
    motivosRechazo.push('La foto ocupa casi todo el encuadre sin fondo separable');
  }

  if (integridadCentro < 0.38) {
    puntaje -= 45;
    motivosRechazo.push('Se detectó pérdida de material en el centro de la artesanía');
  } else if (integridadCentro < 0.52) {
    puntaje -= 18;
  }

  if (ratioNiebla > 0.24 || nieblaCentro > 0.20) {
    puntaje -= 38;
    motivosRechazo.push('Baja confianza neuronal (zonas semitransparentes/fantasma detectadas)');
  } else if (ratioNiebla > 0.18) {
    puntaje -= 14;
  }

  if (solidez < 0.42) {
    puntaje -= 36;
    motivosRechazo.push('Objeto muy hueco o fragmentado al separar del fondo');
  } else if (solidez < 0.50 && componentesGrandes >= 3) {
    puntaje -= 28;
    motivosRechazo.push('Pieza dividida en múltiples fragmentos desconectados');
  }

  if (ratioMordeduraSuperior > 0.32 && solidez < 0.78) {
    puntaje -= 34;
    motivosRechazo.push('Se detectó recorte mordido o faltante en la parte superior de la pieza');
  }

  if (componentesGrandes >= 4) {
    puntaje -= 32;
    motivosRechazo.push('Demasiadas islas desconectadas tras la segmentación');
  }

  if (ratioPerimetroBorde > 0.42 && cobertura > 0.72) {
    puntaje -= 25;
    motivosRechazo.push('La escena toca extensamente los bordes de la fotografía original');
  }

  puntaje = Math.max(0, Math.min(100, Math.round(puntaje)));
  const recorteAprobado = puntaje >= 68 && motivosRechazo.length === 0;

  const refinedBuffer = await sharp(cleaned, {
    raw: { width, height, channels: 4 }
  })
    .png()
    .toBuffer();

  return {
    buffer: refinedBuffer,
    width,
    height,
    auditoria: {
      puntaje_calidad: puntaje,
      recorte_aprobado: recorteAprobado,
      cobertura: Number(cobertura.toFixed(3)),
      integridad_centro: Number(integridadCentro.toFixed(3)),
      ratio_niebla: Number(ratioNiebla.toFixed(3)),
      solidez: Number(solidez.toFixed(3)),
      componentes_grandes: componentesGrandes,
      motivos_rechazo: motivosRechazo
    }
  };
};

/**
 * Construye el fondo oficial de estudio Creaciones Yuli en relación 4:3 (1200x900)
 * para encajar perfectamente en las tarjetas del catálogo y del muro sin recortar la pieza.
 */
export const construirFondoEstudioSVG = (
  paletaCfg,
  width = STUDIO_WIDTH,
  height = STUDIO_HEIGHT
) => {
  const p = paletaCfg || PALETAS_MARCA.crema_dorado;
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="studioBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${p.bgTop}" />
          <stop offset="52%" stop-color="${p.bgMid}" />
          <stop offset="100%" stop-color="${p.bgBottom}" />
        </linearGradient>
        <radialGradient id="spotLight" cx="50%" cy="48%" r="54%">
          <stop offset="0%" stop-color="${p.glowCenter}" stop-opacity="0.92" />
          <stop offset="58%" stop-color="${p.glowCenter}" stop-opacity="0.32" />
          <stop offset="100%" stop-color="${p.glowCenter}" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="floorGlow" cx="50%" cy="88%" r="48%">
          <stop offset="0%" stop-color="${p.pedestal}" stop-opacity="0.82" />
          <stop offset="100%" stop-color="${p.pedestal}" stop-opacity="0" />
        </radialGradient>
      </defs>

      <rect width="${width}" height="${height}" fill="url(#studioBg)" />

      <!-- Destellos decorativos suaves con la paleta oficial de Creaciones Yuli -->
      <circle cx="150" cy="125" r="190" fill="${p.accent1}" opacity="0.16" />
      <circle cx="${width - 135}" cy="150" r="210" fill="${p.accent2}" opacity="0.15" />
      <circle cx="${width - 175}" cy="${height - 130}" r="190" fill="${p.accent3}" opacity="0.18" />
      <circle cx="165" cy="${height - 140}" r="170" fill="${p.accent1}" opacity="0.14" />

      <!-- Arco suave de estudio fotográfico -->
      <path d="M 150 ${height} L 150 420 A 450 400 0 0 1 ${width - 150} 420 L ${width - 150} ${height} Z"
            fill="${p.glowCenter}" opacity="0.22" />

      <!-- Luz radial central -->
      <rect width="${width}" height="${height}" fill="url(#spotLight)" />

      <!-- Base suave de estudio -->
      <ellipse cx="${Math.round(width / 2)}" cy="${height - 100}" rx="440" ry="76" fill="url(#floorGlow)" />

      <!-- Acentos minimalistas de marca -->
      <circle cx="88" cy="84" r="16" fill="${p.accent1}" opacity="0.30" />
      <circle cx="124" cy="68" r="10" fill="${p.accent2}" opacity="0.34" />
      <circle cx="${width - 96}" cy="86" r="14" fill="${p.accent3}" opacity="0.38" />
    </svg>
  `);
};

/**
 * Montaje de estudio premium intacto para escenas complejas o de bajo contraste
 * (maquetas blancas sobre mesa blanca, fondos cerrados, marcos pastel),
 * garantizando 100% de fidelidad al objeto real sin huecos ni zonas borradas.
 */
const crearEncuadreEstudioPremium = async (inputBuffer) => {
  const base = await sharp(inputBuffer)
    .rotate()
    .resize(800, 610, { fit: 'inside', withoutEnlargement: false })
    .modulate({ brightness: 1.03, saturation: 1.07 })
    .sharpen({ sigma: 0.75 })
    .png()
    .toBuffer({ resolveWithObject: true });

  const w = base.info.width;
  const h = base.info.height;
  const pad = 12;
  const frameW = w + pad * 2;
  const frameH = h + pad * 2;

  const innerMask = Buffer.from(
    `<svg width="${w}" height="${h}"><rect x="0" y="0" width="${w}" height="${h}" rx="24" ry="24" fill="#fff"/></svg>`
  );
  const roundedPhoto = await sharp(base.data)
    .composite([{ input: innerMask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  const frameSvg = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${frameW}" height="${frameH}" viewBox="0 0 ${frameW} ${frameH}">
      <rect x="0" y="0" width="${frameW}" height="${frameH}" rx="32" ry="32" fill="#FFFFFF" fill-opacity="0.95" />
    </svg>
  `);

  const framed = await sharp(frameSvg)
    .composite([{ input: roundedPhoto, left: pad, top: pad }])
    .png()
    .toBuffer({ resolveWithObject: true });

  return {
    buffer: framed.data,
    width: framed.info.width,
    height: framed.info.height
  };
};

/**
 * Compone la portada final de estudio (1200x900) a partir del buffer original
 * y el recorte neuronal (si existe), aplicando auditoría automática de calidad.
 */
export const componerPortadaEstudioDesdeBuffers = async ({
  inputBuffer,
  cutoutBuffer = null,
  paletaCfg = PALETAS_MARCA.crema_dorado
}) => {
  const fondoSvg = construirFondoEstudioSVG(paletaCfg, STUDIO_WIDTH, STUDIO_HEIGHT);
  let auditoria = null;
  let metodo = 'encuadre_estudio_premium';
  let capaObjeto = null;

  if (cutoutBuffer && cutoutBuffer.length > 100) {
    try {
      const refinado = await refinarYAuditarRecorteIA(cutoutBuffer, inputBuffer);
      auditoria = refinado.auditoria;

      if (auditoria.recorte_aprobado) {
        const recortado = await sharp(refinado.buffer)
          .trim({ threshold: 12 })
          .resize(860, 650, { fit: 'inside', withoutEnlargement: false })
          .modulate({ brightness: 1.03, saturation: 1.08 })
          .sharpen({ sigma: 0.75 })
          .png()
          .toBuffer({ resolveWithObject: true });

        capaObjeto = {
          buffer: recortado.data,
          width: recortado.info.width,
          height: recortado.info.height
        };
        metodo = 'segmentacion_neuronal_auditada';
      }
    } catch (err) {
      auditoria = {
        puntaje_calidad: 0,
        recorte_aprobado: false,
        motivos_rechazo: [err.message || 'Error al auditar recorte neuronal']
      };
    }
  }

  if (!capaObjeto) {
    capaObjeto = await crearEncuadreEstudioPremium(inputBuffer);
    metodo = 'encuadre_estudio_premium';
  }

  const finalObjW = capaObjeto.width;
  const finalObjH = capaObjeto.height;
  const leftPos = Math.round((STUDIO_WIDTH - finalObjW) / 2);
  const topPos = Math.round((STUDIO_HEIGHT - finalObjH) / 2) - 8;

  const sombraSvg = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${STUDIO_WIDTH}" height="${STUDIO_HEIGHT}" viewBox="0 0 ${STUDIO_WIDTH} ${STUDIO_HEIGHT}">
      <defs>
        <radialGradient id="objShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#1A2B32" stop-opacity="0.26" />
          <stop offset="65%" stop-color="#1A2B32" stop-opacity="0.09" />
          <stop offset="100%" stop-color="#1A2B32" stop-opacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="${Math.round(STUDIO_WIDTH / 2)}" cy="${Math.min(STUDIO_HEIGHT - 60, Math.round(topPos + finalObjH + 10))}"
               rx="${Math.round(finalObjW * 0.42)}"
               ry="${Math.max(24, Math.round(finalObjH * 0.065))}"
               fill="url(#objShadow)" />
    </svg>
  `);

  const jpegBuffer = await sharp(fondoSvg)
    .composite([
      { input: sombraSvg, left: 0, top: 0 },
      { input: capaObjeto.buffer, left: leftPos, top: topPos }
    ])
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer();

  return {
    jpegBuffer,
    metodo,
    auditoria,
    dimensiones: { width: STUDIO_WIDTH, height: STUDIO_HEIGHT }
  };
};

/**
 * Ejecuta la segmentación neuronal en un subproceso aislado (modelo 'medium')
 * para evitar conflictos de DLL en Windows y proteger memoria del servidor Express.
 */
const ejecutarSegmentacionNeuronalAislada = async (inputBuffer) => {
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
      timeout: 120000,
      windowsHide: true
    });
    return fs.readFileSync(tmpOut);
  } catch (err) {
    console.warn('[Estudio IA] Segmentación neuronal no disponible, aplicando encuadre premium:', err.message);
    return null;
  } finally {
    try { fs.unlinkSync(tmpIn); } catch {}
    try { fs.unlinkSync(tmpOut); } catch {}
  }
};

/**
 * Genera una portada de estudio real basada en la fotografía original de la publicación:
 * analiza colores, aplica segmentación neuronal de alta precisión (modelo medium),
 * refina bordes y audita calidad visual antes de componer sobre los colores oficiales de Creaciones Yuli.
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
  const cutoutBuffer = await ejecutarSegmentacionNeuronalAislada(inputBuffer);

  const composicion = await componerPortadaEstudioDesdeBuffers({
    inputBuffer,
    cutoutBuffer,
    paletaCfg
  });

  if (!fs.existsSync(PORTADAS_OUT_DIR)) {
    fs.mkdirSync(PORTADAS_OUT_DIR, { recursive: true });
  }

  const fileName = `portada-pub-${Number(idPublicacion) || 'custom'}-${Date.now()}.jpg`;
  const outputPath = path.join(PORTADAS_OUT_DIR, fileName);
  const publicUrl = `/assets/creaciones/portadas-ia/${fileName}`;

  fs.writeFileSync(outputPath, composicion.jpegBuffer);

  return {
    imagen_portada_ia: publicUrl,
    archivo_generado: fileName,
    metodo_segmentacion: composicion.metodo,
    auditoria_visual: composicion.auditoria,
    paleta_aplicada: {
      id: paletaCfg.id,
      nombre: paletaCfg.nombre,
      colores: [paletaCfg.bgTop, paletaCfg.accent1, paletaCfg.accent2, paletaCfg.accent3]
    },
    analisis_visual: analisis
  };
};
