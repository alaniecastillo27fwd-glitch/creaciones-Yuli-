import { useState } from'react';
import { formatMoney, descargarCSV } from'./gestionUtils';

const CATEGORIAS_POS = [
'Piñata',
'Toppers',
'Decoración de fiesta',
'Centros de mesa',
'Maqueta',
'Manualidad',
'Otro'
];

export default function ProductosRecetasTab({
  sucursal,
  productosPos,
  insumosInventario,
  onGuardarProducto,
  onEliminarProducto,
  onImportarMasivo
}) {
  const moneda = sucursal?.moneda ||'CRC';

  const [editId, setEditId] = useState(null);
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('Piñata');
  const [codigoBarras, setCodigoBarras] = useState('');
  const [precioCompra, setPrecioCompra] = useState('');
  const [precioVenta, setPrecioVenta] = useState('');
  const [stockActual, setStockActual] = useState('5');
  const [stockMinimo, setStockMinimo] = useState('3');
  const [unidadCompra, setUnidadCompra] = useState('unidad');
  const [unidadVenta, setUnidadVenta] = useState('unidad');
  const [factorConversion, setFactorConversion] = useState('1');
  const [imagenUrl, setImagenUrl] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [publicadoTienda, setPublicadoTienda] = useState(true);

  // Variantes (tallas, colores, presentaciones)
  const [variantes, setVariantes] = useState([]);
  const [varNombre, setVarNombre] = useState('');
  const [varStock, setVarStock] = useState('1');

  // Receta de insumos vinculada a insumos_inventario (PostgreSQL)
  const [recetaInsumos, setRecetaInsumos] = useState([]);
  const [insumoSeleccionado, setInsumoSeleccionado] = useState('');
  const [cantidadInsumo, setCantidadInsumo] = useState('1');

  const [guardando, setGuardando] = useState(false);

  const costoRecetaCalculado = recetaInsumos.reduce((acc, r) => {
    const ins = insumosInventario.find((i) => i.id_insumo === Number(r.id_insumo));
    const costoUnit = Number(ins?.costo_unitario_crc || 0);
    return acc + costoUnit * Number(r.cantidad || 0);
  }, 0);

  const resetForm = () => {
    setEditId(null);
    setNombre('');
    setCategoria('Piñata');
    setCodigoBarras('');
    setPrecioCompra('');
    setPrecioVenta('');
    setStockActual('5');
    setStockMinimo('3');
    setUnidadCompra('unidad');
    setUnidadVenta('unidad');
    setFactorConversion('1');
    setImagenUrl('');
    setDescripcion('');
    setPublicadoTienda(true);
    setVariantes([]);
    setRecetaInsumos([]);
  };

  const cargarParaEditar = (prod) => {
    setEditId(prod.id_producto_pos);
    setNombre(prod.nombre ||'');
    setCategoria(prod.categoria ||'Piñata');
    setCodigoBarras(prod.codigo_barras ||'');
    setPrecioCompra(String(Number(prod.precio_compra_crc || 0)));
    setPrecioVenta(String(Number(prod.precio_venta_crc || 0)));
    setStockActual(String(Number(prod.stock_actual || 0)));
    setStockMinimo(String(Number(prod.stock_minimo || 5)));
    setUnidadCompra(prod.unidad_compra ||'unidad');
    setUnidadVenta(prod.unidad_venta ||'unidad');
    setFactorConversion(String(Number(prod.factor_conversion || 1)));
    setImagenUrl(prod.imagen_url ||'');
    setDescripcion(prod.descripcion ||'');
    setPublicadoTienda(Boolean(prod.publicado_tienda));
    setVariantes(Array.isArray(prod.variantes)? prod.variantes : []);
    setRecetaInsumos(Array.isArray(prod.receta_insumos)? prod.receta_insumos : []);
  };

  const agregarVariante = () => {
    if (!varNombre.trim()) return;
    setVariantes((prev) => [
     ...prev,
      { nombre: varNombre.trim(), stock: Math.max(0, Number(varStock || 0)) }
    ]);
    setVarNombre('');
    setVarStock('1');
  };

  const agregarInsumoReceta = () => {
    const ins = insumosInventario.find((i) => i.id_insumo === Number(insumoSeleccionado));
    if (!ins || Number(cantidadInsumo) <= 0) return;
    setRecetaInsumos((prev) => [
     ...prev.filter((r) => Number(r.id_insumo)!== ins.id_insumo),
      {
        id_insumo: ins.id_insumo,
        nombre_insumo: ins.nombre_insumo,
        cantidad: Number(cantidadInsumo),
        unidad_medida: ins.unidad_medida
      }
    ]);
    setInsumoSeleccionado('');
    setCantidadInsumo('1');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    setGuardando(true);
    try {
      await onGuardarProducto(editId, {
        nombre: nombre.trim(),
        categoria,
        codigo_barras: codigoBarras.trim() || null,
        precio_compra_crc: Number(precioCompra || costoRecetaCalculado || 0),
        precio_venta_crc: Number(precioVenta || 0),
        stock_actual: Number(stockActual || 0),
        stock_minimo: Number(stockMinimo || 5),
        unidad_compra: unidadCompra,
        unidad_venta: unidadVenta,
        factor_conversion: Number(factorConversion || 1),
        variantes,
        receta_insumos: recetaInsumos,
        imagen_url: imagenUrl.trim() || null,
        descripcion: descripcion.trim(),
        publicado_tienda: publicadoTienda
      });
      resetForm();
    } finally {
      setGuardando(false);
    }
  };

  const handleDescargarPlantillaCSV = () => {
    descargarCSV(
'plantilla_productos_creaciones_yuli.csv',
      [
'nombre',
'categoria',
'codigo_barras',
'precio_compra_crc',
'precio_venta_crc',
'stock_actual',
'stock_minimo'
      ],
      [
        ['Piñata Mini Estrella Pastel','Piñata','7441001000099','3200','8500','10','3'],
        ['Guirnalda Banderines Foil','Decoración de fiesta','7441001000105','1800','4900','15','5']
      ]
    );
  };

  const handleImportarCSV = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const text = String(ev.target?.result ||'');
      const lineas = text
       .split(/\r?\n/)
       .map((l) => l.trim())
       .filter(Boolean);
      if (lineas.length < 2) return;
      const filas = lineas.slice(1).map((linea) => {
        const cols = linea.split(',').map((c) => c.replace(/^"|"$/g,'').trim());
        return {
          nombre: cols[0],
          categoria: cols[1] ||'Manualidad',
          codigo_barras: cols[2] || null,
          precio_compra_crc: Number(cols[3] || 0),
          precio_venta_crc: Number(cols[4] || 0),
          stock_actual: Number(cols[5] || 0),
          stock_minimo: Number(cols[6] || 5)
        };
      });
      await onImportarMasivo(filas);
      e.target.value ='';
    };
    reader.readAsText(file,'utf-8');
  };

  return (
    <div className="space-y-6">
      {/* Barra superior de Carga Masiva CSV / Excel */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-on-surface mb-0">
            Catálogo de Productos, Variantes, Conversión de Unidades y Recetas
          </h3>
          <p className="text-xs text-on-surface-variant mb-0">
            Configura códigos de barras, costos, variantes y recetas que descuentan materiales automáticamente al vender.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDescargarPlantillaCSV}
            className="px-3.5 py-2 rounded-full border border-primary text-primary hover:bg-primary hover:text-white text-xs font-bold cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            <span>Plantilla Excel</span>
          </button>
          <label className="px-3.5 py-2 rounded-full bg-secondary text-white hover:bg-[#A3125B] text-xs font-bold cursor-pointer flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">upload_file</span>
            <span>Importar desde Excel</span>
            <input type="file" accept=".csv,text/csv" onChange={handleImportarCSV} className="hidden" />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 min-w-0 bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm overflow-hidden">
          <h4 className="text-sm font-bold text-on-surface mb-3">
            {editId?'Editar Producto' :'Nuevo Producto o Receta'}
          </h4>
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold mb-1">Nombre del producto *</label>
              <input
                type="text"
                required
                placeholder="Ej. Piñata 3D Dinosaurio"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold mb-1">Categoría</label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-outline-variant bg-surface"
                >
                  {CATEGORIAS_POS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Código de barras</label>
                <input
                  type="text"
                  placeholder="Ej. 7441001000011"
                  value={codigoBarras}
                  onChange={(e) => setCodigoBarras(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold mb-1">Costo de compra / producción ({moneda})</label>
                <input
                  type="number"
                  min="0"
                  placeholder="Ej. 5200"
                  value={precioCompra}
                  onChange={(e) => setPrecioCompra(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Precio de venta ({moneda}) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  placeholder="Ej. 14500"
                  value={precioVenta}
                  onChange={(e) => setPrecioVenta(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold mb-1">Stock actual</label>
                <input
                  type="number"
                  min="0"
                  value={stockActual}
                  onChange={(e) => setStockActual(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Alerta stock mínimo</label>
                <input
                  type="number"
                  min="0"
                  value={stockMinimo}
                  onChange={(e) => setStockMinimo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
                />
              </div>
            </div>

            {/* Conversión de Unidades */}
            <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/60 space-y-2">
              <strong className="block text-[11px] uppercase text-primary">
                Conversión de Unidades (Compra → Venta)
              </strong>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Compra (caja)"
                  value={unidadCompra}
                  onChange={(e) => setUnidadCompra(e.target.value)}
                  className="w-full min-w-0 px-2 py-1.5 rounded-lg border border-outline-variant bg-white"
                />
                <input
                  type="text"
                  placeholder="Venta (unidad)"
                  value={unidadVenta}
                  onChange={(e) => setUnidadVenta(e.target.value)}
                  className="w-full min-w-0 px-2 py-1.5 rounded-lg border border-outline-variant bg-white"
                />
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  title="Unidades de venta por cada unidad de compra"
                  value={factorConversion}
                  onChange={(e) => setFactorConversion(e.target.value)}
                  className="w-full min-w-0 px-2 py-1.5 rounded-lg border border-outline-variant bg-white"
                />
              </div>
            </div>

            {/* Variantes (Talla / Color / Presentación) */}
            <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/60 space-y-2">
              <strong className="block text-[11px] uppercase text-secondary">
                Variantes (Color / Talla / Temática)
              </strong>
              <div className="flex items-center gap-1.5 min-w-0">
                <input
                  type="text"
                  placeholder="Ej. Dorado / Grande"
                  value={varNombre}
                  onChange={(e) => setVarNombre(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-white"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Stock"
                  value={varStock}
                  onChange={(e) => setVarStock(e.target.value)}
                  className="w-16 flex-shrink-0 px-2 py-1.5 rounded-lg border border-outline-variant bg-white"
                />
                <button
                  type="button"
                  onClick={agregarVariante}
                  className="px-3 py-1.5 flex-shrink-0 rounded-lg bg-secondary text-white font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
              {variantes.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {variantes.map((v, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-outline-variant text-[11px]"
                    >
                      {v.nombre} ({v.stock})
                      <button
                        type="button"
                        onClick={() => setVariantes((prev) => prev.filter((_, idx) => idx!== i))}
                        className="text-[#c5221f] font-bold cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Receta de Insumos vinculada a insumos_inventario */}
            <div className="p-3 rounded-xl bg-[#e6f4ea]/60 border border-[#137333]/25 space-y-2.5 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <strong className="text-[11px] uppercase text-[#137333]">
                  Receta de Insumos (Descuento Automático)
                </strong>
                {costoRecetaCalculado > 0 && (
                  <button
                    type="button"
                    onClick={() => setPrecioCompra(String(Math.round(costoRecetaCalculado)))}
                    className="text-[10px] font-bold text-[#137333] underline cursor-pointer"
                  >
                    Usar costo: {formatMoney(costoRecetaCalculado, moneda)}
                  </button>
                )}
              </div>
              <div className="space-y-2">
                <select
                  value={insumoSeleccionado}
                  onChange={(e) => setInsumoSeleccionado(e.target.value)}
                  className="w-full min-w-0 max-w-full truncate px-2.5 py-2 rounded-lg border border-outline-variant bg-white text-xs"
                >
                  <option value="">Selecciona un material...</option>
                  {insumosInventario.map((ins) => (
                    <option key={ins.id_insumo} value={ins.id_insumo}>
                      {ins.nombre_insumo} ({formatMoney(ins.costo_unitario_crc, moneda)}/{ins.unidad_medida})
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <span className="text-[11px] font-bold text-on-surface-variant whitespace-nowrap">
                      Cantidad:
                    </span>
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={cantidadInsumo}
                      onChange={(e) => setCantidadInsumo(e.target.value)}
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-white text-xs font-bold"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={agregarInsumoReceta}
                    className="px-3.5 py-1.5 rounded-lg bg-[#137333] hover:bg-[#0f5c28] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    + Agregar insumo
                  </button>
                </div>
              </div>
              {recetaInsumos.length > 0 && (
                <div className="space-y-1">
                  {recetaInsumos.map((r) => (
                    <div
                      key={r.id_insumo}
                      className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-[#137333]/20 text-[11px]"
                    >
                      <span className="min-w-0 break-words">
                        {r.cantidad} {r.unidad_medida} de <strong>{r.nombre_insumo}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setRecetaInsumos((prev) =>
                            prev.filter((item) => item.id_insumo!== r.id_insumo)
                          )
                        }
                        className="text-[#c5221f] font-bold cursor-pointer flex-shrink-0"
                      >
                        Quitar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                id="pos-pub-tienda"
                type="checkbox"
                checked={publicadoTienda}
                onChange={(e) => setPublicadoTienda(e.target.checked)}
              />
              <label htmlFor="pos-pub-tienda" className="font-bold cursor-pointer">
                Mostrar automáticamente en la Tienda Virtual
              </label>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={guardando}
                className="flex-1 py-2.5 rounded-full bg-primary text-white font-bold cursor-pointer hover:bg-primary-container"
              >
                {guardando?'Guardando...' : editId?'Guardar Cambios' :'Guardar Producto'}
              </button>
              {editId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2.5 rounded-full border border-outline-variant font-bold cursor-pointer"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Lista de Productos POS con márgenes, alertas y recetas */}
        <section className="lg:col-span-7 space-y-3">
          {productosPos.map((prod) => {
            const costo = Number(prod.precio_compra_crc || 0);
            const venta = Number(prod.precio_venta_crc || 0);
            const ganancia = venta - costo;
            const margen = venta > 0? Math.round((ganancia / venta) * 100) : 0;
            const stockBajo = Number(prod.stock_actual) <= Number(prod.stock_minimo);

            return (
              <article
                key={prod.id_producto_pos}
                className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary text-[11px] font-bold">
                        {prod.categoria}
                      </span>
                      {prod.codigo_barras && (
                        <span className="px-2 py-0.5 rounded-full bg-surface-container font-mono text-[10px]">
                          Código: {prod.codigo_barras}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                          stockBajo
                           ?'bg-[#fce8e6] text-[#c5221f]'
                            :'bg-[#e6f4ea] text-[#137333]'
                        }`}
                      >
                        {stockBajo?'Stock Bajo' :'Stock OK'}: {Number(prod.stock_actual)}{''}
                        {prod.unidad_venta} (mín. {Number(prod.stock_minimo)})
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-on-surface mb-0">{prod.nombre}</h4>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => cargarParaEditar(prod)}
                      className="text-primary font-bold hover:underline cursor-pointer"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => onEliminarProducto(prod)}
                      className="text-[#c5221f] font-bold hover:underline cursor-pointer"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs bg-surface-container-low rounded-xl p-2.5">
                  <div>
                    <span className="text-[10px] text-on-surface-variant block">Costo</span>
                    <strong>{formatMoney(costo, moneda)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-on-surface-variant block">Precio Venta</span>
                    <strong className="text-primary">{formatMoney(venta, moneda)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-on-surface-variant block">Margen Real</span>
                    <strong className="text-[#137333]">
                      {formatMoney(ganancia, moneda)} ({margen}%)
                    </strong>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] text-on-surface-variant">
                  {Number(prod.factor_conversion) > 1 && (
                    <span>
                      Conversión: 1 {prod.unidad_compra} = {Number(prod.factor_conversion)}{''}
                      {prod.unidad_venta}
                    </span>
                  )}
                  {Array.isArray(prod.variantes) && prod.variantes.length > 0 && (
                    <span>Variantes: {prod.variantes.map((v) => `${v.nombre} (${v.stock})`).join(',')}</span>
                  )}
                  {Array.isArray(prod.receta_insumos) && prod.receta_insumos.length > 0 && (
                    <span className="text-[#137333] font-semibold">
                      Receta: {prod.receta_insumos.map((r) => `${r.cantidad} ${r.unidad_medida} ${r.nombre_insumo}`).join(' +')}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
}
