import { useState } from 'react';
import { formatMoney, formatWhatsAppE164 } from './gestionUtils';

export default function ClientesProveedoresTab({
  sucursal,
  clientesCrm,
  proveedores,
  transacciones,
  deudas,
  insumosInventario,
  onCrearCliente,
  onEliminarCliente,
  onCrearProveedor,
  onEliminarProveedor
}) {
  const moneda = sucursal?.moneda || 'CRC';
  const [subVista, setSubVista] = useState('clientes'); // 'clientes' | 'proveedores'

  // Form Cliente
  const [cliNombre, setCliNombre] = useState('');
  const [cliTel, setCliTel] = useState('');
  const [cliEmail, setCliEmail] = useState('');
  const [cliNotas, setCliNotas] = useState('');

  // Form Proveedor
  const [provNombre, setProvNombre] = useState('');
  const [provCedula, setProvCedula] = useState('');
  const [provTel, setProvTel] = useState('');
  const [provEmail, setProvEmail] = useState('');

  const [guardando, setGuardando] = useState(false);

  const handleGuardarCliente = async (e) => {
    e.preventDefault();
    if (!cliNombre.trim()) return;
    setGuardando(true);
    try {
      await onCrearCliente({
        nombre: cliNombre.trim(),
        telefono: cliTel.trim(),
        email: cliEmail.trim(),
        notas: cliNotas.trim()
      });
      setCliNombre('');
      setCliTel('');
      setCliEmail('');
      setCliNotas('');
    } finally {
      setGuardando(false);
    }
  };

  const handleGuardarProveedor = async (e) => {
    e.preventDefault();
    if (!provNombre.trim()) return;
    setGuardando(true);
    try {
      await onCrearProveedor({
        nombre_comercial: provNombre.trim(),
        cedula_juridica_fisica: provCedula.trim(),
        telefono: provTel.trim(),
        email: provEmail.trim()
      });
      setProvNombre('');
      setProvCedula('');
      setProvTel('');
      setProvEmail('');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setSubVista('clientes')}
          className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
            subVista === 'clientes'
              ? 'bg-primary text-white shadow-sm'
              : 'bg-surface-container text-on-surface-variant'
          }`}
        >
          Directorio de Clientes ({clientesCrm.length})
        </button>
        <button
          type="button"
          onClick={() => setSubVista('proveedores')}
          className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
            subVista === 'proveedores'
              ? 'bg-secondary text-white shadow-sm'
              : 'bg-surface-container text-on-surface-variant'
          }`}
        >
          Directorio de Proveedores ({proveedores.length})
        </button>
      </div>

      {subVista === 'clientes' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-4 bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm">
            <h4 className="text-sm font-bold text-on-surface mb-3">Agregar Cliente al Directorio</h4>
            <form onSubmit={handleGuardarCliente} className="space-y-3 text-xs">
              <input
                type="text"
                required
                placeholder="Nombre completo *"
                value={cliNombre}
                onChange={(e) => setCliNombre(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
              <input
                type="text"
                placeholder="Teléfono / WhatsApp"
                value={cliTel}
                onChange={(e) => setCliTel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
              <input
                type="email"
                placeholder="Correo electrónico"
                value={cliEmail}
                onChange={(e) => setCliEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
              <textarea
                rows="2"
                placeholder="Preferencias, colores favoritos, dirección..."
                value={cliNotas}
                onChange={(e) => setCliNotas(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
              <button
                type="submit"
                disabled={guardando}
                className="w-full py-2.5 rounded-full bg-primary text-white font-bold cursor-pointer"
              >
                {guardando ? 'Guardando...' : 'Guardar Cliente'}
              </button>
            </form>
          </section>

          <section className="lg:col-span-8 space-y-3">
            {clientesCrm.map((cli) => {
              const comprasCli = transacciones.filter(
                (t) =>
                  t.tipo === 'venta' &&
                  String(t.cliente_nombre || '').toLowerCase() === cli.nombre.toLowerCase()
              );
              const totalGastado = comprasCli.reduce((acc, t) => acc + Number(t.total_crc || 0), 0);
              const saldoPendiente = deudas
                .filter(
                  (d) =>
                    d.tipo === 'por_cobrar' &&
                    d.contraparte_nombre.toLowerCase() === cli.nombre.toLowerCase()
                )
                .reduce(
                  (acc, d) => acc + Math.max(0, Number(d.monto_total_crc) - Number(d.monto_abonado_crc)),
                  0
                );
              const wa = formatWhatsAppE164(cli.telefono);

              return (
                <article
                  key={cli.id_cliente_crm}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <h4 className="text-sm font-bold text-on-surface mb-0.5">{cli.nombre}</h4>
                    <p className="text-xs text-on-surface-variant mb-1">
                      {cli.telefono || 'Sin teléfono'} {cli.email ? `• ${cli.email}` : ''}
                    </p>
                    {cli.notas && <p className="text-[11px] italic text-on-surface-variant mb-1">{cli.notas}</p>}
                    <div className="flex flex-wrap gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded-full bg-[#e6f4ea] text-[#137333] font-bold">
                        Compras ({comprasCli.length}): {formatMoney(totalGastado, moneda)}
                      </span>
                      {saldoPendiente > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#fce8e6] text-[#c5221f] font-bold">
                          Fiado pendiente: {formatMoney(saldoPendiente, moneda)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-full bg-[#137333] text-white font-bold"
                      >
                        WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onEliminarCliente(cli)}
                      className="text-[#c5221f] font-bold hover:underline cursor-pointer"
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-4 bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm">
            <h4 className="text-sm font-bold text-on-surface mb-3">Agregar Proveedor</h4>
            <form onSubmit={handleGuardarProveedor} className="space-y-3 text-xs">
              <input
                type="text"
                required
                placeholder="Nombre comercial *"
                value={provNombre}
                onChange={(e) => setProvNombre(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
              <input
                type="text"
                placeholder="Cédula jurídica o física"
                value={provCedula}
                onChange={(e) => setProvCedula(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
              <input
                type="text"
                placeholder="Teléfono / WhatsApp"
                value={provTel}
                onChange={(e) => setProvTel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
              <input
                type="email"
                placeholder="Correo de pedidos"
                value={provEmail}
                onChange={(e) => setProvEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
              <button
                type="submit"
                disabled={guardando}
                className="w-full py-2.5 rounded-full bg-secondary text-white font-bold cursor-pointer"
              >
                {guardando ? 'Guardando...' : 'Guardar Proveedor'}
              </button>
            </form>
          </section>

          <section className="lg:col-span-8 space-y-3">
            {proveedores.map((prov) => {
              const insumosProv = insumosInventario.filter((i) => i.id_proveedor === prov.id_proveedor);
              const comprasProv = transacciones.filter(
                (t) => t.tipo === 'gasto' && Number(t.id_proveedor) === prov.id_proveedor
              );
              const totalComprado = comprasProv.reduce((a, t) => a + Number(t.total_crc || 0), 0);
              const porPagar = deudas
                .filter(
                  (d) =>
                    d.tipo === 'por_pagar' &&
                    d.contraparte_nombre.toLowerCase().includes(prov.nombre_comercial.toLowerCase().slice(0, 10))
                )
                .reduce(
                  (acc, d) => acc + Math.max(0, Number(d.monto_total_crc) - Number(d.monto_abonado_crc)),
                  0
                );

              return (
                <article
                  key={prov.id_proveedor}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <h4 className="text-sm font-bold text-on-surface mb-0.5">
                      {prov.nombre_comercial}
                    </h4>
                    <p className="text-xs text-on-surface-variant mb-1">
                      Cédula: {prov.cedula_juridica_fisica} • {prov.telefono || 'Sin tel'} •{' '}
                      {prov.email || 'Sin correo'}
                    </p>
                    <div className="flex flex-wrap gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-bold">
                        Insumos suministrados: {insumosProv.length}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-surface-container font-bold">
                        Compras registradas: {formatMoney(totalComprado, moneda)}
                      </span>
                      {porPagar > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#fce8e6] text-[#c5221f] font-bold">
                          Por pagar: {formatMoney(porPagar, moneda)}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEliminarProveedor(prov)}
                    className="text-xs text-[#c5221f] font-bold hover:underline cursor-pointer"
                  >
                    Eliminar
                  </button>
                </article>
              );
            })}
          </section>
        </div>
      )}
    </div>
  );
}
