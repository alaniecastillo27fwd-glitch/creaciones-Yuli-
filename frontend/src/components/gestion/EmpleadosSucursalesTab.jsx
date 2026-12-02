import { useState } from'react';
import { formatMoney, formatWhatsAppE164 } from'./gestionUtils';

const PERMISOS_CATALOGO = [
  { key:'puede_vender_pos', label:'Registrar Ventas en Caja' },
  { key:'puede_ver_inventario', label:'Ver Inventario' },
  { key:'puede_editar_inventario', label:'Editar Stock / Productos' },
  { key:'puede_ver_utilidades', label:'Ver Utilidades y Costos Reales' },
  { key:'puede_gestionar_deudas', label:'Registrar Fiados y Abonos' },
  { key:'puede_cerrar_caja', label:'Abrir y Cerrar Caja' },
  { key:'puede_ver_reportes', label:'Ver Reportes Financieros' },
  { key:'puede_eliminar', label:'Eliminar Registros' }
];

export default function EmpleadosSucursalesTab({
  sucursal,
  sucursales,
  empleados,
  transacciones,
  onCrearEmpleado,
  onActualizarEmpleado,
  onEliminarEmpleado,
  onCrearSucursal,
  onEliminarSucursal,
  onCambiarSucursal
}) {
  const moneda = sucursal?.moneda ||'CRC';

  // Form Nuevo Empleado
  const [empNombre, setEmpNombre] = useState('');
  const [empCargo, setEmpCargo] = useState('Vendedor / Cajero');
  const [empTel, setEmpTel] = useState('');
  const [empEmail, setEmpEmail] = useState('');

  // Form Nueva Sucursal / Multi-negocio
  const [sucNombre, setSucNombre] = useState('');
  const [sucTipo, setSucTipo] = useState('Taller / Punto de Venta');
  const [sucMoneda, setSucMoneda] = useState('CRC');
  const [sucWhatsapp, setSucWhatsapp] = useState('+506 5714-7889');
  const [sucDireccion, setSucDireccion] = useState('');
  const [guardando, setGuardando] = useState(false);

  const handleAgregarEmpleado = async (e) => {
    e.preventDefault();
    if (!empNombre.trim()) return;
    setGuardando(true);
    try {
      await onCrearEmpleado({
        nombre: empNombre.trim(),
        cargo: empCargo.trim(),
        telefono: empTel.trim(),
        email: empEmail.trim()
      });
      setEmpNombre('');
      setEmpTel('');
      setEmpEmail('');
    } finally {
      setGuardando(false);
    }
  };

  const handleTogglePermiso = async (emp, permKey) => {
    const actuales = emp.permisos || {};
    await onActualizarEmpleado(emp.id_empleado, {
      permisos: {...actuales, [permKey]:!actuales[permKey] }
    });
  };

  const handleAgregarSucursal = async (e) => {
    e.preventDefault();
    if (!sucNombre.trim()) return;
    setGuardando(true);
    try {
      await onCrearSucursal({
        nombre: sucNombre.trim(),
        tipo_negocio: sucTipo.trim(),
        moneda: sucMoneda,
        telefono_whatsapp: sucWhatsapp.trim(),
        direccion: sucDireccion.trim()
      });
      setSucNombre('');
      setSucDireccion('');
    } finally {
      setGuardando(false);
    }
  };

  const waNegocio = formatWhatsAppE164(sucursal?.telefono_whatsapp);
  const textoTarjeta = `*${sucursal?.nombre ||'Creaciones Yuli'}*\n${sucursal?.tipo_negocio ||'Taller Artesanal'}\nDirección: ${sucursal?.direccion ||'Costa Rica'}\nHorario: ${sucursal?.horario ||'Lunes a Sábado'}\nWhatsApp: ${sucursal?.telefono_whatsapp ||'+506 5714-7889'}\nCatálogo: ${window.location.origin}/catalogo`;

  return (
    <div className="space-y-6">
      {/* BLOQUE 1: EMPLEADOS, ROLES Y PERMISOS GRANULARES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-4 bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm">
          <h4 className="text-sm font-bold text-on-surface mb-1">
            Nuevo Empleado / Cajero
          </h4>
          <p className="text-[11px] text-on-surface-variant mb-3">
            Delega ventas en mostrador restringiendo el acceso a utilidades, costos reales o eliminaciones.
          </p>
          <form onSubmit={handleAgregarEmpleado} className="space-y-3 text-xs">
            <input
              type="text"
              required
              placeholder="Nombre completo *"
              value={empNombre}
              onChange={(e) => setEmpNombre(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
            />
            <input
              type="text"
              placeholder="Cargo (ej. Cajera, Asistente de Taller)"
              value={empCargo}
              onChange={(e) => setEmpCargo(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
            />
            <input
              type="text"
              placeholder="Teléfono / WhatsApp"
              value={empTel}
              onChange={(e) => setEmpTel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
            />
            <input
              type="email"
              placeholder="Correo"
              value={empEmail}
              onChange={(e) => setEmpEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
            />
            <button
              type="submit"
              disabled={guardando}
              className="w-full py-2.5 rounded-full bg-primary text-white font-bold cursor-pointer"
            >
              {guardando?'Creando...' :'Crear Perfil de Empleado'}
            </button>
          </form>
        </section>

        <section className="lg:col-span-8 space-y-3">
          {empleados.map((emp) => {
            const ventasEmp = transacciones.filter(
              (t) =>
                t.tipo ==='venta' &&
                String(t.empleado_nombre ||'').toLowerCase().includes(emp.nombre.toLowerCase())
            );
            const totalVendido = ventasEmp.reduce((a, t) => a + Number(t.total_crc || 0), 0);
            const perms = emp.permisos || {};

            return (
              <article
                key={emp.id_empleado}
                className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-on-surface mb-0">{emp.nombre}</h4>
                    <p className="text-xs text-on-surface-variant mb-1">
                      {emp.cargo} {emp.telefono? `• ${emp.telefono}` :''}{''}
                      {emp.email? `• ${emp.email}` :''}
                    </p>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#e6f4ea] text-[#137333] text-[11px] font-bold">
                      Ventas registradas ({ventasEmp.length}): {formatMoney(totalVendido, moneda)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEliminarEmpleado(emp)}
                    className="text-xs text-[#c5221f] font-bold hover:underline cursor-pointer"
                  >
                    Eliminar
                  </button>
                </div>

                {/* Matriz de 8 permisos granulares estilo Treinta */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-outline-variant/50">
                  {PERMISOS_CATALOGO.map((p) => {
                    const activo = Boolean(perms[p.key]);
                    return (
                      <label
                        key={p.key}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                          activo
                           ?'bg-primary-fixed/40 border-primary/30 text-on-surface'
                            :'bg-surface-container-low border-outline-variant/50 text-on-surface-variant'
                        }`}
                      >
                        <span className="font-semibold">{p.label}</span>
                        <input
                          type="checkbox"
                          checked={activo}
                          onChange={() => handleTogglePermiso(emp, p.key)}
                        />
                      </label>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </section>
      </div>

      {/* BLOQUE 2: MULTI-SUCURSAL / MULTI-NEGOCIO + TARJETA DIGITAL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm">
          <h4 className="text-sm font-bold text-on-surface mb-1">
            Crear Nueva Sucursal o Perfil de Negocio
          </h4>
          <p className="text-[11px] text-on-surface-variant mb-3">
            Administra múltiples locales, puntos de venta en ferias o separa tus finanzas personales.
          </p>
          <form onSubmit={handleAgregarSucursal} className="space-y-3 text-xs">
            <input
              type="text"
              required
              placeholder="Ej. Sucursal Heredia / Finanzas Personales *"
              value={sucNombre}
              onChange={(e) => setSucNombre(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Giro comercial"
                value={sucTipo}
                onChange={(e) => setSucTipo(e.target.value)}
                className="px-3 py-2 rounded-xl border border-outline-variant bg-surface"
              />
              <select
                value={sucMoneda}
                onChange={(e) => setSucMoneda(e.target.value)}
                className="px-2.5 py-2 rounded-xl border border-outline-variant bg-surface"
              >
                <option value="CRC">Colones (₡ CRC)</option>
                <option value="USD">Dólares ($ USD)</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="WhatsApp de contacto"
              value={sucWhatsapp}
              onChange={(e) => setSucWhatsapp(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
            />
            <input
              type="text"
              placeholder="Dirección / Ubicación"
              value={sucDireccion}
              onChange={(e) => setSucDireccion(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface"
            />
            <button
              type="submit"
              disabled={guardando}
              className="w-full py-2.5 rounded-full bg-secondary text-white font-bold cursor-pointer"
            >
              {guardando?'Creando...' :'Crear Sucursal / Negocio'}
            </button>
          </form>
        </section>

        <section className="lg:col-span-7 space-y-4">
          {/* Lista de sucursales */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-2.5">
            <strong className="text-xs text-on-surface block">
              Sucursales y Perfiles Activos ({sucursales.length}):
            </strong>
            {sucursales.map((s) => (
              <div
                key={s.id_sucursal}
                className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                  sucursal?.id_sucursal === s.id_sucursal
                   ?'bg-primary-fixed/40 border-primary'
                    :'bg-surface-container-low border-outline-variant/60'
                }`}
              >
                <div>
                  <div className="font-bold text-on-surface">
                    {s.nombre}{''}
                    <span className="px-2 py-0.5 rounded-full bg-white text-[10px] border border-outline-variant">
                      {s.moneda}
                    </span>
                  </div>
                  <div className="text-[11px] text-on-surface-variant">
                    {s.tipo_negocio} • {s.direccion}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {sucursal?.id_sucursal!== s.id_sucursal && (
                    <button
                      type="button"
                      onClick={() => onCambiarSucursal(s.id_sucursal)}
                      className="px-3 py-1 rounded-full bg-primary text-white font-bold cursor-pointer"
                    >
                      Administrar
                    </button>
                  )}
                  {s.id_sucursal!== 1 && (
                    <button
                      type="button"
                      onClick={() => onEliminarSucursal(s)}
                      className="text-[#c5221f] font-bold hover:underline cursor-pointer"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Tarjeta de Presentación Digital del Negocio */}
          <div className="rounded-2xl bg-gradient-to-br from-[#005B6A] via-[#007B8C] to-[#C2186B] text-white p-5 shadow-md space-y-2">
            <span className="text-[10px] uppercase tracking-widest font-bold opacity-80">
              Tarjeta de Presentación Digital
            </span>
            <h4 className="font-display text-2xl mb-0">{sucursal?.nombre ||'Creaciones Yuli'}</h4>
            <p className="text-xs opacity-90 mb-1">{sucursal?.tipo_negocio}</p>
            <div className="text-xs space-y-0.5 opacity-95">
              <div>Dirección: {sucursal?.direccion ||'San José, Costa Rica'}</div>
              <div>Horario: {sucursal?.horario ||'Lunes a Sábado • 8:30 a.m. - 6:00 p.m.'}</div>
              <div>WhatsApp: {sucursal?.telefono_whatsapp ||'+506 5714-7889'}</div>
            </div>
            {waNegocio && (
              <div className="pt-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(textoTarjeta)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-primary text-xs font-bold shadow-sm"
                >
                  <span className="material-symbols-outlined text-sm">share</span>
                  <span>Compartir Tarjeta Digital por WhatsApp</span>
                </a>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
