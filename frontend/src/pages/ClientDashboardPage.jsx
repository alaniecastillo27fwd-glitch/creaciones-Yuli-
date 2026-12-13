import { useState, useEffect } from'react';
import { Link, useSearchParams } from'react-router-dom';
import Navbar from'../components/Navbar';
import BuntingGarland from'../components/BuntingGarland';
import Footer from'../components/Footer';
import FeedbackBanner from '../components/FeedbackBanner';
import ClientAgentPanel from '../components/ClientAgentPanel';
import MollyPoodleAvatar from '../components/MollyPoodleAvatar';
import { useAuth } from '../context/AuthContext';
import { useWorkshop, CATEGORIAS_PEDIDO } from'../context/WorkshopContext';
import { resolverEspecificacionesProducto } from '../utils/especificacionesProducto';

const ALLOWED_IMAGE_MIMES = ['image/jpeg','image/png','image/webp'];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

export default function ClientDashboardPage() {
  const { usuario } = useAuth();
  const [searchParams] = useSearchParams();
  const {
    publicaciones,
    cotizaciones,
    agregarComentario,
    crearPedidoConFotos
  } = useWorkshop();

  const productoPreNombre = searchParams.get('nombre') ||'';
  const productoPreId = searchParams.get('producto') || null;

  const [seccionActiva, setSeccionActiva] = useState(
    productoPreNombre?'hacer_pedido' :'scroll'
  );
  const [filtroCategoriaScroll, setFiltroCategoriaScroll] = useState('Todas');
  const [textosComentario, setTextosComentario] = useState({});

  const [categoria, setCategoria] = useState('Piñata');
  const [otraCategoriaEspecifica, setOtraCategoriaEspecifica] = useState('');
  const [tituloPedido, setTituloPedido] = useState(productoPreNombre);
  const [descripcion, setDescripcion] = useState('');
  const [fechaEntrega, setFechaEntrega] = useState('');
  const [presupuestoEstimado, setPresupuestoEstimado] = useState('');
  const [fotosSubidas, setFotosSubidas] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (productoPreNombre) {
      setTituloPedido(productoPreNombre);
      setSeccionActiva('hacer_pedido');
    }
  }, [productoPreNombre]);

  const handleSubirFotos = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = [];
    for (const file of files.slice(0, 4)) {
      if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
        setFeedback({
          tipo:'aviso',
          titulo:'Formato de archivo no permitido',
          mensaje:'Solo se permiten imágenes JPEG, PNG o WebP.'
        });
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setFeedback({
          tipo:'aviso',
          titulo:'Imagen demasiado grande',
          mensaje:'Cada imagen debe pesar máximo 2 MB.'
        });
        continue;
      }
      validFiles.push(file);
    }

    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setFotosSubidas((prev) => [...prev.slice(0, 3), ev.target.result]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const eliminarFotoSubida = (index) => {
    setFotosSubidas((prev) => prev.filter((_, idx) => idx!== index));
  };

  const handleEnviarComentario = async (e, idPublicacion) => {
    e.preventDefault();
    const texto = textosComentario[idPublicacion] ||'';
    if (!texto.trim()) return;

    try {
      await agregarComentario(idPublicacion, texto);
      setTextosComentario((prev) => ({...prev, [idPublicacion]:'' }));
    } catch (error) {
      setFeedback({
        tipo:'error',
        titulo:'No se pudo guardar tu comentario',
        mensaje: error.response?.data?.mensaje ||'Verifica tu conexión e inténtalo de nuevo.'
      });
    }
  };

  const handleCrearPedido = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const categoriaFinal =
      categoria ==='Otro' && otraCategoriaEspecifica.trim()
       ? `Otro (${otraCategoriaEspecifica.trim()})`
        : categoria;

    if (!tituloPedido.trim() ||!descripcion.trim() ||!fechaEntrega) {
      setFeedback({
        tipo:'aviso',
        titulo:'Faltan detalles de tu pedido',
        mensaje:
'Por favor completa el título o temática, las especificaciones y la fecha en que necesitas tu creación.'
      });
      return;
    }

    setEnviando(true);
    try {
      await crearPedidoConFotos({
        id_producto: productoPreId,
        categoria: categoriaFinal,
        titulo_pedido: tituloPedido.trim(),
        descripcion: descripcion.trim(),
        fecha_entrega: fechaEntrega,
        presupuesto_estimado_crc: presupuestoEstimado,
        fotos_referencia: fotosSubidas
      });

      setFeedback({
        tipo:'exito',
        titulo:'¡Tu pedido personalizado fue enviado!',
        mensaje:
'Yuli revisará tus fotos y especificaciones en su apartado de Cotizaciones. Cuando lo acepte, aparecerá aquí el aviso para coordinar por WhatsApp.'
      });

      setTituloPedido('');
      setDescripcion('');
      setFechaEntrega('');
      setPresupuestoEstimado('');
      setOtraCategoriaEspecifica('');
      setFotosSubidas([]);
      setSeccionActiva('mis_pedidos');
    } catch (error) {
      const errores = error.response?.data?.errores;
      setFeedback({
        tipo:'error',
        titulo:'No se pudo registrar el pedido',
        mensaje: Array.isArray(errores)
         ? errores.join('')
          : error.response?.data?.mensaje ||'Revisa los datos e inténtalo nuevamente.'
      });
    } finally {
      setEnviando(false);
    }
  };

  // El backend ya filtra GET /api/pedidos estrictamente al id_usuario autenticado (sin fugas de PII)
  const misPedidos = cotizaciones;
  const pedidosAceptadosCount = misPedidos.filter((p) => p.estado ==='aceptado').length;

  const publicacionesFiltradas =
    filtroCategoriaScroll ==='Todas'
     ? publicaciones
      : publicaciones.filter(
          (p) => p.categoria.toLowerCase() === filtroCategoriaScroll.toLowerCase()
        );

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Espacio de Usuario • Explora en scroll los trabajos realizados y solicita pedidos a medida" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8">
        <header className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold mb-2">
              <span className="material-symbols-outlined text-sm">verified_user</span>
              <span>Sesión Autenticada • Rol: Cliente</span>
            </div>
            <h1 className="font-display text-3xl text-on-surface mb-1">
              ¡Hola, {usuario?.nombre_completo ||'Cliente'}!
            </h1>
            <p className="text-sm text-on-surface-variant mb-0">
              Explora en scroll los trabajos del taller, comenta o envía tu solicitud personalizada con fotos de referencia.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSeccionActiva('scroll')}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                seccionActiva ==='scroll'
                 ?'bg-primary text-on-primary shadow-md'
                  :'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-base">dynamic_feed</span>
              <span>Scroll de Trabajos ({publicaciones.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSeccionActiva('hacer_pedido')}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                seccionActiva ==='hacer_pedido'
                 ?'bg-secondary text-on-secondary shadow-md'
                  :'bg-secondary-fixed text-secondary hover:bg-secondary hover:text-on-secondary'
              }`}
            >
              <span className="material-symbols-outlined text-base">add_a_photo</span>
              <span>Hacer Pedido con Fotos</span>
            </button>

            <button
              type="button"
              onClick={() => setSeccionActiva('mis_pedidos')}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                seccionActiva ==='mis_pedidos'
                 ?'bg-primary-container text-on-primary-container shadow-md'
                  :'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-base">notifications_active</span>
              <span>Mis Pedidos ({misPedidos.length})</span>
              {pedidosAceptadosCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-secondary text-white text-[11px]">
                  {pedidosAceptadosCount} aceptado
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSeccionActiva('asesor_ia')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                seccionActiva === 'asesor_ia'
                  ? 'bg-secondary text-on-secondary shadow-md'
                  : 'bg-secondary-fixed text-secondary hover:bg-secondary hover:text-on-secondary'
              }`}
            >
              <MollyPoodleAvatar size="xs" />
              <span>Habla con Molly</span>
            </button>
          </div>
        </header>

        {feedback && (
          <FeedbackBanner
            tipo={feedback.tipo}
            titulo={feedback.titulo}
            mensaje={feedback.mensaje}
            onClose={() => setFeedback(null)}
          />
        )}

        {/* SECCIÓN 1: MURO EN SCROLL CONECTADO A POSTGRESQL */}
        {seccionActiva ==='scroll' && (
          <section>
            <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6">
              <span className="text-xs font-bold uppercase text-on-surface-variant whitespace-nowrap mr-1">
                Ver en Scroll:
              </span>
              {['Todas',...CATEGORIAS_PEDIDO].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFiltroCategoriaScroll(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    filtroCategoriaScroll === cat
                     ?'bg-primary text-on-primary shadow-sm'
                      :'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-primary'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="max-w-3xl mx-auto space-y-8">
              {publicacionesFiltradas.map((pub) => (
                <article
                  key={pub.id}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm overflow-hidden"
                >
                  <div className="p-4 sm:p-5 flex items-center justify-between gap-3 border-b border-outline-variant/50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center font-bold">
                        <span className="material-symbols-outlined">celebration</span>
                      </div>
                      <div>
                        <span className="font-bold text-sm text-on-surface block">
                          Creaciones Yuli • {pub.cliente_referencia}
                        </span>
                        <span className="text-xs text-on-surface-variant">
                          {pub.fecha_publicacion}
                        </span>
                      </div>
                    </div>

                    <span className="px-3 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold">
                      {pub.categoria}
                    </span>
                  </div>

                  <Link
                    to={`/publicacion/${pub.id}`}
                    state={{ item: pub }}
                    className="block relative max-h-[440px] w-full overflow-hidden bg-surface-container no-underline"
                  >
                    <img
                      src={pub.imagen_portada_ia || pub.imagen}
                      alt={pub.titulo}
                      loading="lazy"
                      className="w-full h-96 object-cover hover:scale-[1.02] transition-transform duration-300"
                    />
                    {pub.imagen_portada_ia && (
                      <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-surface-container-lowest/90 text-primary text-[11px] font-bold shadow-sm">
                        Portada Estudio • Entra para ver foto real
                      </span>
                    )}
                    {pub.precio_referencia_crc > 0 && (
                      <span className="absolute bottom-3 right-3 px-3.5 py-1.5 rounded-full bg-inverse-surface/90 text-white text-xs font-bold shadow-md">
                        Referencia: ₡{Number(pub.precio_referencia_crc).toLocaleString('es-CR')}
                      </span>
                    )}
                  </Link>

                  <div className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <Link
                        to={`/publicacion/${pub.id}`}
                        state={{ item: pub }}
                        className="no-underline"
                      >
                        <h2 className="text-xl font-bold text-on-surface hover:text-primary transition-colors mb-0">
                          {pub.titulo}
                        </h2>
                      </Link>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/publicacion/${pub.id}`}
                          state={{ item: pub }}
                          className="px-3.5 py-1.5 rounded-full bg-primary-fixed text-primary hover:bg-primary hover:text-on-primary text-xs font-bold inline-flex items-center gap-1 no-underline transition-colors"
                        >
                          <span className="material-symbols-outlined text-sm">visibility</span>
                          <span>Ver especificaciones</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setCategoria(
                              CATEGORIAS_PEDIDO.includes(pub.categoria)? pub.categoria :'Otro'
                            );
                            setTituloPedido(`Inspirado en: ${pub.titulo}`);
                            setSeccionActiva('hacer_pedido');
                          }}
                          className="px-4 py-1.5 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] text-xs font-bold shadow-sm flex items-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-sm">auto_awesome</span>
                          <span>Pedir uno similar</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-on-surface-variant leading-relaxed mb-3">
                      {pub.descripcion}
                    </p>

                    {(() => {
                      const sp = resolverEspecificacionesProducto({
                        titulo: pub.titulo,
                        categoria: pub.categoria,
                        descripcion: pub.descripcion,
                        especificaciones: pub.especificaciones
                      });
                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4 p-3 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs">
                          <div>
                            <strong className="text-primary">Tamaño:</strong>{' '}
                            <span className="text-on-surface-variant">{sp.tamano}</span>
                          </div>
                          <div>
                            <strong className="text-primary">Materiales:</strong>{' '}
                            <span className="text-on-surface-variant">{sp.materiales}</span>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="pt-4 border-t border-outline-variant/60">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-3 flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm text-primary">forum</span>
                        <span>Comentarios ({pub.comentarios.length})</span>
                      </h3>

                      <div className="space-y-2.5 mb-4">
                        {pub.comentarios.length === 0? (
                          <p className="text-xs text-on-surface-variant italic mb-0">
                            Sé la primera persona en comentar este trabajo artesanal.
                          </p>
                        ) : (
                          pub.comentarios.map((com) => (
                            <div
                              key={com.id}
                              className="p-3 rounded-xl bg-surface-container-low text-xs"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <strong className="text-primary">{com.autor}</strong>
                                <span className="text-[11px] text-on-surface-variant">
                                  {com.fecha}
                                </span>
                              </div>
                              <p className="text-on-surface mb-0">{com.texto}</p>
                            </div>
                          ))
                        )}
                      </div>

                      <form
                        onSubmit={(e) => handleEnviarComentario(e, pub.id)}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          placeholder="Escribe un comentario sobre esta creación..."
                          value={textosComentario[pub.id] ||''}
                          onChange={(e) =>
                            setTextosComentario((prev) => ({
                             ...prev,
                              [pub.id]: e.target.value
                            }))
                          }
                          className="flex-1 px-4 py-2 rounded-full bg-surface border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer"
                        >
                          Comentar
                        </button>
                      </form>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* SECCIÓN 2: FORMULARIO DE PEDIDO PERSONALIZADO CON FOTOS VALIDADAS */}
        {seccionActiva ==='hacer_pedido' && (
          <section className="max-w-3xl mx-auto bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 sm:p-8 shadow-sm">
            <div className="mb-6">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-xs font-bold mb-2">
                <span className="material-symbols-outlined text-sm">palette</span>
                Personalización a tu Medida
              </span>
              <h2 className="font-display text-2xl sm:text-3xl text-on-surface mb-1">
                Hacer un Pedido Personalizado
              </h2>
              <p className="text-sm text-on-surface-variant mb-0">
                Elige la categoría, sube fotos de referencia (JPEG/PNG/WebP hasta 2 MB) y envíaselo a Yuli para su cotización.
              </p>
            </div>

            <form onSubmit={handleCrearPedido} className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-on-surface mb-2">
                  1. Elige la categoría de tu pedido *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CATEGORIAS_PEDIDO.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoria(cat)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        categoria === cat
                         ?'bg-primary text-on-primary border-primary shadow-sm'
                          :'bg-surface border-outline-variant text-on-surface-variant hover:border-primary'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {categoria ==='Otro' && (
                  <input
                    type="text"
                    placeholder="Especifica qué tipo de creación deseas..."
                    value={otraCategoriaEspecifica}
                    onChange={(e) => setOtraCategoriaEspecifica(e.target.value)}
                    required
                    className="mt-2.5 w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface"
                  />
                )}
              </div>

              <div>
                <label htmlFor="pedido-titulo" className="block text-sm font-bold text-on-surface mb-1">
                  2. Temática o nombre de la idea *
                </label>
                <input
                  id="pedido-titulo"
                  type="text"
                  placeholder="Ej. Piñata 3D de Spider-Man / Decoración de Fiesta Safari"
                  value={tituloPedido}
                  onChange={(e) => setTituloPedido(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-on-surface mb-1">
                  3. Agrega fotos de referencia (JPEG, PNG o WebP, máximo 4 imágenes de 2 MB)
                </label>
                <div className="border-2 border-dashed border-primary/40 rounded-2xl bg-primary-fixed/30 p-5 text-center">
                  <span className="material-symbols-outlined text-3xl text-primary mb-1">
                    add_photo_alternate
                  </span>
                  <p className="text-xs text-on-surface-variant mb-3">
                    Sube fotos desde tu dispositivo para mostrar el diseño o los colores deseados.
                  </p>
                  <label className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-bold shadow-sm hover:bg-primary-container cursor-pointer">
                    <span className="material-symbols-outlined text-base">upload_file</span>
                    <span>Seleccionar Fotos</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleSubirFotos}
                      className="hidden"
                    />
                  </label>

                  {fotosSubidas.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                      {fotosSubidas.map((fotoUrl, index) => (
                        <div
                          key={index}
                          className="relative rounded-xl overflow-hidden border border-outline-variant h-28 bg-white shadow-sm"
                        >
                          <img
                            src={fotoUrl}
                            alt={`Referencia ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => eliminarFotoSubida(index)}
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-secondary text-white text-xs font-bold flex items-center justify-center shadow cursor-pointer"
                            aria-label="Quitar foto"
                          >
                            X
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="pedido-desc" className="block text-sm font-bold text-on-surface mb-1">
                  4. Especificaciones (tamaño, colores, nombre y edad del festejado) *
                </label>
                <textarea
                  id="pedido-desc"
                  rows="3"
                  placeholder="Indica medidas, colores, leyenda y cualquier detalle especial..."
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pedido-fecha" className="block text-sm font-bold text-on-surface mb-1">
                    Fecha para la entrega *
                  </label>
                  <input
                    id="pedido-fecha"
                    type="date"
                    value={fechaEntrega}
                    onChange={(e) => setFechaEntrega(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface"
                  />
                </div>

                <div>
                  <label htmlFor="pedido-presupuesto" className="block text-sm font-bold text-on-surface mb-1">
                    Presupuesto estimado (₡)
                  </label>
                  <input
                    id="pedido-presupuesto"
                    type="number"
                    min="0"
                    placeholder="Ej. 15000 (opcional)"
                    value={presupuestoEstimado}
                    onChange={(e) => setPresupuestoEstimado(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={enviando}
                className="w-full py-3.5 px-6 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] font-bold text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-lg">send</span>
                <span>
                  {enviando?'Enviando tu pedido...' :'Enviar Pedido a Cotización'}
                </span>
              </button>
            </form>
          </section>
        )}

        {/* SECCIÓN 3: MIS PEDIDOS PROPIOS (DESDE POSTGRESQL) */}
        {seccionActiva ==='mis_pedidos' && (
          <section className="max-w-4xl mx-auto space-y-5">
            {misPedidos.length === 0? (
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-10 text-center">
                <h3 className="text-lg font-bold text-on-surface mb-1">
                  Aún no has enviado pedidos personalizados
                </h3>
                <p className="text-sm text-on-surface-variant mb-4">
                  Sube una foto de tu idea y elige la categoría para recibir tu cotización.
                </p>
                <button
                  type="button"
                  onClick={() => setSeccionActiva('hacer_pedido')}
                  className="px-6 py-2.5 rounded-full bg-secondary text-on-secondary text-sm font-bold cursor-pointer"
                >
                  Hacer mi primer pedido
                </button>
              </div>
            ) : (
              misPedidos.map((ped) => (
                <article
                  key={ped.id_pedido}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold">
                        {ped.categoria}
                      </span>
                      <span className="text-xs text-on-surface-variant">
                        Pedido #{ped.id_pedido} • Entrega: {ped.fecha_entrega}
                      </span>
                    </div>

                    {ped.estado ==='aceptado'? (
                      <span className="px-3.5 py-1 rounded-full bg-[#e6f4ea] text-[#137333] border border-[#137333]/30 text-xs font-bold flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm">check_circle</span>
                        ACEPTADO POR CREACIONES YULI
                      </span>
                    ) : ped.estado ==='rechazado'? (
                      <span className="px-3.5 py-1 rounded-full bg-[#fce8e6] text-[#c5221f] text-xs font-bold">
                        No disponible en esa fecha
                      </span>
                    ) : (
                      <span className="px-3.5 py-1 rounded-full bg-tertiary-fixed text-tertiary text-xs font-bold">
                        Pendiente de revisión por la dueña
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-on-surface mb-1">{ped.titulo_pedido}</h3>
                  <p className="text-sm text-on-surface-variant mb-3">{ped.descripcion}</p>

                  {ped.presupuesto_estimado_crc && (
                    <p className="text-sm font-bold text-primary mb-3">
                      Cotización / Presupuesto: ₡
                      {Number(ped.presupuesto_estimado_crc).toLocaleString('es-CR')}
                    </p>
                  )}

                  {Array.isArray(ped.fotos_referencia) && ped.fotos_referencia.length > 0 && (
                    <div className="flex flex-wrap gap-2.5 mb-4">
                      {ped.fotos_referencia.map((foto, i) => (
                        <img
                          key={i}
                          src={foto}
                          alt="Foto adjunta del pedido"
                          className="w-24 h-24 rounded-xl object-cover border border-outline-variant"
                        />
                      ))}
                    </div>
                  )}

                  {ped.estado ==='aceptado' && (
                    <div className="p-4 rounded-xl bg-primary-fixed/80 border-2 border-primary flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-3">
                      <div>
                        <strong className="text-sm text-primary-container flex items-center gap-1.5 mb-1">
                          <span className="material-symbols-outlined text-lg">celebration</span>
                          <span>
                            ¡Tu pedido fue aceptado! Ya puedes hablar vía WhatsApp sobre tu pedido:
                          </span>
                        </strong>
                        {ped.respuesta_admin && (
                          <p className="text-xs text-on-surface mb-0">
                            <strong>Mensaje de Yuli:</strong> {ped.respuesta_admin}
                          </p>
                        )}
                      </div>

                      <a
                        href={`https://wa.me/50657147889?text=${encodeURIComponent(
                          `¡Hola Yuli! Mi pedido #${ped.id_pedido} (${ped.categoria}: "${ped.titulo_pedido}") para el ${ped.fecha_entrega} fue ACEPTADO en la plataforma. Escribo para coordinar los detalles.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-2.5 rounded-full bg-[#137333] hover:bg-[#0f5c28] text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-base">chat</span>
                        <span>Hablar por WhatsApp (5714-7889)</span>
                      </a>
                    </div>
                  )}

                  {ped.estado ==='rechazado' && ped.respuesta_admin && (
                    <div className="p-3.5 rounded-xl bg-secondary-fixed/50 border border-secondary/30 text-xs text-on-surface mt-2">
                      <strong>Nota del taller:</strong> {ped.respuesta_admin}
                    </div>
                  )}
                </article>
              ))
            )}
          </section>
        )}

        {/* SECCIÓN 4: CHATBOT MASCOTA MOLLY EXCLUSIVO DEL ROL DE USUARIOS */}
        {seccionActiva === 'asesor_ia' && <ClientAgentPanel />}
      </main>

      <Footer />
    </div>
  );
}
