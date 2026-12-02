import { useState, useMemo, useEffect } from'react';
import { METODOS_PAGO, formatMoney } from'./gestionUtils';

export default function PosVentasTab({
  sucursal,
  productosPos,
  clientesCrm,
  empleados,
  cotizacionPrecargada,
  onLimpiarPrecarga,
  onCompletarVenta
}) {
  const moneda = sucursal?.moneda ||'CRC';

  const [busqueda, setBusqueda] = useState('');
  const [codigoBarras, setCodigoBarras] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('Todas');
  const [avisoScanner, setAvisoScanner] = useState('');

  const [carrito, setCarrito] = useState([]);
  const [tipoDescuento, setTipoDescuento] = useState('monto'); //'monto' |'porcentaje'
  const [valorDescuento, setValorDescuento] = useState('0');
  const [ivaPorcentaje, setIvaPorcentaje] = useState('0');
  const [tipoComprobante, setTipoComprobante] = useState('recibo_interno');

  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [empleadoNombre, setEmpleadoNombre] = useState('Yuliana Morales (Admin)');
  const [notas, setNotas] = useState('');

  // Pagos combinados / mixtos (Efectivo + SINPE + Transferencia + Tarjeta + Crédito/Fiado)
  const [pagos, setPagos] = useState([{ metodo:'efectivo', monto:'' }]);
  const [fechaVencCredito, setFechaVencCredito] = useState('');
  const [procesando, setProcesando] = useState(false);

  // Precargar desde una cotización de cliente ("Cobrar en POS")
  useEffect(() => {
    if (!cotizacionPrecargada) return;
    setCarrito([
      {
        key: `cot-${cotizacionPrecargada.id_pedido}`,
        id_producto_pos: null,
        nombre: cotizacionPrecargada.titulo_pedido,
        variante: cotizacionPrecargada.categoria,
        precio_unitario: Number(cotizacionPrecargada.presupuesto_estimado_crc || 0),
        cantidad: 1
      }
    ]);
    setClienteNombre(cotizacionPrecargada.cliente_nombre ||'');
    setClienteTelefono(cotizacionPrecargada.cliente_telefono ||'');
    setNotas(`Cobro de cotización/pedido #${cotizacionPrecargada.id_pedido}`);
    onLimpiarPrecarga?.();
  }, [cotizacionPrecargada, onLimpiarPrecarga]);

  const categorias = useMemo(() => {
    const set = new Set(productosPos.map((p) => p.categoria ||'Otro'));
    return ['Todas',...Array.from(set)];
  }, [productosPos]);

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productosPos.filter((p) => {
      if (categoriaFiltro!=='Todas' && p.categoria!== categoriaFiltro) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q) ||
        String(p.codigo_barras ||'').toLowerCase().includes(q) ||
        String(p.categoria ||'').toLowerCase().includes(q)
      );
    });
  }, [productosPos, busqueda, categoriaFiltro]);

  const agregarAlCarrito = (prod, varianteNombre ='') => {
    const key = `${prod.id_producto_pos}-${varianteNombre ||'base'}`;
    setCarrito((prev) => {
      const existe = prev.find((i) => i.key === key);
      if (existe) {
        return prev.map((i) => (i.key === key? {...i, cantidad: i.cantidad + 1 } : i));
      }
      return [
       ...prev,
        {
          key,
          id_producto_pos: prod.id_producto_pos,
          nombre: prod.nombre,
          variante: varianteNombre,
          precio_unitario: Number(prod.precio_venta_crc || 0),
          cantidad: 1
        }
      ];
    });
  };

  const handleScanBarcode = (e) => {
    e.preventDefault();
    const code = codigoBarras.trim();
    if (!code) return;
    const match = productosPos.find(
      (p) => String(p.codigo_barras ||'').trim().toLowerCase() === code.toLowerCase()
    );
    if (match) {
      agregarAlCarrito(match, match.variantes?.[0]?.nombre ||'');
      setAvisoScanner(`Escaneado y agregado: ${match.nombre}`);
      setCodigoBarras('');
    } else {
      setAvisoScanner(`No se encontró ningún producto con el código "${code}".`);
    }
  };

  const cambiarCantidadItem = (key, delta) => {
    setCarrito((prev) =>
      prev
       .map((i) => (i.key === key? {...i, cantidad: i.cantidad + delta } : i))
       .filter((i) => i.cantidad > 0)
    );
  };

  const subtotal = useMemo(
    () => carrito.reduce((acc, i) => acc + Number(i.precio_unitario) * Number(i.cantidad), 0),
    [carrito]
  );

  const descuentoCalculado = useMemo(() => {
    const val = Math.max(0, Number(valorDescuento || 0));
    if (tipoDescuento ==='porcentaje') {
      return Math.min(subtotal, Math.round((subtotal * Math.min(100, val)) / 100));
    }
    return Math.min(subtotal, val);
  }, [subtotal, tipoDescuento, valorDescuento]);

  const baseImponible = Math.max(0, subtotal - descuentoCalculado);
  const ivaMonto = Math.round((baseImponible * Math.max(0, Number(ivaPorcentaje || 0))) / 100);
  const totalFinal = Math.round(baseImponible + ivaMonto);

  // Si solo hay 1 línea de pago y está vacía o igual al total previo, facilitar el monto exacto
  const sumaPagos = pagos.reduce((acc, p) => acc + Number(p.monto || 0), 0);
  const incluyeCredito = pagos.some((p) => p.metodo ==='credito' && Number(p.monto || 0) > 0);
  const restantePorAsignar = Math.max(0, totalFinal - sumaPagos);

  const agregarLineaPago = () => {
    setPagos((prev) => [
     ...prev,
      { metodo:'sinpe_movil', monto: restantePorAsignar > 0? String(restantePorAsignar) :'' }
    ]);
  };

  const actualizarLineaPago = (idx, campo, valor) => {
    setPagos((prev) => prev.map((p, i) => (i === idx? {...p, [campo]: valor } : p)));
  };

  const quitarLineaPago = (idx) => {
    setPagos((prev) => (prev.length > 1? prev.filter((_, i) => i!== idx) : prev));
  };

  const handleCobrar = async (e) => {
    e.preventDefault();
    if (carrito.length === 0 || totalFinal <= 0) return;

    const pagosFinales =
      pagos.length === 1 && (pagos[0].monto ==='' || Number(pagos[0].monto) === 0)
       ? [{ metodo: pagos[0].metodo, monto: totalFinal }]
        : pagos
           .filter((p) => Number(p.monto) > 0)
           .map((p) => ({ metodo: p.metodo, monto: Number(p.monto) }));

    setProcesando(true);
    try {
      await onCompletarVenta({
        tipo:'venta',
        categoria: carrito[0]?.variante ||'Venta en Caja',
        concepto:
          carrito.length === 1
           ? `Venta — ${carrito[0].nombre}`
            : `Venta (${carrito.length} productos)`,
        cliente_nombre: clienteNombre.trim() || null,
        cliente_telefono: clienteTelefono.trim() || null,
        empleado_nombre: empleadoNombre,
        items: carrito.map(({ key,...rest }) => rest),
        subtotal_crc: subtotal,
        descuento_crc: descuentoCalculado,
        impuesto_porcentaje: Number(ivaPorcentaje || 0),
        pagos_detalle: pagosFinales,
        tipo_comprobante: tipoComprobante,
        notas: notas.trim(),
        fecha_vencimiento_credito: incluyeCredito? fechaVencCredito || null : null,
        descontar_inventario: true
      });
      setCarrito([]);
      setValorDescuento('0');
      setPagos([{ metodo:'efectivo', monto:'' }]);
      setClienteNombre('');
      setClienteTelefono('');
      setNotas('');
      setFechaVencCredito('');
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* COLUMNA IZQUIERDA: Escáner de código de barras + Catálogo POS */}
      <section className="lg:col-span-7 space-y-4">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Lector de código de barras EAN-13 / UPC-A */}
            <form onSubmit={handleScanBarcode} className="flex gap-2">
              <input
                type="text"
                placeholder="Escanear código de barras (ej. 7441001000011)"
                value={codigoBarras}
                onChange={(e) => setCodigoBarras(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Buscar por código de barras"
              >
                <span className="material-symbols-outlined text-base">barcode_scanner</span>
                <span>Escanear</span>
              </button>
            </form>

            {/* Búsqueda rápida */}
            <input
              type="text"
              placeholder="Buscar producto por nombre o categoría..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
            />
          </div>

          {avisoScanner && (
            <p className="text-xs font-semibold text-primary mb-0">{avisoScanner}</p>
          )}

          <div className="flex flex-wrap gap-1.5">
            {categorias.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoriaFiltro(cat)}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  categoriaFiltro === cat
                   ?'bg-secondary text-white'
                    :'bg-surface-container text-on-surface-variant'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grilla de productos POS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {productosFiltrados.map((prod) => {
            const stockBajo = Number(prod.stock_actual) <= Number(prod.stock_minimo);
            const variantes = Array.isArray(prod.variantes)? prod.variantes : [];
            const tieneReceta = Array.isArray(prod.receta_insumos) && prod.receta_insumos.length > 0;

            return (
              <article
                key={prod.id_producto_pos}
                className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm flex flex-col justify-between gap-3"
              >
                <div className="flex gap-3">
                  {prod.imagen_url? (
                    <img
                      src={prod.imagen_url}
                      alt={prod.nombre}
                      className="w-16 h-16 rounded-xl object-cover border border-outline-variant flex-shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-primary-fixed text-primary flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-2xl">inventory_2</span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase text-secondary">
                        {prod.categoria}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                          stockBajo
                           ?'bg-[#fce8e6] text-[#c5221f]'
                            :'bg-[#e6f4ea] text-[#137333]'
                        }`}
                      >
                        Stock: {Number(prod.stock_actual)}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-on-surface leading-snug mt-0.5 mb-0.5">
                      {prod.nombre}
                    </h4>
                    <div className="flex items-center justify-between text-xs">
                      <strong className="text-primary text-sm">
                        {formatMoney(prod.precio_venta_crc, moneda)}
                      </strong>
                      {prod.codigo_barras && (
                        <span className="text-[10px] font-mono text-on-surface-variant">
                          #{prod.codigo_barras}
                        </span>
                      )}
                    </div>
                    {tieneReceta && (
                      <span className="inline-block mt-1 text-[10px] font-semibold text-[#137333]">
                        Descuenta {prod.receta_insumos.length} insumo(s) de receta
                      </span>
                    )}
                  </div>
                </div>

                {variantes.length > 0? (
                  <div className="flex flex-wrap gap-1.5">
                    {variantes.map((v, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => agregarAlCarrito(prod, v.nombre)}
                        className="px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-primary hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        + {v.nombre} ({v.stock})
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => agregarAlCarrito(prod)}
                    className="w-full py-2 rounded-full bg-primary-fixed text-primary hover:bg-primary hover:text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    + Agregar al Carrito
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* COLUMNA DERECHA: Carrito, Descuentos, IVA, Pagos Combinados y Emisión de Ticket */}
      <section className="lg:col-span-5 bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-on-surface mb-0 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-secondary">shopping_cart_checkout</span>
            <span>Caja y Cobro ({carrito.length})</span>
          </h3>
          {carrito.length > 0 && (
            <button
              type="button"
              onClick={() => setCarrito([])}
              className="text-xs font-bold text-[#c5221f] hover:underline cursor-pointer"
            >
              Vaciar
            </button>
          )}
        </div>

        {carrito.length === 0? (
          <div className="p-6 rounded-xl bg-surface-container-low border border-dashed border-outline-variant text-center text-xs text-on-surface-variant">
            Selecciona productos del catálogo, escanea un código de barras o presiona “Cobrar en Caja” desde una cotización.
          </div>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {carrito.map((item) => (
              <div
                key={item.key}
                className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/60 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-on-surface truncate">{item.nombre}</div>
                  <div className="text-[11px] text-on-surface-variant">
                    {item.variante? `${item.variante} • ` :''}
                    {formatMoney(item.precio_unitario, moneda)} c/u
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => cambiarCantidadItem(item.key, -1)}
                    className="w-6 h-6 rounded-full bg-white border border-outline-variant font-bold cursor-pointer"
                  >
                    −
                  </button>
                  <span className="font-bold w-5 text-center">{item.cantidad}</span>
                  <button
                    type="button"
                    onClick={() => cambiarCantidadItem(item.key, 1)}
                    className="w-6 h-6 rounded-full bg-white border border-outline-variant font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleCobrar} className="space-y-3 border-t border-outline-variant/60 pt-3">
          {/* Descuento e Impuesto IVA */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold mb-1">Descuento</label>
              <div className="flex gap-1">
                <select
                  value={tipoDescuento}
                  onChange={(e) => setTipoDescuento(e.target.value)}
                  className="px-2 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs"
                >
                  <option value="monto">₡</option>
                  <option value="porcentaje">%</option>
                </select>
                <input
                  type="number"
                  min="0"
                  value={valorDescuento}
                  onChange={(e) => setValorDescuento(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold mb-1">Impuesto (IVA)</label>
              <select
                value={ivaPorcentaje}
                onChange={(e) => setIvaPorcentaje(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs"
              >
                <option value="0">Exento / Sin IVA (0%)</option>
                <option value="13">IVA Costa Rica (13%)</option>
                <option value="4">Tarifa Reducida (4%)</option>
                <option value="1">Canasta Básica (1%)</option>
              </select>
            </div>
          </div>

          {/* Cliente y Comprobante */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold mb-1">Cliente</label>
              <input
                type="text"
                list="clientes-pos-datalist"
                placeholder="Nombre del cliente..."
                value={clienteNombre}
                onChange={(e) => {
                  const val = e.target.value;
                  setClienteNombre(val);
                  const found = clientesCrm.find((c) => c.nombre === val);
                  if (found?.telefono) setClienteTelefono(found.telefono);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs"
              />
              <datalist id="clientes-pos-datalist">
                {clientesCrm.map((c) => (
                  <option key={c.id_cliente_crm} value={c.nombre} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">WhatsApp Cliente</label>
              <input
                type="text"
                placeholder="+506 8888-8888"
                value={clienteTelefono}
                onChange={(e) => setClienteTelefono(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold mb-1">Tipo de comprobante</label>
              <select
                value={tipoComprobante}
                onChange={(e) => setTipoComprobante(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs"
              >
                <option value="recibo_interno">Recibo de Venta (Interno)</option>
                <option value="factura_electronica">Factura Electrónica (Fiscal)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Vendedor / Cajero</label>
              <select
                value={empleadoNombre}
                onChange={(e) => setEmpleadoNombre(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs"
              >
                <option value="Yuliana Morales (Admin)">Yuliana Morales (Admin)</option>
                {empleados.map((emp) => (
                  <option key={emp.id_empleado} value={emp.nombre}>
                    {emp.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pagos Combinados / Mixtos */}
          <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/60 space-y-2">
            <div className="flex items-center justify-between">
              <strong className="text-xs text-on-surface">Pagos Combinados / Mixtos</strong>
              <button
                type="button"
                onClick={agregarLineaPago}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                + Dividir pago
              </button>
            </div>

            {pagos.map((p, idx) => (
              <div key={idx} className="flex items-center gap-1.5 min-w-0">
                <select
                  value={p.metodo}
                  onChange={(e) => actualizarLineaPago(idx,'metodo', e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-white text-xs"
                >
                  {METODOS_PAGO.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  placeholder={pagos.length === 1? String(totalFinal) :'Monto'}
                  value={p.monto}
                  onChange={(e) => actualizarLineaPago(idx,'monto', e.target.value)}
                  className="w-28 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-white text-xs font-bold"
                />
                {pagos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => quitarLineaPago(idx)}
                    className="text-[#c5221f] font-bold text-xs px-1 cursor-pointer"
                  >
                    X
                  </button>
                )}
              </div>
            ))}

            {incluyeCredito && (
              <div className="pt-1">
                <label className="block text-[11px] font-bold text-tertiary mb-1">
                  Fecha límite del saldo a crédito (se crea en Deudas automáticamente):
                </label>
                <input
                  type="date"
                  value={fechaVencCredito}
                  onChange={(e) => setFechaVencCredito(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-tertiary/40 bg-white text-xs"
                />
              </div>
            )}
          </div>

          {/* Resumen de totales */}
          <div className="p-3.5 rounded-xl bg-primary-fixed/40 border border-primary/20 space-y-1 text-xs">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <strong>{formatMoney(subtotal, moneda)}</strong>
            </div>
            {descuentoCalculado > 0 && (
              <div className="flex justify-between text-[#137333]">
                <span>Descuento:</span>
                <strong>−{formatMoney(descuentoCalculado, moneda)}</strong>
              </div>
            )}
            {ivaMonto > 0 && (
              <div className="flex justify-between">
                <span>IVA ({ivaPorcentaje}%):</span>
                <strong>{formatMoney(ivaMonto, moneda)}</strong>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold text-primary pt-1 border-t border-primary/20">
              <span>TOTAL A COBRAR:</span>
              <span>{formatMoney(totalFinal, moneda)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={procesando || carrito.length === 0}
            className="w-full py-3 rounded-full bg-secondary hover:bg-[#A3125B] text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-base">receipt_long</span>
            <span>
              {procesando
               ?'Procesando venta e inventario...'
                :'Finalizar Venta y Emitir Ticket / WhatsApp'}
            </span>
          </button>
        </form>
      </section>
    </div>
  );
}
