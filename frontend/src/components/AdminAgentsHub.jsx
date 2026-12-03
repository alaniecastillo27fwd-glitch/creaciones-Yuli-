import { useState, useRef, useEffect } from 'react';
import { consultarAgenteIA } from '../services/aiService';
import FeedbackBanner from './FeedbackBanner';

const AGENTES_ADMIN = [
  {
    id: 'agente_cotizador',
    numero: 1,
    nombre: 'Cotizador y Costos',
    subtitulo: 'Presupuestos, materiales y agenda',
    icono: 'calculate',
    badgeClass: 'bg-primary-fixed text-primary',
    activoClass: 'border-primary bg-primary-fixed/50 shadow-sm',
    descripcion:
      'Calcula precios sugeridos en colones usando los costos reales de tus materiales, recetas del taller y revisa los pedidos pendientes.',
    bienvenida:
      'Hola Yulieth. Soy tu Agente de Cotización y Costos. Puedo revisar tus pedidos pendientes, consultar precios reales de materiales y calcular cotizaciones con adelanto del 50%. ¿Qué deseas cotizar hoy?',
    ejemplos: [
      'Revisa los pedidos pendientes y dime cuál urge entregar primero',
      'Calcula una cotización para una piñata 3D con ₡6.500 en materiales y 5 horas de trabajo',
      '¿Qué materiales y costos unitarios tenemos registrados en el inventario?'
    ]
  },
  {
    id: 'agente_inventario_finanzas',
    numero: 2,
    nombre: 'Operaciones y Finanzas',
    subtitulo: 'Stock bajo, caja y cuentas pendientes',
    icono: 'monitoring',
    badgeClass: 'bg-tertiary-fixed text-tertiary',
    activoClass: 'border-tertiary bg-tertiary-fixed/40 shadow-sm',
    descripcion:
      'Supervisa alertas de materiales por agotarse, resume ventas, gastos y utilidad real de caja, y revisa cuentas por cobrar o por pagar.',
    bienvenida:
      'Hola Yulieth. Soy tu Agente de Operaciones y Finanzas. Puedo diagnosticar alertas de inventario, analizar tu balance de caja y resumir cuentas por cobrar o por pagar. ¿Qué revisamos ahora?',
    ejemplos: [
      'Hazme un diagnóstico del inventario: ¿qué materiales están en alerta de stock bajo?',
      'Resume las ventas, gastos y utilidad neta registrada en caja',
      '¿Cuáles cuentas por cobrar o por pagar tenemos pendientes?'
    ]
  },
  {
    id: 'agente_creativo_marketing',
    numero: 3,
    nombre: 'Contenido y Catálogo',
    subtitulo: 'Publicaciones, ideas y Facebook',
    icono: 'campaign',
    badgeClass: 'bg-secondary-fixed text-secondary',
    activoClass: 'border-secondary bg-secondary-fixed/50 shadow-sm',
    descripcion:
      'Explora tus más de 150 creaciones reales, propone campañas, revisa la conexión con Facebook y prepara borradores listos para aprobar y publicar.',
    bienvenida:
      'Hola Yulieth. Soy tu Agente de Contenido y Catálogo. Puedo analizar qué categorías impulsar, revisar la conexión con Facebook y prepararte borradores de publicaciones listos para aprobar con un clic.',
    ejemplos: [
      'Analiza cuántas publicaciones hay por categoría y sugiere qué promocionar esta semana',
      'Prepara un borrador de publicación para promocionar piñatas personalizadas y toppers',
      'Revisa cómo está la conexión automática con nuestra página de Facebook'
    ]
  }
];

const crearHistorialesIniciales = () => {
  const init = {};
  for (const ag of AGENTES_ADMIN) {
    init[ag.id] = [{ emisor: 'ia', texto: ag.bienvenida, herramientas: [], accionPendiente: null }];
  }
  return init;
};

export default function AdminAgentsHub({
  totalCotizaciones = 0,
  pendientes = 0,
  onPublicarBorrador
}) {
  const [agenteActivoId, setAgenteActivoId] = useState(AGENTES_ADMIN[0].id);
  const [historiales, setHistoriales] = useState(crearHistorialesIniciales);
  const [consulta, setConsulta] = useState('');
  const [pensando, setPensando] = useState(false);
  const [publicandoBorrador, setPublicandoBorrador] = useState(false);
  const [aviso, setAviso] = useState(null);
  const chatEndRef = useRef(null);

  const agenteActual =
    AGENTES_ADMIN.find((a) => a.id === agenteActivoId) || AGENTES_ADMIN[0];
  const mensajesActuales = historiales[agenteActivoId] || [];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [mensajesActuales.length, pensando]);

  const handleEnviarConsulta = async (e, textoForzado = null) => {
    if (e) e.preventDefault();
    const texto = String(textoForzado !== null ? textoForzado : consulta).trim();
    if (!texto || pensando) return;

    setAviso(null);
    const historialPrevio = mensajesActuales
      .slice(-8)
      .map((m) => ({
        role: m.emisor === 'ia' ? 'assistant' : 'user',
        content: m.texto
      }));

    setHistoriales((prev) => ({
      ...prev,
      [agenteActivoId]: [
        ...(prev[agenteActivoId] || []),
        { emisor: 'usuario', texto, herramientas: [], accionPendiente: null }
      ]
    }));
    if (textoForzado === null) setConsulta('');
    setPensando(true);

    try {
      const resultado = await consultarAgenteIA(agenteActivoId, texto, {
        contexto: {
          total_pedidos: totalCotizaciones,
          pedidos_pendientes: pendientes
        },
        historial: historialPrevio
      });

      setHistoriales((prev) => ({
        ...prev,
        [agenteActivoId]: [
          ...(prev[agenteActivoId] || []),
          {
            emisor: 'ia',
            texto:
              resultado?.respuesta ||
              'No obtuve una respuesta en este momento. Intenta reformular tu consulta.',
            herramientas: resultado?.traza?.herramientas_usadas || [],
            pasos: resultado?.traza?.pasos_ejecutados || 1,
            accionPendiente: resultado?.accion_pendiente || null,
            borradorAplicado: false
          }
        ]
      }));
    } catch (error) {
      setAviso({
        tipo: 'error',
        titulo: 'No se pudo completar la consulta',
        mensaje:
          error.response?.data?.mensaje ||
          'El asistente no respondió en este instante. Intenta nuevamente en unos segundos.'
      });
    } finally {
      setPensando(false);
    }
  };

  const handleLimpiarChat = () => {
    setHistoriales((prev) => ({
      ...prev,
      [agenteActivoId]: [
        { emisor: 'ia', texto: agenteActual.bienvenida, herramientas: [], accionPendiente: null }
      ]
    }));
    setAviso(null);
  };

  const handleAprobarPublicacion = async (msgIndex, datosBorrador) => {
    if (!onPublicarBorrador || publicandoBorrador) return;
    setPublicandoBorrador(true);
    setAviso(null);
    try {
      await onPublicarBorrador(datosBorrador);
      setHistoriales((prev) => ({
        ...prev,
        [agenteActivoId]: prev[agenteActivoId].map((m, i) =>
          i === msgIndex ? { ...m, borradorAplicado: true } : m
        )
      }));
      setAviso({
        tipo: 'exito',
        titulo: 'Borrador publicado en el muro',
        mensaje: `La publicación "${datosBorrador.titulo}" quedó publicada con tu confirmación.`
      });
    } catch (error) {
      setAviso({
        tipo: 'error',
        titulo: 'No se pudo publicar el borrador',
        mensaje: error.response?.data?.mensaje || 'Intenta nuevamente en unos segundos.'
      });
    } finally {
      setPublicandoBorrador(false);
    }
  };

  const handleDescartarBorrador = (msgIndex) => {
    setHistoriales((prev) => ({
      ...prev,
      [agenteActivoId]: prev[agenteActivoId].map((m, i) =>
        i === msgIndex ? { ...m, accionPendiente: null } : m
      )
    }));
  };

  return (
    <section className="max-w-6xl mx-auto space-y-5">
      {/* Cabecera del Centro de 3 Agentes Exclusivos del Administrador */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-2xl">hub</span>
            </div>
            <div>
              <span className="text-xs font-bold uppercase text-secondary">
                Centro Inteligente de la Administradora • 3 Especialistas Activos
              </span>
              <h2 className="text-2xl font-bold text-on-surface mb-0">
                Equipo de Asistentes — Creaciones Yuli
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLimpiarChat}
            className="px-3.5 py-2 rounded-full border border-outline-variant hover:bg-surface-container text-on-surface-variant text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">refresh</span>
            <span>Nueva conversación</span>
          </button>
        </div>

        {/* Selector de los 3 Agentes Exclusivos del Administrador */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {AGENTES_ADMIN.map((ag) => {
            const activo = ag.id === agenteActivoId;
            return (
              <button
                key={ag.id}
                type="button"
                onClick={() => {
                  setAgenteActivoId(ag.id);
                  setAviso(null);
                }}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                  activo
                    ? ag.activoClass
                    : 'border-outline-variant/70 bg-surface-container-low/60 hover:border-primary/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${ag.badgeClass}`}>
                    Agente {ag.numero}
                  </span>
                  <span className="material-symbols-outlined text-xl text-primary">
                    {ag.icono}
                  </span>
                </div>
                <strong className="text-sm text-on-surface block">{ag.nombre}</strong>
                <span className="text-xs text-on-surface-variant leading-snug">
                  {ag.subtitulo}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {aviso && (
        <FeedbackBanner
          tipo={aviso.tipo}
          titulo={aviso.titulo}
          mensaje={aviso.mensaje}
          onClose={() => setAviso(null)}
        />
      )}

      {/* Espacio de conversación del agente seleccionado */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant/60">
          <div>
            <h3 className="text-lg font-bold text-on-surface mb-0.5">
              Agente {agenteActual.numero}: {agenteActual.nombre}
            </h3>
            <p className="text-xs text-on-surface-variant mb-0">{agenteActual.descripcion}</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#e6f4ea] text-[#137333] text-[11px] font-bold whitespace-nowrap">
            Conectado a datos reales del taller
          </span>
        </div>

        {/* Consultas rápidas */}
        <div className="flex flex-wrap gap-2">
          {agenteActual.ejemplos.map((ej) => (
            <button
              key={ej}
              type="button"
              disabled={pensando}
              onClick={(e) => handleEnviarConsulta(e, ej)}
              className="px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline-variant hover:border-primary hover:bg-primary-fixed text-on-surface text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {ej}
            </button>
          ))}
        </div>

        {/* Historial de mensajes */}
        <div className="bg-surface-container-low rounded-2xl border border-outline-variant/60 p-4 h-[380px] overflow-y-auto space-y-3">
          {mensajesActuales.map((msg, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-2xl text-xs sm:text-sm whitespace-pre-line ${
                msg.emisor === 'ia'
                  ? 'bg-surface-container-lowest border border-outline-variant text-on-surface mr-6 sm:mr-12'
                  : 'bg-primary text-on-primary ml-6 sm:ml-12'
              }`}
            >
              <strong className="block text-[11px] uppercase opacity-75 mb-1">
                {msg.emisor === 'ia' ? agenteActual.nombre : 'Tú (Administradora)'}
              </strong>
              <div>{msg.texto}</div>

              {/* Trazabilidad clara en español sencillo de qué consultó el agente */}
              {msg.emisor === 'ia' && Array.isArray(msg.herramientas) && msg.herramientas.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-outline-variant/50 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-on-surface-variant">Consultó:</span>
                  {msg.herramientas.map((h) => (
                    <span
                      key={h}
                      className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary text-[11px] font-semibold"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              )}

              {/* Confirmación Humana (Human-in-the-Loop) para borradores de publicación */}
              {msg.accionPendiente?.tipo === 'publicar_borrador' && (
                <div className="mt-3 p-3.5 rounded-xl bg-secondary-fixed/50 border border-secondary/30 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-secondary">
                      Borrador listo para tu confirmación
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-surface-container-lowest text-on-surface text-[11px] font-bold">
                      {msg.accionPendiente.datos.categoria}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-on-surface mb-0">
                    {msg.accionPendiente.datos.titulo}
                  </p>
                  <p className="text-xs text-on-surface-variant mb-0">
                    {msg.accionPendiente.datos.descripcion}
                  </p>
                  {Number(msg.accionPendiente.datos.precio_referencia_crc) > 0 && (
                    <p className="text-xs font-bold text-primary mb-0">
                      Precio sugerido: ₡
                      {Number(msg.accionPendiente.datos.precio_referencia_crc).toLocaleString('es-CR')}
                    </p>
                  )}

                  {msg.borradorAplicado ? (
                    <span className="inline-block px-3 py-1 rounded-full bg-[#e6f4ea] text-[#137333] text-xs font-bold">
                      Publicado en el muro
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={publicandoBorrador}
                        onClick={() => handleAprobarPublicacion(idx, msg.accionPendiente.datos)}
                        className="px-4 py-1.5 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                      >
                        {publicandoBorrador ? 'Publicando...' : 'Aprobar y publicar en el muro'}
                      </button>
                      <button
                        type="button"
                        disabled={publicandoBorrador}
                        onClick={() => handleDescartarBorrador(idx)}
                        className="px-3.5 py-1.5 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface-variant text-xs font-bold cursor-pointer"
                      >
                        Descartar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {pensando && (
            <div className="p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant text-xs text-on-surface-variant mr-12 inline-flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-primary animate-spin">
                progress_activity
              </span>
              <span>Consultando datos reales del taller y preparando tu respuesta...</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <form onSubmit={(e) => handleEnviarConsulta(e)} className="flex gap-2">
          <input
            type="text"
            disabled={pensando}
            placeholder={`Escríbele a ${agenteActual.nombre}...`}
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            className="flex-1 px-4 py-3 rounded-full border border-outline-variant bg-surface text-sm focus:outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={pensando || !consulta.trim()}
            className="px-6 py-3 rounded-full bg-secondary text-on-secondary font-bold text-sm shadow-sm hover:bg-[#A3125B] cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-base">auto_awesome</span>
            <span>{pensando ? 'Analizando...' : 'Enviar'}</span>
          </button>
        </form>
      </div>
    </section>
  );
}
