import { useState, useMemo } from'react';
import {
  CATEGORIAS_GASTO,
  METODOS_PAGO,
  formatMoney,
  labelMetodoPago
} from'./gestionUtils';

export default function BalanceCajaTab({
  sucursal,
  transacciones,
  cierresCaja,
  proveedores,
  empleados,
  onRegistrarTransaccion,
  onEliminarTransaccion,
  onAbrirCaja,
  onCerrarCaja,
  onVerTicket
}) {
  const moneda = sucursal?.moneda ||'CRC';

  // Filtro temporal estilo Treinta (Día / Semana / Mes / Todo / Personalizado)
  const [periodo, setPeriodo] = useState('mes');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');

  // Formulario "+ Nueva Transacción" (Venta Rápida o Gasto Categorizado)
  const [modoTx, setModoTx] = useState('gasto');
  const [concepto, setConcepto] = useState('');
  const [categoria, setCategoria] = useState(CATEGORIAS_GASTO[0]);
  const [monto, setMonto] = useState('');
  const [metodo, setMetodo] = useState('efectivo');
  const [clienteNombre, setClienteNombre] = useState('');
  const [idProveedor, setIdProveedor] = useState('');
  const [empleadoNombre, setEmpleadoNombre] = useState('Yuliana Morales (Admin)');
  const [notas, setNotas] = useState('');
  const [guardandoTx, setGuardandoTx] = useState(false);

  // Estado Apertura / Cierre (Arqueo) de Caja
  const [montoInicialCaja, setMontoInicialCaja] = useState('15000');
  const [efectivoContado, setEfectivoContado] = useState('');
  const [obsCaja, setObsCaja] = useState('');
  const [procesandoCaja, setProcesandoCaja] = useState(false);

  const cajaAbierta = useMemo(
    () => cierresCaja.find((c) => c.estado ==='abierta') || null,
    [cierresCaja]
  );

  const transaccionesFiltradas = useMemo(() => {
    const ahora = new Date();
    const hoyInicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()).getTime();
    const hace7Dias = hoyInicio - 6 * 86400000;
    const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1).getTime();

    return transacciones.filter((tx) => {
      if (filtroTipo!=='todos' && tx.tipo!== filtroTipo) return false;
      const ms = new Date(tx.fecha_transaccion).getTime();
      if (periodo ==='hoy' && ms < hoyInicio) return false;
      if (periodo ==='semana' && ms < hace7Dias) return false;
      if (periodo ==='mes' && ms < inicioMes) return false;
      if (periodo ==='personalizado') {
        if (fechaDesde && ms < new Date(`${fechaDesde}T00:00:00`).getTime()) return false;
        if (fechaHasta && ms > new Date(`${fechaHasta}T23:59:59`).getTime()) return false;
      }
      return true;
    });
  }, [transacciones, periodo, fechaDesde, fechaHasta, filtroTipo]);

  // Criterio de caja real (solo dinero efectivamente cobrado/pagado)
  const resumenPeriodo = useMemo(() => {
    let ingresos = 0;
    let egresos = 0;
    let ventasCreditoPendiente = 0;
    const porMetodo = { efectivo: 0, sinpe_movil: 0, transferencia: 0, tarjeta: 0 };

    transaccionesFiltradas.forEach((tx) => {
      const cobrado = Number(tx.monto_cobrado_crc || 0);
      const total = Number(tx.total_crc || 0);
      if (tx.tipo ==='venta') {
        ingresos += cobrado;
        ventasCreditoPendiente += Math.max(0, total - cobrado);
        (tx.pagos_detalle || []).forEach((p) => {
          if (porMetodo[p.metodo]!== undefined) porMetodo[p.metodo] += Number(p.monto || 0);
        });
      } else {
        egresos += cobrado;
      }
    });

    return {
      ingresos,
      egresos,
      utilidad: ingresos - egresos,
      ventasCreditoPendiente,
      porMetodo
    };
  }, [transaccionesFiltradas]);

  // Cálculo en vivo de caja abierta del turno actual
  const arqueoVivo = useMemo(() => {
    if (!cajaAbierta) return null;
    const inicioMs = new Date(cajaAbierta.fecha_apertura).getTime();
    let vEfectivo = 0;
    let vSinpe = 0;
    let vTransf = 0;
    let vTarjeta = 0;
    let gEfectivo = 0;
    let gTotal = 0;

    transacciones.forEach((tx) => {
      if (new Date(tx.fecha_transaccion).getTime() < inicioMs) return;
      const pagos = Array.isArray(tx.pagos_detalle)? tx.pagos_detalle : [];
      if (tx.tipo ==='venta') {
        pagos.forEach((p) => {
          const m = Number(p.monto || 0);
          if (p.metodo ==='efectivo') vEfectivo += m;
          else if (p.metodo ==='sinpe_movil') vSinpe += m;
          else if (p.metodo ==='transferencia') vTransf += m;
          else if (p.metodo ==='tarjeta') vTarjeta += m;
        });
      } else {
        gTotal += Number(tx.monto_cobrado_crc || tx.total_crc || 0);
        pagos.forEach((p) => {
          if (p.metodo ==='efectivo') gEfectivo += Number(p.monto || 0);
        });
      }
    });

    const esperadoEfectivo = Math.max(0, Number(cajaAbierta.monto_inicial_crc) + vEfectivo - gEfectivo);
    const contadoNum = efectivoContado ===''? null : Number(efectivoContado);
    const diferencia = contadoNum!== null? contadoNum - esperadoEfectivo : null;

    return {
      esperadoEfectivo,
      vSinpe,
      vTransf,
      vTarjeta,
      gTotal,
      diferencia
    };
  }, [cajaAbierta, transacciones, efectivoContado]);

  const handleSubmitTransaccion = async (e) => {
    e.preventDefault();
    if (!concepto.trim() || Number(monto) <= 0) return;
    setGuardandoTx(true);
    try {
      await onRegistrarTransaccion({
        tipo: modoTx,
        categoria: modoTx ==='gasto'? categoria :'Venta Rápida',
        concepto: concepto.trim(),
        cliente_nombre: modoTx ==='venta'? clienteNombre.trim() || null : null,
        id_proveedor: modoTx ==='gasto' && idProveedor? Number(idProveedor) : null,
        empleado_nombre: empleadoNombre,
        subtotal_crc: Number(monto),
        pagos_detalle: [{ metodo, monto: Number(monto) }],
        notas: notas.trim()
      });
      setConcepto('');
      setMonto('');
      setClienteNombre('');
      setNotas('');
    } finally {
      setGuardandoTx(false);
    }
  };

  const handleAbrirTurno = async (e) => {
    e.preventDefault();
    setProcesandoCaja(true);
    try {
      await onAbrirCaja({
        monto_inicial_crc: Number(montoInicialCaja || 0),
        responsable: empleadoNombre,
        observaciones: obsCaja.trim()
      });
      setObsCaja('');
    } finally {
      setProcesandoCaja(false);
    }
  };

  const handleCerrarTurno = async (e) => {
    e.preventDefault();
    if (!cajaAbierta || efectivoContado ==='') return;
    setProcesandoCaja(true);
    try {
      await onCerrarCaja(cajaAbierta.id_cierre, {
        efectivo_contado_crc: Number(efectivoContado),
        observaciones: obsCaja.trim()
      });
      setEfectivoContado('');
      setObsCaja('');
    } finally {
      setProcesandoCaja(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Barra de filtros temporales + KPIs de criterio de caja */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-on-surface mb-0">
              Balance Financiero (Criterio de Caja Real)
            </h3>
            <p className="text-xs text-on-surface-variant mb-0">
              Solo contabiliza ingresos cobrados y gastos pagados; las ventas al crédito no inflan la utilidad hasta recibir abono.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id:'hoy', label:'Hoy' },
              { id:'semana', label:'7 días' },
              { id:'mes', label:'Este mes' },
              { id:'todo', label:'Todo' },
              { id:'personalizado', label:'Rango' }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriodo(p.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  periodo === p.id
                   ?'bg-primary text-white'
                    :'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {periodo ==='personalizado' && (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="font-bold">
              Desde:{''}
              <input
                type="date"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
                className="ml-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface"
              />
            </label>
            <label className="font-bold">
              Hasta:{''}
              <input
                type="date"
                value={fechaHasta}
                onChange={(e) => setFechaHasta(e.target.value)}
                className="ml-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface"
              />
            </label>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-[#e6f4ea] border border-[#137333]/20">
            <span className="text-[11px] font-bold uppercase text-[#137333]">Ingresos Cobrados</span>
            <p className="text-2xl font-extrabold text-[#137333] mb-0 mt-1">
              {formatMoney(resumenPeriodo.ingresos, moneda)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#fce8e6] border border-[#c5221f]/20">
            <span className="text-[11px] font-bold uppercase text-[#c5221f]">Gastos Operativos</span>
            <p className="text-2xl font-extrabold text-[#c5221f] mb-0 mt-1">
              {formatMoney(resumenPeriodo.egresos, moneda)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-primary-fixed border border-primary/20">
            <span className="text-[11px] font-bold uppercase text-primary">Utilidad Neta Real</span>
            <p className="text-2xl font-extrabold text-primary mb-0 mt-1">
              {formatMoney(resumenPeriodo.utilidad, moneda)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-tertiary-fixed border border-tertiary/20">
            <span className="text-[11px] font-bold uppercase text-tertiary">Ventas a Crédito (No cobrado)</span>
            <p className="text-2xl font-extrabold text-tertiary mb-0 mt-1">
              {formatMoney(resumenPeriodo.ventasCreditoPendiente, moneda)}
            </p>
          </div>
        </div>
      </div>

      {/* Grid: + Nueva Transacción | Apertura y Cierre (Arqueo) de Caja */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* + Nueva Transacción (Venta Rápida o Gasto Categorizado) */}
        <section className="lg:col-span-6 bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h4 className="text-base font-bold text-on-surface mb-0 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-secondary">add_circle</span>
              <span>+ Nueva Transacción Rápida</span>
            </h4>
            <div className="flex rounded-full bg-surface-container p-1">
              <button
                type="button"
                onClick={() => setModoTx('venta')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  modoTx ==='venta'?'bg-[#137333] text-white' :'text-on-surface-variant'
                }`}
              >
                + Venta
              </button>
              <button
                type="button"
                onClick={() => setModoTx('gasto')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  modoTx ==='gasto'?'bg-[#c5221f] text-white' :'text-on-surface-variant'
                }`}
              >
                − Gasto
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmitTransaccion} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-on-surface mb-1">Concepto *</label>
              <input
                type="text"
                required
                placeholder={
                  modoTx ==='venta'
                   ?'Ej. Venta directa de topper y globos'
                    :'Ej. Recibo de luz, silicón o mensajería'
                }
                value={concepto}
                onChange={(e) => setConcepto(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">
                  Monto ({moneda}) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="Ej. 8500"
                  value={monto}
                  onChange={(e) => setMonto(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">Método de pago</label>
                <select
                  value={metodo}
                  onChange={(e) => setMetodo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
                >
                  {METODOS_PAGO.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {modoTx ==='gasto'? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1">Categoría de gasto</label>
                    <select
                      value={categoria}
                      onChange={(e) => setCategoria(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
                    >
                      {CATEGORIAS_GASTO.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1">Proveedor (opcional)</label>
                    <select
                      value={idProveedor}
                      onChange={(e) => setIdProveedor(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
                    >
                      <option value="">Sin proveedor específico</option>
                      {proveedores.map((p) => (
                        <option key={p.id_proveedor} value={p.id_proveedor}>
                          {p.nombre_comercial}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1">Cliente (opcional)</label>
                    <input
                      type="text"
                      placeholder="Nombre del cliente"
                      value={clienteNombre}
                      onChange={(e) => setClienteNombre(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1">Atendido por</label>
                    <select
                      value={empleadoNombre}
                      onChange={(e) => setEmpleadoNombre(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
                    >
                      <option value="Yuliana Morales (Admin)">Yuliana Morales (Admin)</option>
                      {empleados.map((emp) => (
                        <option key={emp.id_empleado} value={emp.nombre}>
                          {emp.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface mb-1">Notas</label>
              <input
                type="text"
                placeholder="Detalle o comprobante de referencia..."
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={guardandoTx}
              className={`w-full py-2.5 rounded-full text-white text-xs font-bold shadow-sm cursor-pointer ${
                modoTx ==='venta'
                 ?'bg-[#137333] hover:bg-[#0f5c28]'
                  :'bg-[#c5221f] hover:bg-[#9e1b18]'
              }`}
            >
              {guardandoTx
               ?'Guardando...'
                : modoTx ==='venta'
                 ?'Registrar Ingreso / Venta'
                  :'Registrar Gasto en Balance'}
            </button>
          </form>
        </section>

        {/* Apertura y Cierre (Arqueo) de Caja por Turno */}
        <section className="lg:col-span-6 bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base font-bold text-on-surface mb-0 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary">point_of_sale</span>
              <span>Caja Virtual y Arqueo por Turno</span>
            </h4>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                cajaAbierta
                 ?'bg-[#e6f4ea] text-[#137333]'
                  :'bg-surface-container text-on-surface-variant'
              }`}
            >
              {cajaAbierta?'● Turno Abierto' :'○ Caja Cerrada'}
            </span>
          </div>

          {cajaAbierta && arqueoVivo? (
            <form onSubmit={handleCerrarTurno} className="space-y-3">
              <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Base inicial en efectivo:</span>
                  <strong>{formatMoney(cajaAbierta.monto_inicial_crc, moneda)}</strong>
                </div>
                <div className="flex justify-between text-[#137333]">
                  <span>Efectivo esperado en caja:</span>
                  <strong className="text-sm">{formatMoney(arqueoVivo.esperadoEfectivo, moneda)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>SINPE Móvil recibido:</span>
                  <strong>{formatMoney(arqueoVivo.vSinpe, moneda)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Transferencias recibidas:</span>
                  <strong>{formatMoney(arqueoVivo.vTransf, moneda)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Tarjeta / Datáfono:</span>
                  <strong>{formatMoney(arqueoVivo.vTarjeta, moneda)}</strong>
                </div>
                <div className="flex justify-between text-[#c5221f] pt-1 border-t border-outline-variant/60">
                  <span>Gastos del turno:</span>
                  <strong>−{formatMoney(arqueoVivo.gTotal, moneda)}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">
                    Efectivo físico contado ({moneda}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="Cuenta los billetes/monedas..."
                    value={efectivoContado}
                    onChange={(e) => setEfectivoContado(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">
                    Observaciones de cierre
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Cierre turno tarde sin novedad"
                    value={obsCaja}
                    onChange={(e) => setObsCaja(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
                  />
                </div>
              </div>

              {arqueoVivo.diferencia!== null && (
                <div
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                    arqueoVivo.diferencia === 0
                     ?'bg-[#e6f4ea] text-[#137333]'
                      : arqueoVivo.diferencia > 0
                       ?'bg-primary-fixed text-primary'
                        :'bg-[#fce8e6] text-[#c5221f]'
                  }`}
                >
                  {arqueoVivo.diferencia === 0
                   ?'Caja cuadrada exactamente (₡0 de diferencia)'
                    : arqueoVivo.diferencia > 0
                     ? `Sobrante detectado: +${formatMoney(arqueoVivo.diferencia, moneda)}`
                      : `Faltante detectado: -${formatMoney(Math.abs(arqueoVivo.diferencia), moneda)}`}
                </div>
              )}

              <button
                type="submit"
                disabled={procesandoCaja}
                className="w-full py-2.5 rounded-full bg-primary text-white text-xs font-bold shadow-sm hover:bg-primary-container cursor-pointer"
              >
                {procesandoCaja?'Cerrando turno...' :'Cerrar Caja y Guardar Arqueo'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAbrirTurno} className="space-y-3">
              <p className="text-xs text-on-surface-variant mb-0">
                Inicia un turno registrando el efectivo base en caja para controlar cada entrada y salida del día.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">
                    Monto inicial en efectivo ({moneda}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={montoInicialCaja}
                    onChange={(e) => setMontoInicialCaja(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">Notas de apertura</label>
                  <input
                    type="text"
                    placeholder="Ej. Fondo para vueltos"
                    value={obsCaja}
                    onChange={(e) => setObsCaja(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={procesandoCaja}
                className="w-full py-2.5 rounded-full bg-[#137333] text-white text-xs font-bold shadow-sm hover:bg-[#0f5c28] cursor-pointer"
              >
                {procesandoCaja?'Abriendo caja...' :'Abrir Turno de Caja'}
              </button>
            </form>
          )}

          {/* Historial reciente de cierres */}
          {cierresCaja.filter((c) => c.estado ==='cerrada').length > 0 && (
            <div className="pt-2 border-t border-outline-variant/60 space-y-1.5">
              <strong className="text-xs text-on-surface block">Últimos cierres registrados:</strong>
              {cierresCaja
               .filter((c) => c.estado ==='cerrada')
               .slice(0, 3)
               .map((c) => (
                  <div
                    key={c.id_cierre}
                    className="flex items-center justify-between text-[11px] bg-surface-container-low px-3 py-1.5 rounded-lg"
                  >
                    <span>
                      {new Date(c.fecha_cierre).toLocaleDateString('es-CR')} • Contado:{''}
                      <strong>{formatMoney(c.efectivo_contado_crc, moneda)}</strong>
                    </span>
                    <span
                      className={`font-bold ${
                        Number(c.diferencia_crc) === 0
                         ?'text-[#137333]'
                          : Number(c.diferencia_crc) < 0
                           ?'text-[#c5221f]'
                            :'text-primary'
                      }`}
                    >
                      Dif: {formatMoney(c.diferencia_crc, moneda)}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>

      {/* Historial de Transacciones */}
      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant overflow-hidden shadow-sm">
        <div className="p-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-on-surface mb-0">
            Movimientos de Caja ({transaccionesFiltradas.length})
          </h4>
          <div className="flex gap-1.5">
            {['todos','venta','gasto'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFiltroTipo(t)}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  filtroTipo === t
                   ?'bg-secondary text-white'
                    :'bg-surface-container text-on-surface-variant'
                }`}
              >
                {t ==='todos'?'Todos' : t ==='venta'?'Solo Ventas' :'Solo Gastos'}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-primary-container text-on-primary-container uppercase text-[11px]">
                <th className="py-3 px-4">Fecha / Ref</th>
                <th className="py-3 px-4">Concepto y Categoría</th>
                <th className="py-3 px-4">Métodos de Pago</th>
                <th className="py-3 px-4">Total / Cobrado</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {transaccionesFiltradas.length === 0? (
                <tr>
                  <td colSpan="5" className="py-6 text-center text-on-surface-variant">
                    No hay movimientos en el período seleccionado.
                  </td>
                </tr>
              ) : (
                transaccionesFiltradas.map((tx) => (
                  <tr key={tx.id_transaccion} className="hover:bg-surface-container-low/50">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-bold text-on-surface">{tx.numero_comprobante}</div>
                      <div className="text-[11px] text-on-surface-variant">
                        {new Date(tx.fecha_transaccion).toLocaleDateString('es-CR')}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-on-surface">{tx.concepto}</div>
                      <div className="text-[11px] text-on-surface-variant">
                        {tx.categoria} {tx.cliente_nombre? `• ${tx.cliente_nombre}` :''} •{''}
                        {tx.empleado_nombre}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {(tx.pagos_detalle || []).map((p, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-full bg-surface-container text-[11px] font-semibold whitespace-nowrap"
                          >
                            {labelMetodoPago(p.metodo)}: {formatMoney(p.monto, moneda)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`font-extrabold text-sm ${
                          tx.tipo ==='venta'?'text-[#137333]' :'text-[#c5221f]'
                        }`}
                      >
                        {tx.tipo ==='venta'?'+' :'−'}
                        {formatMoney(tx.total_crc, moneda)}
                      </span>
                      {Number(tx.monto_cobrado_crc) < Number(tx.total_crc) && (
                        <div className="text-[10px] text-tertiary font-bold">
                          Cobrado: {formatMoney(tx.monto_cobrado_crc, moneda)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      {tx.tipo ==='venta' && (
                        <button
                          type="button"
                          onClick={() => onVerTicket(tx)}
                          className="text-primary font-bold hover:underline cursor-pointer"
                        >
                          Ticket
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEliminarTransaccion(tx)}
                        className="text-[#c5221f] font-bold hover:underline cursor-pointer"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
