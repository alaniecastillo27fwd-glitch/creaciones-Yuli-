import { useState, useEffect } from'react';
import { formatMoney, formatWhatsAppE164 } from'./gestionUtils';

export default function TiendaVirtualTab({
  sucursal,
  productosPos,
  onActualizarSucursal,
  onToggleProductoTienda
}) {
  const moneda = sucursal?.moneda ||'CRC';

  const [tiendaActiva, setTiendaActiva] = useState(Boolean(sucursal?.tienda_activa?? true));
  const [slug, setSlug] = useState(sucursal?.tienda_slug ||'creaciones-yuli');
  const [whatsapp, setWhatsapp] = useState(sucursal?.telefono_whatsapp ||'+506 5714-7889');
  const [horario, setHorario] = useState(sucursal?.horario ||'');
  const [mensaje, setMensaje] = useState(sucursal?.tienda_mensaje ||'');
  const [copiado, setCopiado] = useState(false);
  const [guardando, setGuardando] = useState(false);

  // Carrito de prueba interactivo en la vista previa del Catálogo Digital
  const [pedidoPreview, setPedidoPreview] = useState([]);

  useEffect(() => {
    if (!sucursal) return;
    setTiendaActiva(Boolean(sucursal.tienda_activa));
    setSlug(sucursal.tienda_slug ||'creaciones-yuli');
    setWhatsapp(sucursal.telefono_whatsapp ||'+506 5714-7889');
    setHorario(sucursal.horario ||'');
    setMensaje(sucursal.tienda_mensaje ||'');
  }, [sucursal]);

  const enlacePublico = `${window.location.origin}/catalogo?tienda=${encodeURIComponent(slug)}`;
  const waNegocio = formatWhatsAppE164(whatsapp);
  const productosPublicados = productosPos.filter((p) => p.publicado_tienda);

  const handleGuardarConfig = async (e) => {
    e.preventDefault();
    if (!sucursal) return;
    setGuardando(true);
    try {
      await onActualizarSucursal(sucursal.id_sucursal, {
        tienda_activa: tiendaActiva,
        tienda_slug: slug,
        telefono_whatsapp: whatsapp,
        horario,
        tienda_mensaje: mensaje
      });
    } finally {
      setGuardando(false);
    }
  };

  const handleCopiarEnlace = async () => {
    try {
      await navigator.clipboard.writeText(enlacePublico);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  };

  const toggleItemPreview = (prod) => {
    setPedidoPreview((prev) => {
      const existe = prev.find((i) => i.id_producto_pos === prod.id_producto_pos);
      if (existe) {
        return prev.map((i) =>
          i.id_producto_pos === prod.id_producto_pos? {...i, cantidad: i.cantidad + 1 } : i
        );
      }
      return [...prev, {...prod, cantidad: 1 }];
    });
  };

  const totalPreview = pedidoPreview.reduce(
    (acc, i) => acc + Number(i.precio_venta_crc || 0) * i.cantidad,
    0
  );

  const textoPedidoWhatsApp = [
    `¡Hola ${sucursal?.nombre ||'Creaciones Yuli'}! Vi su Catálogo Virtual y deseo pedir:`,
   ...pedidoPreview.map(
      (i) => `• ${i.cantidad}x ${i.nombre} (${formatMoney(Number(i.precio_venta_crc) * i.cantidad, moneda)})`
    ),
    `*Total estimado: ${formatMoney(totalPreview, moneda)}*`
  ].join('\n');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Configuración y control de productos visibles */}
      <section className="lg:col-span-5 space-y-4">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-on-surface mb-0">
              Tienda Virtual y Catálogo Digital
            </h3>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                tiendaActiva?'bg-[#e6f4ea] text-[#137333]' :'bg-surface-container text-on-surface-variant'
              }`}
            >
              {tiendaActiva?'● En línea' :'○ Pausada'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-primary-fixed/40 border border-primary/20 space-y-2">
            <span className="text-[11px] font-bold text-primary block">
              Enlace compartible del catálogo:
            </span>
            <div className="flex gap-1.5">
              <input
                type="text"
                readOnly
                value={enlacePublico}
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-white text-[11px] font-mono"
              />
              <button
                type="button"
                onClick={handleCopiarEnlace}
                className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold cursor-pointer"
              >
                {copiado?'¡Copiado!' :'Copiar'}
              </button>
            </div>
            {waNegocio && (
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Conoce el catálogo virtual de ${sucursal?.nombre ||'Creaciones Yuli'} y haz tu pedido directo por WhatsApp: ${enlacePublico}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#137333] text-white text-xs font-bold"
              >
                <span className="material-symbols-outlined text-sm">share</span>
                <span>Compartir Catálogo en WhatsApp</span>
              </a>
            )}
          </div>

          <form onSubmit={handleGuardarConfig} className="space-y-3 text-xs">
            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={tiendaActiva}
                onChange={(e) => setTiendaActiva(e.target.checked)}
              />
              <span>Mantener tienda virtual activa y sincronizada con el inventario</span>
            </label>

            <div>
              <label className="block font-bold mb-1">Nombre de enlace personalizado</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold mb-1">WhatsApp de pedidos</label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Horario visible</label>
                <input
                  type="text"
                  value={horario}
                  onChange={(e) => setHorario(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">Mensaje de bienvenida</label>
              <textarea
                rows="2"
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
            </div>

            <button
              type="submit"
              disabled={guardando}
              className="w-full py-2.5 rounded-full bg-secondary text-white font-bold cursor-pointer hover:bg-[#A3125B]"
            >
              {guardando?'Guardando...' :'Guardar Configuración de Tienda Virtual'}
            </button>
          </form>
        </div>

        {/* Interruptores de productos visibles */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-2">
          <strong className="text-xs text-on-surface block">
            Visibilidad de productos del inventario ({productosPublicados.length}/{productosPos.length} publicados):
          </strong>
          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {productosPos.map((p) => (
              <label
                key={p.id_producto_pos}
                className="flex items-center justify-between gap-2 p-2 rounded-xl bg-surface-container-low text-xs cursor-pointer"
              >
                <span className="truncate font-semibold">{p.nombre}</span>
                <input
                  type="checkbox"
                  checked={Boolean(p.publicado_tienda)}
                  onChange={(e) => onToggleProductoTienda(p, e.target.checked)}
                />
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Vista previa interactiva estilo teléfono / vitrina digital */}
      <section className="lg:col-span-7 bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm space-y-4">
        <div className="rounded-2xl bg-gradient-to-r from-primary to-primary-container text-white p-5">
          <span className="text-[10px] uppercase tracking-wider font-bold opacity-85">
            Vista Previa en Vivo • Catálogo Digital
          </span>
          <h4 className="text-xl font-display mt-1 mb-1">{sucursal?.nombre ||'Creaciones Yuli'}</h4>
          <p className="text-xs opacity-90 mb-2">{mensaje}</p>
          <span className="text-[11px] opacity-85">Horario: {horario ||'Lunes a Sábado'}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {productosPublicados.map((prod) => (
            <article
              key={prod.id_producto_pos}
              className="rounded-xl border border-outline-variant p-3 flex flex-col justify-between gap-2 bg-surface"
            >
              <div className="flex gap-2.5">
                {prod.imagen_url && (
                  <img
                    src={prod.imagen_url}
                    alt={prod.nombre}
                    className="w-14 h-14 rounded-lg object-cover border border-outline-variant flex-shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-secondary">{prod.categoria}</span>
                  <h5 className="text-xs font-bold text-on-surface mb-0.5">{prod.nombre}</h5>
                  <strong className="text-sm text-primary">
                    {formatMoney(prod.precio_venta_crc, moneda)}
                  </strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleItemPreview(prod)}
                className="w-full py-1.5 rounded-full bg-primary-fixed text-primary hover:bg-primary hover:text-white text-xs font-bold cursor-pointer"
              >
                + Añadir al pedido WhatsApp
              </button>
            </article>
          ))}
        </div>

        {pedidoPreview.length > 0 && (
          <div className="p-4 rounded-xl bg-[#e6f4ea] border border-[#137333]/30 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <strong className="text-[#137333] block">
                Pedido simulado ({pedidoPreview.reduce((a, b) => a + b.cantidad, 0)} art.):{''}
                {formatMoney(totalPreview, moneda)}
              </strong>
              <button
                type="button"
                onClick={() => setPedidoPreview([])}
                className="text-[11px] text-[#c5221f] underline cursor-pointer"
              >
                Limpiar selección
              </button>
            </div>
            {waNegocio && (
              <a
                href={`https://wa.me/${waNegocio}?text=${encodeURIComponent(textoPedidoWhatsApp)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full bg-[#137333] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">chat</span>
                <span>Probar Envío a WhatsApp</span>
              </a>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
