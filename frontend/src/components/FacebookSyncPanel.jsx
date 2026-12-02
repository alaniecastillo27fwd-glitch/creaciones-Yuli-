import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import FeedbackBanner from './FeedbackBanner';

export default function FacebookSyncPanel({ onPublicacionesActualizadas }) {
  const [config, setConfig] = useState(null);
  const [mostrarConfig, setMostrarConfig] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [accessToken, setAccessToken] = useState('');
  const [autoSyncActivo, setAutoSyncActivo] = useState(true);
  const [intervaloMinutos, setIntervaloMinutos] = useState(10);

  const cargarConfig = useCallback(async () => {
    try {
      const res = await api.get('/facebook/config');
      const d = res.data?.data;
      if (d) {
        setConfig(d);
        setAutoSyncActivo(Boolean(d.auto_sync_activo));
        setIntervaloMinutos(Number(d.intervalo_minutos || 10));
      }
    } catch {
      // Silencioso en carga inicial
    }
  }, []);

  useEffect(() => {
    cargarConfig();
  }, [cargarConfig]);

  const handleGuardarConfig = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setGuardando(true);
    try {
      const payload = {
        auto_sync_activo: autoSyncActivo,
        intervalo_minutos: Number(intervaloMinutos || 10)
      };
      if (accessToken.trim()) {
        payload.access_token = accessToken.trim();
      }
      const res = await api.put('/facebook/config', payload);
      setConfig(res.data?.data || config);
      setAccessToken('');
      setFeedback({
        tipo: 'exito',
        titulo: 'Conexión con Facebook guardada',
        mensaje:
          'Cada publicación nueva en tu página oficial de Creaciones Yuli se sincronizará automáticamente.'
      });
    } catch (error) {
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudo guardar la configuración',
        mensaje: error.response?.data?.mensaje || 'Intenta nuevamente en unos segundos.'
      });
    } finally {
      setGuardando(false);
    }
  };

  const handleSincronizarAhora = async () => {
    setFeedback(null);
    setSincronizando(true);
    try {
      const res = await api.post('/facebook/sync');
      if (res.data?.config) setConfig(res.data.config);
      if (res.data?.nuevas > 0 && onPublicacionesActualizadas) {
        await onPublicacionesActualizadas();
      }
      setFeedback({
        tipo: 'exito',
        titulo:
          res.data?.nuevas > 0
            ? `¡${res.data.nuevas} publicación(es) nueva(s) importada(s)!`
            : 'Página al día con Facebook',
        mensaje: res.data?.mensaje || 'Sincronización completada.'
      });
    } catch (error) {
      const data = error.response?.data;
      if (data?.config) setConfig(data.config);
      if (data?.requiere_clave) {
        setMostrarConfig(true);
      }
      setFeedback({
        tipo: data?.requiere_clave ? 'aviso' : 'error',
        titulo: data?.requiere_clave
          ? 'Falta vincular el permiso de Facebook'
          : 'No se pudo sincronizar con Facebook',
        mensaje:
          data?.mensaje ||
          'Verifica tu clave de acceso de la página de Facebook e inténtalo nuevamente.'
      });
    } finally {
      setSincronizando(false);
    }
  };

  const conectado = Boolean(config?.tiene_llave_acceso);

  return (
    <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm mb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#1877F2]/10 text-[#1877F2] flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-2xl">thumb_up</span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-on-surface mb-0">
                Conexión Automática con Facebook — {config?.page_name || 'Creaciones Yuli'}
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                  conectado && autoSyncActivo
                    ? 'bg-[#e6f4ea] text-[#137333]'
                    : 'bg-tertiary-fixed text-tertiary'
                }`}
              >
                {conectado && autoSyncActivo
                  ? `● Automático cada ${config?.intervalo_minutos || 10} min`
                  : conectado
                    ? '● Vinculado (manual)'
                    : '○ Pendiente de vincular permiso de Facebook'}
              </span>
            </div>
            <p className="text-xs text-on-surface-variant mb-0">
              Cuenta vinculada:{' '}
              <a
                href={config?.page_url || 'https://www.facebook.com/share/1FZeAco7gw/'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary font-bold hover:underline"
              >
                Facebook Creaciones Yuli
              </a>
              {config?.ultima_sincronizacion && (
                <span>
                  {' '}
                  • Última revisión:{' '}
                  {new Date(config.ultima_sincronizacion).toLocaleString('es-CR')}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={sincronizando}
            onClick={handleSincronizarAhora}
            className="px-4 py-2 rounded-full bg-[#1877F2] hover:bg-[#145dbf] text-white text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-sm">sync</span>
            <span>{sincronizando ? 'Revisando Facebook...' : 'Sincronizar ahora'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMostrarConfig((prev) => !prev)}
            className="px-4 py-2 rounded-full border border-outline-variant hover:bg-surface-container text-on-surface text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">settings</span>
            <span>{mostrarConfig ? 'Ocultar ajustes' : 'Configurar conexión'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <FeedbackBanner
          tipo={feedback.tipo}
          titulo={feedback.titulo}
          mensaje={feedback.mensaje}
          onClose={() => setFeedback(null)}
        />
      )}

      {mostrarConfig && (
        <form
          onSubmit={handleGuardarConfig}
          className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/60 space-y-3.5 text-xs"
        >
          <div className="p-3 rounded-xl bg-primary-fixed/40 border border-primary/20 space-y-1">
            <strong className="text-primary block">
              ¿Cómo activar la publicación automática desde tu cuenta de Facebook?
            </strong>
            <ol className="list-decimal pl-4 space-y-0.5 text-on-surface-variant mb-0">
              <li>
                Inicia sesión como dueña de la página <strong>Creaciones Yuli</strong> en el panel oficial de Meta (
                <a
                  href="https://developers.facebook.com/tools/explorer/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline font-semibold"
                >
                  developers.facebook.com/tools/explorer
                </a>
                ).
              </li>
              <li>
                Selecciona tu página <strong>Creaciones Yuli</strong> con el permiso de lectura de publicaciones y genera tu clave de acceso de página.
              </li>
              <li>
                Pégala abajo y guarda: cada vez que subas una foto o publicación a Facebook, aparecerá automáticamente en tu sitio web con su foto guardada y categoría asignada.
              </li>
            </ol>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div className="md:col-span-2">
              <label className="block font-bold text-on-surface mb-1">
                Clave de acceso de la página Creaciones Yuli{' '}
                {config?.tiene_llave_acceso && (
                  <span className="text-[#137333] font-semibold">
                    (Actual guardada: {config.llave_enmascarada})
                  </span>
                )}
              </label>
              <input
                type="password"
                placeholder={
                  config?.tiene_llave_acceso
                    ? 'Déjalo vacío para mantener la clave actual o pega una nueva...'
                    : 'Pega aquí tu clave de acceso oficial de la página de Facebook...'
                }
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-white text-xs"
              />
            </div>

            <div>
              <label className="block font-bold text-on-surface mb-1">
                Revisar Facebook automáticamente
              </label>
              <select
                value={intervaloMinutos}
                onChange={(e) => setIntervaloMinutos(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-white text-xs"
              >
                <option value={5}>Cada 5 minutos</option>
                <option value={10}>Cada 10 minutos</option>
                <option value={30}>Cada 30 minutos</option>
                <option value={60}>Cada hora</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 font-bold text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={autoSyncActivo}
                onChange={(e) => setAutoSyncActivo(e.target.checked)}
              />
              <span>Publicar automáticamente lo que suba a Facebook</span>
            </label>

            <button
              type="submit"
              disabled={guardando}
              className="px-5 py-2 rounded-full bg-primary hover:bg-primary-container text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              {guardando ? 'Guardando...' : 'Guardar conexión'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
