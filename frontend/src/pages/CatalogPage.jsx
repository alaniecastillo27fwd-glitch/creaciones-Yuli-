import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BuntingGarland from '../components/BuntingGarland';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import FeedbackBanner from '../components/FeedbackBanner';
import TipoCambioBadge from '../components/TipoCambioBadge';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const CATEGORIAS_BASE = [
  { id_categoria: 1, nombre: 'Piñatas' },
  { id_categoria: 2, nombre: 'Toppers' },
  { id_categoria: 3, nombre: 'Centros de mesa' },
  { id_categoria: 4, nombre: 'Decoraciones para fiestas' },
  { id_categoria: 5, nombre: 'Maquetas escolares/universitarias' },
  { id_categoria: 6, nombre: 'Manualidades y detalles' }
];

const ITEMS_POR_PAGINA = 24;

// Clasifica cada publicación hacia su categoría correspondiente del catálogo
const resolverCategoriaCatalogo = (pub) => {
  const cat = String(pub.categoria || '').toLowerCase();
  const texto = `${pub.titulo || ''} ${pub.descripcion || ''}`.toLowerCase();

  if (cat.includes('piñata') || cat.includes('pinata')) return 1;
  if (cat.includes('topper')) return 2;
  if (cat.includes('centro') || /centro de mesa|arreglo de graduaci|ramo de/.test(texto)) return 3;
  if (cat.includes('maqueta') || /maqueta|trifoliar|teatrino|feria cient/.test(texto)) return 5;
  if (cat.includes('decoraci')) return 4;
  return 6;
};

const estimarDiasElaboracion = (idCat) => {
  if (idCat === 1 || idCat === 5) return 5;
  if (idCat === 4) return 4;
  return 3;
};

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { estaAutenticado } = useAuth();

  const categoriaInicial = searchParams.get('categoria')
    ? Number(searchParams.get('categoria'))
    : null;

  const [categorias, setCategorias] = useState(CATEGORIAS_BASE);
  const [categoriaActiva, setCategoriaActiva] = useState(categoriaInicial);
  const [busqueda, setBusqueda] = useState('');
  const [catalogoUnificado, setCatalogoUnificado] = useState([]);
  const [visibleCount, setVisibleCount] = useState(ITEMS_POR_PAGINA);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState(null);
  const [tipoCambio, setTipoCambio] = useState(null);

  useEffect(() => {
    api
      .get('/categorias')
      .then((res) => {
        if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setCategorias(
            res.data.data.map((c) =>
              c.id_categoria === 6 && c.nombre === 'Decoración para el hogar'
                ? { ...c, nombre: 'Manualidades y detalles' }
                : c
            )
          );
        }
      })
      .catch(() => {});
  }, []);

  // Carga en paralelo los productos base y TODAS las publicaciones reales del taller,
  // con respaldo estático automático (/catalogo-creaciones.json) si el backend remoto está fuera de línea
  useEffect(() => {
    let activo = true;
    setCargando(true);
    setAviso(null);

    const cargarCatalogo = async () => {
      try {
        const [resPubs, resProds] = await Promise.allSettled([
          api.get('/publicaciones'),
          api.get('/productos')
        ]);

        if (!activo) return;

        let publicacionesApi =
          resPubs.status === 'fulfilled' && Array.isArray(resPubs.value.data?.data)
            ? resPubs.value.data.data
            : [];
        let productosApi =
          resProds.status === 'fulfilled' && Array.isArray(resProds.value.data?.data)
            ? resProds.value.data.data
            : [];

        // Si el backend no respondió (por ejemplo despliegue estático en Vercel sin backend activo),
        // cargar el catálogo oficial empaquetado con todas las creaciones reales del taller
        if (publicacionesApi.length === 0 && productosApi.length === 0) {
          try {
            const respLocal = await fetch('/catalogo-creaciones.json');
            if (respLocal.ok) {
              const respaldo = await respLocal.json();
              publicacionesApi = Array.isArray(respaldo?.publicaciones) ? respaldo.publicaciones : [];
              productosApi = Array.isArray(respaldo?.productos) ? respaldo.productos : [];
            }
          } catch {
            // Continuar al aviso amigable solo si también falla el archivo local
          }
        }

        if (!activo) return;

        if (publicacionesApi.length === 0 && productosApi.length === 0) {
          setAviso({
            tipo: 'aviso',
            titulo: 'Estamos acomodando la vitrina del taller',
            mensaje:
              'En este momento no pudimos cargar las creaciones del catálogo. Intenta nuevamente en unos segundos o escríbenos al WhatsApp 5714-7889.'
          });
          setCatalogoUnificado([]);
          return;
        }

        const mapaCategorias = new Map(categorias.map((c) => [c.id_categoria, c.nombre]));
        const imagenesVistas = new Set();
        const items = [];

        // 1. Publicaciones reales más recientes primero (incluye los nuevos lotes integrados)
        const publicacionesOrdenadas = [...publicacionesApi].sort(
          (a, b) => Number(b.id_publicacion || 0) - Number(a.id_publicacion || 0)
        );

        for (const pub of publicacionesOrdenadas) {
          const idCat = resolverCategoriaCatalogo(pub);
          const imgKey = String(pub.imagen || '').trim().toLowerCase();
          if (imgKey) imagenesVistas.add(imgKey);

          items.push({
            id_producto: `pub-${pub.id_publicacion}`,
            id_publicacion: Number(pub.id_publicacion),
            id_categoria: idCat,
            nombre: pub.titulo,
            descripcion: pub.descripcion,
            especificaciones: pub.especificaciones || {},
            cliente_referencia: pub.cliente_referencia || 'Trabajo artesanal del taller',
            created_at: pub.created_at || null,
            comentarios: Array.isArray(pub.comentarios) ? pub.comentarios : [],
            precio_base_crc: Number(pub.precio_referencia_crc || 0),
            tiempo_elaboracion_dias: estimarDiasElaboracion(idCat),
            imagen_url: pub.imagen_portada_ia || pub.imagen,
            imagen: pub.imagen,
            imagen_portada_ia: pub.imagen_portada_ia || null,
            personalizable: true,
            categoria: {
              id_categoria: idCat,
              nombre: pub.categoria || mapaCategorias.get(idCat) || 'Creaciones Yuli'
            }
          });
        }

        // 2. Productos base del catálogo que no tengan la misma imagen ya listada
        for (const prod of productosApi) {
          const imgKey = String(prod.imagen_url || '').trim().toLowerCase();
          if (imgKey && imagenesVistas.has(imgKey)) continue;
          if (imgKey) imagenesVistas.add(imgKey);
          items.push({
            ...prod,
            categoria: prod.categoria || {
              id_categoria: prod.id_categoria,
              nombre: mapaCategorias.get(Number(prod.id_categoria)) || 'Creaciones Yuli'
            }
          });
        }

        setCatalogoUnificado(items);
      } finally {
        if (activo) setCargando(false);
      }
    };

    cargarCatalogo();

    return () => {
      activo = false;
    };
  }, [categorias]);

  // Reinicia paginación visible cuando cambia el filtro o la búsqueda
  useEffect(() => {
    setVisibleCount(ITEMS_POR_PAGINA);
  }, [categoriaActiva, busqueda]);

  const seleccionarCategoria = (idCat) => {
    setCategoriaActiva(idCat);
    if (idCat) {
      setSearchParams({ categoria: String(idCat) });
    } else {
      setSearchParams({});
    }
  };

  const handleCotizarProducto = (producto) => {
    if (!estaAutenticado) {
      setAviso({
        tipo: 'info',
        titulo: `¡Excelente elección: ${producto.nombre}!`,
        mensaje:
          'Para guardar tu solicitud personalizada y darle seguimiento en el taller, inicia sesión o crea tu cuenta en un minuto.'
      });
      setTimeout(() => navigate('/login'), 1600);
      return;
    }

    navigate(
      `/cliente?producto=${encodeURIComponent(producto.id_producto)}&nombre=${encodeURIComponent(producto.nombre)}`
    );
  };

  const productosFiltrados = useMemo(() => {
    return catalogoUnificado.filter((p) => {
      if (categoriaActiva !== null && Number(p.id_categoria) !== Number(categoriaActiva)) {
        return false;
      }
      if (!busqueda.trim()) return true;
      const termino = busqueda.toLowerCase();
      return (
        p.nombre?.toLowerCase().includes(termino) ||
        p.descripcion?.toLowerCase().includes(termino) ||
        p.categoria?.nombre?.toLowerCase().includes(termino)
      );
    });
  }, [catalogoUnificado, categoriaActiva, busqueda]);

  const productosVisibles = productosFiltrados.slice(0, visibleCount);
  const hayMas = visibleCount < productosFiltrados.length;

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Catálogo Artesanal • Cada pieza se personaliza con tus colores y personaje favorito" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-14 py-10">
        {/* Cabecera Stitch */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-xs font-bold uppercase mb-2">
              <span className="material-symbols-outlined text-sm">auto_awesome</span>
              <span>Vitrina Artesanal • {catalogoUnificado.length} creaciones</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl text-on-surface mb-1">
              Catálogo de Creaciones Yuli
            </h1>
            <p className="text-sm text-on-surface-variant mb-0">
              Piñatas 3D, toppers, centros de mesa, decoraciones, maquetas, lazos y detalles hechos con amor.
            </p>
          </div>

          {/* Buscador rápido */}
          <div className="w-full md:w-72">
            <div className="relative">
              <span className="material-symbols-outlined text-on-surface-variant text-lg absolute left-3.5 top-1/2 -translate-y-1/2">
                search
              </span>
              <input
                type="search"
                placeholder="Buscar piñata, topper, maqueta..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </header>

        <div className="mb-6">
          <TipoCambioBadge onLoaded={setTipoCambio} />
        </div>

        {aviso && (
          <FeedbackBanner
            tipo={aviso.tipo}
            titulo={aviso.titulo}
            mensaje={aviso.mensaje}
            onClose={() => setAviso(null)}
          />
        )}

        {/* Chips de Filtro por Categoría (Stitch Pills) */}
        <section
          aria-label="Filtrar catálogo por categoría"
          className="flex flex-wrap items-center gap-2 mb-6"
        >
          <button
            type="button"
            onClick={() => seleccionarCategoria(null)}
            className={
              categoriaActiva === null
                ? 'px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer'
                : 'px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary text-xs font-bold transition-colors cursor-pointer'
            }
          >
            <span className="material-symbols-outlined text-sm">apps</span>
            <span>Todas las creaciones ({catalogoUnificado.length})</span>
          </button>

          {categorias.map((cat) => (
            <button
              key={cat.id_categoria}
              type="button"
              onClick={() => seleccionarCategoria(cat.id_categoria)}
              className={
                categoriaActiva === cat.id_categoria
                  ? 'px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-bold shadow-sm cursor-pointer'
                  : 'px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary text-xs font-bold transition-colors cursor-pointer'
              }
            >
              {cat.nombre}
            </button>
          ))}
        </section>

        {/* Contador de resultados activos */}
        {!cargando && productosFiltrados.length > 0 && (
          <p className="text-xs font-semibold text-on-surface-variant mb-4">
            Mostrando {productosVisibles.length} de {productosFiltrados.length} creación(es)
          </p>
        )}

        {/* Cuadrícula de Productos */}
        {cargando ? (
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-12 text-center shadow-sm">
            <span className="material-symbols-outlined text-4xl text-primary animate-spin">
              progress_activity
            </span>
            <p className="mt-2 font-semibold text-on-surface mb-0">
              Preparando las creaciones del taller para ti...
            </p>
          </div>
        ) : productosFiltrados.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-10 text-center shadow-sm">
            <h3 className="text-lg font-bold text-on-surface mb-1">
              No encontramos resultados con ese filtro
            </h3>
            <p className="text-sm text-on-surface-variant mb-4">
              ¡Recuerda que trabajamos 100% a medida! Podemos confeccionar desde cero cualquier diseño o personaje que tengas en mente.
            </p>
            <button
              type="button"
              onClick={() => {
                setBusqueda('');
                seleccionarCategoria(null);
              }}
              className="px-5 py-2.5 rounded-full bg-secondary text-on-secondary text-sm font-bold shadow-sm cursor-pointer"
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          <>
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {productosVisibles.map((producto) => (
                <ProductCard
                  key={producto.id_producto}
                  producto={producto}
                  tipoCambioVenta={tipoCambio?.venta_crc || null}
                  onCotizar={handleCotizarProducto}
                />
              ))}
            </section>

            {hayMas && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + ITEMS_POR_PAGINA)}
                  className="px-6 py-3 rounded-full bg-primary text-on-primary hover:bg-primary-container text-sm font-bold shadow-sm transition-colors cursor-pointer"
                >
                  Cargar más creaciones ({productosFiltrados.length - productosVisibles.length} restantes)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(productosFiltrados.length)}
                  className="px-6 py-3 rounded-full border border-primary text-primary hover:bg-primary-fixed text-sm font-bold transition-colors cursor-pointer"
                >
                  Ver todas ({productosFiltrados.length})
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
