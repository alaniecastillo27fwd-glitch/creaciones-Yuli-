/**
 * Respuestas oficiales de Molly (perrita French Poodle mascota de Creaciones Yuli)
 * usadas como respaldo inmediato si el servicio externo o el backend remoto
 * no están disponibles temporalmente (por ejemplo en un despliegue estático).
 * Sin emojis y sin tecnicismos.
 */

const normalizar = (texto = '') =>
  String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export function generarRespuestaRespaldoMolly(mensaje = '') {
  const q = normalizar(mensaje);

  if (/\b(hola|buenas|buenos dias|buenas tardes|buenas noches|saludos|hey)\b/.test(q) && q.length < 40) {
    return (
      '¡Guau, hola! Qué alegría saludarte. Soy Molly, la perrita French Poodle y mascota oficial de Creaciones Yuli. ' +
      'Puedes preguntarme por piñatas, cake toppers, centros de mesa, ideas para fiestas, tiempos de entrega, pagos por SINPE o cómo hacer tu pedido personalizado.'
    );
  }

  if (/pago|pagar|sinpe|adelanto|entrega|envio|retiro|barranca|puntarenas|ubicacion|donde estan|direccion/.test(q)) {
    return (
      '¡Guau! Con mucho gusto te cuento cómo funcionan los pagos y entregas en Creaciones Yuli:\n\n' +
      '- Para apartar tu creación se solicita un 50% de adelanto por SINPE Móvil y el resto se cancela contra entrega.\n' +
      '- Nuestro taller está ubicado en Barranca, Puntarenas, Costa Rica.\n' +
      '- Puedes retirar directamente en el taller o coordinar la entrega con Yuli por WhatsApp al 5714-7889.'
    );
  }

  if (/anticipacion|cuantos dias|cuanto tiempo|tardan|demoran|urgente|tiempo de elaboracion/.test(q)) {
    return (
      '¡Guau, qué buena pregunta! En Creaciones Yuli cada pieza se hace a mano con mucho detalle, por eso te recomendamos reservar con 5 a 10 días de anticipación. ' +
      'Si tu evento está más cerca, escríbenos al WhatsApp 5714-7889 para revisar disponibilidad en la agenda del taller.'
    );
  }

  if (/horario|hora|abren|cierran|sabado|domingo|atienden/.test(q)) {
    return (
      '¡Guau! Nuestro horario de atención en Creaciones Yuli es de lunes a viernes de 8:30 a.m. a 6:30 p.m., y los sábados de 9:00 a.m. a 3:00 p.m. ' +
      'También puedes escribirnos al WhatsApp 5714-7889 y te responderemos con mucho cariño.'
    );
  }

  if (/whatsapp|telefono|numero|contacto|llamar|escribir|correo|facebook/.test(q)) {
    return (
      '¡Guau, claro que sí! Puedes contactar directamente a Creaciones Yuli por WhatsApp al 5714-7889 o al correo yuli.rv@hotmail.com. ' +
      'Atendemos de lunes a viernes de 8:30 a.m. a 6:30 p.m. y sábados de 9:00 a.m. a 3:00 p.m.'
    );
  }

  if (/idea|cumpleanos|fiesta|infantil|tematic|nino|nina|personaje|bebe|baby shower/.test(q)) {
    return (
      '¡Guau, me encantan las fiestas! Para un cumpleaños infantil temático en Creaciones Yuli podemos combinar:\n\n' +
      '- Una piñata tradicional, numérica o 3D del personaje favorito (como Stitch, Spider-Man, Cars, Sirena, Gabby, Mario Bros o el que elijas).\n' +
      '- Cake topper en foam escarchado con el nombre y edad del festejado.\n' +
      '- Centros de mesa, cajitas o bolsitas dulceras haciendo juego.\n' +
      '- Decoración completa con arcos de globos y detalles personalizados.\n\n' +
      'Cuéntame qué personaje o colores te gustan y te ayudo a armar la combinación ideal.'
    );
  }

  if (/precio|cuesta|cuanto vale|cotizar|cotizacion|presupuesto|pedido|encargar|comprar/.test(q)) {
    return (
      '¡Guau! Cada creación se cotiza según el tamaño, los materiales y el nivel de detalle que desees. ' +
      'En el Catálogo puedes ver precios de referencia de más de 150 creaciones reales, y desde tu cuenta puedes enviar tu solicitud con fotos en la pestaña "Hacer Pedido con Fotos" o escribirnos directo al WhatsApp 5714-7889.'
    );
  }

  if (/que hacen|creaciones|servicios|productos|catalogo|pinata|topper|maqueta|ramo|lazo|graduacion|farol/.test(q)) {
    return (
      '¡Guau! En Creaciones Yuli elaboramos todo 100% a mano y personalizado:\n\n' +
      '- Piñatas tradicionales, numéricas y 3D.\n' +
      '- Cake toppers en foam escarchado y centros de mesa.\n' +
      '- Cajitas y bolsitas dulceras, marcos de fotos y decoraciones completas con globos.\n' +
      '- Arreglos de graduación, ramos de rosas eternas, lazos artesanales y faroles.\n' +
      '- Maquetas y trifoliares escolares o de feria científica.\n\n' +
      'Puedes ver fotos reales de todos estos trabajos en la sección Catálogo.'
    );
  }

  if (/gracias|muchas gracias|excelente|genial|perfecto|adios|chao/.test(q)) {
    return (
      '¡Guau, con muchísimo gusto! Aquí estaré moviendo la colita cada vez que necesites ayuda para tu fiesta o manualidad. ' +
      'Recuerda que en Creaciones Yuli todo es hecho con amor.'
    );
  }

  return (
    '¡Guau! Soy Molly, la perrita French Poodle de Creaciones Yuli. ' +
    'En nuestro taller de Barranca, Puntarenas hacemos piñatas personalizadas, cake toppers, centros de mesa, decoraciones, ramos de rosas eternas, arreglos de graduación y maquetas escolares. ' +
    'Se recomienda reservar con 5 a 10 días de anticipación (50% de adelanto por SINPE Móvil) y puedes coordinar cualquier idea especial al WhatsApp 5714-7889. ¿Sobre qué creación te gustaría saber más?'
  );
}
