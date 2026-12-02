import { useState, useMemo } from'react';
import { METODOS_PAGO, formatMoney, formatWhatsAppE164, labelMetodoPago } from'./gestionUtils';

export default function DeudasTab({
  sucursal,
  deudas,
  onCrearDeuda,
  onRegistrarAbono,
  onEliminarDeuda
}) {
  const moneda = sucursal?.moneda ||'CRC';

  const [subVista, setSubVista] = useState('por_cobrar'); //'por_cobrar' |'por_pagar'
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [concepto, setConcepto] = useState('');
  const [montoTotal, setMontoTotal] = useState('');
  const [abonoInicial, setAbonoInicial] = useState('0');
  const [fechaVenc, setFechaVenc] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Estado inline de abono parcial por deuda
  const [abonoActivoId, setAbonoActivoId] = useState(null);
  const [montoAbono, setMontoAbono] = useState('');
  const [metodoAbono, setMetodoAbono] = useState('sinpe_movil');
  const [notaAbono, setNotaAbono] = useState('');
  const [procesandoAbono, setProcesandoAbono] = useState(false);

  const resumen = useMemo(() => {
    let totalCobrar = 0;
    let totalPagar = 0;
    deudas.forEach((d) => {
      const pendiente = Math.max(0, Number(d.monto_total_crc) - Number(d.monto_abonado_crc));
      if (d.tipo ==='por_cobrar') totalCobrar += pendiente;
      else totalPagar += pendiente;
    });
    return { totalCobrar, totalPagar };
  }, [deudas]);

  const listaFiltrada = useMemo(
    () => deudas.filter((d) => d.tipo === subVista),
    [deudas, subVista]
  );

  const handleCrear = async (e) => {
    e.preventDefault();
    if (!nombre.trim() ||!concepto.trim() || Number(montoTotal) <= 0) return;
    setGuardando(true);
    try {
      await onCrearDeuda({
        tipo: subVista,
        contraparte_nombre: nombre.trim(),
        contraparte_telefono: telefono.trim(),
        concepto: concepto.trim(),
        monto_total_crc: Number(montoTotal),
        monto_abonado_crc: Number(abonoInicial || 0),
        fecha_vencimiento: fechaVenc || null
      });
      setNombre('');
      setTelefono('');
      setConcepto('');
      setMontoTotal('');
      setAbonoInicial('0');
      setFechaVenc('');
    } finally {
      setGuardando(false);
    }
  };

  const handleConfirmarAbono = async (deuda) => {
    if (Number(montoAbono) <= 0) return;
    setProcesandoAbono(true);
    try {
      await onRegistrarAbono(deuda.id_deuda, {
        monto: Number(montoAbono),
        metodo: metodoAbono,
        nota: notaAbono.trim() ||'Abono registrado desde Deudas'
      });
      setAbonoActivoId(null);
      setMontoAbono('');
      setNotaAbono('');
    } finally {
      setProcesandoAbono(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPIs de Cartera */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => setSubVista('por_cobrar')}
          className={`p-5 rounded-2xl border text-left transition-all cursor-pointer ${
            subVista ==='por_cobrar'
             ?'bg-[#e6f4ea] border-[#137333] shadow-sm'
              :'bg-surface-container-lowest border-outline-variant'
          }`}
        >
          <span className="text-xs font-bold uppercase text-[#137333]">
            Cuentas por Cobrar (Fiados / Clientes)
          </span>
          <p className="text-2xl font-extrabold text-[#137333] mb-0 mt-1">
            {formatMoney(resumen.totalCobrar, moneda)}
          </p>
          <span className="text-[11px] text-on-surface-variant">
            Envía recordatorios de cobro en 1 toque por WhatsApp y registra abonos parciales.
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubVista('por_pagar')}
          className={`p-5 rounded-2xl border text-left transition-all cursor-pointer ${
            subVista ==='por_pagar'
             ?'bg-[#fce8e6] border-[#c5221f] shadow-sm'
              :'bg-surface-container-lowest border-outline-variant'
          }`}
        >
          <span className="text-xs font-bold uppercase text-[#c5221f]">
            Cuentas por Pagar (Proveedores / Acreedores)
          </span>
          <p className="text-2xl font-extrabold text-[#c5221f] mb-0 mt-1">
            {formatMoney(resumen.totalPagar, moneda)}
          </p>
          <span className="text-[11px] text-on-surface-variant">
            Controla facturas a crédito con proveedores y fechas límite de pago.
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulario nueva deuda */}
        <section className="lg:col-span-4 bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm">
          <h4 className="text-sm font-bold text-on-surface mb-3">
            {subVista ==='por_cobrar'
             ?'Registrar Nuevo Fiado / Cuenta por Cobrar'
              :'Registrar Nueva Cuenta por Pagar'}
          </h4>
          <form onSubmit={handleCrear} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold mb-1">
                {subVista ==='por_cobrar'?'Nombre del cliente *' :'Nombre del proveedor *'}
              </label>
              <input
                type="text"
                required
                placeholder={subVista ==='por_cobrar'?'Ej. Laura Solano' :'Ej. Papelera Central'}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
            </div>

            <div>
              <label className="block font-bold mb-1">Teléfono / WhatsApp</label>
              <input
                type="text"
                placeholder="+506 8888-8888"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
            </div>

            <div>
              <label className="block font-bold mb-1">Concepto / Detalle *</label>
              <input
                type="text"
                required
                placeholder="Ej. Saldo 50% Piñata 3D + 12 cajitas"
                value={concepto}
                onChange={(e) => setConcepto(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold mb-1">Monto Total ({moneda}) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={montoTotal}
                  onChange={(e) => setMontoTotal(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Abono inicial</label>
                <input
                  type="number"
                  min="0"
                  value={abonoInicial}
                  onChange={(e) => setAbonoInicial(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">Fecha límite de pago</label>
              <input
                type="date"
                value={fechaVenc}
                onChange={(e) => setFechaVenc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
            </div>

            <button
              type="submit"
              disabled={guardando}
              className="w-full py-2.5 rounded-full bg-primary text-white font-bold shadow-sm hover:bg-primary-container cursor-pointer"
            >
              {guardando?'Guardando...' :'Guardar en Deudas'}
            </button>
          </form>
        </section>

        {/* Lista de deudas con abonos parciales y recordatorio WhatsApp */}
        <section className="lg:col-span-8 space-y-3">
          {listaFiltrada.length === 0? (
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 text-center text-xs text-on-surface-variant">
              No hay registros en esta categoría.
            </div>
          ) : (
            listaFiltrada.map((d) => {
              const total = Number(d.monto_total_crc || 0);
              const abonado = Number(d.monto_abonado_crc || 0);
              const saldo = Math.max(0, total - abonado);
              const progreso = total > 0? Math.min(100, Math.round((abonado / total) * 100)) : 0;
              const waPhone = formatWhatsAppE164(d.contraparte_telefono);
              const mensajeCobro = `¡Hola ${d.contraparte_nombre}! Te saluda ${sucursal?.nombre ||'Creaciones Yuli'}. Te compartimos un recordatorio cordial de tu saldo pendiente de ${formatMoney(saldo, moneda)} por "${d.concepto}"${d.fecha_vencimiento? ` (fecha límite: ${d.fecha_vencimiento})` :''}. Puedes cancelar por SINPE Móvil al ${sucursal?.telefono_whatsapp ||'+506 5714-7889'}. ¡Muchas gracias!`;

              return (
                <article
                  key={d.id_deuda}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            d.estado ==='pagada'
                             ?'bg-[#e6f4ea] text-[#137333]'
                              : d.estado ==='parcial'
                               ?'bg-tertiary-fixed text-tertiary'
                                :'bg-[#fce8e6] text-[#c5221f]'
                          }`}
                        >
                          {d.estado ==='pagada'
                           ?'Pagada'
                            : d.estado ==='parcial'
                             ?'Abono Parcial'
                              :'Pendiente'}
                        </span>
                        {d.fecha_vencimiento && (
                          <span className="text-[11px] text-on-surface-variant">
                            Vence: <strong>{d.fecha_vencimiento}</strong>
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-bold text-on-surface mb-0">
                        {d.contraparte_nombre}
                      </h4>
                      <p className="text-xs text-on-surface-variant mb-0">{d.concepto}</p>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-on-surface-variant">Saldo pendiente</div>
                      <div className="text-lg font-extrabold text-[#c5221f]">
                        {formatMoney(saldo, moneda)}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        Abonado: {formatMoney(abonado, moneda)} / {formatMoney(total, moneda)}
                      </div>
                    </div>
                  </div>

                  {/* Barra de progreso */}
                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-[#137333] transition-all"
                      style={{ width: `${progreso}%` }}
                    />
                  </div>

                  {/* Botones de acción */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-2">
                      {saldo > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setAbonoActivoId(abonoActivoId === d.id_deuda? null : d.id_deuda);
                            setMontoAbono(String(saldo));
                          }}
                          className="px-4 py-1.5 rounded-full bg-primary text-white text-xs font-bold cursor-pointer hover:bg-primary-container"
                        >
                          + Registrar Abono Parcial / Total
                        </button>
                      )}

                      {d.tipo ==='por_cobrar' && saldo > 0 && waPhone && (
                        <a
                          href={`https://wa.me/${waPhone}?text=${encodeURIComponent(mensajeCobro)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-1.5 rounded-full bg-[#137333] text-white text-xs font-bold flex items-center gap-1 hover:bg-[#0f5c28]"
                        >
                          <span className="material-symbols-outlined text-sm">chat</span>
                          <span>Recordatorio de Cobro WhatsApp</span>
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onEliminarDeuda(d)}
                      className="text-xs text-[#c5221f] font-bold hover:underline cursor-pointer"
                    >
                      Eliminar
                    </button>
                  </div>

                  {/* Panel inline para registrar abono */}
                  {abonoActivoId === d.id_deuda && (
                    <div className="p-3.5 rounded-xl bg-surface-container-low border border-primary/30 space-y-2.5 text-xs">
                      <strong className="text-primary block">
                        Registrar Abono (se sumará automáticamente al Balance real)
                      </strong>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="number"
                          min="1"
                          max={saldo}
                          placeholder="Monto del abono"
                          value={montoAbono}
                          onChange={(e) => setMontoAbono(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-outline-variant bg-white font-bold"
                        />
                        <select
                          value={metodoAbono}
                          onChange={(e) => setMetodoAbono(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-outline-variant bg-white"
                        >
                          {METODOS_PAGO.filter((m) => m.id!=='credito').map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Nota (ej. SINPE #4821)"
                          value={notaAbono}
                          onChange={(e) => setNotaAbono(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-outline-variant bg-white"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={procesandoAbono}
                          onClick={() => handleConfirmarAbono(d)}
                          className="px-4 py-1.5 rounded-full bg-[#137333] text-white font-bold cursor-pointer"
                        >
                          {procesandoAbono?'Registrando...' :'Confirmar Abono'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setAbonoActivoId(null)}
                          className="px-3 py-1.5 rounded-full border border-outline-variant font-bold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Historial de abonos */}
                  {Array.isArray(d.historial_abonos) && d.historial_abonos.length > 0 && (
                    <div className="pt-2 border-t border-outline-variant/50 space-y-1">
                      <span className="text-[11px] font-bold text-on-surface-variant block">
                        Historial de abonos ({d.historial_abonos.length}):
                      </span>
                      {d.historial_abonos.map((ab, i) => (
                        <div
                          key={i}
                          className="flex justify-between text-[11px] bg-surface-container-low px-2.5 py-1 rounded-lg"
                        >
                          <span>
                            {ab.fecha} • {labelMetodoPago(ab.metodo)} {ab.nota? `(${ab.nota})` :''}
                          </span>
                          <strong className="text-[#137333]">{formatMoney(ab.monto, moneda)}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
}
