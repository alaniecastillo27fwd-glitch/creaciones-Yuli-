import { useState, useEffect, useCallback } from 'react';
import FeedbackBanner from './FeedbackBanner';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import api from '../services/api';

const UNIDADES_MEDIDA = [
  'pliego',
  'paquete',
  'unidad',
  'lamina',
  'metro',
  'rollo',
  'litro',
  'caja'
];

export default function MaterialsManager() {
  const [materiales, setMateriales] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [conectadoBD, setConectadoBD] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Estado del formulario para agregar un nuevo material
  const [nombreMaterial, setNombreMaterial] = useState('');
  const [unidadMedida, setUnidadMedida] = useState('pliego');
  const [cantidadInicial, setCantidadInicial] = useState('');
  const [stockMinimo, setStockMinimo] = useState('5');
  const [costoUnitario, setCostoUnitario] = useState('');
  const [guardandoNuevo, setGuardandoNuevo] = useState(false);

  // Estado de cantidades editables por fila { [id_insumo]: valor }
  const [cantidadesEditadas, setCantidadesEditadas] = useState({});
  const [actualizandoId, setActualizandoId] = useState(null);

  // Estado de alerta de seguridad antes de eliminar un material
  const [materialAEliminar, setMaterialAEliminar] = useState(null);
  const [eliminandoMaterial, setEliminandoMaterial] = useState(false);

  const cargarMateriales = useCallback(async () => {
    setCargando(true);
    try {
      const res = await api.get('/inventario');
      const lista = res.data?.data || [];
      setMateriales(lista);
      setConectadoBD(true);

      const mapaCantidades = {};
      lista.forEach((m) => {
        mapaCantidades[m.id_insumo] = String(Number(m.stock_actual));
      });
      setCantidadesEditadas(mapaCantidades);
    } catch {
      setConectadoBD(false);
      setFeedback({
        tipo: 'aviso',
        titulo: 'Conectando con el inventario',
        mensaje:
          'No pudimos cargar los materiales en este momento. Intenta actualizar en unos segundos.'
      });
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarMateriales();
  }, [cargarMateriales]);

  // 1. Agregar nuevo material en Backend + Base de Datos (POST /api/inventario)
  const handleAgregarMaterial = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!nombreMaterial.trim() || nombreMaterial.trim().length < 2) {
      setFeedback({
        tipo: 'aviso',
        titulo: 'Escribe el nombre del material',
        mensaje: 'Por favor indica el nombre del material (ej. Foamy escarchado, Cartulina, Silicón).'
      });
      return;
    }

    const cantidadNum = Number(cantidadInicial);
    if (cantidadInicial === '' || Number.isNaN(cantidadNum) || cantidadNum < 0) {
      setFeedback({
        tipo: 'aviso',
        titulo: 'Indica la cantidad inicial',
        mensaje: 'Ingresa cuántos materiales hay disponibles actualmente (0 o más).'
      });
      return;
    }

    setGuardandoNuevo(true);
    try {
      const res = await api.post('/inventario', {
        id_proveedor: 1,
        nombre_insumo: nombreMaterial.trim(),
        unidad_medida: unidadMedida,
        stock_actual: cantidadNum,
        stock_minimo: Number(stockMinimo) >= 0 ? Number(stockMinimo) : 5,
        costo_unitario_crc: Number(costoUnitario) >= 0 ? Number(costoUnitario) : 0
      });

      const nuevo = res.data?.data;
      if (nuevo) {
        setMateriales((prev) => [...prev, nuevo]);
        setCantidadesEditadas((prev) => ({
          ...prev,
          [nuevo.id_insumo]: String(Number(nuevo.stock_actual))
        }));
      } else {
        await cargarMateriales();
      }

      setFeedback({
        tipo: 'exito',
        titulo: '¡Material guardado!',
        mensaje: `Se agregó "${nombreMaterial.trim()}" con una cantidad de ${cantidadNum} ${unidadMedida}(s). Ya puedes cambiar su cantidad cuando quieras.`
      });

      setNombreMaterial('');
      setCantidadInicial('');
      setCostoUnitario('');
    } catch (error) {
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudo guardar el material',
        mensaje:
          error.response?.data?.mensaje ||
          'No se pudo completar el registro. Inténtalo de nuevo.'
      });
    } finally {
      setGuardandoNuevo(false);
    }
  };

  // 2. Cambiar la cantidad de un material en Backend + Base de Datos (PATCH /api/inventario/:id/cantidad)
  const cambiarCantidadMaterial = async (material, nuevaCantidadRaw) => {
    if (nuevaCantidadRaw === '' || nuevaCantidadRaw === null || nuevaCantidadRaw === undefined) {
      setFeedback({
        tipo: 'aviso',
        titulo: 'Cantidad vacía',
        mensaje: 'Ingresa un número válido mayor o igual a 0 antes de guardar.'
      });
      return;
    }
    const nuevaCantidad = Math.max(0, Number(nuevaCantidadRaw));
    if (Number.isNaN(nuevaCantidad)) return;

    setActualizandoId(material.id_insumo);
    setFeedback(null);

    try {
      const res = await api.patch(`/inventario/${material.id_insumo}/cantidad`, {
        stock_actual: nuevaCantidad
      });

      const actualizado = res.data?.data;
      setMateriales((prev) =>
        prev.map((item) =>
          item.id_insumo === material.id_insumo
            ? actualizado || {
              ...item,
              stock_actual: nuevaCantidad,
              alerta_stock_bajo: nuevaCantidad <= Number(item.stock_minimo)
            }
            : item
        )
      );
      setCantidadesEditadas((prev) => ({
        ...prev,
        [material.id_insumo]: String(nuevaCantidad)
      }));

      setFeedback({
        tipo: 'exito',
        titulo: 'Cantidad actualizada',
        mensaje: `"${material.nombre_insumo}" ahora tiene ${nuevaCantidad} ${material.unidad_medida}(s).`
      });
    } catch (error) {
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudo actualizar la cantidad',
        mensaje:
          error.response?.data?.mensaje ||
          'No se pudo actualizar en este momento. Inténtalo de nuevo.'
      });
    } finally {
      setActualizandoId(null);
    }
  };

  // 3. Eliminar material de la Base de Datos previa confirmación de seguridad (DELETE /api/inventario/:id)
  const confirmarEliminarMaterial = async () => {
    if (!materialAEliminar) return;
    setFeedback(null);
    setEliminandoMaterial(true);
    try {
      await api.delete(`/inventario/${materialAEliminar.id_insumo}`);
      setMateriales((prev) =>
        prev.filter((m) => m.id_insumo !== materialAEliminar.id_insumo)
      );
      setFeedback({
        tipo: 'info',
        titulo: 'Material eliminado',
        mensaje: `Se eliminó "${materialAEliminar.nombre_insumo}" del inventario.`
      });
      setMaterialAEliminar(null);
    } catch (error) {
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudo eliminar el material',
        mensaje: error.response?.data?.mensaje || 'Inténtalo de nuevo.'
      });
    } finally {
      setEliminandoMaterial(false);
    }
  };

  const totalAlertas = materiales.filter(
    (m) => Number(m.stock_actual) <= Number(m.stock_minimo)
  ).length;

  return (
    <div className="space-y-6">
      {/* Barra de estado de conexión con Base de Datos y resumen */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">inventory_2</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-on-surface mb-0">
                Inventario de Materiales del Taller
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${conectadoBD
                  ? 'bg-[#e6f4ea] text-[#137333]'
                  : 'bg-tertiary-fixed text-tertiary'
                  }`}
              >
                {conectadoBD
                  ? '● Inventario sincronizado'
                  : '○ Reconectando...'}
              </span>
            </div>
            <p className="text-xs text-on-surface-variant mb-0">
              Agrega nuevos materiales y ajusta en tiempo real la cantidad disponible de cada uno.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 rounded-xl bg-surface-container text-xs font-bold text-on-surface">
            Total materiales: <span className="text-primary">{materiales.length}</span>
          </div>
          {totalAlertas > 0 && (
            <div className="px-3.5 py-1.5 rounded-xl bg-secondary-fixed text-xs font-bold text-secondary">
              Stock bajo: {totalAlertas}
            </div>
          )}
          <button
            type="button"
            onClick={cargarMateriales}
            className="px-3.5 py-1.5 rounded-full border border-primary text-primary hover:bg-primary hover:text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">refresh</span>
            <span>Actualizar</span>
          </button>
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

      {/* FORMULARIO PARA AGREGAR NUEVO MATERIAL */}
      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm">
        <h3 className="text-base font-bold text-on-surface mb-3 flex items-center gap-1.5">
          <span className="material-symbols-outlined text-secondary text-xl">add_circle</span>
          <span>Agregar Nuevo Material</span>
        </h3>

        <form
          onSubmit={handleAgregarMaterial}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-on-surface mb-1">
              Nombre del material *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. Foamy escarchado dorado / Papel crepé"
              value={nombreMaterial}
              onChange={(e) => setNombreMaterial(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface mb-1">
              Unidad de medida
            </label>
            <select
              value={unidadMedida}
              onChange={(e) => setUnidadMedida(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-outline-variant bg-surface text-xs"
            >
              {UNIDADES_MEDIDA.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface mb-1">
              Cantidad actual *
            </label>
            <input
              type="number"
              min="0"
              step="1"
              required
              placeholder="Ej. 50"
              value={cantidadInicial}
              onChange={(e) => setCantidadInicial(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface mb-1">
              Stock mínimo
            </label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Ej. 5"
              value={stockMinimo}
              onChange={(e) => setStockMinimo(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface mb-1">
              Costo unitario (₡)
            </label>
            <input
              type="number"
              min="0"
              placeholder="Ej. 650"
              value={costoUnitario}
              onChange={(e) => setCostoUnitario(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-xs"
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={guardandoNuevo}
              className="w-full py-2.5 px-4 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] font-bold text-xs shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-base">add</span>
              <span>{guardandoNuevo ? 'Guardando...' : 'Agregar'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* TABLA / LISTA DE TODOS LOS MATERIALES CON CONTROL PARA CAMBIAR CANTIDAD */}
      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-primary-container text-on-primary-container text-xs uppercase tracking-wider">
                <th className="py-3.5 px-4">ID</th>
                <th className="py-3.5 px-4">Material / Insumo</th>
                <th className="py-3.5 px-4">Unidad</th>
                <th className="py-3.5 px-4">Cantidad Actual (Cambiar Cantidad)</th>
                <th className="py-3.5 px-4">Mínimo</th>
                <th className="py-3.5 px-4">Costo Unit.</th>
                <th className="py-3.5 px-4">Estado</th>
                <th className="py-3.5 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50 text-sm">
              {cargando ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-on-surface-variant">
                    Cargando materiales...
                  </td>
                </tr>
              ) : materiales.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-on-surface-variant">
                    No hay materiales registrados aún. Agrega el primero en el formulario superior.
                  </td>
                </tr>
              ) : (
                materiales.map((mat) => {
                  const cantidadActualNum = Number(mat.stock_actual);
                  const cantidadInput =
                    cantidadesEditadas[mat.id_insumo] !== undefined
                      ? cantidadesEditadas[mat.id_insumo]
                      : String(cantidadActualNum);
                  const enAlerta = cantidadActualNum <= Number(mat.stock_minimo);
                  const estaActualizando = actualizandoId === mat.id_insumo;

                  return (
                    <tr
                      key={mat.id_insumo}
                      className="hover:bg-surface-container-low/60 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-bold text-xs text-on-surface-variant">
                        #{mat.id_insumo}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-on-surface">
                        {mat.nombre_insumo}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                        <span className="px-2.5 py-1 rounded-full bg-surface-container font-semibold">
                          {mat.unidad_medida}
                        </span>
                      </td>

                      {/* CONTROLES INTERACTIVOS PARA CAMBIAR LA CANTIDAD DEL MATERIAL */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {/* Botón -1 */}
                          <button
                            type="button"
                            disabled={estaActualizando || cantidadActualNum <= 0}
                            onClick={() =>
                              cambiarCantidadMaterial(mat, Math.max(0, cantidadActualNum - 1))
                            }
                            className="w-8 h-8 rounded-full bg-surface-container hover:bg-secondary hover:text-white font-bold text-sm flex items-center justify-center transition-colors cursor-pointer"
                            title="Restar 1"
                          >
                            −
                          </button>

                          {/* Campo directo para escribir cualquier cantidad */}
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={cantidadInput}
                            onChange={(e) =>
                              setCantidadesEditadas((prev) => ({
                                ...prev,
                                [mat.id_insumo]: e.target.value
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                cambiarCantidadMaterial(mat, cantidadInput);
                              }
                            }}
                            className="w-20 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-white text-center font-bold text-sm text-on-surface"
                          />

                          {/* Botón +1 */}
                          <button
                            type="button"
                            disabled={estaActualizando}
                            onClick={() => cambiarCantidadMaterial(mat, cantidadActualNum + 1)}
                            className="w-8 h-8 rounded-full bg-surface-container hover:bg-primary hover:text-white font-bold text-sm flex items-center justify-center transition-colors cursor-pointer"
                            title="Sumar 1"
                          >
                            +
                          </button>

                          {/* Botón Guardar cuando se escribe un número distinto */}
                          {Number(cantidadInput) !== cantidadActualNum && (
                            <button
                              type="button"
                              disabled={estaActualizando}
                              onClick={() => cambiarCantidadMaterial(mat, cantidadInput)}
                              className="px-3 py-1.5 rounded-full bg-primary text-white text-xs font-bold shadow-sm hover:bg-primary-container cursor-pointer"
                            >
                              {estaActualizando ? '...' : 'Guardar'}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                        {Number(mat.stock_minimo)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-on-surface">
                        ₡{Number(mat.costo_unitario_crc || 0).toLocaleString('es-CR')}
                      </td>
                      <td className="py-3.5 px-4">
                        {enAlerta ? (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 rounded-full bg-secondary-fixed text-secondary text-xs font-bold">
                            ⚠️ Stock Bajo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 rounded-full bg-[#e6f4ea] text-[#137333] text-xs font-bold">
                            ✓ Disponible
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setMaterialAEliminar(mat)}
                          className="text-xs text-[#c5221f] hover:underline font-bold cursor-pointer"
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDeleteModal
        abierto={Boolean(materialAEliminar)}
        titulo="¿Eliminar material del inventario?"
        entidad="Material / Insumo"
        elemento={materialAEliminar?.nombre_insumo || ''}
        detalle={
          materialAEliminar
            ? `ID #${materialAEliminar.id_insumo} • Stock actual: ${Number(materialAEliminar.stock_actual)} ${materialAEliminar.unidad_medida}(s) • Costo unit.: ₡${Number(materialAEliminar.costo_unitario_crc || 0).toLocaleString('es-CR')}`
            : ''
        }
        advertencia="Esta acción eliminará el material de forma permanente del inventario y no se puede deshacer."
        eliminando={eliminandoMaterial}
        onCancelar={() => setMaterialAEliminar(null)}
        onConfirmar={confirmarEliminarMaterial}
      />
    </div>
  );
}
