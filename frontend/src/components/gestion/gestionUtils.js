export const CATEGORIAS_GASTO = [
  'Mercancía e Insumos',
  'Servicios Públicos',
  'Transporte y Envíos',
  'Papelería y Empaque',
  'Alquiler y Local',
  'Publicidad y Marketing',
  'Mantenimiento y Herramientas',
  'Gastos Hormiga',
  'Pago a Proveedor',
  'Otro'
];

export const METODOS_PAGO = [
  { id: 'efectivo', label: 'Efectivo', icon: 'payments' },
  { id: 'sinpe_movil', label: 'SINPE Móvil', icon: 'smartphone' },
  { id: 'transferencia', label: 'Transferencia', icon: 'account_balance' },
  { id: 'tarjeta', label: 'Tarjeta / Datáfono', icon: 'credit_card' },
  { id: 'credito', label: 'A Crédito (Fiado)', icon: 'schedule' }
];

export const formatMoney = (valor, moneda = 'CRC') => {
  const num = Number(valor || 0);
  const simbolo = moneda === 'USD' ? '$' : '₡';
  return `${simbolo}${Math.round(num).toLocaleString('es-CR')}`;
};

export const formatWhatsAppE164 = (rawPhone) => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 8) return `506${digits}`;
  if (digits.length >= 10) return digits;
  return null;
};

export const labelMetodoPago = (metodo) => {
  const found = METODOS_PAGO.find((m) => m.id === metodo);
  return found ? found.label : metodo || 'Efectivo';
};

export const descargarCSV = (nombreArchivo, encabezados, filas) => {
  const escapar = (val) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const lineas = [
    encabezados.map(escapar).join(','),
    ...filas.map((fila) => fila.map(escapar).join(','))
  ];
  const blob = new Blob(['\uFEFF' + lineas.join('\n')], {
    type: 'text/csv;charset=utf-8;'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nombreArchivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const imprimirTicketHtml = (titulo, contenidoHtml) => {
  const win = window.open('', '_blank', 'width=420,height=680');
  if (!win) return;
  win.document.write(`
    <!DOCTYPE html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>${titulo}</title>
        <style>
          body { font-family: 'Courier New', monospace; font-size: 12px; color: #111; margin: 0; padding: 14px; max-width: 320px; }
          h2, h3, p { margin: 4px 0; }
          .center { text-align: center; }
          .line { border-top: 1px dashed #333; margin: 8px 0; }
          .row { display: flex; justify-content: space-between; gap: 8px; }
          .bold { font-weight: bold; }
          @media print { body { padding: 4px; } }
        </style>
      </head>
      <body>${contenidoHtml}</body>
    </html>
  `);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
};
