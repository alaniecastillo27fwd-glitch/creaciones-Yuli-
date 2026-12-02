import { useMemo } from'react';
import { formatMoney, labelMetodoPago, descargarCSV, imprimirTicketHtml } from'./gestionUtils';

const DIAS_SEMANA = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

export default function EstadisticasReportesTab({
  sucursal,
  transacciones,
  productosPos,
  deudas
}) {
  const moneda = sucursal?.moneda ||'CRC';

  const stats = useMemo(() => {
    let totalVentas = 0;
    let totalGastos = 0;
    const gastosPorCat = {};
    const ventasPorMetodo = {};
    const ventasPorProducto = {};
    const ventasPorDia = [0, 0, 0, 0, 0, 0, 0];
    const ventasPorEmpleado = {};

    transacciones.forEach((tx) => {
      const monto = Number(tx.monto_cobrado_crc || 0);
      if (tx.tipo ==='venta') {
        totalVentas += monto;
        const diaIdx = new Date(tx.fecha_transaccion).getDay();
        ventasPorDia[diaIdx] += Number(tx.total_crc || 0);

        const emp = tx.empleado_nombre ||'Sin asignar';
        ventasPorEmpleado[emp] = (ventasPorEmpleado[emp] || 0) + Number(tx.total_crc || 0);

        (tx.pagos_detalle || []).forEach((p) => {
          ventasPorMetodo[p.metodo] = (ventasPorMetodo[p.metodo] || 0) + Number(p.monto || 0);
        });

        (tx.items || []).forEach((it) => {
          const nombre = it.nombre ||'Producto';
          if (!ventasPorProducto[nombre]) {
            ventasPorProducto[nombre] = { nombre, unidades: 0, ingresos: 0 };
          }
          ventasPorProducto[nombre].unidades += Number(it.cantidad || 1);
          ventasPorProducto[nombre].ingresos +=
            Number(it.precio_unitario || 0) * Number(it.cantidad || 1);
        });
      } else {
        totalGastos += monto;
        const cat = tx.categoria ||'Otros';
        gastosPorCat[cat] = (gastosPorCat[cat] || 0) + monto;
      }
    });

    const topProductos = Object.values(ventasPorProducto).sort((a, b) => b.unidades - a.unidades);
    const vendidosSet = new Set(topProductos.map((p) => p.nombre));
    const bajaRotacion = productosPos.filter((p) =>!vendidosSet.has(p.nombre));

    return {
      totalVentas,
      totalGastos,
      utilidad: totalVentas - totalGastos,
      gastosPorCat: Object.entries(gastosPorCat).sort((a, b) => b[1] - a[1]),
      ventasPorMetodo: Object.entries(ventasPorMetodo).sort((a, b) => b[1] - a[1]),
      topProductos,
      bajaRotacion,
      ventasPorDia,
      maxDia: Math.max(1,...ventasPorDia),
      ventasPorEmpleado: Object.entries(ventasPorEmpleado).sort((a, b) => b[1] - a[1])
    };
  }, [transacciones, productosPos]);

  const exportarBalanceCSV = () => {
    descargarCSV(
      `balance_${sucursal?.tienda_slug ||'creaciones_yuli'}.csv`,
      ['Fecha','Comprobante','Tipo','Categoria','Concepto','Cliente','Empleado','Total','Cobrado'],
      transacciones.map((t) => [
        new Date(t.fecha_transaccion).toLocaleString('es-CR'),
        t.numero_comprobante,
        t.tipo,
        t.categoria,
        t.concepto,
        t.cliente_nombre ||'',
        t.empleado_nombre,
        t.total_crc,
        t.monto_cobrado_crc
      ])
    );
  };

  const exportarInventarioCSV = () => {
    descargarCSV(
      `inventario_pos_${sucursal?.tienda_slug ||'creaciones_yuli'}.csv`,
      ['ID','Producto','Categoria','CodigoBarras','Costo','PrecioVenta','Stock','Minimo'],
      productosPos.map((p) => [
        p.id_producto_pos,
        p.nombre,
        p.categoria,
        p.codigo_barras ||'',
        p.precio_compra_crc,
        p.precio_venta_crc,
        p.stock_actual,
        p.stock_minimo
      ])
    );
  };

  const exportarDeudasCSV = () => {
    descargarCSV(
      `deudas_${sucursal?.tienda_slug ||'creaciones_yuli'}.csv`,
      ['Tipo','Contraparte','Telefono','Concepto','Total','Abonado','SaldoPendiente','Estado','Vencimiento'],
      deudas.map((d) => [
        d.tipo,
        d.contraparte_nombre,
        d.contraparte_telefono ||'',
        d.concepto,
        d.monto_total_crc,
        d.monto_abonado_crc,
        Math.max(0, Number(d.monto_total_crc) - Number(d.monto_abonado_crc)),
        d.estado,
        d.fecha_vencimiento ||''
      ])
    );
  };

  const imprimirReportePDF = () => {
    imprimirTicketHtml(
      `Reporte Financiero - ${sucursal?.nombre ||'Creaciones Yuli'}`,
      `
        <div class="center">
          <h2>${sucursal?.nombre ||'Creaciones Yuli'}</h2>
          <p class="bold">REPORTE FINANCIERO GENERAL</p>
          <p>Generado: ${new Date().toLocaleString('es-CR')}</p>
        </div>
        <div class="line"></div>
        <div class="row"><span>Ingresos Cobrados:</span><span class="bold">${formatMoney(stats.totalVentas, moneda)}</span></div>
        <div class="row"><span>Gastos Pagados:</span><span class="bold">${formatMoney(stats.totalGastos, moneda)}</span></div>
        <div class="row bold"><span>UTILIDAD NETA:</span><span>${formatMoney(stats.utilidad, moneda)}</span></div>
        <div class="line"></div>
        <p class="bold">Ventas por Método de Pago:</p>
        ${stats.ventasPorMetodo
         .map(([m, v]) => `<div class="row"><span>${labelMetodoPago(m)}</span><span>${formatMoney(v, moneda)}</span></div>`)
         .join('')}
        <div class="line"></div>
        <p class="bold">Top Productos Más Vendidos:</p>
        ${stats.topProductos
         .slice(0, 5)
         .map((p) => `<div class="row"><span>${p.unidades}x ${p.nombre}</span><span>${formatMoney(p.ingresos, moneda)}</span></div>`)
         .join('')}
        <div class="line"></div>
        <p class="bold">Gastos por Categoría:</p>
        ${stats.gastosPorCat
         .map(([c, v]) => `<div class="row"><span>${c}</span><span>${formatMoney(v, moneda)}</span></div>`)
         .join('')}
      `
    );
  };

  return (
    <div className="space-y-6">
      {/* Barra de Descarga de Reportes (Excel CSV + PDF) */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-on-surface mb-0">
            Estadísticas, Rotación y Reportes Descargables
          </h3>
          <p className="text-xs text-on-surface-variant mb-0">
            Analiza rentabilidad por día, gastos por categoría, desempeño por empleado y exporta en Excel o PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportarBalanceCSV}
            className="px-3.5 py-2 rounded-full bg-[#137333] text-white text-xs font-bold cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">table_view</span>
            <span>Balance Excel</span>
          </button>
          <button
            type="button"
            onClick={exportarInventarioCSV}
            className="px-3.5 py-2 rounded-full bg-primary text-white text-xs font-bold cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">inventory</span>
            <span>Inventario Excel</span>
          </button>
          <button
            type="button"
            onClick={exportarDeudasCSV}
            className="px-3.5 py-2 rounded-full bg-secondary text-white text-xs font-bold cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">receipt</span>
            <span>Deudas Excel</span>
          </button>
          <button
            type="button"
            onClick={imprimirReportePDF}
            className="px-3.5 py-2 rounded-full border border-primary text-primary hover:bg-primary hover:text-white text-xs font-bold cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
            <span>Imprimir / PDF</span>
          </button>
        </div>
      </div>

      {/* Grilla de Analíticas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Días más rentables */}
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm">
          <h4 className="text-sm font-bold text-on-surface mb-3">Días Más Rentables de la Semana</h4>
          <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4">
            {DIAS_SEMANA.map((dia, i) => {
              const val = stats.ventasPorDia[i];
              const pct = Math.max(8, Math.round((val / stats.maxDia) * 100));
              return (
                <div key={dia} className="flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] font-bold text-on-surface-variant">
                    {val > 0? formatMoney(val, moneda) :''}
                  </span>
                  <div
                    className="w-full rounded-t-lg bg-primary/80 transition-all"
                    style={{ height: `${val > 0? pct : 6}%` }}
                  />
                  <span className="text-[11px] font-bold text-on-surface">{dia}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Gastos por Categoría */}
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm space-y-3">
          <h4 className="text-sm font-bold text-on-surface mb-0">Distribución de Gastos por Categoría</h4>
          {stats.gastosPorCat.length === 0? (
            <p className="text-xs text-on-surface-variant">Sin gastos registrados aún.</p>
          ) : (
            stats.gastosPorCat.map(([cat, val]) => {
              const pct = stats.totalGastos > 0? Math.round((val / stats.totalGastos) * 100) : 0;
              return (
                <div key={cat} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold">{cat}</span>
                    <strong>
                      {formatMoney(val, moneda)} ({pct}%)
                    </strong>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div className="h-full bg-[#c5221f]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* Top Productos Más Vendidos vs Baja Rotación */}
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm space-y-3">
          <h4 className="text-sm font-bold text-on-surface mb-0">
            Top Productos Más Vendidos & Baja Rotación
          </h4>
          {stats.topProductos.length === 0? (
            <p className="text-xs text-on-surface-variant">Registra ventas en el Punto de Venta para medir rotación.</p>
          ) : (
            <div className="space-y-2">
              {stats.topProductos.slice(0, 5).map((p, idx) => (
                <div
                  key={p.nombre}
                  className="flex items-center justify-between text-xs bg-[#e6f4ea]/60 px-3 py-2 rounded-xl"
                >
                  <span className="font-bold">
                    #{idx + 1} {p.nombre}
                  </span>
                  <span className="text-[#137333] font-bold">
                    {p.unidades} uds • {formatMoney(p.ingresos, moneda)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {stats.bajaRotacion.length > 0 && (
            <div className="pt-2 border-t border-outline-variant/60">
              <span className="text-[11px] font-bold text-tertiary block mb-1">
                Productos sin ventas aún (baja rotación en bodega):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {stats.bajaRotacion.map((p) => (
                  <span
                    key={p.id_producto_pos}
                    className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-tertiary text-[11px] font-semibold"
                  >
                    {p.nombre} ({Number(p.stock_actual)} uds)
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Ventas por Método de Pago y por Empleado */}
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm space-y-4">
          <div>
            <h4 className="text-sm font-bold text-on-surface mb-2">Ventas por Método de Pago</h4>
            <div className="space-y-1.5">
              {stats.ventasPorMetodo.map(([met, val]) => (
                <div
                  key={met}
                  className="flex justify-between text-xs bg-surface-container-low px-3 py-1.5 rounded-lg"
                >
                  <span className="font-semibold">{labelMetodoPago(met)}</span>
                  <strong className="text-primary">{formatMoney(val, moneda)}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-outline-variant/60">
            <h4 className="text-sm font-bold text-on-surface mb-2">Rendimiento por Empleado</h4>
            <div className="space-y-1.5">
              {stats.ventasPorEmpleado.map(([emp, val]) => (
                <div
                  key={emp}
                  className="flex justify-between text-xs bg-primary-fixed/40 px-3 py-1.5 rounded-lg"
                >
                  <span className="font-semibold">{emp}</span>
                  <strong className="text-[#137333]">{formatMoney(val, moneda)}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
