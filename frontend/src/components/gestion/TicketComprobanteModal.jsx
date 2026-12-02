import { formatMoney, formatWhatsAppE164, labelMetodoPago, imprimirTicketHtml } from './gestionUtils';

export default function TicketComprobanteModal({ transaccion, sucursal, onClose }) {
  if (!transaccion) return null;

  const moneda = sucursal?.moneda || 'CRC';
  const items = Array.isArray(transaccion.items) ? transaccion.items : [];
  const pagos = Array.isArray(transaccion.pagos_detalle) ? transaccion.pagos_detalle : [];
  const esFactura = transaccion.tipo_comprobante === 'factura_electronica';
  const waPhone = formatWhatsAppE164(transaccion.cliente_telefono || sucursal?.telefono_whatsapp);

  const construirTextoWhatsApp = () => {
    const lineas = [
      `*${sucursal?.nombre || 'Creaciones Yuli'}*`,
      `${esFactura ? 'Factura Electrónica' : 'Comprobante de Venta'}: *${transaccion.numero_comprobante}*`,
      `Fecha: ${new Date(transaccion.fecha_transaccion).toLocaleString('es-CR')}`,
      transaccion.cliente_nombre ? `Cliente: ${transaccion.cliente_nombre}` : null,
      '--------------------------------',
      ...(items.length > 0
        ? items.map(
            (i) =>
              `• ${i.cantidad}x ${i.nombre}${i.variante ? ` (${i.variante})` : ''} — ${formatMoney(
                Number(i.precio_unitario) * Number(i.cantidad),
                moneda
              )}`
          )
        : [`• ${transaccion.concepto} — ${formatMoney(transaccion.subtotal_crc, moneda)}`]),
      '--------------------------------',
      `Subtotal: ${formatMoney(transaccion.subtotal_crc, moneda)}`,
      Number(transaccion.descuento_crc) > 0
        ? `Descuento: -${formatMoney(transaccion.descuento_crc, moneda)}`
        : null,
      Number(transaccion.impuesto_crc) > 0
        ? `IVA (${transaccion.impuesto_porcentaje}%): ${formatMoney(transaccion.impuesto_crc, moneda)}`
        : null,
      `*TOTAL: ${formatMoney(transaccion.total_crc, moneda)}*`,
      `Pagos: ${pagos.map((p) => `${labelMetodoPago(p.metodo)} (${formatMoney(p.monto, moneda)})`).join(', ')}`,
      '',
      '¡Gracias por apoyar a Creaciones Yuli!'
    ].filter(Boolean);
    return lineas.join('\n');
  };

  const handleImprimirTermica = () => {
    const itemsHtml =
      items.length > 0
        ? items
            .map(
              (i) => `
            <div class="row">
              <span>${i.cantidad}x ${i.nombre}${i.variante ? ` (${i.variante})` : ''}</span>
              <span>${formatMoney(Number(i.precio_unitario) * Number(i.cantidad), moneda)}</span>
            </div>`
            )
            .join('')
        : `<div class="row"><span>${transaccion.concepto}</span><span>${formatMoney(transaccion.subtotal_crc, moneda)}</span></div>`;

    const pagosHtml = pagos
      .map(
        (p) =>
          `<div class="row"><span>${labelMetodoPago(p.metodo)}</span><span>${formatMoney(p.monto, moneda)}</span></div>`
      )
      .join('');

    imprimirTicketHtml(
      `Ticket ${transaccion.numero_comprobante}`,
      `
        <div class="center">
          <h2>${sucursal?.nombre || 'Creaciones Yuli'}</h2>
          <p>${sucursal?.direccion || 'Costa Rica'}</p>
          <p>Tel: ${sucursal?.telefono_whatsapp || '+506 5714-7889'}</p>
          <p class="bold">${esFactura ? 'FACTURA ELECTRÓNICA' : 'RECIBO DE VENTA'}</p>
          <p>N.º ${transaccion.numero_comprobante}</p>
          <p>${new Date(transaccion.fecha_transaccion).toLocaleString('es-CR')}</p>
        </div>
        <div class="line"></div>
        ${transaccion.cliente_nombre ? `<p><b>Cliente:</b> ${transaccion.cliente_nombre}</p>` : ''}
        <p><b>Atendido por:</b> ${transaccion.empleado_nombre}</p>
        <div class="line"></div>
        ${itemsHtml}
        <div class="line"></div>
        <div class="row"><span>Subtotal:</span><span>${formatMoney(transaccion.subtotal_crc, moneda)}</span></div>
        ${Number(transaccion.descuento_crc) > 0 ? `<div class="row"><span>Descuento:</span><span>-${formatMoney(transaccion.descuento_crc, moneda)}</span></div>` : ''}
        ${Number(transaccion.impuesto_crc) > 0 ? `<div class="row"><span>IVA (${transaccion.impuesto_porcentaje}%):</span><span>${formatMoney(transaccion.impuesto_crc, moneda)}</span></div>` : ''}
        <div class="row bold"><span>TOTAL:</span><span>${formatMoney(transaccion.total_crc, moneda)}</span></div>
        <div class="line"></div>
        <p class="bold">Métodos de pago:</p>
        ${pagosHtml}
        <div class="line"></div>
        <p class="center">¡Gracias por tu compra!</p>
      `
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-outline-variant shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-primary text-white px-5 py-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-wider font-bold opacity-85">
              {esFactura ? 'Comprobante Electrónico' : 'Ticket Térmico 58mm / 80mm'}
            </span>
            <h3 className="text-base font-bold mb-0">{transaccion.numero_comprobante}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <div className="p-5 font-mono text-xs bg-[#fdfcf8] space-y-2.5 max-h-[65vh] overflow-y-auto">
          <div className="text-center border-b border-dashed border-outline-variant pb-2.5">
            <p className="font-bold text-sm text-on-surface mb-0">{sucursal?.nombre || 'Creaciones Yuli'}</p>
            <p className="text-[11px] text-on-surface-variant mb-0">{sucursal?.direccion || 'Costa Rica'}</p>
            <p className="text-[11px] text-on-surface-variant mb-0">
              WhatsApp: {sucursal?.telefono_whatsapp || '+506 5714-7889'}
            </p>
            <p className="text-[11px] text-on-surface-variant mb-0">
              {new Date(transaccion.fecha_transaccion).toLocaleString('es-CR')}
            </p>
          </div>

          <div className="space-y-1 text-[11px]">
            {transaccion.cliente_nombre && (
              <div>
                <strong>Cliente:</strong> {transaccion.cliente_nombre}
              </div>
            )}
            <div>
              <strong>Atendió:</strong> {transaccion.empleado_nombre}
            </div>
            <div>
              <strong>Categoría:</strong> {transaccion.categoria}
            </div>
          </div>

          <div className="border-y border-dashed border-outline-variant py-2 space-y-1.5">
            {items.length > 0 ? (
              items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <span>
                    {item.cantidad}x {item.nombre}
                    {item.variante ? ` (${item.variante})` : ''}
                  </span>
                  <span className="font-bold whitespace-nowrap">
                    {formatMoney(Number(item.precio_unitario) * Number(item.cantidad), moneda)}
                  </span>
                </div>
              ))
            ) : (
              <div className="flex justify-between gap-2">
                <span>{transaccion.concepto}</span>
                <span className="font-bold">{formatMoney(transaccion.subtotal_crc, moneda)}</span>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatMoney(transaccion.subtotal_crc, moneda)}</span>
            </div>
            {Number(transaccion.descuento_crc) > 0 && (
              <div className="flex justify-between text-[#137333]">
                <span>Descuento</span>
                <span>-{formatMoney(transaccion.descuento_crc, moneda)}</span>
              </div>
            )}
            {Number(transaccion.impuesto_crc) > 0 && (
              <div className="flex justify-between">
                <span>IVA ({transaccion.impuesto_porcentaje}%)</span>
                <span>{formatMoney(transaccion.impuesto_crc, moneda)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-extrabold text-on-surface pt-1 border-t border-outline-variant">
              <span>TOTAL</span>
              <span>{formatMoney(transaccion.total_crc, moneda)}</span>
            </div>
          </div>

          <div className="pt-2 border-t border-dashed border-outline-variant space-y-1">
            <strong className="block text-[11px] uppercase">Pagos registrados:</strong>
            {pagos.map((p, i) => (
              <div key={i} className="flex justify-between text-[11px]">
                <span>{labelMetodoPago(p.metodo)}</span>
                <span>{formatMoney(p.monto, moneda)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 bg-surface-container-low border-t border-outline-variant flex flex-wrap gap-2 justify-end">
          <button
            type="button"
            onClick={handleImprimirTermica}
            className="px-4 py-2 rounded-full bg-primary text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-primary-container"
          >
            <span className="material-symbols-outlined text-base">print</span>
            <span>Imprimir Ticket Térmico / PDF</span>
          </button>

          {waPhone && (
            <a
              href={`https://wa.me/${waPhone}?text=${encodeURIComponent(construirTextoWhatsApp())}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-[#137333] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#0f5c28]"
            >
              <span className="material-symbols-outlined text-base">chat</span>
              <span>Enviar por WhatsApp</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
