import { Link } from 'react-router-dom';

// Fotografías reales de Creaciones Yuli por categoría (extraídas de su página oficial)
const CATEGORY_REAL_IMAGES = {
  1: '/assets/creaciones/pinata-cola-sirena-50cm.jpg',
  2: '/assets/creaciones/cake-toppers-foam.jpg',
  3: '/assets/creaciones/centro-mesa-cola-sirena.jpg',
  4: '/assets/creaciones/cajas-mario-bros.jpg',
  5: '/assets/creaciones/microfonos-fieltro-terapia.jpg',
  6: '/assets/creaciones/decoracion-navidena.jpg'
};

export default function ProductCard({ producto, tipoCambioVenta = null, onCotizar }) {
  const {
    id_producto,
    id_publicacion,
    id_categoria,
    nombre,
    descripcion,
    precio_base_crc,
    tiempo_elaboracion_dias = 3,
    imagen_url,
    imagen_portada_ia = null,
    personalizable = true,
    categoria,
    comentarios = []
  } = producto;

  const rutaDetalle = id_publicacion
    ? `/publicacion/${id_publicacion}`
    : `/publicacion/${encodeURIComponent(String(id_producto || '1'))}`;
  const totalComentarios = Array.isArray(comentarios) ? comentarios.length : 0;

  const precioNumerico = Number(precio_base_crc || 0);
  const precioFormateado = precioNumerico.toLocaleString('es-CR', {
    minimumFractionDigits: 0
  });
  const precioUsd =
    precioNumerico > 0 && Number(tipoCambioVenta) > 0
      ? (precioNumerico / Number(tipoCambioVenta)).toFixed(2)
      : null;

  const fuentePrincipal = imagen_portada_ia || imagen_url;
  const imagenMostrar =
    fuentePrincipal && (fuentePrincipal.startsWith('/') || fuentePrincipal.startsWith('http') || fuentePrincipal.startsWith('data:image/'))
      ? fuentePrincipal
      : CATEGORY_REAL_IMAGES[id_categoria] || CATEGORY_REAL_IMAGES[1];

  return (
    <article className="group bg-surface-container-lowest rounded-xl overflow-hidden border border-outline-variant/60 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between">
      <div>
        {/* Imagen Superior Clickeable -> Ingresa al detalle de la publicación */}
        <Link
          to={rutaDetalle}
          state={{ item: producto }}
          className="block relative h-60 w-full overflow-hidden bg-surface-container no-underline"
        >
          <img
            src={imagenMostrar}
            alt={nombre}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          {categoria?.nombre && (
            <span className="absolute top-3 left-3 bg-primary text-on-primary px-3 py-1 rounded-full text-xs font-bold shadow-sm">
              {categoria.nombre}
            </span>
          )}
          {imagen_portada_ia && (
            <span className="absolute top-3 right-3 bg-surface-container-lowest/90 text-primary px-2.5 py-1 rounded-full text-[10px] font-bold shadow-sm">
              Portada Estudio
            </span>
          )}
          {personalizable && (
            <span className="absolute bottom-3 right-3 bg-secondary text-on-secondary px-3 py-1 rounded-full text-xs font-bold shadow-sm">
              100% Personalizable
            </span>
          )}
        </Link>

        {/* Contenido de la Tarjeta */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2 text-primary text-xs font-bold mb-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-sm">schedule</span>
              <span>Elaboración artesanal: ~{tiempo_elaboracion_dias} días</span>
            </span>
            <span className="inline-flex items-center gap-1 text-on-surface-variant">
              <span className="material-symbols-outlined text-sm text-primary">forum</span>
              <span>{totalComentarios}</span>
            </span>
          </div>
          <Link to={rutaDetalle} state={{ item: producto }} className="no-underline">
            <h3 className="font-headline-sm text-lg text-on-surface hover:text-primary font-bold mb-2 transition-colors">
              {nombre}
            </h3>
          </Link>
          <p className="text-sm text-on-surface-variant mb-0 leading-relaxed line-clamp-3">
            {descripcion}
          </p>
        </div>
      </div>

      {/* Pie de Tarjeta con Precio y Acciones */}
      <div className="px-5 pb-5 pt-2 border-t border-outline-variant/40 flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-on-surface-variant font-semibold">
            {precioNumerico > 0 ? 'Precio base desde:' : 'Precio:'}
          </span>
          <div className="text-right">
            <span className="text-xl font-bold text-primary-container block leading-tight">
              {precioNumerico > 0 ? `₡${precioFormateado}` : 'A cotizar'}
            </span>
            {precioUsd && (
              <span className="text-[11px] font-semibold text-on-surface-variant">
                ≈ ${precioUsd} USD
              </span>
            )}
          </div>
        </div>

        <Link
          to={rutaDetalle}
          state={{ item: producto }}
          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-primary-fixed text-primary hover:bg-primary hover:text-on-primary font-bold text-xs transition-colors no-underline"
        >
          <span className="material-symbols-outlined text-base">visibility</span>
          <span>Ver especificaciones y comentarios ({totalComentarios})</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onCotizar && onCotizar(producto)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] font-bold text-sm shadow-sm transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">auto_awesome</span>
            <span>Pedir a Medida</span>
          </button>

          <a
            href={`https://wa.me/50657147889?text=${encodeURIComponent(
              `Hola Creaciones Yuli, me interesa cotizar: ${nombre}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Cotizar ${nombre} por WhatsApp`}
            className="w-10 h-10 rounded-full bg-primary-fixed text-primary hover:bg-primary hover:text-on-primary flex items-center justify-center transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-lg">chat</span>
          </a>
        </div>
      </div>
    </article>
  );
}
