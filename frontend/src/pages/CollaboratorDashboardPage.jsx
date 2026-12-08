import { useState } from 'react';
import Navbar from '../components/Navbar';
import BuntingGarland from '../components/BuntingGarland';
import Footer from '../components/Footer';
import MaterialsManager from '../components/MaterialsManager';
import AdminAgentsHub from '../components/AdminAgentsHub';

export default function CollaboratorDashboardPage() {
  const [vista, setVista] = useState('materiales');

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Espacio de Colaborador • Materiales, Inventario y Herramientas del Taller" />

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
              Gestiona materiales e inventario y utiliza las herramientas de facturas, contenido multimedia, cotización y chat con Molly.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setVista('materiales')}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                vista === 'materiales'
                  ? 'bg-[#137333] text-white shadow-md'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-base">inventory_2</span>
              <span>Materiales e Inventario</span>
            </button>

            <button
              type="button"
              onClick={() => setVista('agentes')}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                vista === 'agentes'
                  ? 'bg-primary text-on-primary shadow-md'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-base">auto_awesome</span>
              <span>Herramientas del Taller</span>
            </button>
          </div>
        </header>

        {vista === 'materiales' ? (
          <MaterialsManager />
        ) : (
          <AdminAgentsHub agenteInicialId="lector_facturas" />
        )}
      </main>

      <Footer />
    </div>
  );
}
