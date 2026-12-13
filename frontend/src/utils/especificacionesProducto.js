/**
 * Combina las especificaciones explícitas guardadas por la Administradora
 * con valores inferidos con precisión del título, categoría y descripción
 * para las 154+ creaciones existentes del catálogo.
 */
export const resolverEspecificacionesProducto = ({
  titulo = '',
  categoria = '',
  descripcion = '',
  tiempo_elaboracion_dias = null,
  especificaciones = null
} = {}) => {
  const expl = especificaciones && typeof especificaciones === 'object' ? especificaciones : {};
  const texto = `${titulo} ${descripcion}`.toLowerCase();
  const cat = String(categoria || '').toLowerCase();

  // 1. Tamaño / medidas (prioriza lo ingresado por la admin; si no, extrae medidas del texto)
  let tamano = String(expl.tamano || '').trim();
  if (!tamano) {
    const matchMedida = `${titulo} ${descripcion}`.match(
      /(\d+(?:\s*x\s*\d+)?\s*(?:cm|cent[ií]metros|m|metros|pulgadas))/i
    );
    if (matchMedida) {
      tamano = `${matchMedida[1]} (ajustable según pedido)`;
    } else if (/piñata|pinata/.test(cat) || /piñata|pinata/.test(texto)) {
      tamano = /3d|n[uú]mero/.test(texto)
        ? '60 a 75 cm de alto aproximado (personalizable)'
        : '50 a 60 cm de alto aproximado (personalizable)';
    } else if (/topper/.test(cat) || /topper/.test(texto)) {
      tamano = '15 a 22 cm de ancho (proporcional al pastel)';
    } else if (/maqueta/.test(cat) || /maqueta/.test(texto)) {
      tamano = 'Base desde 40 x 50 cm hasta 80 x 60 cm según escala';
    } else if (/centro/.test(cat) || /centro de mesa/.test(texto)) {
      tamano = '28 a 38 cm de alto aproximado';
    } else if (/cajita|dulcero|bolsita/.test(texto)) {
      tamano = '12 a 18 cm de alto (formato individual para confites)';
    } else if (/peineta|lazo|vincha|tocado/.test(texto)) {
      tamano = '8 a 14 cm (tamaño cómodo y liviano)';
    } else {
      tamano = 'Elaborado a la medida según necesidad del evento';
    }
  }

  // 2. Materiales principales
  let materiales = String(expl.materiales || '').trim();
  if (!materiales) {
    const detectados = [];
    const esPinata = /piñata|pinata/.test(cat) || /piñata|pinata/.test(texto);
    if (esPinata) {
      detectados.push('Cartón resistente y papel crepé italiano');
    }
    if (!esPinata && /crep[eé]/.test(texto)) detectados.push('Papel crepé italiano de alta resistencia');
    if (/foam|foami|fomy/.test(texto)) detectados.push('Foam / foami escarchado y liso');
    if (/cartulina|opalina/.test(texto)) detectados.push('Cartulina metalizada y opalina de alto gramaje');
    if (!esPinata && /cart[oó]n/.test(texto)) detectados.push('Cartón resistente doble cara');
    if (/fieltro/.test(texto)) detectados.push('Fieltro artesanal cosido a mano');
    if (/globo/.test(texto)) detectados.push('Globos decorativos de látex y burbuja');
    if (/perla|brillo|escarch/.test(texto)) detectados.push('Perlas, apliques y detalles escarchados');
    if (/cinta|satin|rosa eterna/.test(texto)) detectados.push('Cinta satinada y acabados florales');
    if (/madera|palo/.test(texto)) detectados.push('Palo decorado reforzado');

    if (detectados.length > 0) {
      materiales = detectados.join(', ');
    } else if (/piñata|pinata/.test(cat) || /piñata|pinata/.test(texto)) {
      materiales = 'Cartón resistente, papel crepé italiano, detalles en foam escarchado y cartulina';
    } else if (/topper/.test(cat)) {
      materiales = 'Cartulina metalizada, opalina de alto gramaje, foam escarchado y soporte acrílico/madera';
    } else if (/maqueta/.test(cat)) {
      materiales = 'Cartón presentación 3mm, foam moldeado, pinturas acrílicas y rotulación detallada';
    } else {
      materiales = 'Cartulina de alto gramaje, foam escarchado, papel crepé y acabados artesanales a mano';
    }
  }

  // 3. Tiempo de elaboración
  let tiempoElaboracion = String(expl.tiempo_elaboracion || '').trim();
  if (!tiempoElaboracion) {
    if (Number(tiempo_elaboracion_dias) > 0) {
      tiempoElaboracion = `${tiempo_elaboracion_dias} días hábiles aproximadamente`;
    } else if (/piñata|pinata|maqueta/.test(cat) || /piñata|pinata|maqueta/.test(texto)) {
      tiempoElaboracion = '5 a 7 días hábiles (recomendado reservar con 5 a 10 días)';
    } else if (/decoraci/.test(cat)) {
      tiempoElaboracion = '4 a 5 días hábiles';
    } else {
      tiempoElaboracion = '2 a 4 días hábiles';
    }
  }

  // 4. Personalización
  const personalizacion =
    String(expl.personalizacion || '').trim() ||
    '100% personalizable en colores, nombre, edad, personaje y temática del evento';

  // 5. Incluye / detalles adicionales
  let incluye = String(expl.incluye || '').trim();
  if (!incluye) {
    if (/con palo/.test(texto)) {
      incluye = 'Pieza artesanal terminada, nombre personalizado y palo decorado a juego';
    } else if (/piñata|pinata/.test(cat)) {
      incluye = 'Estructura reforzada hecha a mano, acabados en relieve y opción de palo decorado';
    } else {
      incluye = 'Confección 100% artesanal hecha a mano en Creaciones Yuli (Barranca, Puntarenas)';
    }
  }

  return {
    tamano,
    materiales,
    tiempo_elaboracion: tiempoElaboracion,
    personalizacion,
    incluye
  };
};
