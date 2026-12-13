import { useEffect, useState } from'react';
import Navbar from'../components/Navbar';
import BuntingGarland from'../components/BuntingGarland';
import Footer from'../components/Footer';
import FeedbackBanner from'../components/FeedbackBanner';
import AdminAgentsHub from '../components/AdminAgentsHub';
import api from'../services/api';

export default function AuditorDashboardPage() {
  const [consentimientos, setConsentimientos] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [bitacoraIA, setBitacoraIA] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
     .get('/auth/audit')
     .then((res) => {
        const d = res.data?.data || {};
        setConsentimientos(d.consentimientos || []);
        setSolicitudes(d.solicitudes_eliminacion || []);
        setBitacoraIA(d.bitacora_agentes_ia || []);
      })
     .catch((err) => {
        setError(
          err.response?.data?.mensaje ||
'No se pudo cargar la información de auditoría en este momento.'
        );
      })
     .finally(() => setCargando(false));
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Panel de Auditoría Solo Lectura • Cumplimiento Ley N.º 8968 CR" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        <header>
          <span className="inline-block px-3 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold mb-2">
            Modo Estrictamente de Solo Lectura
          </span>
          <h1 className="font-display text-3xl text-on-surface mb-1">
            Panel de Auditoría y Gobernanza (Ley N.º 8968 CR)
          </h1>
          <p className="text-sm text-on-surface-variant mb-0">
            Consulta en tiempo real de consentimientos informados, solicitudes de privacidad y registro de actividad del asistente.
          </p>
        </header>

        {error && <FeedbackBanner tipo="error" titulo="Error al consultar auditoría" mensaje={error} />}

        {/* 1. Consentimientos Legales desde PostgreSQL */}
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant overflow-hidden shadow-sm">
          <div className="p-5 border-b border-outline-variant/60">
            <h2 className="text-lg font-bold text-primary mb-0">
              Consentimientos Legales ({consentimientos.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-primary-container text-on-primary-container text-xs uppercase">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Usuario</th>
                  <th className="py-3 px-4">Versión</th>
                  <th className="py-3 px-4">Finalidad</th>
                  <th className="py-3 px-4">Aceptado</th>
                  <th className="py-3 px-4">Código de Verificación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50">
                {cargando? (
                  <tr>
                    <td colSpan="6" className="py-6 text-center text-on-surface-variant">
                      Cargando registros...
                    </td>
                  </tr>
                ) : consentimientos.length === 0? (
                  <tr>
                    <td colSpan="6" className="py-6 text-center text-on-surface-variant">
                      Sin registros de consentimiento.
                    </td>
                  </tr>
                ) : (
                  consentimientos.map((reg) => (
                    <tr key={reg.id_consentimiento}>
                      <td className="py-3 px-4">#{reg.id_consentimiento}</td>
                      <td className="py-3 px-4">Usuario #{reg.id_usuario}</td>
                      <td className="py-3 px-4">{reg.version_politica}</td>
                      <td className="py-3 px-4">{reg.finalidad_tratamiento}</td>
                      <td className="py-3 px-4">{reg.aceptado?'Sí' :'Revocado'}</td>
                      <td className="py-3 px-4 text-xs">
                        <code>{String(reg.ip_hash_auditoria ||'').slice(0, 16)}...</code>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 2. Solicitudes ARCO de Eliminación */}
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant overflow-hidden shadow-sm">
          <div className="p-5 border-b border-outline-variant/60">
            <h2 className="text-lg font-bold text-primary mb-0">
              Solicitudes de Eliminación ARCO ({solicitudes.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-primary-container text-on-primary-container text-xs uppercase">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Usuario</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Motivo</th>
                  <th className="py-3 px-4">Resolución / Conservación Legal</th>
                  <th className="py-3 px-4">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50">
                {solicitudes.length === 0? (
                  <tr>
                    <td colSpan="6" className="py-6 text-center text-on-surface-variant">
                      No hay solicitudes de eliminación registradas.
                    </td>
                  </tr>
                ) : (
                  solicitudes.map((s) => (
                    <tr key={s.id_solicitud}>
                      <td className="py-3 px-4">#{s.id_solicitud}</td>
                      <td className="py-3 px-4">Usuario #{s.id_usuario}</td>
                      <td className="py-3 px-4 font-semibold">
                        {String(s.estado_solicitud || '').replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 px-4">{s.motivo_solicitud ||'Sin motivo'}</td>
                      <td className="py-3 px-4 text-xs text-on-surface-variant">
                        {s.resolucion_observacion || 'Pendiente de resolución'}
                      </td>
                      <td className="py-3 px-4">
                        {String(s.fecha_resolucion || s.created_at ||'').slice(0, 10)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. Bitácora Anonimizada del Sistema */}
        <section className="bg-primary-fixed/50 rounded-2xl border border-primary/30 p-5">
          <h2 className="text-lg font-bold text-primary mb-1">
            Registro de Actividad del Sistema ({bitacoraIA.length} eventos)
          </h2>
          <p className="text-sm text-on-surface-variant mb-0">
            Historial protegido y anónimo de consultas procesadas con minimización de datos personales (Ley N.º 8968 CR).
          </p>
        </section>

        {/* 4. Agente 8 Autorizado para Auditor: Cumplimiento y Gobernanza */}
        <AdminAgentsHub agenteInicialId="cumplimiento_gobernanza" />
      </main>

      <Footer />
    </div>
  );
}
