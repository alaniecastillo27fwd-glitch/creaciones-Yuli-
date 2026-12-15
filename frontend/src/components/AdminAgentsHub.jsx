import { useState, useRef, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { consultarAgenteIA, generarPortadaEstudioIA } from '../services/aiService';
import { useAuth } from '../context/AuthContext';
import { useWorkshop } from '../context/WorkshopContext';
import FeedbackBanner from './FeedbackBanner';
import MollyPoodleAvatar from './MollyPoodleAvatar';
import ClientAgentPanel from './ClientAgentPanel';

const PALETAS_ESTUDIO = [
  { id: 'auto', nombre: 'Automático (IA analiza el objeto)', colores: ['#00778B', '#D11D78', '#FFF8F3', '#F4B400'] },
  { id: 'crema_dorado', nombre: 'Crema y Dorado Creaciones Yuli', colores: ['#FFF8F3', '#F4B400', '#00778B'] },
  { id: 'turquesa_marca', nombre: 'Turquesa Oficial', colores: ['#00778B', '#008EA4', '#DDF4F7'] },
  { id: 'fucsia_fiesta', nombre: 'Fucsia Fiesta', colores: ['#D11D78', '#E3398E', '#FCE7F2'] },
  { id: 'atelier_combinado', nombre: 'Combinado de la Página', colores: ['#00778B', '#FFF8F3', '#D11D78'] }
];

const HERRAMIENTAS_POR_ROL = [
  {
    id: 'estudio_imagenes',
    area: 'Estudio Fotográfico',
    nombre: 'Estudio Fotográfico IA',
    subtitulo: 'Genera portadas con fondo de la página conservando el objeto real',
    icono: 'photo_camera_front',
    esChatMolly: false,
    rolesPermitidos: ['Administrador', 'Colaborador'],
    badgeClass: 'bg-primary-fixed text-primary',
    activoClass: 'border-primary bg-primary-fixed/50 shadow-sm',
    descripcion:
      'Analiza las fotos ya subidas, mantiene el objeto o decoración real lo más fiel posible al original y genera una portada con los colores de la página como imagen principal para los espectadores (al entrar a la publicación siempre se ve la foto real).',
    bienvenida:
      'Selecciona cualquiera de tus publicaciones ya subidas (o indícame cuál deseas trabajar) para analizar su foto real, conservar el objeto o decoración original y generar una portada con fondo en los colores oficiales de Creaciones Yuli.',
    ejemplos: [
      'Analiza la foto de la publicación seleccionada y genera su portada con fondo automático de los colores de la página',
      'Lista las últimas publicaciones subidas e indícame cuáles aún no tienen portada de estudio',
      'Genera la portada de la publicación seleccionada con fondo Turquesa Creaciones Yuli'
    ]
  },
  {
    id: 'molly_rag',
    area: 'Chat con Molly',
    nombre: 'Molly • Seguimiento y Catálogo',
    subtitulo: 'Stock, cotizaciones, pendientes, publicidad y asesoría',
    icono: 'pets',
    esChatMolly: true,
    usaPanelMolly: true,
    rolesPermitidos: ['Cliente', 'Colaborador', 'Administrador'],
    badgeClass: 'bg-secondary-fixed text-secondary',
    activoClass: 'border-secondary bg-secondary-fixed/50 shadow-sm',
    descripcion:
      'Para la Administradora revisa stock, cotizaciones, pendientes y seguimiento de la página además de publicidad; para clientes solo asesora sobre el catálogo y la página.',
    bienvenida:
      '¡Guau! Hola, soy Molly, la perrita French Poodle de Creaciones Yuli.',
    ejemplos: []
  },
  {
    id: 'generador_contenido',
    area: 'Redes y Promoción',
    nombre: 'Generador de Contenido Multimedia',
    subtitulo: 'Copy para redes, guiones cortos, hashtags e ideas visuales',
    icono: 'campaign',
    esChatMolly: false,
    rolesPermitidos: ['Administrador', 'Colaborador'],
    badgeClass: 'bg-secondary-fixed text-secondary',
    activoClass: 'border-secondary bg-secondary-fixed/50 shadow-sm',
    descripcion:
      'Crea textos promocionales, guiones cortos para videos, hashtags y propuestas visuales según temporada (cumpleaños, graduaciones, Navidad) listos para aprobar.',
    ejemplos: [
      'Crea copy, guion corto, hashtags y propuesta visual para piñatas personalizadas de cumpleaños en tono alegre',
      'Genera campaña de graduaciones con arreglos y ramos de rosas eternas en tono emotivo',
      'Prepara contenido navideño para lazos artesanales y decoraciones hechas a mano'
    ],
    bienvenida:
      'Indica el producto, la ocasión y el tono deseado para preparar el copy de redes sociales, un guion corto, hashtags y la propuesta visual lista para publicar.'
  },
  {
    id: 'agente_contable',
    area: 'Contabilidad',
    nombre: 'Contabilidad y Costos',
    subtitulo: 'Ingresos (fiestas, maquetas, hogar), gastos y alertas de margen',
    icono: 'account_balance',
    esChatMolly: false,
    rolesPermitidos: ['Administrador'],
    badgeClass: 'bg-tertiary-fixed text-tertiary',
    activoClass: 'border-tertiary bg-tertiary-fixed/40 shadow-sm',
    descripcion:
      'Clasifica ingresos por categoría (fiestas, maquetas, hogar) y gastos reales de materiales, generando resúmenes financieros mensuales y alertas de margen.',
    bienvenida:
      'Consulta tus ingresos clasificados por categoría (fiestas, maquetas y hogar), los gastos de materiales y las facturas registradas para obtener la utilidad neta y alertas de margen.',
    ejemplos: [
      'Genera el resumen financiero mensual con ingresos por categoría, gastos por rubro, utilidad neta y alertas de margen',
      'Analiza las facturas de insumos registradas y revisa si nuestros márgenes están saludables',
      'Resume las finanzas de los últimos 30 días y dame recomendaciones de costos'
    ]
  },
  {
    id: 'cotizador_medida',
    area: 'Cotizaciones',
    nombre: 'Cotizador Inteligente a Medida',
    subtitulo: 'Materiales reales, capacidad de 2 personas y precio sugerido',
    icono: 'calculate',
    esChatMolly: false,
    rolesPermitidos: ['Administrador', 'Colaborador'],
    badgeClass: 'bg-primary-fixed text-primary',
    activoClass: 'border-primary bg-primary-fixed/50 shadow-sm',
    descripcion:
      'Estima el costo de materiales del inventario, horas de trabajo considerando la capacidad de 2 personas del taller, plazo frente a fecha límite y precio sugerido al cliente.',
    bienvenida:
      'Describe el tipo de pieza, tamaño, fecha límite o selecciona un pedido para calcular costos reales de materiales, horas de trabajo (capacidad de 2 personas) y precio sugerido con adelanto del 50%.',
    ejemplos: [
      'Cotiza una maqueta universitaria de 70 cm con ₡8.500 en materiales y 10 horas de trabajo (capacidad de 2 personas)',
      'Consulta los costos de nuestros materiales y calcula una piñata 3D personalizada de 75 cm (6 horas)',
      'Revisa los pedidos pendientes y prepara una propuesta formal de cotización para el más urgente'
    ]
  },
  {
    id: 'atencion_cliente',
    area: 'Chat y Atención',
    nombre: 'Molly • Atención al Cliente',
    subtitulo: 'Clasifica y prioriza mensajes o reclamos y redacta respuestas',
    icono: 'pets',
    esChatMolly: true,
    usaPanelMolly: false,
    rolesPermitidos: ['Administrador', 'Colaborador'],
    badgeClass: 'bg-secondary-fixed text-secondary',
    activoClass: 'border-secondary bg-secondary-fixed/50 shadow-sm',
    descripcion:
      'Molly te ayuda a clasificar y priorizar consultas o reclamos (como pedidos urgentes para el fin de semana) y redacta borradores cordiales listos para enviar.',
    bienvenida:
      '¡Guau! Hola, soy Molly lista para apoyarte en Atención al Cliente. Pega cualquier mensaje o reclamo de un cliente (o elige un pedido) y te indicaré la prioridad, categoría y un borrador cordial listo para responder.',
    ejemplos: [
      'Clasifica este mensaje: "Hola, ocupo urgente una piñata de Spider-Man para este sábado y aún no me confirman"',
      'Revisa los pedidos pendientes y prioriza qué clientes requieren respuesta hoy',
      'Redacta una respuesta cordial para un cliente que quiere cambiar los colores de su pedido ya iniciado'
    ]
  },
  {
    id: 'analista_datos',
    area: 'Datos y Reportes',
    nombre: 'Análisis de Datos y Reportes',
    subtitulo: 'Reportes en lenguaje natural: Top productos e inventario',
    icono: 'query_stats',
    esChatMolly: false,
    rolesPermitidos: ['Administrador'],
    badgeClass: 'bg-primary-fixed text-primary',
    activoClass: 'border-primary bg-primary-fixed/50 shadow-sm',
    descripcion:
      'Interpreta los datos históricos de pedidos, ventas e inventario y genera reportes narrativos en lenguaje natural sobre productos más vendidos y recomendaciones.',
    bienvenida:
      'Realiza consultas en lenguaje natural sobre productos más vendidos, rotación de inventario, alertas de stock o tendencias del trimestre.',
    ejemplos: [
      'Genera un reporte del Top 5 de productos más vendidos y recomendaciones para el trimestre',
      'Analiza el inventario actual y detecta materiales con stock crítico',
      'Presenta un informe narrativo de las categorías con mayor peso en el catálogo'
    ]
  },
  {
    id: 'cumplimiento_gobernanza',
    area: 'Cumplimiento Legal',
    nombre: 'Cumplimiento y Gobernanza',
    subtitulo: 'Dictamen frente a Política de Privacidad y Ley N.º 8968 CR',
    icono: 'gavel',
    esChatMolly: false,
    rolesPermitidos: ['Administrador', 'Auditor'],
    badgeClass: 'bg-tertiary-fixed text-tertiary',
    activoClass: 'border-tertiary bg-tertiary-fixed/40 shadow-sm',
    descripcion:
      'Revisa textos, formularios, solicitudes ARCO y registros reales de consentimiento y bitácora frente a la Política de Privacidad y la Ley N.º 8968 de Costa Rica.',
    bienvenida:
      'Solicita un dictamen de cumplimiento sobre los registros actuales o pega cualquier formulario, texto o solicitud de datos para revisarlo frente a la Ley N.º 8968 de Costa Rica.',
    ejemplos: [
      'Emite un dictamen actual de cumplimiento revisando consentimientos, solicitudes ARCO y bitácora del sistema',
      'Revisa este texto frente a la Ley N.º 8968: "Al registrarse se acepta automáticamente recibir publicidad y compartir teléfono con socios"',
      'Evalúa cómo responder a una solicitud de eliminación de datos de un cliente con factura reciente'
    ]
  }
];

const PRIORIDAD_STYLES = {
  alta: 'bg-[#fce8e6] text-[#c5221f] border-[#c5221f]/30',
  media: 'bg-tertiary-fixed text-tertiary border-tertiary/30',
  baja: 'bg-[#e6f4ea] text-[#137333] border-[#137333]/30'
};

const DICTAMEN_STYLES = {
  cumple: 'bg-[#e6f4ea] text-[#137333] border-[#137333]/30',
  cumple_con_observaciones: 'bg-tertiary-fixed text-tertiary border-tertiary/30',
  riesgo_incumplimiento: 'bg-[#fce8e6] text-[#c5221f] border-[#c5221f]/30'
};

export default function AdminAgentsHub({
  cotizaciones = [],
  totalCotizaciones = 0,
  pendientes = 0,
  pedidoInicialId = null,
  publicacionInicialId = null,
  agenteInicialId = null,
  ocultarSelector = true,
  onCerrar = null,
  onPublicarBorrador,
  onAplicarPropuestaCotizacion
}) {
  const { rol } = useAuth();
  const { publicaciones = [], cargarPublicaciones } = useWorkshop();
  const rolEfectivo = rol || 'Administrador';

  const agentesVisibles = useMemo(
    () => HERRAMIENTAS_POR_ROL.filter((a) => a.rolesPermitidos.includes(rolEfectivo)),
    [rolEfectivo]
  );

  const [agenteActivoId, setAgenteActivoId] = useState(
    () =>
      (agenteInicialId && agentesVisibles.some((a) => a.id === agenteInicialId)
        ? agenteInicialId
        : agentesVisibles[0]?.id) || 'estudio_imagenes'
  );
  const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState(
    pedidoInicialId ? String(pedidoInicialId) : ''
  );
  const [pubSeleccionadaId, setPubSeleccionadaId] = useState(
    publicacionInicialId ? String(publicacionInicialId) : ''
  );
  const [paletaEstudio, setPaletaEstudio] = useState('auto');
  const [generandoPortada, setGenerandoPortada] = useState(false);
  const [historiales, setHistoriales] = useState(() => {
    const init = {};
    for (const ag of HERRAMIENTAS_POR_ROL) {
      init[ag.id] = [{ emisor: 'ia', texto: ag.bienvenida, herramientas: [], accionPendiente: null }];
    }
    return init;
  });
  const [consulta, setConsulta] = useState('');
  const [pensando, setPensando] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (agenteInicialId && agentesVisibles.some((a) => a.id === agenteInicialId)) {
      setAgenteActivoId(agenteInicialId);
    } else if (!agentesVisibles.some((a) => a.id === agenteActivoId) && agentesVisibles[0]) {
      setAgenteActivoId(agentesVisibles[0].id);
    }
  }, [agenteInicialId, agentesVisibles, agenteActivoId]);

  useEffect(() => {
    if (pedidoInicialId) setPedidoSeleccionadoId(String(pedidoInicialId));
  }, [pedidoInicialId]);

  useEffect(() => {
    if (publicacionInicialId) {
      setPubSeleccionadaId(String(publicacionInicialId));
    } else if (!pubSeleccionadaId && publicaciones.length > 0) {
      setPubSeleccionadaId(String(publicaciones[0].id));
    }
  }, [publicacionInicialId, publicaciones, pubSeleccionadaId]);

  const agenteActual =
    agentesVisibles.find((a) => a.id === agenteActivoId) || agentesVisibles[0] || HERRAMIENTAS_POR_ROL[0];
  const mensajesActuales = historiales[agenteActual.id] || [];
  const pedidoActivo =
    cotizaciones.find((c) => String(c.id_pedido) === String(pedidoSeleccionadoId)) || null;
  const publicacionActiva =
    publicaciones.find((p) => String(p.id) === String(pubSeleccionadaId)) || null;

  const handleGenerarPortadaDirecta = async () => {
    if (!publicacionActiva || generandoPortada || pensando) return;
    setGenerandoPortada(true);
    setAviso(null);

    const textoUsuario = `Analiza la fotografía real de "${publicacionActiva.titulo}" (#${publicacionActiva.id}) y genera su portada con fondo de los colores de Creaciones Yuli (paleta: ${paletaEstudio}).`;
    setHistoriales((prev) => ({
      ...prev,
      estudio_imagenes: [
        ...(prev.estudio_imagenes || []),
        { emisor: 'usuario', texto: textoUsuario, herramientas: [], accionPendiente: null }
      ]
    }));

    try {
      const res = await generarPortadaEstudioIA(publicacionActiva.id, paletaEstudio);
      if (typeof cargarPublicaciones === 'function') {
        await cargarPublicaciones();
      }

      const analisis = res?.analisis_visual || {};
      const paletaNombre = res?.paleta_aplicada?.nombre || 'Paleta Creaciones Yuli';
      const resumenTexto =
        `Analicé la fotografía original de "${publicacionActiva.titulo}" (color dominante del objeto: ${analisis.color_dominante_objeto || 'detectado'}, brillo: ${analisis.brillo_objeto ?? '-'}/255).\n` +
        `${analisis.motivo_paleta || 'Apliqué la paleta oficial de la página.'}\n\n` +
        `La portada generada con fondo "${paletaNombre}" ya quedó guardada como imagen principal para los espectadores en el catálogo y el muro, conservando la foto real original al entrar a la publicación.`;

      setHistoriales((prev) => ({
        ...prev,
        estudio_imagenes: [
          ...(prev.estudio_imagenes || []),
          {
            emisor: 'ia',
            texto: resumenTexto,
            herramientas: ['Análisis visual de foto original', 'Generación de portada con fondo de marca'],
            accionPendiente: res?.accion_pendiente || { tipo: 'portada_ia_generada', datos: res },
            aplicado: true
          }
        ]
      }));

      setAviso({
        tipo: 'exito',
        titulo: 'Portada generada y publicada como principal',
        mensaje: `"${publicacionActiva.titulo}" ya muestra su portada con fondo de marca en el catálogo y conserva la foto real al entrar.`
      });
    } catch (error) {
      setAviso({
        tipo: 'error',
        titulo: 'No se pudo generar la portada',
        mensaje:
          error.response?.data?.mensaje ||
          'Verifica que la publicación tenga una foto original e intenta nuevamente.'
      });
    } finally {
      setGenerandoPortada(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [mensajesActuales.length, pensando]);

  const handleEnviarConsulta = async (e, textoForzado = null, agentIdForzado = null) => {
    if (e) e.preventDefault();
    const destinoId = agentIdForzado || agenteActual.id;
    const texto = String(textoForzado !== null ? textoForzado : consulta).trim();
    if (!texto || pensando) return;

    if (agentIdForzado && agentIdForzado !== agenteActivoId) {
      setAgenteActivoId(agentIdForzado);
    }

    setAviso(null);
    const historialPrevio = (historiales[destinoId] || []).slice(-8).map((m) => ({
      role: m.emisor === 'ia' ? 'assistant' : 'user',
      content: m.texto
    }));

    setHistoriales((prev) => ({
      ...prev,
      [destinoId]: [
        ...(prev[destinoId] || []),
        { emisor: 'usuario', texto, herramientas: [], accionPendiente: null }
      ]
    }));
    if (textoForzado === null) setConsulta('');
    setPensando(true);

    try {
      const contextoEnvio = {
        total_pedidos: totalCotizaciones,
        pedidos_pendientes: pendientes,
        ...(pedidoActivo && {
          pedido_en_analisis: {
            id_pedido: pedidoActivo.id_pedido,
            categoria: pedidoActivo.categoria,
            titulo_pedido: pedidoActivo.titulo_pedido,
            descripcion: pedidoActivo.descripcion,
            fecha_entrega: pedidoActivo.fecha_entrega,
            presupuesto_cliente_crc: Number(pedidoActivo.presupuesto_estimado_crc || 0)
          }
        }),
        ...(publicacionActiva && destinoId === 'estudio_imagenes' && {
          publicacion_seleccionada: {
            id_publicacion: publicacionActiva.id,
            titulo: publicacionActiva.titulo,
            categoria: publicacionActiva.categoria,
            paleta_preferida: paletaEstudio
          }
        })
      };

      const resultado = await consultarAgenteIA(destinoId, texto, {
        contexto: contextoEnvio,
        historial: historialPrevio
      });

      if (resultado?.accion_pendiente?.tipo === 'portada_ia_generada' && typeof cargarPublicaciones === 'function') {
        cargarPublicaciones().catch(() => {});
      }

      setHistoriales((prev) => ({
        ...prev,
        [destinoId]: [
          ...(prev[destinoId] || []),
          {
            emisor: 'ia',
            texto:
              resultado?.respuesta ||
              'No obtuve respuesta en este instante. Intenta reformular tu consulta.',
            herramientas: resultado?.traza?.herramientas_usadas || [],
            accionPendiente: resultado?.accion_pendiente || null,
            privacidad: resultado?.privacidad || null,
            aplicado: false
          }
        ]
      }));
    } catch (error) {
      setAviso({
        tipo: 'error',
        titulo: 'No se pudo completar la consulta',
        mensaje:
          error.response?.data?.mensaje ||
          'El agente no respondió en este instante. Intenta nuevamente en unos segundos.'
      });
    } finally {
      setPensando(false);
    }
  };

  const handleLimpiarChat = () => {
    setHistoriales((prev) => ({
      ...prev,
      [agenteActual.id]: [
        { emisor: 'ia', texto: agenteActual.bienvenida, herramientas: [], accionPendiente: null }
      ]
    }));
    setAviso(null);
  };

  const handlePublicarMultimedia = async (msgIndex, pieza) => {
    if (!onPublicarBorrador || publicando) return;
    setPublicando(true);
    setAviso(null);
    try {
      const descripcionCompleta = [
        pieza.copy_redes,
        Array.isArray(pieza.hashtags) && pieza.hashtags.length > 0 ? pieza.hashtags.join(' ') : ''
      ]
        .filter(Boolean)
        .join('\n\n');

      await onPublicarBorrador({
        titulo: pieza.titulo,
        categoria: pieza.categoria,
        descripcion: descripcionCompleta,
        precio_referencia_crc: pieza.precio_referencia_crc || 0,
        cliente_referencia: `Campaña ${pieza.ocasion || 'Creaciones Yuli'}`
      });

      setHistoriales((prev) => ({
        ...prev,
        [agenteActual.id]: prev[agenteActual.id].map((m, i) =>
          i === msgIndex ? { ...m, aplicado: true } : m
        )
      }));
      setAviso({
        tipo: 'exito',
        titulo: 'Publicación enviada al muro',
        mensaje: `La pieza "${pieza.titulo}" quedó publicada con tu confirmación.`
      });
    } catch (error) {
      setAviso({
        tipo: 'error',
        titulo: 'No se pudo publicar la pieza',
        mensaje: error.response?.data?.mensaje || 'Intenta nuevamente en unos segundos.'
      });
    } finally {
      setPublicando(false);
    }
  };

  const handleAplicarPropuesta = (msgIndex, propuesta) => {
    const idFinal = propuesta.id_pedido || pedidoActivo?.id_pedido || null;
    setHistoriales((prev) => ({
      ...prev,
      [agenteActual.id]: prev[agenteActual.id].map((m, i) =>
        i === msgIndex ? { ...m, aplicado: true } : m
      )
    }));
    if (onAplicarPropuestaCotizacion) {
      onAplicarPropuestaCotizacion({ ...propuesta, id_pedido: idFinal });
    }
  };

  const copiarTexto = (texto) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(texto).catch(() => {});
      setAviso({
        tipo: 'exito',
        titulo: 'Texto copiado',
        mensaje: 'El borrador quedó copiado en tu portapapeles listo para enviar.'
      });
    }
  };

  return (
    <section className="max-w-6xl mx-auto space-y-4">
      {/* Selector de áreas únicamente si se solicita explícitamente mostrar la cuadrícula */}
      {!ocultarSelector && agentesVisibles.length > 1 && (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center shadow-sm">
                <span className="material-symbols-outlined text-2xl">auto_awesome</span>
              </div>
              <div>
                <span className="text-xs font-bold uppercase text-secondary">
                  Espacio de Trabajo • {rolEfectivo}
                </span>
                <h2 className="text-2xl font-bold text-on-surface mb-0">
                  Herramientas de Creaciones Yuli
                </h2>
              </div>
            </div>

            {!agenteActual.usaPanelMolly && (
              <button
                type="button"
                onClick={handleLimpiarChat}
                className="px-3.5 py-2 rounded-full border border-outline-variant hover:bg-surface-container text-on-surface-variant text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">refresh</span>
                <span>Limpiar vista</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {agentesVisibles.map((ag) => {
              const activo = ag.id === agenteActual.id;
              return (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => {
                    setAgenteActivoId(ag.id);
                    setAviso(null);
                  }}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                    activo
                      ? ag.activoClass
                      : 'border-outline-variant/70 bg-surface-container-low/60 hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${ag.badgeClass}`}>
                      {ag.area}
                    </span>
                    {ag.esChatMolly ? (
                      <MollyPoodleAvatar size="xs" />
                    ) : (
                      <span className="material-symbols-outlined text-xl text-primary">
                        {ag.icono}
                      </span>
                    )}
                  </div>
                  <strong className="text-xs sm:text-sm text-on-surface block leading-snug">
                    {ag.nombre}
                  </strong>
                  <span className="text-[11px] text-on-surface-variant leading-snug">
                    {ag.subtitulo}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Panel contextual de Estudio Fotográfico IA (seleccionar publicación real + paleta de la página) */}
      {agenteActual.id === 'estudio_imagenes' && publicaciones.length > 0 && (
        <div className="p-4 rounded-2xl bg-primary-fixed/35 border border-primary/30 space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-6 space-y-1">
              <label
                htmlFor="selector-pub-estudio-ia"
                className="text-xs font-bold uppercase text-primary flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">photo_library</span>
                <span>Publicación con fotografía real</span>
              </label>
              <select
                id="selector-pub-estudio-ia"
                value={pubSeleccionadaId}
                onChange={(e) => setPubSeleccionadaId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-xs text-on-surface font-semibold"
              >
                {publicaciones.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    #{p.id} • {p.titulo} {p.imagen_portada_ia ? '(Con portada IA)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-6 space-y-1">
              <label
                htmlFor="selector-paleta-estudio-ia"
                className="text-xs font-bold uppercase text-secondary flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">palette</span>
                <span>Fondo con colores de la página</span>
              </label>
              <select
                id="selector-paleta-estudio-ia"
                value={paletaEstudio}
                onChange={(e) => setPaletaEstudio(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-xs text-on-surface font-semibold"
              >
                {PALETAS_ESTUDIO.map((pal) => (
                  <option key={pal.id} value={pal.id}>
                    {pal.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {publicacionActiva && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-primary/20">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={publicacionActiva.imagen}
                  alt={publicacionActiva.titulo}
                  className="w-16 h-16 rounded-xl object-cover border border-outline-variant shadow-xs shrink-0"
                />
                <div className="text-xs min-w-0">
                  <strong className="text-on-surface block truncate">{publicacionActiva.titulo}</strong>
                  <span className="text-on-surface-variant block">
                    La foto real se conserva intacta al entrar a la publicación; la generada se muestra como portada en el catálogo.
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={generandoPortada || pensando}
                onClick={handleGenerarPortadaDirecta}
                className="px-5 py-2.5 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-base">auto_fix_high</span>
                <span>
                  {generandoPortada
                    ? 'Analizando y generando...'
                    : 'Analizar foto y generar portada'}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Selector contextual de pedido para Cotizaciones y Atención al Cliente */}
      {cotizaciones.length > 0 && ['cotizador_medida', 'atencion_cliente'].includes(agenteActual.id) && (
        <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/70 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label
              htmlFor="selector-pedido-catalogo-agentes"
              className="text-xs font-bold uppercase text-primary flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-base">assignment</span>
              <span>Pedido del cliente seleccionado (opcional)</span>
            </label>

            <select
              id="selector-pedido-catalogo-agentes"
              value={pedidoSeleccionadoId}
              onChange={(e) => setPedidoSeleccionadoId(e.target.value)}
              className="sm:max-w-md w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-xs text-on-surface font-semibold"
            >
              <option value="">Consulta general</option>
              {cotizaciones.map((c) => (
                <option key={c.id_pedido} value={String(c.id_pedido)}>
                  Pedido #{c.id_pedido} • {c.titulo_pedido} ({c.cliente_nombre})
                </option>
              ))}
            </select>
          </div>

          {pedidoActivo && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant/50 text-xs">
              <p className="text-on-surface-variant mb-0">
                <strong className="text-on-surface">{pedidoActivo.titulo_pedido}:</strong>{' '}
                {pedidoActivo.descripcion} (Entrega: {pedidoActivo.fecha_entrega || 'Sin fecha'})
              </p>
              <button
                type="button"
                disabled={pensando}
                onClick={() =>
                  handleEnviarConsulta(
                    null,
                    agenteActual.id === 'cotizador_medida'
                      ? `Cotiza este pedido considerando materiales reales y capacidad de 2 personas, y prepara la propuesta lista para aplicar: Pedido #${pedidoActivo.id_pedido} (${pedidoActivo.categoria}) "${pedidoActivo.titulo_pedido}", entrega ${pedidoActivo.fecha_entrega}, detalle: ${pedidoActivo.descripcion}`
                      : `Clasifica prioridad y redacta un borrador de respuesta cordial para el Pedido #${pedidoActivo.id_pedido} (${pedidoActivo.titulo_pedido}, entrega ${pedidoActivo.fecha_entrega}): ${pedidoActivo.descripcion}`
                  )
                }
                className="px-4 py-1.5 rounded-full bg-secondary text-on-secondary text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {agenteActual.id === 'cotizador_medida'
                  ? 'Cotizar este pedido ahora'
                  : 'Priorizar y redactar respuesta'}
              </button>
            </div>
          )}
        </div>
      )}

      {aviso && (
        <FeedbackBanner
          tipo={aviso.tipo}
          titulo={aviso.titulo}
          mensaje={aviso.mensaje}
          onClose={() => setAviso(null)}
        />
      )}

      {/* Área de chat con Molly (Consultas del Catálogo) */}
      {agenteActual.usaPanelMolly ? (
        <ClientAgentPanel />
      ) : (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant/60">
            <div className="flex items-center gap-3">
              {agenteActual.esChatMolly ? (
                <MollyPoodleAvatar size="md" />
              ) : (
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${agenteActual.badgeClass}`}>
                  <span className="material-symbols-outlined text-2xl">{agenteActual.icono}</span>
                </div>
              )}
              <div>
                <h3 className="text-lg font-bold text-on-surface mb-0.5">
                  {agenteActual.nombre}
                </h3>
                <p className="text-xs text-on-surface-variant mb-0">{agenteActual.descripcion}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {(ocultarSelector || agentesVisibles.length === 1) && (
                <button
                  type="button"
                  onClick={handleLimpiarChat}
                  className="px-3 py-1 rounded-full border border-outline-variant hover:bg-surface-container text-on-surface-variant text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xs">refresh</span>
                  <span>Limpiar</span>
                </button>
              )}
              <span className="px-3 py-1 rounded-full bg-[#e6f4ea] text-[#137333] text-[11px] font-bold whitespace-nowrap">
                Protección Ley N.º 8968 activa
              </span>
              {onCerrar && (
                <button
                  type="button"
                  onClick={onCerrar}
                  className="px-3 py-1 rounded-full border border-outline-variant hover:bg-surface-container text-on-surface text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xs">close</span>
                  <span>Cerrar</span>
                </button>
              )}
            </div>
          </div>

          {/* Acciones rápidas */}
          <div className="flex flex-wrap gap-2">
            {agenteActual.ejemplos.map((ej) => (
              <button
                key={ej}
                type="button"
                disabled={pensando}
                onClick={(e) => handleEnviarConsulta(e, ej)}
                className="px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline-variant hover:border-primary hover:bg-primary-fixed text-on-surface text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 text-left"
              >
                {ej}
              </button>
            ))}
          </div>

          {/* Resultados / Chat con Molly */}
          <div className="bg-surface-container-low rounded-2xl border border-outline-variant/60 p-4 h-[400px] overflow-y-auto space-y-3">
            {mensajesActuales.map((msg, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2.5 ${
                  msg.emisor === 'ia' ? 'mr-4 sm:mr-10' : 'justify-end ml-6 sm:ml-12'
                }`}
              >
                {msg.emisor === 'ia' && agenteActual.esChatMolly && (
                  <MollyPoodleAvatar size="sm" className="mt-0.5 shrink-0" />
                )}
                <div
                  className={`flex-1 p-3.5 rounded-2xl text-xs sm:text-sm whitespace-pre-line ${
                    msg.emisor === 'ia'
                      ? 'bg-surface-container-lowest border border-outline-variant text-on-surface'
                      : 'bg-primary text-on-primary'
                  }`}
                >
                  <strong
                    className={`block text-[11px] uppercase mb-1 ${
                      msg.emisor === 'ia' && agenteActual.esChatMolly
                        ? 'text-secondary'
                        : 'opacity-75'
                    }`}
                  >
                    {msg.emisor === 'ia' ? agenteActual.nombre : `Tú (${rolEfectivo})`}
                  </strong>
                  <div>{msg.texto}</div>

                  {/* Trazabilidad y privacidad */}
                  {msg.emisor === 'ia' && (
                    (Array.isArray(msg.herramientas) && msg.herramientas.length > 0) ||
                    msg.privacidad?.datos_protegidos
                  ) && (
                    <div className="mt-2.5 pt-2 border-t border-outline-variant/50 flex flex-wrap items-center gap-1.5">
                      {Array.isArray(msg.herramientas) && msg.herramientas.length > 0 && (
                        <>
                          <span className="text-[11px] font-bold text-on-surface-variant">Consultó:</span>
                          {msg.herramientas.map((h) => (
                            <span
                              key={h}
                              className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary text-[11px] font-semibold"
                            >
                              {h}
                            </span>
                          ))}
                        </>
                      )}
                      {msg.privacidad?.datos_protegidos && (
                        <span className="px-2 py-0.5 rounded-full bg-[#e6f4ea] text-[#137333] text-[11px] font-semibold">
                          Datos personales protegidos
                        </span>
                      )}
                    </div>
                  )}

                  {/* Tarjeta: Portada de Estudio Generada (Comparación Antes / Después) */}
                  {msg.accionPendiente?.tipo === 'portada_ia_generada' && (
                    <div className="mt-3 p-4 rounded-xl bg-primary-fixed/40 border border-primary/30 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-primary text-sm">
                          Portada principal actualizada: {msg.accionPendiente.datos.titulo}
                        </strong>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#e6f4ea] text-[#137333] font-bold">
                          Activa en catálogo y muro
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 space-y-1.5">
                          <span className="text-[11px] font-bold text-secondary block">
                            Portada generada (principal para espectadores)
                          </span>
                          <img
                            src={msg.accionPendiente.datos.imagen_portada_ia}
                            alt={`Portada generada ${msg.accionPendiente.datos.titulo}`}
                            className="w-full h-52 object-cover rounded-lg border border-outline-variant/50"
                          />
                        </div>
                        <div className="p-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 space-y-1.5">
                          <span className="text-[11px] font-bold text-primary block">
                            Foto real original (visible al entrar a la publicación)
                          </span>
                          <img
                            src={msg.accionPendiente.datos.imagen_real}
                            alt={`Foto real ${msg.accionPendiente.datos.titulo}`}
                            className="w-full h-52 object-cover rounded-lg border border-outline-variant/50"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-on-surface-variant">
                          Fondo aplicado:{' '}
                          <strong className="text-on-surface">
                            {msg.accionPendiente.datos.paleta_aplicada?.nombre || 'Paleta Creaciones Yuli'}
                          </strong>
                        </span>
                        <Link
                          to={`/publicacion/${msg.accionPendiente.datos.id_publicacion}`}
                          className="px-4 py-1.5 rounded-full bg-primary text-on-primary font-bold text-xs no-underline"
                        >
                          Ver publicación real
                        </Link>
                      </div>
                    </div>
                  )}

                  {/* Tarjeta: Contenido Multimedia */}
                  {msg.accionPendiente?.tipo === 'publicar_pieza_multimedia' && (
                    <div className="mt-3 p-4 rounded-xl bg-secondary-fixed/50 border border-secondary/30 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-secondary text-sm">{msg.accionPendiente.datos.titulo}</strong>
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest text-on-surface font-bold">
                          {msg.accionPendiente.datos.ocasion} • {msg.accionPendiente.datos.tono}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/60">
                        <strong className="block text-primary mb-0.5">Copy para redes:</strong>
                        <p className="mb-0">{msg.accionPendiente.datos.copy_redes}</p>
                      </div>
                      {msg.accionPendiente.datos.guion_corto && (
                        <div className="p-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/60">
                          <strong className="block text-primary mb-0.5">Guion corto:</strong>
                          <p className="mb-0">{msg.accionPendiente.datos.guion_corto}</p>
                        </div>
                      )}
                      <div className="p-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/60">
                        <strong className="block text-primary mb-0.5">Propuesta visual:</strong>
                        <p className="mb-0">{msg.accionPendiente.datos.propuesta_visual}</p>
                      </div>
                      {Array.isArray(msg.accionPendiente.datos.hashtags) &&
                        msg.accionPendiente.datos.hashtags.length > 0 && (
                          <p className="font-bold text-secondary mb-0">
                            {msg.accionPendiente.datos.hashtags.join(' ')}
                          </p>
                        )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            copiarTexto(
                              `${msg.accionPendiente.datos.copy_redes}\n\n${(msg.accionPendiente.datos.hashtags || []).join(' ')}`
                            )
                          }
                          className="px-3.5 py-1.5 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface font-bold cursor-pointer"
                        >
                          Copiar copy
                        </button>
                        {onPublicarBorrador &&
                          (msg.aplicado ? (
                            <span className="px-3 py-1 rounded-full bg-[#e6f4ea] text-[#137333] font-bold">
                              Publicado en el muro
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={publicando}
                              onClick={() => handlePublicarMultimedia(idx, msg.accionPendiente.datos)}
                              className="px-4 py-1.5 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] font-bold cursor-pointer disabled:opacity-60"
                            >
                              {publicando ? 'Publicando...' : 'Aprobar y publicar en el muro'}
                            </button>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Tarjeta: Propuesta de Cotización */}
                  {msg.accionPendiente?.tipo === 'aplicar_propuesta_cotizacion' && (
                    <div className="mt-3 p-4 rounded-xl bg-primary-fixed/45 border border-primary/30 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-primary text-sm">
                          {msg.accionPendiente.datos.titulo_pedido}
                        </strong>
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest text-on-surface font-bold">
                          {msg.accionPendiente.datos.tiempo_estimado_dias} días (equipo 2 personas)
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-3 font-bold">
                        <span className="text-primary">
                          Precio sugerido: ₡
                          {Number(msg.accionPendiente.datos.precio_sugerido_crc).toLocaleString('es-CR')}
                        </span>
                        <span className="text-secondary">
                          Adelanto 50% SINPE: ₡
                          {Number(msg.accionPendiente.datos.adelanto_sinpe_crc).toLocaleString('es-CR')}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/60">
                        <strong className="block text-primary mb-0.5">Mensaje para el cliente:</strong>
                        <p className="mb-0">{msg.accionPendiente.datos.mensaje_cliente}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => copiarTexto(msg.accionPendiente.datos.mensaje_cliente)}
                          className="px-3.5 py-1.5 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface font-bold cursor-pointer"
                        >
                          Copiar mensaje
                        </button>
                        {onAplicarPropuestaCotizacion &&
                          (msg.aplicado ? (
                            <span className="px-3 py-1 rounded-full bg-[#e6f4ea] text-[#137333] font-bold">
                              Aplicada a la cotización
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAplicarPropuesta(idx, msg.accionPendiente.datos)}
                              className="px-4 py-1.5 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] font-bold cursor-pointer"
                            >
                              Aplicar precio y respuesta al pedido
                            </button>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Tarjeta: Ticket Clasificado (Molly Atención al Cliente) */}
                  {msg.accionPendiente?.tipo === 'ticket_clasificado' && (
                    <div className="mt-3 p-4 rounded-xl bg-surface-container-low border border-outline-variant space-y-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full border font-bold uppercase ${
                            PRIORIDAD_STYLES[msg.accionPendiente.datos.prioridad] || PRIORIDAD_STYLES.media
                          }`}
                        >
                          Prioridad {msg.accionPendiente.datos.prioridad}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-primary font-bold">
                          {msg.accionPendiente.datos.categoria_ticket}
                        </span>
                        <span className="text-on-surface-variant">
                          Meta de respuesta: <strong>{msg.accionPendiente.datos.tiempo_respuesta_objetivo}</strong>
                        </span>
                      </div>
                      <p className="mb-0 text-on-surface-variant">
                        <strong>Motivo:</strong> {msg.accionPendiente.datos.motivo_prioridad}
                      </p>
                      <div className="p-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/60">
                        <strong className="block text-primary mb-0.5">Borrador de respuesta:</strong>
                        <p className="mb-0">{msg.accionPendiente.datos.borrador_respuesta}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copiarTexto(msg.accionPendiente.datos.borrador_respuesta)}
                        className="px-4 py-1.5 rounded-full bg-primary text-on-primary font-bold cursor-pointer"
                      >
                        Copiar respuesta para enviar al cliente
                      </button>
                    </div>
                  )}

                  {/* Tarjeta: Dictamen Ley N.º 8968 */}
                  {msg.accionPendiente?.tipo === 'dictamen_cumplimiento' && (
                    <div className="mt-3 p-4 rounded-xl bg-surface-container-low border border-outline-variant space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`px-3 py-1 rounded-full border font-bold uppercase ${
                            DICTAMEN_STYLES[msg.accionPendiente.datos.dictamen] ||
                            DICTAMEN_STYLES.cumple_con_observaciones
                          }`}
                        >
                          Dictamen: {String(msg.accionPendiente.datos.dictamen || '').replace(/_/g, ' ')}
                        </span>
                        {msg.accionPendiente.datos.metricas_bd && (
                          <span className="text-[11px] text-on-surface-variant font-semibold">
                            Consentimientos: {msg.accionPendiente.datos.metricas_bd.consentimientos_registrados} • ARCO pendientes:{' '}
                            {msg.accionPendiente.datos.metricas_bd.solicitudes_arco_pendientes}
                          </span>
                        )}
                      </div>
                      <p className="mb-0 font-semibold text-on-surface">
                        {msg.accionPendiente.datos.resumen_auditoria}
                      </p>
                      {msg.accionPendiente.datos.hallazgos?.length > 0 && (
                        <div>
                          <strong className="text-primary block">Hallazgos:</strong>
                          <ul className="list-disc pl-4 mb-0 space-y-0.5">
                            {msg.accionPendiente.datos.hallazgos.map((h, i) => (
                              <li key={i}>{h}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {msg.accionPendiente.datos.recomendaciones?.length > 0 && (
                        <div>
                          <strong className="text-secondary block">Recomendaciones de ajuste:</strong>
                          <ul className="list-disc pl-4 mb-0 space-y-0.5">
                            {msg.accionPendiente.datos.recomendaciones.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {pensando && (
              <div className="flex items-center gap-2.5 mr-12">
                {agenteActual.esChatMolly && <MollyPoodleAvatar size="sm" />}
                <div className="p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant text-xs text-on-surface-variant inline-flex items-center gap-2">
                  <span className="material-symbols-outlined text-base text-primary animate-spin">
                    progress_activity
                  </span>
                  <span>
                    {agenteActual.esChatMolly
                      ? 'Molly está revisando el mensaje...'
                      : `Procesando en ${agenteActual.nombre}...`}
                  </span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={(e) => handleEnviarConsulta(e)} className="flex gap-2">
            <input
              type="text"
              disabled={pensando}
              placeholder={
                agenteActual.esChatMolly
                  ? 'Pega aquí el mensaje o consulta para Molly...'
                  : `Escribe tu solicitud para ${agenteActual.nombre}...`
              }
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              className="flex-1 px-4 py-3 rounded-full border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={pensando || !consulta.trim()}
              className="px-6 py-3 rounded-full bg-secondary text-on-secondary font-bold text-sm shadow-sm hover:bg-[#A3125B] cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-base">
                {agenteActual.esChatMolly ? 'send' : 'auto_awesome'}
              </span>
              <span>{pensando ? 'Analizando...' : 'Enviar'}</span>
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
