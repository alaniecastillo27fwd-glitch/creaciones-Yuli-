/**
 * Servicio de Asistente IA Personal de la Dueña (preparado para conectar /api/ia/* en Fase 4).
 * Aísla la lógica de respuestas del componente de interfaz AdminDashboardPage.
 */
export const consultarAsistentePersonal = async (pregunta, { totalCotizaciones = 0, pendientes = 0 } = {}) => {
  const q = String(pregunta || '').toLowerCase();

  if (q.includes('cotiza') || q.includes('precio') || q.includes('piñata') || q.includes('costo')) {
    return (
      'Sugerencia de cotización artesanal:\n' +
      '- Materiales estimados: cartón reforzado, papel crepé italiano, silicón y foamy escarchado (~₡8.600).\n' +
      '- Mano de obra artesanal (5-6 horas): ~₡8.500.\n' +
      '- Rango sugerido de venta: ₡17.500 – ₡19.500 (con 50% de adelanto por SINPE Móvil).'
    );
  }

  if (q.includes('publica') || q.includes('texto') || q.includes('post')) {
    return (
      'Borrador para tu publicación:\n' +
      '"Cada detalle cuenta cuando se confecciona a mano. Compartimos este pedido personalizado recién terminado en el taller de Creaciones Yuli. Puedes solicitar tu diseño subiendo tu foto de referencia en la plataforma."'
    );
  }

  if (q.includes('pendiente') || q.includes('agenda') || q.includes('pedido')) {
    return (
      `Resumen de tu agenda:\n` +
      `- Total de pedidos registrados: ${totalCotizaciones}\n` +
      `- Pendientes de aprobación: ${pendientes}\n` +
      `Revisa primero los pedidos con fecha de entrega más cercana en la pestaña "Cotizaciones y Pedidos".`
    );
  }

  return (
    `Nota preliminar sobre "${pregunta}":\n` +
    `Verifica las existencias de cartulina y papel crepé en la pestaña "Materiales e Inventario" y solicita al menos 5 días hábiles de anticipación con 50% de adelanto.`
  );
};
