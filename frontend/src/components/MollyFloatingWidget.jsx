import { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useMollyChat } from '../hooks/useMollyChat';
import MollyPoodleAvatar from './MollyPoodleAvatar';

const RUTAS_OCULTAS_STAFF = ['/colaborador', '/auditor'];

const PREGUNTAS_RAPIDAS_CLIENTE = [
  '¿Qué creaciones hacen en Creaciones Yuli?',
  '¿Con cuántos días debo pedir una piñata?',
  'Dame ideas para un cumpleaños infantil',
  '¿Cómo solicito una cotización en la página?'
];

const PREGUNTAS_RAPIDAS_ADMIN = [
  'Revísame todo el stock y alertas de materiales',
  '¿Qué cotizaciones y pedidos pendientes tengo?',
  'Dame seguimiento al trabajo de la página hoy',
  'Ayúdame con publicidad para redes'
];

export default function MollyFloatingWidget() {
  const { pathname } = useLocation();
  const [abierto, setAbierto] = useState(false);
  const [mostrarBurbujaSaludo, setMostrarBurbujaSaludo] = useState(true);
  const [consulta, setConsulta] = useState('');
  const chatEndRef = useRef(null);

  const {
    esAdmin,
    mensajes,
    escribiendo,
    errorMsg,
    enviarMensaje,
    reiniciarConversacion
  } = useMollyChat();

  const preguntasRapidas = esAdmin ? PREGUNTAS_RAPIDAS_ADMIN : PREGUNTAS_RAPIDAS_CLIENTE;

  const ocultarEnRuta = RUTAS_OCULTAS_STAFF.some(
    (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`)
  );

  useEffect(() => {
    if (abierto) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [mensajes.length, escribiendo, abierto]);

  if (ocultarEnRuta) {
    return null;
  }

  const handleEnviar = async (e, textoForzado = null) => {
    if (e) e.preventDefault();
    const texto = String(textoForzado !== null ? textoForzado : consulta).trim();
    if (!texto || escribiendo) return;
    if (textoForzado === null) setConsulta('');
    await enviarMensaje(texto);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Ventana de chat flotante de Molly */}
      {abierto && (
        <section
          aria-label="Chat con Molly, mascota de Creaciones Yuli"
          className="w-[360px] max-w-[calc(100vw-2rem)] h-[510px] max-h-[calc(100vh-6.5rem)] bg-surface-container-lowest rounded-3xl border-2 border-secondary/35 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Encabezado */}
          <header className="px-4 py-3.5 bg-secondary text-on-secondary flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <MollyPoodleAvatar size="md" className="border-white" />
                <span
                  className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#18A558] border-2 border-secondary"
                  title="Molly en línea"
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white leading-tight mb-0 truncate">
                  {esAdmin ? 'Molly • Modo Administradora' : 'Molly • French Poodle'}
                </h2>
                <p className="text-[11px] text-white/90 mb-0 truncate">
                  {esAdmin
                    ? 'Stock, cotizaciones, seguimiento y publicidad'
                    : 'Asesoría y catálogo de Creaciones Yuli'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={reiniciarConversacion}
                title="Reiniciar conversación"
                aria-label="Reiniciar conversación con Molly"
                className="w-8 h-8 rounded-full hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">refresh</span>
              </button>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                title="Cerrar chat"
                aria-label="Cerrar chat de Molly"
                className="w-8 h-8 rounded-full hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>
          </header>

          {/* Mensajes */}
          <div className="flex-1 overflow-y-auto p-3.5 bg-surface-container-low space-y-3">
            {mensajes.map((msg, idx) =>
              msg.emisor === 'molly' ? (
                <div key={msg.id || idx} className="flex items-start gap-2 pr-4">
                  <MollyPoodleAvatar size="sm" className="mt-0.5" />
                  <div className="flex-1 p-3 rounded-2xl rounded-tl-sm bg-surface-container-lowest border border-outline-variant text-on-surface text-xs leading-relaxed whitespace-pre-line shadow-xs">
                    <strong className="block text-[10px] uppercase tracking-wide text-secondary mb-0.5">
                      Molly
                    </strong>
                    <span>{msg.texto}</span>
                  </div>
                </div>
              ) : (
                <div key={msg.id || idx} className="flex justify-end pl-8">
                  <div className="p-3 rounded-2xl rounded-tr-sm bg-primary text-on-primary text-xs leading-relaxed whitespace-pre-line shadow-xs">
                    <strong className="block text-[10px] uppercase tracking-wide opacity-80 mb-0.5">
                      Tú
                    </strong>
                    <span>{msg.texto}</span>
                  </div>
                </div>
              )
            )}

            {/* Sugerencias rápidas al inicio */}
            {mensajes.length === 1 && !escribiendo && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {preguntasRapidas.map((pregunta) => (
                  <button
                    key={pregunta}
                    type="button"
                    onClick={(e) => handleEnviar(e, pregunta)}
                    className="px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant hover:border-secondary hover:bg-secondary-fixed text-on-surface text-[11px] font-semibold transition-colors cursor-pointer text-left"
                  >
                    {pregunta}
                  </button>
                ))}
              </div>
            )}

            {escribiendo && (
              <div className="flex items-center gap-2 pr-8">
                <MollyPoodleAvatar size="sm" />
                <div className="px-3.5 py-2 rounded-2xl rounded-tl-sm bg-surface-container-lowest border border-outline-variant text-xs text-on-surface-variant inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-secondary animate-spin">
                    progress_activity
                  </span>
                  <span>Molly está escribiendo...</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-secondary-fixed/60 border border-secondary/30 text-[11px] text-on-surface">
                {errorMsg}
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Barra de escritura */}
          <form
            onSubmit={(e) => handleEnviar(e)}
            className="p-3 bg-surface-container-lowest border-t border-outline-variant flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              disabled={escribiendo}
              placeholder="Escríbele a Molly..."
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-full border border-outline-variant bg-surface text-xs text-on-surface focus:outline-none focus:border-secondary"
            />
            <button
              type="submit"
              disabled={escribiendo || !consulta.trim()}
              aria-label="Enviar mensaje a Molly"
              className="w-10 h-10 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] flex items-center justify-center shadow-sm cursor-pointer disabled:opacity-50 shrink-0"
            >
              <span className="material-symbols-outlined text-lg">send</span>
            </button>
          </form>
        </section>
      )}

      {/* Botón flotante con la perrita French Poodle Molly */}
      <div className="flex items-center gap-2.5">
        {!abierto && mostrarBurbujaSaludo && (
          <div className="bg-surface-container-lowest border-2 border-secondary/35 rounded-2xl rounded-br-sm px-3.5 py-2 shadow-lg flex items-center gap-2 max-w-[215px]">
            <button
              type="button"
              onClick={() => setAbierto(true)}
              className="text-left cursor-pointer"
            >
              <span className="block text-xs font-bold text-secondary leading-tight">
                {esAdmin ? '¡Guau! Hola Yuli' : '¡Guau! Soy Molly'}
              </span>
              <span className="block text-[11px] text-on-surface-variant leading-tight">
                {esAdmin ? '¿Revisamos stock y pedidos?' : '¿Te ayudo con tu fiesta?'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMostrarBurbujaSaludo(false)}
              aria-label="Ocultar saludo de Molly"
              className="text-on-surface-variant hover:text-on-surface text-xs font-bold px-1 cursor-pointer"
            >
              X
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setAbierto((prev) => !prev)}
          aria-label={abierto ? 'Cerrar chat de Molly' : 'Abrir chat con Molly, mascota French Poodle'}
          className="group relative rounded-full p-1 bg-secondary shadow-[0_10px_28px_rgba(209,29,120,0.38)] hover:scale-105 transition-transform cursor-pointer focus:outline-none focus:ring-4 focus:ring-secondary/35"
        >
          <MollyPoodleAvatar size="lg" className="border-white" />
          <span
            className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#18A558] border-2 border-white shadow-xs"
            title="Molly disponible"
          />
        </button>
      </div>
    </div>
  );
}
