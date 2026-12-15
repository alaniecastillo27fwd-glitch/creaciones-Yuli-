import { useState } from 'react';
import Navbar from '../components/Navbar';
import BuntingGarland from '../components/BuntingGarland';
import Footer from '../components/Footer';
import MaterialsManager from '../components/MaterialsManager';
import AdminAgentsHub from '../components/AdminAgentsHub';

export default function CollaboratorDashboardPage() {
  const [herramientaActiva, setHerramientaActiva] = useState(null);

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Espacio de Colaborador • Materiales e Inventario del Taller" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        <header className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold mb-2">
              <span className="material-symbols-outlined text-sm">badge</span>
              <span>Panel Operativo • Rol: Colaborador</span>
            </span>
            <h1 className="font-display text-3xl text-on-surface mb-1">
              Operaciones del Taller
            </h1>
            <p className="text-sm text-on-surface-variant mb-0">
              Gestiona materiales e inventario y accede a las funciones de cotización o promoción cuando lo necesites.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setHerramientaActiva((prev) =>
                  prev === 'cotizador_medida' ? null : 'cotizador_medida'
                )
              }
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                herramientaActiva === 'cotizador_medida'
                  ? 'bg-primary text-on-primary border-primary shadow-md'
                  : 'bg-surface-container text-primary border-primary/25 hover:bg-primary-fixed'
              }`}
            >
              <span className="material-symbols-outlined text-base">calculate</span>
              <span>Estimar cotización</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setHerramientaActiva((prev) =>
                  prev === 'generador_contenido' ? null : 'generador_contenido'
                )
              }
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                herramientaActiva === 'generador_contenido'
                  ? 'bg-secondary text-on-secondary border-secondary shadow-md'
                  : 'bg-surface-container text-secondary border-secondary/25 hover:bg-secondary-fixed'
              }`}
            >
              <span className="material-symbols-outlined text-base">campaign</span>
              <span>Copy para redes</span>
            </button>
          </div>
        </header>

        {herramientaActiva && (
          <AdminAgentsHub
            ocultarSelector
            onCerrar={() => setHerramientaActiva(null)}
            agenteInicialId={herramientaActiva}
          />
        )}

        <MaterialsManager />
      </main>

      <Footer />
    </div>
  );
}
