import Navbar from'../components/Navbar';
import BuntingGarland from'../components/BuntingGarland';
import Footer from'../components/Footer';
import MaterialsManager from'../components/MaterialsManager';

export default function CollaboratorDashboardPage() {
  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Gestión de Materiales e Inventario del Taller • Actualización en tiempo real" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8">
        <MaterialsManager />
      </main>

      <Footer />
    </div>
  );
}
