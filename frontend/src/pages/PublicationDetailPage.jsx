import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BuntingGarland from '../components/BuntingGarland';
import Footer from '../components/Footer';
import FeedbackBanner from '../components/FeedbackBanner';
import TipoCambioBadge from '../components/TipoCambioBadge';
import { useAuth } from '../context/AuthContext';
import { useWorkshop } from '../context/WorkshopContext';
import { resolverEspecificacionesProducto } from '../utils/especificacionesProducto';
import api from '../services/api';

const mapDetalle = (raw) => {
  if (!raw) return null;
  const idPub = raw.id_publicacion || raw.id || null;
  return {
    id_publicacion: idPub ? Number(String(idPub).replace(/^pub-/, '')) : null,
    id_clave: raw.id_producto || (idPub ? `pub-${idPub}` : ''),
    titulo: raw.titulo || raw.nombre || 'Creación Artesanal',
    categoria:
      typeof raw.categoria === 'object'
        ? raw.categoria?.nombre || 'Creaciones Yuli'
        : raw.categoria || 'Creaciones Yuli',
    cliente_referencia: raw.cliente_referencia || 'Trabajo artesanal del taller',
    precio_crc: Number(raw.precio_referencia_crc ?? raw.precio_base_crc ?? 0),
    tiempo_elaboracion_dias: raw.tiempo_elaboracion_dias || null,
    descripcion: raw.descripcion || '',
    especificaciones: raw.especificaciones || {},
    // Al entrar a la publicación siempre se conserva la fotografía REAL original como principal
    imagen: raw.imagen || raw.imagen_url || '/assets/creaciones/pinata-cola-sirena-50cm.jpg',
    imagen_portada_ia: raw.imagen_portada_ia || null,
    fecha_publicacion: raw.created_at
      ? new Date(raw.created_at).toLocaleDateString('es-CR')
      : raw.fecha_publicacion || 'Catálogo Creaciones Yuli',
    comentarios: Array.isArray(raw.comentarios)
      ? raw.comentarios.map((c) => ({
          id: c.id_comentario || c.id,
          autor: c.autor || 'Usuario de Creaciones Yuli',
          texto: c.texto,
          fecha: c.created_at
            ? new Date(c.created_at).toLocaleDateString('es-CR')
            : c.fecha || 'Reciente'
        }))
      : []
  };
};

export default function PublicationDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { estaAutenticado, rol } = useAuth();
  const { agregarComentario } = useWorkshop();

  const previewInicialRef = useRef(
    location.state?.item ? mapDetalle(location.state.item) : null
  );
  const [detalle, setDetalle] = useState(() => previewInicialRef.current);
  const [cargando, setCargando] = useState(() => !previewInicialRef.current);
  const [errorCarga, setErrorCarga] = useState('');
  const [tipoCambio, setTipoCambio] = useState(null);
  const [nuevoComentario, setNuevoComentario] = useState('');
  const [enviandoCom, setEnviandoCom] = useState(false);
  const [feedback, setFeedback] = useState(null);
  // Al entrar a la publicación siempre se muestra la fotografía real original por defecto
  const [vistaImagen, setVistaImagen] = useState('real');

  const idNumerico = Number(String(id || '').replace(/^pub-/, ''));
  const esPublicacionReal = Number.isInteger(idNumerico) && idNumerico > 0 && !String(id).startsWith('prod-');

  const cargarPublicacion = useCallback(async () => {
    setErrorCarga('');
    const tienePreview = Boolean(previewInicialRef.current);

    if (!esPublicacionReal) {
      if (tienePreview) {
        setCargando(false);
        return;
      }
      try {
        const res = await api.get('/productos');
        const prodId = Number(String(id || '').replace(/^prod-/, ''));
        const found = (res.data?.data || []).find((p) => Number(p.id_producto) === prodId);
        if (found) {
          setDetalle(mapDetalle(found));
        } else {
          setErrorCarga('No encontramos esta creación en el catálogo.');
        }
      } catch {
        setErrorCarga('No pudimos cargar el detalle de esta creación en este momento.');
      } finally {
        setCargando(false);
      }
      return;
    }

    try {
      const res = await api.get(`/publicaciones/${idNumerico}`);
      if (res.data?.ok && res.data?.data) {
        setDetalle(mapDetalle(res.data.data));
        setCargando(false);
        return;
      }
    } catch {
      // Si el backend no respondió, intentar respaldo local del catálogo empaquetado
    }

    if (!tienePreview) {
      try {
        const respLocal = await fetch('/catalogo-creaciones.json');
        if (respLocal.ok) {
          const json = await respLocal.json();
          const found = (json.publicaciones || []).find(
            (p) => Number(p.id_publicacion || p.id) === idNumerico
          );
          if (found) {
            setDetalle(mapDetalle(found));
            setCargando(false);
            return;
          }
        }
      } catch {
        // Ignorar
      }
      setErrorCarga('No encontramos esta publicación en Creaciones Yuli.');
    }
    setCargando(false);
  }, [esPublicacionReal, id, idNumerico]);

  // Subir al inicio únicamente una vez al cambiar de publicación (nunca al actualizar datos o comentarios)
  useEffect(() => {
    window.scrollTo(0, 0);
    setVistaImagen('real');
  }, [id]);

  useEffect(() => {
    cargarPublicacion();
  }, [cargarPublicacion]);

  const handleComentar = async (e) => {
    e.preventDefault();
    if (!nuevoComentario.trim() || !detalle?.id_publicacion || enviandoCom) return;

    setEnviandoCom(true);
    setFeedback(null);
    try {
      await agregarComentario(detalle.id_publicacion, nuevoComentario.trim());
      setNuevoComentario('');
      await cargarPublicacion();
      setFeedback({
        tipo: 'exito',
        titulo: 'Comentario publicado',
        mensaje: 'Tu comentario ya es visible en esta publicación.'
      });
    } catch (err) {
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudo publicar tu comentario',
        mensaje: err.response?.data?.mensaje || 'Inicia sesión e intenta nuevamente.'
      });
    } finally {
      setEnviandoCom(false);
    }
  };

  const handlePedirAMedida = () => {
    if (!detalle) return;
    if (!estaAutenticado) {
      navigate('/login');
      return;
    }
    navigate(rol === 'Administrador' ? '/admin' : '/cliente', {
      state: { productoSeleccionado: { nombre: detalle.titulo, categoria: detalle.categoria } }
    });
  };

  const specs = detalle
    ? resolverEspecificacionesProducto({
        titulo: detalle.titulo,
        categoria: detalle.categoria,
        descripcion: detalle.descripcion,
        tiempo_elaboracion_dias: detalle.tiempo_elaboracion_dias,
        especificaciones: detalle.especificaciones
      })
    : null;

  const precioUsd =
    detalle?.precio_crc > 0 && Number(tipoCambio?.venta) > 0
      ? (detalle.precio_crc / Number(tipoCambio.venta)).toFixed(2)
      : null;

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Detalle de Creación Artesanal • Descripción, Especificaciones y Comentarios" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        {/* Navegación superior */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant hover:border-primary text-xs font-bold text-on-surface no-underline"
            >
              <span className="material-symbols-outlined text-base">arrow_back</span>
              <span>Volver al Catálogo</span>
            </Link>
            {estaAutenticado && (
              <Link
                to={rol === 'Administrador' ? '/admin' : '/cliente'}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary-fixed text-primary text-xs font-bold no-underline"
              >
                <span className="material-symbols-outlined text-base">dynamic_feed</span>
                <span>Ir a mi panel</span>
              </Link>
            )}
          </div>
          <TipoCambioBadge compact onLoaded={setTipoCambio} />
        </div>

        {cargando ? (
          <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant p-12 text-center">
            <p className="text-sm text-on-surface-variant mb-0">Cargando detalles de la publicación...</p>
          </div>
        ) : errorCarga || !detalle ? (
          <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant p-10 text-center space-y-4">
            <h1 className="font-display text-2xl text-on-surface mb-0">
              {errorCarga || 'Publicación no disponible'}
            </h1>
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-primary text-on-primary text-sm font-bold no-underline"
            >
              Explorar catálogo completo
            </Link>
          </div>
        ) : (
          <>
            {/* Ficha principal del producto */}
            <section className="bg-surface-container-lowest rounded-3xl border border-outline-variant shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              {/* Fotografía (siempre inicia mostrando la foto REAL original del trabajo artesanal) */}
              <div className="lg:col-span-6 bg-surface-container relative min-h-[340px] lg:min-h-[480px] flex flex-col">
                <div className="relative flex-1 min-h-[340px]">
                  <img
                    src={
                      vistaImagen === 'portada_ia' && detalle.imagen_portada_ia
                        ? detalle.imagen_portada_ia
                        : detalle.imagen
                    }
                    alt={detalle.titulo}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-4 left-4 bg-primary text-on-primary px-3.5 py-1.5 rounded-full text-xs font-bold shadow-sm">
                    {detalle.categoria}
                  </span>
                  <span className="absolute top-4 right-4 bg-inverse-surface/85 text-white px-3 py-1 rounded-full text-[11px] font-bold shadow-sm">
                    {vistaImagen === 'portada_ia' && detalle.imagen_portada_ia
                      ? 'Portada con fondo de marca'
                      : 'Fotografía real del taller'}
                  </span>
                  <span className="absolute bottom-4 right-4 bg-secondary text-on-secondary px-3.5 py-1.5 rounded-full text-xs font-bold shadow-sm">
                    100% Personalizable
                  </span>
                </div>

                {detalle.imagen_portada_ia && (
                  <div className="p-3 bg-surface-container-low border-t border-outline-variant/60 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVistaImagen('real')}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                        vistaImagen === 'real'
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant'
                      }`}
                    >
                      Foto Real Original
                    </button>
                    <button
                      type="button"
                      onClick={() => setVistaImagen('portada_ia')}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                        vistaImagen === 'portada_ia'
                          ? 'bg-secondary text-on-secondary shadow-sm'
                          : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant'
                      }`}
                    >
                      Portada de Estudio
                    </button>
                  </div>
                )}
              </div>

              {/* Información, descripción de la admin y especificaciones */}
              <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant mb-2">
                      <span className="font-bold text-primary">Creaciones Yuli</span>
                      <span>•</span>
                      <span>{detalle.cliente_referencia}</span>
                      <span>•</span>
                      <span>{detalle.fecha_publicacion}</span>
                    </div>
                    <h1 className="font-display text-2xl sm:text-3xl text-on-surface leading-tight mb-3">
                      {detalle.titulo}
                    </h1>

                    <div className="inline-flex flex-wrap items-baseline gap-3 px-4 py-2.5 rounded-2xl bg-primary-fixed/50 border border-primary/25">
                      <span className="text-xs font-bold text-on-surface-variant">
                        {detalle.precio_crc > 0 ? 'Precio de referencia:' : 'Precio:'}
                      </span>
                      <span className="text-2xl font-bold text-primary-container">
                        {detalle.precio_crc > 0
                          ? `₡${detalle.precio_crc.toLocaleString('es-CR')}`
                          : 'A cotizar a medida'}
                      </span>
                      {precioUsd && (
                        <span className="text-xs font-bold text-primary">≈ ${precioUsd} USD</span>
                      )}
                    </div>
                  </div>

                  {/* Descripción escrita por la administradora */}
                  <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/60">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-secondary mb-1.5 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-base">description</span>
                      <span>Descripción del producto (Administradora)</span>
                    </h2>
                    <p className="text-sm text-on-surface leading-relaxed mb-0 whitespace-pre-line">
                      {detalle.descripcion}
                    </p>
                  </div>

                  {/* Especificaciones del producto */}
                  {specs && (
                    <div className="space-y-2.5">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-primary mb-2 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-base">straighten</span>
                        <span>Especificaciones del producto</span>
                      </h2>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/50">
                          <span className="font-bold text-primary block mb-0.5">Tamaño / Medidas</span>
                          <span className="text-on-surface">{specs.tamano}</span>
                        </div>

                        <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/50">
                          <span className="font-bold text-primary block mb-0.5">Tiempo de elaboración</span>
                          <span className="text-on-surface">{specs.tiempo_elaboracion}</span>
                        </div>

                        <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/50 sm:col-span-2">
                          <span className="font-bold text-primary block mb-0.5">Materiales principales</span>
                          <span className="text-on-surface">{specs.materiales}</span>
                        </div>

                        <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/50 sm:col-span-2">
                          <span className="font-bold text-primary block mb-0.5">Personalización e incluye</span>
                          <span className="text-on-surface block">{specs.personalizacion}</span>
                          <span className="text-on-surface-variant block mt-1">{specs.incluye}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Botones de acción */}
                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-outline-variant/60">
                  <button
                    type="button"
                    onClick={handlePedirAMedida}
                    className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] font-bold text-sm shadow-md cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-lg">auto_awesome</span>
                    <span>Pedir a Medida</span>
                  </button>

                  <a
                    href={`https://wa.me/50657147889?text=${encodeURIComponent(
                      `Hola Creaciones Yuli, vi "${detalle.titulo}" en la página y me gustaría cotizar uno similar.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-primary text-on-primary hover:bg-primary-container font-bold text-sm shadow-sm no-underline"
                  >
                    <span className="material-symbols-outlined text-lg">chat</span>
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </section>

            {/* Sección de comentarios de las personas */}
            <section className="bg-surface-container-lowest rounded-3xl border border-outline-variant p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant/60">
                <h2 className="text-xl font-bold text-on-surface mb-0 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">forum</span>
                  <span>Comentarios de clientes ({detalle.comentarios.length})</span>
                </h2>
                <span className="text-xs text-on-surface-variant">
                  Opiniones y consultas sobre esta creación artesanal
                </span>
              </div>

              {feedback && (
                <FeedbackBanner
                  tipo={feedback.tipo}
                  titulo={feedback.titulo}
                  mensaje={feedback.mensaje}
                  onClose={() => setFeedback(null)}
                />
              )}

              {detalle.comentarios.length === 0 ? (
                <div className="p-6 rounded-2xl bg-surface-container-low border border-outline-variant/50 text-center">
                  <p className="text-sm text-on-surface-variant mb-0">
                    Todavía no hay comentarios en esta publicación. Sé la primera persona en compartir tu opinión o consulta.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {detalle.comentarios.map((com) => (
                    <article
                      key={com.id}
                      className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/60"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-full bg-primary-fixed text-primary text-xs font-bold flex items-center justify-center">
                            {String(com.autor || 'U').slice(0, 1).toUpperCase()}
                          </span>
                          <strong className="text-sm text-primary">{com.autor}</strong>
                        </div>
                        <span className="text-xs text-on-surface-variant">{com.fecha}</span>
                      </div>
                      <p className="text-sm text-on-surface mb-0 pl-9">{com.texto}</p>
                    </article>
                  ))}
                </div>
              )}

              {/* Formulario para comentar */}
              {detalle.id_publicacion &&
                (estaAutenticado ? (
                  <form onSubmit={handleComentar} className="flex flex-col sm:flex-row gap-2.5 pt-2">
                    <input
                      type="text"
                      required
                      disabled={enviandoCom}
                      value={nuevoComentario}
                      onChange={(e) => setNuevoComentario(e.target.value)}
                      placeholder="Escribe un comentario o consulta sobre este producto..."
                      className="flex-1 px-4 py-3 rounded-full border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                    <button
                      type="submit"
                      disabled={enviandoCom || !nuevoComentario.trim()}
                      className="px-6 py-3 rounded-full bg-primary text-on-primary hover:bg-primary-container font-bold text-sm shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      {enviandoCom ? 'Enviando...' : 'Publicar comentario'}
                    </button>
                  </form>
                ) : (
                  <div className="p-4 rounded-2xl bg-primary-fixed/40 border border-primary/25 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs sm:text-sm text-on-surface">
                      ¿Te gustó esta creación o quieres preguntar algo? Inicia sesión para dejar tu comentario.
                    </span>
                    <Link
                      to="/login"
                      className="px-5 py-2 rounded-full bg-primary text-on-primary text-xs font-bold no-underline"
                    >
                      Iniciar sesión para comentar
                    </Link>
                  </div>
                ))}
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
