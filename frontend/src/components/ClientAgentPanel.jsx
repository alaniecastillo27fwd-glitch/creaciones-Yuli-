import { useState, useRef, useEffect } from 'react';
import { useMollyChat } from '../hooks/useMollyChat';
import FeedbackBanner from './FeedbackBanner';
import MollyPoodleAvatar from './MollyPoodleAvatar';

const PREGUNTAS_MOLLY = [
  'Hola Molly, ¿qué creaciones hacen en Creaciones Yuli?',
  '¿Con cuántos días de anticipación debo pedir una piñata?',
  'Dame ideas bonitas para un cumpleaños infantil temático',
  '¿Cómo funcionan los pagos y entregas en Barranca?'
];

export default function ClientAgentPanel() {
  const [consulta, setConsulta] = useState('');
  const chatEndRef = useRef(null);

  const {
    mensajes,
    escribiendo,
    errorMsg,
    limpiarError,
    enviarMensaje,
    reiniciarConversacion
  } = useMollyChat();

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [mensajes.length, escribiendo]);

  const handleEnviar = async (e, textoForzado = null) => {
    if (e) e.preventDefault();
    const texto = String(textoForzado !== null ? textoForzado : consulta).trim();
    if (!texto || escribiendo) return;
    if (textoForzado === null) setConsulta('');
    await enviarMensaje(texto);
  };

  return (
    <section className="max-w-4xl mx-auto bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 sm:p-8 shadow-sm space-y-4">
      {/* Encabezado de Molly */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline-variant/60">
        <div className="flex items-center gap-4">
          <div className="relative">
            <MollyPoodleAvatar size="lg" />
            <span
              className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#18A558] border-2 border-surface-container-lowest"
              title="Molly disponible"
            />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-secondary mb-0.5">
              <span className="material-symbols-outlined text-sm">pets</span>
              <span>Mascota Oficial de Creaciones Yuli</span>
            </span>
            <h2 className="text-2xl font-bold text-on-surface mb-0">
              Molly, tu Perrita French Poodle
            </h2>
            <p className="text-xs text-on-surface-variant mb-0">
              Pregúntale ideas para fiestas, tiempos de elaboración, entregas y cómo hacer tu pedido.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={reiniciarConversacion}
          className="px-3.5 py-2 rounded-full border border-outline-variant hover:bg-surface-container text-on-surface-variant text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm">refresh</span>
          <span>Nueva charla</span>
        </button>
      </div>

      {errorMsg && (
        <FeedbackBanner
          tipo="error"
          titulo="Molly está tomando una pequeña siesta"
          mensaje={errorMsg}
          onClose={limpiarError}
        />
      )}

      {/* Preguntas rápidas sugeridas */}
      <div className="flex flex-wrap gap-2">
        {PREGUNTAS_MOLLY.map((ej) => (
          <button
            key={ej}
            type="button"
            disabled={escribiendo}
            onClick={(e) => handleEnviar(e, ej)}
            className="px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline-variant hover:border-secondary hover:bg-secondary-fixed text-on-surface text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            {ej}
          </button>
        ))}
      </div>

      {/* Conversación con Molly */}
      <div className="bg-surface-container-low rounded-2xl border border-outline-variant/60 p-4 h-[380px] overflow-y-auto space-y-3.5">
        {mensajes.map((msg, idx) =>
          msg.emisor === 'molly' ? (
            <div key={msg.id || idx} className="flex items-start gap-2.5 mr-4 sm:mr-12">
              <MollyPoodleAvatar size="sm" className="mt-0.5" />
              <div className="flex-1 p-3.5 rounded-2xl rounded-tl-sm bg-surface-container-lowest border border-outline-variant text-on-surface text-xs sm:text-sm whitespace-pre-line shadow-xs">
                <strong className="block text-[11px] uppercase tracking-wide text-secondary mb-1">
                  Molly • Creaciones Yuli
                </strong>
                <div>{msg.texto}</div>
              </div>
            </div>
          ) : (
            <div key={msg.id || idx} className="flex justify-end ml-6 sm:ml-14">
              <div className="p-3.5 rounded-2xl rounded-tr-sm bg-primary text-on-primary text-xs sm:text-sm whitespace-pre-line shadow-xs">
                <strong className="block text-[11px] uppercase tracking-wide opacity-80 mb-1">
                  Tú
                </strong>
                <div>{msg.texto}</div>
              </div>
            </div>
          )
        )}

        {escribiendo && (
          <div className="flex items-center gap-2.5 mr-12">
            <MollyPoodleAvatar size="sm" />
            <div className="px-4 py-2.5 rounded-2xl rounded-tl-sm bg-surface-container-lowest border border-outline-variant text-xs text-on-surface-variant inline-flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-secondary animate-spin">
                progress_activity
              </span>
              <span>Molly está escribiendo...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <form onSubmit={(e) => handleEnviar(e)} className="flex gap-2">
        <input
          type="text"
          disabled={escribiendo}
          placeholder="Escríbele un mensaje a Molly..."
          value={consulta}
          onChange={(e) => setConsulta(e.target.value)}
          className="flex-1 px-4 py-3 rounded-full border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-secondary"
        />
        <button
          type="submit"
          disabled={escribiendo || !consulta.trim()}
          className="px-6 py-3 rounded-full bg-secondary text-on-secondary font-bold text-sm shadow-sm hover:bg-[#A3125B] cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-base">send</span>
          <span>{escribiendo ? 'Enviando...' : 'Enviar'}</span>
        </button>
      </form>
    </section>
  );
}
