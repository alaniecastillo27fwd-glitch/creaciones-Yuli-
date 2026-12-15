import { useState } from'react';
import { Link } from 'react-router-dom';
import Navbar from'../components/Navbar';
import BuntingGarland from'../components/BuntingGarland';
import Footer from'../components/Footer';
import FeedbackBanner from'../components/FeedbackBanner';
import MaterialsManager from'../components/MaterialsManager';
import ConfirmDeleteModal from'../components/ConfirmDeleteModal';
import AdminAgentsHub from '../components/AdminAgentsHub';
import TipoCambioBadge from '../components/TipoCambioBadge';
import TreintaGestionHub from '../components/gestion/TreintaGestionHub';
import { useWorkshop, CATEGORIAS_PEDIDO } from '../context/WorkshopContext';
import { previsualizarPortadaEstudioIA } from '../services/aiService';

const ALLOWED_IMAGE_MIMES = ['image/jpeg','image/png','image/webp'];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

// Normaliza teléfonos de Costa Rica a formato E.164 (sin duplicar 506 ni generar enlaces vacíos)
const formatWhatsAppCR = (rawPhone) => {
  const digits = String(rawPhone ||'').replace(/\D/g,'');
  if (digits.length === 8) return `506${digits}`;
  if (digits.length === 11 && digits.startsWith('506')) return digits;
  return null;
};

export default function AdminDashboardPage() {
  const {
    publicaciones,
    cotizaciones,
    cargarPublicaciones,
    crearPublicacion,
    editarPublicacion,
    eliminarPublicacion,
    editarComentario,
    eliminarComentario,
    resolverCotizacionAdmin,
    eliminarCotizacionAdmin
  } = useWorkshop();

  const [tabActiva, setTabActiva] = useState('cotizaciones');
  const [pedidoParaAgentes, setPedidoParaAgentes] = useState(null);
  const [publicacionParaEstudio, setPublicacionParaEstudio] = useState(null);
  const [herramientaCotizaciones, setHerramientaCotizaciones] = useState(null);
  const [herramientaPublicaciones, setHerramientaPublicaciones] = useState(null);
  const [mostrarCotizadorMateriales, setMostrarCotizadorMateriales] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Estado de alerta de seguridad para eliminaciones del administrador
  const [alertaEliminacion, setAlertaEliminacion] = useState(null);
  const [eliminandoRegistro, setEliminandoRegistro] = useState(false);

  const confirmarEliminacionAdmin = async () => {
    if (!alertaEliminacion) return;
    setFeedback(null);
    setEliminandoRegistro(true);
    try {
      if (alertaEliminacion.tipo ==='cotizacion') {
        await eliminarCotizacionAdmin(alertaEliminacion.payload.id_pedido);
        setFeedback({
          tipo:'info',
          titulo: `Pedido #${alertaEliminacion.payload.id_pedido} eliminado`,
          mensaje: `Se eliminó la cotización "${alertaEliminacion.payload.titulo_pedido}".`
        });
      } else if (alertaEliminacion.tipo ==='publicacion') {
        await eliminarPublicacion(alertaEliminacion.payload.id);
        if (editandoPubId === alertaEliminacion.payload.id) {
          cancelarEdicionPublicacion();
        }
        setFeedback({
          tipo:'info',
          titulo:'Publicación eliminada',
          mensaje: `Se eliminó "${alertaEliminacion.payload.titulo}" y sus comentarios asociados.`
        });
      } else if (alertaEliminacion.tipo ==='comentario') {
        await eliminarComentario(
          alertaEliminacion.payload.idPublicacion,
          alertaEliminacion.payload.idComentario
        );
        if (editandoComId === alertaEliminacion.payload.idComentario) {
          setEditandoComId(null);
        }
        setFeedback({
          tipo:'info',
          titulo:'Comentario eliminado',
          mensaje: `Se eliminó el comentario de ${alertaEliminacion.payload.autor}.`
        });
      }
      setAlertaEliminacion(null);
    } catch (error) {
      setFeedback({
        tipo:'error',
        titulo:'No se pudo completar la eliminación',
        mensaje:
          error.response?.data?.mensaje ||
'Ocurrió un error al intentar eliminar el elemento.'
      });
    } finally {
      setEliminandoRegistro(false);
    }
  };

  // Estado de Cotizaciones
  const [notasRespuesta, setNotasRespuesta] = useState({});
  const [montosCotizados, setMontosCotizados] = useState({});

  const handleDecisionCotizacion = async (pedido, decision) => {
    setFeedback(null);
    const nota =
      notasRespuesta[pedido.id_pedido] ||
      (decision ==='aceptado'
       ? `¡Hola ${pedido.cliente_nombre}! Con mucho gusto aceptamos tu pedido de ${pedido.categoria}. Ya puedes escribirnos por WhatsApp al 5714-7889 para coordinar los detalles.`
        : `Hola ${pedido.cliente_nombre}, en la fecha solicitada tenemos la agenda llena, pero podemos coordinar otra fecha si gustas.`);

    const monto = montosCotizados[pedido.id_pedido]?? pedido.presupuesto_estimado_crc;

    try {
      await resolverCotizacionAdmin(pedido.id_pedido, decision, nota, monto);
      setFeedback({
        tipo: decision ==='aceptado'?'exito' :'aviso',
        titulo:
          decision ==='aceptado'
           ? `Pedido #${pedido.id_pedido} ACEPTADO`
            : `Pedido #${pedido.id_pedido} marcado como No Aceptado`,
        mensaje:
          decision ==='aceptado'
           ? `El cliente ${pedido.cliente_nombre} ya tiene habilitado el aviso y el botón directo para conversar por WhatsApp.`
            :'Se actualizó el estado de la cotización.'
      });
    } catch (error) {
      setFeedback({
        tipo:'error',
        titulo:'No se pudo actualizar el pedido',
        mensaje: error.response?.data?.mensaje ||'Ocurrió un error al actualizar el estado.'
      });
    }
  };

  // Estado CRUD de Publicaciones y Comentarios
  const [editandoPubId, setEditandoPubId] = useState(null);
  const [tituloPub, setTituloPub] = useState('');
  const [categoriaPub, setCategoriaPub] = useState('Piñata');
  const [clienteRefPub, setClienteRefPub] = useState('');
  const [precioRefPub, setPrecioRefPub] = useState('');
  const [descripcionPub, setDescripcionPub] = useState('');
  const [tamanoPub, setTamanoPub] = useState('');
  const [materialesPub, setMaterialesPub] = useState('');
  const [tiempoElabPub, setTiempoElabPub] = useState('');
  const [incluyePub, setIncluyePub] = useState('');
  const [imagenPub, setImagenPub] = useState('');
  const [portadaIaPub, setPortadaIaPub] = useState('');
  const [paletaPortadaPub, setPaletaPortadaPub] = useState('auto');
  const [generarPortadaAutoPub, setGenerarPortadaAutoPub] = useState(true);
  const [generandoPortadaForm, setGenerandoPortadaForm] = useState(false);
  const [guardandoPub, setGuardandoPub] = useState(false);

  const [editandoComId, setEditandoComId] = useState(null);
  const [textoComEditado, setTextoComEditado] = useState('');

  const handleSubirImagenPublicacion = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
      setFeedback({
        tipo:'aviso',
        titulo:'Formato de imagen no válido',
        mensaje:'Solo se permiten imágenes JPEG, PNG o WebP.'
      });
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setFeedback({
        tipo:'aviso',
        titulo:'Imagen demasiado grande',
        mensaje:'La imagen no debe superar los 2 MB.'
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) {
        setImagenPub(ev.target.result);
        setPortadaIaPub('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerarPortadaEnFormulario = async () => {
    if (!imagenPub.trim() || generandoPortadaForm) return;
    setGenerandoPortadaForm(true);
    setFeedback(null);
    try {
      const res = await previsualizarPortadaEstudioIA(
        imagenPub.trim(),
        paletaPortadaPub,
        editandoPubId || null
      );
      if (res?.imagen_portada_ia) {
        setPortadaIaPub(res.imagen_portada_ia);
        setFeedback({
          tipo: 'exito',
          titulo: 'Portada generada con fondo oficial de la página',
          mensaje: `Fondo aplicado: ${res.paleta_aplicada?.nombre || 'Paleta Creaciones Yuli'}. Esta portada se verá como imagen principal en el catálogo y al entrar se verá tu foto real.`
        });
      }
    } catch (error) {
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudo generar la portada IA',
        mensaje:
          error.response?.data?.mensaje ||
          'Verifica la fotografía seleccionada e intenta nuevamente.'
      });
    } finally {
      setGenerandoPortadaForm(false);
    }
  };

  const iniciarEdicionPublicacion = (pub) => {
    setEditandoPubId(pub.id);
    setTituloPub(pub.titulo);
    setCategoriaPub(pub.categoria);
    setClienteRefPub(pub.cliente_referencia);
    setPrecioRefPub(pub.precio_referencia_crc ||'');
    setDescripcionPub(pub.descripcion);
    setTamanoPub(pub.especificaciones?.tamano || '');
    setMaterialesPub(pub.especificaciones?.materiales || '');
    setTiempoElabPub(pub.especificaciones?.tiempo_elaboracion || '');
    setIncluyePub(pub.especificaciones?.incluye || '');
    setImagenPub(pub.imagen);
    setPortadaIaPub(pub.imagen_portada_ia || '');
    window.scrollTo({ top: 180, behavior:'smooth' });
  };

  const cancelarEdicionPublicacion = () => {
    setEditandoPubId(null);
    setTituloPub('');
    setCategoriaPub('Piñata');
    setClienteRefPub('');
    setPrecioRefPub('');
    setDescripcionPub('');
    setTamanoPub('');
    setMaterialesPub('');
    setTiempoElabPub('');
    setIncluyePub('');
    setImagenPub('');
    setPortadaIaPub('');
    setPaletaPortadaPub('auto');
  };

  const handleGuardarPublicacion = async (e) => {
    e.preventDefault();
    if (!tituloPub.trim() ||!descripcionPub.trim() || guardandoPub) return;

    const especificaciones = {
      tamano: tamanoPub.trim(),
      materiales: materialesPub.trim(),
      tiempo_elaboracion: tiempoElabPub.trim(),
      incluye: incluyePub.trim()
    };

    setGuardandoPub(true);
    try {
      if (editandoPubId) {
        await editarPublicacion(editandoPubId, {
          titulo: tituloPub,
          categoria: categoriaPub,
          cliente_referencia: clienteRefPub,
          precio_referencia_crc: precioRefPub,
          descripcion: descripcionPub,
          especificaciones,
          imagen: imagenPub,
          imagen_portada_ia: portadaIaPub || null
        });
        setFeedback({
          tipo:'exito',
          titulo:'Publicación actualizada',
          mensaje:'Los cambios ya se reflejan en la galería de trabajos.'
        });
      } else {
        await crearPublicacion({
          titulo: tituloPub,
          categoria: categoriaPub,
          cliente_referencia: clienteRefPub,
          precio_referencia_crc: precioRefPub,
          descripcion: descripcionPub,
          especificaciones,
          imagen: imagenPub,
          imagen_portada_ia: portadaIaPub || null,
          generar_portada_auto: generarPortadaAutoPub,
          paleta_portada: paletaPortadaPub
        });
        setFeedback({
          tipo:'exito',
          titulo:'Nueva creación publicada',
          mensaje:'La portada con fondo de marca quedó activa en el catálogo y tu foto real se verá al entrar a la publicación.'
        });
      }
      cancelarEdicionPublicacion();
    } catch (error) {
      setFeedback({
        tipo:'error',
        titulo:'No se pudo guardar la publicación',
        mensaje: error.response?.data?.mensaje ||'Revisa los campos e inténtalo de nuevo.'
      });
    } finally {
      setGuardandoPub(false);
    }
  };

  // Estado del Asistente IA Personal (delegado a services/aiService.js)
  const [consultaIA, setConsultaIA] = useState('');
  const [historialIA, setHistorialIA] = useState([
    {
      emisor:'ia',
      texto:
'¡Hola Yuli! Soy tu Asistente IA Personal de Creaciones Yuli. Puedo ayudarte con cálculos de costos, borradores para tus publicaciones o un resumen rápido de tu agenda.'
    }
  ]);

  const handleConsultarIA = async (e, promptDirecto = null) => {
    if (e) e.preventDefault();
    const textoUsuario = promptDirecto || consultaIA;
    if (!textoUsuario.trim()) return;

    const pendientes = cotizaciones.filter((c) => c.estado ==='pendiente').length;
    const respuesta = await consultarAsistentePersonal(textoUsuario, {
      totalCotizaciones: cotizaciones.length,
      pendientes
    });

    setHistorialIA((prev) => [
     ...prev,
      { emisor:'admin', texto: textoUsuario },
      { emisor:'ia', texto: respuesta }
    ]);
    if (!promptDirecto) setConsultaIA('');
  };

  const pendientesCount = cotizaciones.filter((c) => c.estado ==='pendiente').length;

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Panel Privado de la Dueña (Administradora) • Cotizaciones, Publicaciones, Inventario y Asistente IA" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8">
        <header className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-xs font-bold mb-2">
              <span className="material-symbols-outlined text-sm">workspace_premium</span>
              <span>Acceso Privado • Dueña de Creaciones Yuli</span>
            </span>
            <h1 className="font-display text-3xl text-on-surface mb-1">
              Centro de Control de la Dueña
            </h1>
            <p className="text-sm text-on-surface-variant mb-2">
              Administra cotizaciones, ventas, publicaciones, comentarios, materiales y tus herramientas del taller.
            </p>
            <TipoCambioBadge compact />
          </div>

          {/* 3 Pestañas del Panel de la Dueña (cada asistente trabaja integrado en su área natural) */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTabActiva('cotizaciones')}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                tabActiva ==='cotizaciones'
                 ?'bg-secondary text-on-secondary shadow-md'
                  :'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-base">request_quote</span>
              <span>Cotizaciones y Pedidos ({cotizaciones.length})</span>
              {pendientesCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-white text-secondary text-[11px]">
                  {pendientesCount} nuevos
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTabActiva('crud_publicaciones')}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                tabActiva ==='crud_publicaciones'
                 ?'bg-primary text-on-primary shadow-md'
                  :'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-base">edit_note</span>
              <span>Publicaciones ({publicaciones.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setTabActiva('materiales')}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                tabActiva ==='materiales'
                 ?'bg-[#137333] text-white shadow-md'
                  :'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-base">inventory_2</span>
              <span>Materiales e Inventario</span>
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

        {/* APARTADO 1: COTIZACIONES, PEDIDOS Y SISTEMA DE GESTIÓN DE NEGOCIOS (ESTILO TREINTA) */}
        {tabActiva ==='cotizaciones' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  setHerramientaCotizaciones((prev) =>
                    prev === 'cotizador_medida' ? null : 'cotizador_medida'
                  )
                }
                className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-all ${
                  herramientaCotizaciones === 'cotizador_medida'
                    ? 'bg-primary text-on-primary border-primary shadow-sm'
                    : 'bg-surface-container-lowest text-primary border-primary/30 hover:bg-primary-fixed'
                }`}
              >
                <span className="material-symbols-outlined text-base">calculate</span>
                <span>Estimar cotización a medida</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setHerramientaCotizaciones((prev) =>
                    prev === 'agente_contable' ? null : 'agente_contable'
                  )
                }
                className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-all ${
                  herramientaCotizaciones === 'agente_contable'
                    ? 'bg-secondary text-on-secondary border-secondary shadow-sm'
                    : 'bg-surface-container-lowest text-secondary border-secondary/30 hover:bg-secondary-fixed'
                }`}
              >
                <span className="material-symbols-outlined text-base">account_balance</span>
                <span>Resumen contable y márgenes</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setHerramientaCotizaciones((prev) =>
                    prev === 'analista_datos' ? null : 'analista_datos'
                  )
                }
                className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-all ${
                  herramientaCotizaciones === 'analista_datos'
                    ? 'bg-[#137333] text-white border-[#137333] shadow-sm'
                    : 'bg-surface-container-lowest text-[#137333] border-[#137333]/30 hover:bg-[#e6f4ea]'
                }`}
              >
                <span className="material-symbols-outlined text-base">query_stats</span>
                <span>Reporte de ventas e inventario</span>
              </button>
            </div>

            {herramientaCotizaciones && (
              <AdminAgentsHub
                ocultarSelector
                onCerrar={() => setHerramientaCotizaciones(null)}
                cotizaciones={cotizaciones}
                totalCotizaciones={cotizaciones.length}
                pendientes={cotizaciones.filter((c) => c.estado === 'pendiente').length}
                pedidoInicialId={pedidoParaAgentes}
                agenteInicialId={herramientaCotizaciones}
                onAplicarPropuestaCotizacion={(propuesta) => {
                  const targetId = propuesta?.id_pedido || pedidoParaAgentes;
                  if (targetId) {
                    setMontosCotizados((prev) => ({
                      ...prev,
                      [targetId]: String(propuesta.precio_sugerido_crc)
                    }));
                    setNotasRespuesta((prev) => ({
                      ...prev,
                      [targetId]: propuesta.mensaje_cliente
                    }));
                    setFeedback({
                      tipo: 'exito',
                      titulo: `Cotización optimizada aplicada al Pedido #${targetId}`,
                      mensaje: `Precio sugerido ₡${Number(propuesta.precio_sugerido_crc).toLocaleString('es-CR')} y mensaje cargados. Revísalos y confirma el pedido cuando gustes.`
                    });
                    setHerramientaCotizaciones(null);
                  } else {
                    setFeedback({
                      tipo: 'info',
                      titulo: 'Propuesta de cotización lista',
                      mensaje: `Precio sugerido: ₡${Number(propuesta.precio_sugerido_crc).toLocaleString('es-CR')} (adelanto 50%: ₡${Number(propuesta.adelanto_sinpe_crc).toLocaleString('es-CR')}).`
                    });
                  }
                }}
              />
            )}

          <TreintaGestionHub
            totalCotizaciones={cotizaciones.length}
            renderCotizacionesClientes={({ onCobrarEnPos }) => (
              <section className="space-y-5">
                {cotizaciones.length === 0? (
                  <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 text-center">
                    <p className="text-sm text-on-surface-variant mb-0">
                      No hay pedidos registrados todavía.
                    </p>
                  </div>
                ) : (
                  cotizaciones.map((cot) => {
                    const whatsappE164 = formatWhatsAppCR(cot.cliente_telefono);

                    return (
                      <article
                        key={cot.id_pedido}
                        className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-xs font-bold">
                              Categoría: {cot.categoria}
                            </span>
                            <span className="text-xs font-bold text-on-surface">
                              Cliente: {cot.cliente_nombre} ({cot.cliente_email})
                            </span>
                            <span className="text-xs text-on-surface-variant">
                              • Tel: {cot.cliente_telefono ||'No registrado'} • Entrega: {cot.fecha_entrega}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {cot.estado ==='aceptado'? (
                              <span className="px-3 py-1 rounded-full bg-[#e6f4ea] text-[#137333] text-xs font-bold">
                                Aceptado (WhatsApp habilitado)
                              </span>
                            ) : cot.estado ==='rechazado'? (
                              <span className="px-3 py-1 rounded-full bg-[#fce8e6] text-[#c5221f] text-xs font-bold">
                                No aceptado
                              </span>
                            ) : (
                              <span className="px-3 py-1 rounded-full bg-tertiary-fixed text-tertiary text-xs font-bold">
                                Pendiente de revisión
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setAlertaEliminacion({
                                  tipo:'cotizacion',
                                  titulo:'¿Eliminar esta cotización / pedido?',
                                  entidad: `Cotización / Pedido #${cot.id_pedido}`,
                                  elemento: cot.titulo_pedido,
                                  detalle: `Cliente: ${cot.cliente_nombre} (${cot.cliente_email}) • Entrega: ${cot.fecha_entrega}`,
                                  advertencia:
'Se eliminará este pedido de forma permanente y el cliente dejará de verlo en su historial. Esta acción no se puede deshacer.',
                                  payload: {
                                    id_pedido: cot.id_pedido,
                                    titulo_pedido: cot.titulo_pedido
                                  }
                                })
                              }
                              className="text-xs text-[#c5221f] hover:underline font-bold cursor-pointer ml-2"
                            >
                              Eliminar
                            </button>
                          </div>
                        </div>

                        <h3 className="text-lg font-bold text-on-surface mb-1">{cot.titulo_pedido}</h3>
                        <p className="text-sm text-on-surface-variant mb-3">{cot.descripcion}</p>

                        {Array.isArray(cot.fotos_referencia) && cot.fotos_referencia.length > 0 && (
                          <div className="mb-4">
                            <span className="text-xs font-bold text-on-surface-variant block mb-1.5">
                              Fotos de referencia adjuntadas:
                            </span>
                            <div className="flex flex-wrap gap-3">
                              {cot.fotos_referencia.map((foto, i) => (
                                <img
                                  key={i}
                                  src={foto}
                                  alt="Referencia subida por cliente"
                                  className="w-28 h-28 rounded-xl object-cover border border-outline-variant shadow-sm"
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/60 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-xs font-bold text-on-surface mb-1">
                                Precio cotizado (₡)
                              </label>
                              <input
                                type="number"
                                min="0"
                                placeholder="Ej. 18500"
                                value={
                                  montosCotizados[cot.id_pedido]!== undefined
                                   ? montosCotizados[cot.id_pedido]
                                    : cot.presupuesto_estimado_crc ||''
                                }
                                onChange={(e) =>
                                  setMontosCotizados((prev) => ({
                                   ...prev,
                                    [cot.id_pedido]: e.target.value
                                  }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-white text-xs"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-xs font-bold text-on-surface mb-1">
                                Nota o aviso para el usuario
                              </label>
                              <input
                                type="text"
                                placeholder="Mensaje visible para el cliente..."
                                value={
                                  notasRespuesta[cot.id_pedido]!== undefined
                                   ? notasRespuesta[cot.id_pedido]
                                    : cot.respuesta_admin ||''
                                }
                                onChange={(e) =>
                                  setNotasRespuesta((prev) => ({
                                   ...prev,
                                    [cot.id_pedido]: e.target.value
                                  }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-white text-xs"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            {cot.estado_pedido ==='pendiente_adelanto' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDecisionCotizacion(cot,'aceptado')}
                                  className="px-5 py-2.5 rounded-full bg-[#137333] hover:bg-[#0f5c28] text-white text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-base">check_circle</span>
                                  <span>Aceptar Pedido y Avisar para WhatsApp</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDecisionCotizacion(cot,'rechazado')}
                                  className="px-4 py-2.5 rounded-full bg-[#c5221f] hover:bg-[#9e1b18] text-white text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-base">cancel</span>
                                  <span>No Aceptar</span>
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setPedidoParaAgentes(cot.id_pedido);
                                setHerramientaCotizaciones('cotizador_medida');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="px-4 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-base">calculate</span>
                              <span>Estimar cotización</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onCobrarEnPos({
                                 ...cot,
                                  presupuesto_estimado_crc:
                                    montosCotizados[cot.id_pedido]?? cot.presupuesto_estimado_crc
                                })
                              }
                              className="px-4 py-2.5 rounded-full bg-secondary hover:bg-[#A3125B] text-white text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-base">point_of_sale</span>
                              <span>Cobrar en Caja / Emitir Ticket</span>
                            </button>

                            {cot.estado ==='aceptado' && whatsappE164 && (
                              <a
                                href={`https://wa.me/${whatsappE164}?text=${encodeURIComponent(
                                  `¡Hola ${cot.cliente_nombre}! Te saluda Yuli de Creaciones Yuli. He aceptado tu pedido "${cot.titulo_pedido}" para el ${cot.fecha_entrega}.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-4 py-2.5 rounded-full bg-primary text-on-primary text-xs font-bold flex items-center gap-1.5"
                              >
                                <span className="material-symbols-outlined text-base">chat</span>
                                <span>Contactar cliente por WhatsApp</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </section>
            )}
          />
          </div>
        )}

        {/* APARTADO 2: PUBLICACIONES Y COMENTARIOS */}
        {tabActiva ==='crud_publicaciones' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  setHerramientaPublicaciones((prev) =>
                    prev === 'generador_contenido' ? null : 'generador_contenido'
                  )
                }
                className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-all ${
                  herramientaPublicaciones === 'generador_contenido'
                    ? 'bg-secondary text-on-secondary border-secondary shadow-sm'
                    : 'bg-surface-container-lowest text-secondary border-secondary/30 hover:bg-secondary-fixed'
                }`}
              >
                <span className="material-symbols-outlined text-base">campaign</span>
                <span>Crear copy y campaña para redes</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setHerramientaPublicaciones((prev) =>
                    prev === 'estudio_imagenes' ? null : 'estudio_imagenes'
                  )
                }
                className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-all ${
                  herramientaPublicaciones === 'estudio_imagenes'
                    ? 'bg-primary text-on-primary border-primary shadow-sm'
                    : 'bg-surface-container-lowest text-primary border-primary/30 hover:bg-primary-fixed'
                }`}
              >
                <span className="material-symbols-outlined text-base">photo_camera</span>
                <span>Estudio de portadas IA</span>
              </button>
            </div>

            {herramientaPublicaciones && (
              <AdminAgentsHub
                ocultarSelector
                onCerrar={() => setHerramientaPublicaciones(null)}
                publicacionInicialId={publicacionParaEstudio}
                agenteInicialId={herramientaPublicaciones}
                onPublicarBorrador={async (borrador) => {
                  await crearPublicacion({
                    titulo: borrador.titulo,
                    categoria: borrador.categoria,
                    cliente_referencia: borrador.cliente_referencia || 'Creaciones Yuli',
                    precio_referencia_crc: Number(borrador.precio_referencia_crc) || 0,
                    descripcion: borrador.descripcion,
                    imagen: '/assets/creaciones/portada-creaciones-yuli.jpg'
                  });
                }}
              />
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <section className="lg:col-span-5 bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm">
              <h2 className="text-xl font-bold text-on-surface mb-1">
                {editandoPubId
                 ?'Editar Publicación'
                  :'Publicar Nuevo Trabajo en la Galería'}
              </h2>
              <p className="text-xs text-on-surface-variant mb-4">
                Comparte tus creaciones recientes para que los clientes puedan verlas y comentar.
              </p>

              <form onSubmit={handleGuardarPublicacion} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">
                    Título de la publicación *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Piñata 3D Unicornio Pastel & Topper"
                    value={tituloPub}
                    onChange={(e) => setTituloPub(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1">
                      Categoría *
                    </label>
                    <select
                      value={categoriaPub}
                      onChange={(e) => setCategoriaPub(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-outline-variant bg-surface text-xs"
                    >
                      {CATEGORIAS_PEDIDO.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1">
                      Precio referencia (₡)
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Ej. 16500"
                      value={precioRefPub}
                      onChange={(e) => setPrecioRefPub(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-outline-variant bg-surface text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">
                    Cliente o evento de referencia
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Pedido entregado para fiesta de Sofía"
                    value={clienteRefPub}
                    onChange={(e) => setClienteRefPub(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">
                    Fotografía (JPEG/PNG/WebP máx. 2 MB o URL HTTPS)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSubirImagenPublicacion}
                    className="w-full text-xs mb-2"
                  />
                  <input
                    type="url"
                    placeholder="O pega una URL de imagen https://..."
                    value={imagenPub}
                    onChange={(e) => {
                      setImagenPub(e.target.value);
                      setPortadaIaPub('');
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-surface text-xs"
                  />
                  {imagenPub && (
                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="p-2 rounded-xl bg-surface-container-low border border-outline-variant/60">
                        <span className="block text-[10px] font-bold text-primary mb-1">
                          Foto real (visible al entrar)
                        </span>
                        <img
                          src={imagenPub}
                          alt="Foto real original"
                          className="h-28 w-full object-cover rounded-lg border border-outline-variant"
                        />
                      </div>
                      <div className="p-2 rounded-xl bg-primary-fixed/30 border border-primary/30">
                        <span className="block text-[10px] font-bold text-secondary mb-1">
                          Portada IA (principal en catálogo)
                        </span>
                        {portadaIaPub ? (
                          <img
                            src={portadaIaPub}
                            alt="Portada IA generada"
                            className="h-28 w-full object-cover rounded-lg border border-primary/30"
                          />
                        ) : (
                          <div className="h-28 w-full rounded-lg border border-dashed border-primary/40 flex items-center justify-center text-center p-2 text-[11px] text-on-surface-variant">
                            Pulsa el botón para generar la portada con fondo de la página
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Apartado integrado: Generador de Portada IA con Fondo de Marca */}
                <div className="p-3.5 rounded-xl bg-primary-fixed/40 border border-primary/30 space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-base text-primary">
                      auto_fix_high
                    </span>
                    <strong className="text-xs text-primary">
                      Generador de Portada IA (Fondo con Colores de la Página)
                    </strong>
                  </div>
                  <p className="text-[11px] text-on-surface-variant mb-0 leading-snug">
                    Analiza tu foto real, conserva el objeto original y genera la portada principal que verán los clientes en el catálogo y el muro. Al entrar a la publicación siempre se mostrará tu foto real.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                    <select
                      value={paletaPortadaPub}
                      onChange={(e) => setPaletaPortadaPub(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface text-xs font-semibold"
                    >
                      <option value="auto">Fondo automático (IA analiza color)</option>
                      <option value="crema_dorado">Crema Artesanal y Dorado</option>
                      <option value="turquesa_marca">Turquesa Oficial</option>
                      <option value="fucsia_fiesta">Fucsia Fiesta</option>
                      <option value="atelier_combinado">Combinado de la Página</option>
                    </select>

                    <button
                      type="button"
                      disabled={!imagenPub.trim() || generandoPortadaForm}
                      onClick={handleGenerarPortadaEnFormulario}
                      className="w-full py-2 px-3 rounded-full bg-primary text-on-primary hover:bg-primary-container disabled:opacity-50 font-bold text-xs shadow-sm cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-sm">photo_camera_front</span>
                      <span>
                        {generandoPortadaForm
                          ? 'Generando portada...'
                          : portadaIaPub
                            ? 'Regenerar portada IA'
                            : 'Generar portada IA'}
                      </span>
                    </button>
                  </div>

                  {!editandoPubId && (
                    <label className="flex items-center gap-2 text-[11px] text-on-surface cursor-pointer pt-0.5">
                      <input
                        type="checkbox"
                        checked={generarPortadaAutoPub}
                        onChange={(e) => setGenerarPortadaAutoPub(e.target.checked)}
                      />
                      <span>Generar automáticamente la portada IA al publicar si aún no la generé arriba</span>
                    </label>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">
                    Descripción del trabajo realizado *
                  </label>
                  <textarea
                    rows="3"
                    required
                    placeholder="Describe el diseño, temática y detalles para los clientes..."
                    value={descripcionPub}
                    onChange={(e) => setDescripcionPub(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-xs"
                  />
                </div>

                {/* Especificaciones del producto visibles al entrar a la publicación */}
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60 space-y-2.5">
                  <strong className="block text-xs text-primary">
                    Especificaciones del producto (tamaño, materiales, etc.)
                  </strong>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-on-surface mb-1">
                        Tamaño / Medidas
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. 60 cm alto x 45 cm ancho"
                        value={tamanoPub}
                        onChange={(e) => setTamanoPub(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-on-surface mb-1">
                        Tiempo de elaboración
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. 5 días hábiles"
                        value={tiempoElabPub}
                        onChange={(e) => setTiempoElabPub(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-on-surface mb-1">
                      Materiales principales
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Cartón resistente, papel crepé italiano, foam escarchado"
                      value={materialesPub}
                      onChange={(e) => setMaterialesPub(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-on-surface mb-1">
                      Incluye / Detalles adicionales
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Palo decorado y nombre personalizado"
                      value={incluyePub}
                      onChange={(e) => setIncluyePub(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface text-xs"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={guardandoPub || generandoPortadaForm}
                    className="flex-1 py-2.5 px-4 rounded-full bg-secondary text-on-secondary font-bold text-xs shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {guardandoPub
                      ? 'Guardando y preparando portada...'
                      : editandoPubId
                        ? 'Guardar Cambios'
                        : 'Publicar en el Muro'}
                  </button>
                  {editandoPubId && (
                    <button
                      type="button"
                      onClick={cancelarEdicionPublicacion}
                      className="py-2.5 px-4 rounded-full border border-outline-variant text-xs font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="lg:col-span-7 space-y-5">
              {publicaciones.map((pub) => (
                <article
                  key={pub.id}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={pub.imagen_portada_ia || pub.imagen}
                        alt={pub.titulo}
                        loading="lazy"
                        className="w-16 h-16 rounded-xl object-cover border border-outline-variant flex-shrink-0"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-primary text-[11px] font-bold">
                            {pub.categoria}
                          </span>
                          {pub.imagen_portada_ia && (
                            <span className="px-2 py-0.5 rounded-full bg-[#e6f4ea] text-[#137333] text-[10px] font-bold">
                              Portada IA activa
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-on-surface mt-1 mb-0">
                          {pub.titulo}
                        </h3>
                        <span className="text-xs text-on-surface-variant">
                          {pub.cliente_referencia} • ₡
                          {Number(pub.precio_referencia_crc || 0).toLocaleString('es-CR')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Link
                        to={`/publicacion/${pub.id}`}
                        state={{ item: pub }}
                        className="px-3 py-1.5 rounded-full bg-surface-container text-on-surface text-xs font-bold hover:bg-primary hover:text-white transition-colors no-underline"
                      >
                        Ver
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setPublicacionParaEstudio(pub.id);
                          setHerramientaPublicaciones('estudio_imagenes');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="px-3 py-1.5 rounded-full bg-secondary-fixed text-secondary text-xs font-bold hover:bg-secondary hover:text-white transition-colors cursor-pointer"
                      >
                        Portada IA
                      </button>
                      <button
                        type="button"
                        onClick={() => iniciarEdicionPublicacion(pub)}
                        className="px-3 py-1.5 rounded-full bg-primary-fixed text-primary text-xs font-bold hover:bg-primary hover:text-white transition-colors cursor-pointer"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAlertaEliminacion({
                            tipo:'publicacion',
                            titulo:'¿Eliminar esta publicación del muro?',
                            entidad: `Publicación • ${pub.categoria}`,
                            elemento: pub.titulo,
                            detalle: `${pub.cliente_referencia ||'Trabajo del taller'} • ${pub.comentarios.length} comentario(s) asociado(s)`,
                            advertencia:
'Al eliminar esta publicación también se borrarán permanentemente todos sus comentarios. Esta acción no se puede deshacer.',
                            payload: {
                              id: pub.id,
                              titulo: pub.titulo
                            }
                          })
                        }
                        className="px-3 py-1.5 rounded-full bg-[#fce8e6] text-[#c5221f] text-xs font-bold hover:bg-[#c5221f] hover:text-white transition-colors cursor-pointer"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-on-surface-variant mb-4">{pub.descripcion}</p>

                  <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60">
                    <strong className="text-xs text-on-surface block mb-2">
                      Comentarios en esta publicación ({pub.comentarios.length}):
                    </strong>

                    {pub.comentarios.length === 0? (
                      <p className="text-xs text-on-surface-variant italic mb-0">
                        Sin comentarios todavía.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {pub.comentarios.map((com) => (
                          <div
                            key={com.id}
                            className="p-2.5 rounded-lg bg-white border border-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            {editandoComId === com.id? (
                              <div className="flex-1 flex items-center gap-2">
                                <input
                                  type="text"
                                  value={textoComEditado}
                                  onChange={(e) => setTextoComEditado(e.target.value)}
                                  className="flex-1 px-2.5 py-1 rounded border border-primary text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await editarComentario(pub.id, com.id, textoComEditado);
                                    setEditandoComId(null);
                                  }}
                                  className="px-2.5 py-1 rounded bg-primary text-white font-bold cursor-pointer"
                                >
                                  Guardar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditandoComId(null)}
                                  className="px-2 py-1 rounded border text-xs cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <>
                                <div>
                                  <strong className="text-primary">{com.autor}:</strong>{''}
                                  <span>{com.texto}</span>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditandoComId(com.id);
                                      setTextoComEditado(com.texto);
                                    }}
                                    className="text-primary font-bold hover:underline cursor-pointer"
                                  >
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAlertaEliminacion({
                                        tipo:'comentario',
                                        titulo:'¿Eliminar este comentario?',
                                        entidad: `Comentario de ${com.autor}`,
                                        elemento: `"${com.texto}"`,
                                        detalle: `En la publicación: ${pub.titulo}`,
                                        advertencia:
'Este comentario se borrará de forma permanente y no podrá recuperarse.',
                                        payload: {
                                          idPublicacion: pub.id,
                                          idComentario: com.id,
                                          autor: com.autor
                                        }
                                      })
                                    }
                                    className="text-[#c5221f] font-bold hover:underline cursor-pointer"
                                  >
                                    Eliminar
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </section>
          </div>
          </div>
        )}

        {/* APARTADO 3: MATERIALES E INVENTARIO */}
        {tabActiva ==='materiales' && (
          <div className="space-y-4">
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-tertiary-fixed text-tertiary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined">inventory_2</span>
                </div>
                <div>
                  <strong className="text-sm text-on-surface block">
                    Cotizador Inteligente a Medida conectado a este inventario
                  </strong>
                  <span className="text-xs text-on-surface-variant">
                    Estima costos reales de tus materiales y calcula horas de trabajo para el equipo de 2 personas.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMostrarCotizadorMateriales((prev) => !prev)}
                className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-bold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">calculate</span>
                <span>
                  {mostrarCotizadorMateriales ? 'Ocultar Cotizador' : 'Abrir Cotizador a Medida'}
                </span>
              </button>
            </div>
            {mostrarCotizadorMateriales && (
              <AdminAgentsHub
                ocultarSelector
                onCerrar={() => setMostrarCotizadorMateriales(false)}
                cotizaciones={cotizaciones}
                totalCotizaciones={cotizaciones.length}
                pendientes={cotizaciones.filter((c) => c.estado === 'pendiente').length}
                agenteInicialId="cotizador_medida"
              />
            )}
            <MaterialsManager />
          </div>
        )}
      </main>

      <Footer />

      <ConfirmDeleteModal
        abierto={Boolean(alertaEliminacion)}
        titulo={alertaEliminacion?.titulo}
        entidad={alertaEliminacion?.entidad}
        elemento={alertaEliminacion?.elemento}
        detalle={alertaEliminacion?.detalle}
        advertencia={alertaEliminacion?.advertencia}
        eliminando={eliminandoRegistro}
        onCancelar={() => setAlertaEliminacion(null)}
        onConfirmar={confirmarEliminacionAdmin}
      />
    </div>
  );
}
