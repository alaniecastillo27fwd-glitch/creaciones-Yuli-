import { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../../services/api';
import FeedbackBanner from '../FeedbackBanner';
import ConfirmDeleteModal from '../ConfirmDeleteModal';
import TicketComprobanteModal from './TicketComprobanteModal';
import BalanceCajaTab from './BalanceCajaTab';
import PosVentasTab from './PosVentasTab';
import ProductosRecetasTab from './ProductosRecetasTab';
import DeudasTab from './DeudasTab';
import TiendaVirtualTab from './TiendaVirtualTab';
import ClientesProveedoresTab from './ClientesProveedoresTab';
import EmpleadosSucursalesTab from './EmpleadosSucursalesTab';
import EstadisticasReportesTab from './EstadisticasReportesTab';
import { formatMoney } from './gestionUtils';

const SUBTABS = [
  { id: 'cotizaciones_clientes', label: 'Cotizaciones Clientes', icon: 'request_quote' },
  { id: 'balance_caja', label: 'Balance y Caja', icon: 'account_balance_wallet' },
  { id: 'pos', label: 'Punto de Venta', icon: 'point_of_sale' },
  { id: 'productos_recetas', label: 'Productos y Recetas', icon: 'category' },
  { id: 'deudas', label: 'Deudas y Fiados', icon: 'payments' },
  { id: 'tienda_virtual', label: 'Tienda Virtual', icon: 'storefront' },
  { id: 'crm', label: 'Clientes y Proveedores', icon: 'groups' },
  { id: 'empleados_sucursales', label: 'Empleados y Sucursales', icon: 'badge' },
  { id: 'reportes', label: 'Estadísticas y Reportes', icon: 'bar_chart' }
];

export default function TreintaGestionHub({ renderCotizacionesClientes, totalCotizaciones }) {
  const [subTab, setSubTab] = useState('cotizaciones_clientes');
  const [sucursalId, setSucursalId] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const [datos, setDatos] = useState({
    sucursales: [],
    productos_pos: [],
    transacciones: [],
    deudas: [],
    cierres_caja: [],
    empleados: [],
    clientes_crm: [],
    proveedores: [],
    insumos_inventario: []
  });

  const [cotizacionParaPos, setCotizacionParaPos] = useState(null);
  const [ticketActivo, setTicketActivo] = useState(null);
  const [alertaEliminar, setAlertaEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const cargarDatos = useCallback(async (idSuc = sucursalId) => {
    setCargando(true);
    try {
      const res = await api.get(`/gestion/bootstrap?id_sucursal=${idSuc}`);
      if (res.data?.data) {
        setDatos(res.data.data);
      }
    } catch (error) {
      setFeedback({
        tipo: 'error',
        titulo: 'Error cargando el Sistema de Gestión',
        mensaje:
          error.response?.data?.mensaje ||
          'No pudimos cargar la información en este momento. Intenta sincronizar nuevamente.'
      });
    } finally {
      setCargando(false);
    }
  }, [sucursalId]);

  useEffect(() => {
    cargarDatos(sucursalId);
  }, [sucursalId, cargarDatos]);

  const sucursalActual = useMemo(
    () =>
      datos.sucursales.find((s) => s.id_sucursal === sucursalId) ||
      datos.sucursales[0] || { id_sucursal: 1, nombre: 'Taller Principal', moneda: 'CRC' },
    [datos.sucursales, sucursalId]
  );

  // KPIs globales rápidos en cabecera
  const kpis = useMemo(() => {
    let ingresos = 0;
    let gastos = 0;
    datos.transacciones.forEach((tx) => {
      const m = Number(tx.monto_cobrado_crc || 0);
      if (tx.tipo === 'venta') ingresos += m;
      else gastos += m;
    });
    let porCobrar = 0;
    let porPagar = 0;
    datos.deudas.forEach((d) => {
      const saldo = Math.max(0, Number(d.monto_total_crc) - Number(d.monto_abonado_crc));
      if (d.tipo === 'por_cobrar') porCobrar += saldo;
      else porPagar += saldo;
    });
    const alertasStock = datos.productos_pos.filter(
      (p) => Number(p.stock_actual) <= Number(p.stock_minimo)
    ).length;

    return { utilidad: ingresos - gastos, porCobrar, porPagar, alertasStock };
  }, [datos]);

  // Acción genérica con feedback y recarga
  const ejecutarAccion = async (fn, tituloExito) => {
    setFeedback(null);
    try {
      const res = await fn();
      await cargarDatos(sucursalId);
      setFeedback({
        tipo: 'exito',
        titulo: tituloExito,
        mensaje: res?.data?.mensaje || 'Cambio guardado correctamente.'
      });
      return res?.data;
    } catch (error) {
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudo completar la operación',
        mensaje: error.response?.data?.mensaje || 'No se pudo completar la acción. Intenta de nuevo.'
      });
      return null;
    }
  };

  // Eliminación protegida por Alerta de Seguridad (ConfirmDeleteModal)
  const confirmarEliminacion = async () => {
    if (!alertaEliminar) return;
    setEliminando(true);
    try {
      await api.delete(alertaEliminar.endpoint);
      await cargarDatos(sucursalId);
      setFeedback({
        tipo: 'info',
        titulo: alertaEliminar.tituloExito || 'Registro eliminado',
        mensaje: `Se eliminó "${alertaEliminar.elemento}".`
      });
      setAlertaEliminar(null);
    } catch (error) {
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudo eliminar el registro',
        mensaje: error.response?.data?.mensaje || 'Intenta nuevamente.'
      });
    } finally {
      setEliminando(false);
    }
  };

  const abrirCobroEnPos = (cotizacion) => {
    setCotizacionParaPos(cotizacion);
    setSubTab('pos');
  };

  return (
    <div className="space-y-5">
      {/* Cabecera del Sistema Integral de Gestión de Negocios (estilo Treinta) */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-secondary text-white flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-2xl">store</span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-on-surface mb-0">
                  Centro de Cotizaciones y Gestión de Negocio
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[#e6f4ea] text-[#137333] text-[11px] font-bold">
                  ● Sincronizado
                </span>
              </div>
              <p className="text-xs text-on-surface-variant mb-0">
                Cotizaciones, ventas, balance, caja, recetas, deudas, tienda virtual, clientes, proveedores, empleados y reportes en un solo lugar.
              </p>
            </div>
          </div>

          {/* Selector Multi-Sucursal / Multi-Negocio */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sucursalId}
              onChange={(e) => setSucursalId(Number(e.target.value))}
              className="px-3.5 py-2 rounded-full border border-primary/40 bg-primary-fixed/40 text-primary text-xs font-bold cursor-pointer"
              aria-label="Seleccionar sucursal o negocio"
            >
              {datos.sucursales.map((s) => (
                <option key={s.id_sucursal} value={s.id_sucursal}>
                  {s.nombre} ({s.moneda})
                </option>
              ))}
              <option value={0}>Todas las sucursales (Consolidado)</option>
            </select>

            <button
              type="button"
              onClick={() => cargarDatos(sucursalId)}
              className="px-3 py-2 rounded-full border border-outline-variant hover:bg-surface-container text-xs font-bold cursor-pointer flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-sm">refresh</span>
              <span>{cargando ? '...' : 'Sincronizar'}</span>
            </button>
          </div>
        </div>

        {/* Tira rápida de KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <div className="px-3.5 py-2.5 rounded-xl bg-primary-fixed/50 border border-primary/15">
            <span className="text-[10px] font-bold uppercase text-primary block">Utilidad Neta Caja</span>
            <strong className="text-sm text-primary">
              {formatMoney(kpis.utilidad, sucursalActual.moneda)}
            </strong>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-[#e6f4ea] border border-[#137333]/15">
            <span className="text-[10px] font-bold uppercase text-[#137333] block">Por Cobrar (Fiados)</span>
            <strong className="text-sm text-[#137333]">
              {formatMoney(kpis.porCobrar, sucursalActual.moneda)}
            </strong>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-[#fce8e6] border border-[#c5221f]/15">
            <span className="text-[10px] font-bold uppercase text-[#c5221f] block">Por Pagar (Prov.)</span>
            <strong className="text-sm text-[#c5221f]">
              {formatMoney(kpis.porPagar, sucursalActual.moneda)}
            </strong>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-tertiary-fixed/70 border border-tertiary/15">
            <span className="text-[10px] font-bold uppercase text-tertiary block">Alertas de Stock</span>
            <strong className="text-sm text-tertiary">
              {kpis.alertasStock} producto(s) por reponer
            </strong>
          </div>
        </div>

        {/* Sub-navegación completa de los 9 módulos */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-outline-variant/60">
          {SUBTABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === t.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-sm">{t.icon}</span>
              <span>
                {t.label}
                {t.id === 'cotizaciones_clientes' ? ` (${totalCotizaciones})` : ''}
              </span>
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <FeedbackBanner
          tipo={feedback.tipo}
          titulo={feedback.titulo}
          mensaje={feedback.mensaje}
          onClose={() => setFeedback(null)}
        />
      )}

      {/* CONTENIDO DEL SUB-MÓDULO ACTIVO */}
      {subTab === 'cotizaciones_clientes' &&
        renderCotizacionesClientes({ onCobrarEnPos: abrirCobroEnPos })}

      {subTab === 'balance_caja' && (
        <BalanceCajaTab
          sucursal={sucursalActual}
          transacciones={datos.transacciones}
          cierresCaja={datos.cierres_caja}
          proveedores={datos.proveedores}
          empleados={datos.empleados}
          onRegistrarTransaccion={(payload) =>
            ejecutarAccion(
              () => api.post('/gestion/transacciones', { ...payload, id_sucursal: sucursalActual.id_sucursal }),
              payload.tipo === 'venta' ? 'Venta registrada en Balance' : 'Gasto registrado en Balance'
            )
          }
          onEliminarTransaccion={(tx) =>
            setAlertaEliminar({
              endpoint: `/gestion/transacciones/${tx.id_transaccion}`,
              titulo: '¿Eliminar esta transacción del Balance?',
              entidad: `${tx.tipo === 'venta' ? 'Venta' : 'Gasto'} • ${tx.numero_comprobante}`,
              elemento: tx.concepto,
              detalle: `Monto: ${formatMoney(tx.total_crc, sucursalActual.moneda)} • ${tx.categoria}`,
              advertencia:
                'Eliminar este movimiento alterará el cálculo histórico del Balance y el flujo de caja. Esta acción no se puede deshacer.',
              tituloExito: 'Transacción eliminada'
            })
          }
          onAbrirCaja={(payload) =>
            ejecutarAccion(
              () => api.post('/gestion/caja/abrir', { ...payload, id_sucursal: sucursalActual.id_sucursal }),
              'Turno de caja abierto'
            )
          }
          onCerrarCaja={(idCierre, payload) =>
            ejecutarAccion(
              () => api.post(`/gestion/caja/${idCierre}/cerrar`, payload),
              'Cierre y arqueo de caja registrado'
            )
          }
          onVerTicket={(tx) => setTicketActivo(tx)}
        />
      )}

      {subTab === 'pos' && (
        <PosVentasTab
          sucursal={sucursalActual}
          productosPos={datos.productos_pos}
          clientesCrm={datos.clientes_crm}
          empleados={datos.empleados}
          cotizacionPrecargada={cotizacionParaPos}
          onLimpiarPrecarga={() => setCotizacionParaPos(null)}
          onCompletarVenta={async (payload) => {
            const res = await ejecutarAccion(
              () => api.post('/gestion/transacciones', { ...payload, id_sucursal: sucursalActual.id_sucursal }),
              '¡Venta completada y sincronizada!'
            );
            if (res?.data) {
              setTicketActivo(res.data);
            }
          }}
        />
      )}

      {subTab === 'productos_recetas' && (
        <ProductosRecetasTab
          sucursal={sucursalActual}
          productosPos={datos.productos_pos}
          insumosInventario={datos.insumos_inventario}
          onGuardarProducto={(editId, payload) =>
            ejecutarAccion(
              () =>
                editId
                  ? api.put(`/gestion/productos/${editId}`, payload)
                  : api.post('/gestion/productos', { ...payload, id_sucursal: sucursalActual.id_sucursal }),
              editId ? 'Producto actualizado' : 'Producto creado'
            )
          }
          onEliminarProducto={(prod) =>
            setAlertaEliminar({
              endpoint: `/gestion/productos/${prod.id_producto_pos}`,
              titulo: '¿Eliminar producto del catálogo?',
              entidad: `Producto • ${prod.categoria}`,
              elemento: prod.nombre,
              detalle: `Precio: ${formatMoney(prod.precio_venta_crc, sucursalActual.moneda)} • Stock: ${Number(prod.stock_actual)}`,
              advertencia:
                'Se eliminará este producto, sus variantes y su receta asociada de forma permanente. Esta acción no se puede deshacer.',
              tituloExito: 'Producto eliminado'
            })
          }
          onImportarMasivo={(productos) =>
            ejecutarAccion(
              () =>
                api.post('/gestion/productos/importar', {
                  id_sucursal: sucursalActual.id_sucursal,
                  productos
                }),
              'Carga masiva completada'
            )
          }
        />
      )}

      {subTab === 'deudas' && (
        <DeudasTab
          sucursal={sucursalActual}
          deudas={datos.deudas}
          onCrearDeuda={(payload) =>
            ejecutarAccion(
              () => api.post('/gestion/deudas', { ...payload, id_sucursal: sucursalActual.id_sucursal }),
              'Cuenta registrada en Deudas'
            )
          }
          onRegistrarAbono={(idDeuda, payload) =>
            ejecutarAccion(
              () => api.post(`/gestion/deudas/${idDeuda}/abono`, payload),
              'Abono registrado en Deudas y Balance'
            )
          }
          onEliminarDeuda={(d) =>
            setAlertaEliminar({
              endpoint: `/gestion/deudas/${d.id_deuda}`,
              titulo: '¿Eliminar registro de deuda?',
              entidad: d.tipo === 'por_cobrar' ? 'Cuenta por Cobrar (Fiado)' : 'Cuenta por Pagar',
              elemento: `${d.contraparte_nombre} — ${d.concepto}`,
              detalle: `Total: ${formatMoney(d.monto_total_crc, sucursalActual.moneda)} • Abonado: ${formatMoney(d.monto_abonado_crc, sucursalActual.moneda)}`,
              advertencia:
                'Se eliminará esta cuenta y su historial de abonos de forma permanente.',
              tituloExito: 'Registro de deuda eliminado'
            })
          }
        />
      )}

      {subTab === 'tienda_virtual' && (
        <TiendaVirtualTab
          sucursal={sucursalActual}
          productosPos={datos.productos_pos}
          onActualizarSucursal={(id, payload) =>
            ejecutarAccion(
              () => api.put(`/gestion/sucursales/${id}`, payload),
              'Tienda Virtual actualizada'
            )
          }
          onToggleProductoTienda={(prod, visible) =>
            ejecutarAccion(
              () => api.put(`/gestion/productos/${prod.id_producto_pos}`, { publicado_tienda: visible }),
              visible ? 'Producto visible en Tienda Virtual' : 'Producto ocultado de Tienda Virtual'
            )
          }
        />
      )}

      {subTab === 'crm' && (
        <ClientesProveedoresTab
          sucursal={sucursalActual}
          clientesCrm={datos.clientes_crm}
          proveedores={datos.proveedores}
          transacciones={datos.transacciones}
          deudas={datos.deudas}
          insumosInventario={datos.insumos_inventario}
          onCrearCliente={(payload) =>
            ejecutarAccion(
              () => api.post('/gestion/clientes', { ...payload, id_sucursal: sucursalActual.id_sucursal }),
              'Cliente agregado al directorio'
            )
          }
          onEliminarCliente={(cli) =>
            setAlertaEliminar({
              endpoint: `/gestion/clientes/${cli.id_cliente_crm}`,
              titulo: '¿Eliminar cliente del directorio?',
              entidad: 'Cliente',
              elemento: cli.nombre,
              detalle: `${cli.telefono || 'Sin teléfono'} ${cli.email ? `• ${cli.email}` : ''}`,
              advertencia:
                'El contacto será eliminado permanentemente del directorio de clientes.',
              tituloExito: 'Cliente eliminado'
            })
          }
          onCrearProveedor={(payload) =>
            ejecutarAccion(() => api.post('/gestion/proveedores', payload), 'Proveedor registrado')
          }
          onEliminarProveedor={(prov) =>
            setAlertaEliminar({
              endpoint: `/gestion/proveedores/${prov.id_proveedor}`,
              titulo: '¿Eliminar proveedor?',
              entidad: 'Proveedor',
              elemento: prov.nombre_comercial,
              detalle: `Cédula: ${prov.cedula_juridica_fisica}`,
              advertencia:
                'Esta acción eliminará el proveedor permanentemente (solo permitido si no tiene insumos o facturas vinculadas).',
              tituloExito: 'Proveedor eliminado'
            })
          }
        />
      )}

      {subTab === 'empleados_sucursales' && (
        <EmpleadosSucursalesTab
          sucursal={sucursalActual}
          sucursales={datos.sucursales}
          empleados={datos.empleados}
          transacciones={datos.transacciones}
          onCrearEmpleado={(payload) =>
            ejecutarAccion(
              () => api.post('/gestion/empleados', { ...payload, id_sucursal: sucursalActual.id_sucursal }),
              'Perfil de empleado creado'
            )
          }
          onActualizarEmpleado={(id, payload) =>
            ejecutarAccion(
              () => api.put(`/gestion/empleados/${id}`, payload),
              'Permisos de empleado actualizados'
            )
          }
          onEliminarEmpleado={(emp) =>
            setAlertaEliminar({
              endpoint: `/gestion/empleados/${emp.id_empleado}`,
              titulo: '¿Eliminar perfil de empleado?',
              entidad: 'Empleado / Cajero',
              elemento: emp.nombre,
              detalle: `${emp.cargo} • ${emp.email || 'Sin correo'}`,
              advertencia:
                'Se revocarán y eliminarán los permisos de este empleado permanentemente.',
              tituloExito: 'Empleado eliminado'
            })
          }
          onCrearSucursal={(payload) =>
            ejecutarAccion(() => api.post('/gestion/sucursales', payload), 'Nueva sucursal creada')
          }
          onEliminarSucursal={(s) =>
            setAlertaEliminar({
              endpoint: `/gestion/sucursales/${s.id_sucursal}`,
              titulo: '¿Eliminar esta sucursal / negocio?',
              entidad: 'Sucursal / Multi-negocio',
              elemento: s.nombre,
              detalle: `${s.tipo_negocio} • Moneda: ${s.moneda}`,
              advertencia:
                'Se eliminará esta sucursal junto con sus productos, transacciones y deudas asociadas. Esta acción es irreversible.',
              tituloExito: 'Sucursal eliminada'
            })
          }
          onCambiarSucursal={(id) => setSucursalId(id)}
        />
      )}

      {subTab === 'reportes' && (
        <EstadisticasReportesTab
          sucursal={sucursalActual}
          transacciones={datos.transacciones}
          productosPos={datos.productos_pos}
          deudas={datos.deudas}
        />
      )}

      {/* Modal de Ticket Térmico 58mm/80mm + Factura Electrónica + Envío WhatsApp */}
      <TicketComprobanteModal
        transaccion={ticketActivo}
        sucursal={sucursalActual}
        onClose={() => setTicketActivo(null)}
      />

      {/* Alerta de Seguridad para TODAS las eliminaciones del sistema de gestión */}
      <ConfirmDeleteModal
        abierto={Boolean(alertaEliminar)}
        titulo={alertaEliminar?.titulo}
        entidad={alertaEliminar?.entidad}
        elemento={alertaEliminar?.elemento}
        detalle={alertaEliminar?.detalle}
        advertencia={alertaEliminar?.advertencia}
        eliminando={eliminando}
        onCancelar={() => setAlertaEliminar(null)}
        onConfirmar={confirmarEliminacion}
      />
    </div>
  );
}
