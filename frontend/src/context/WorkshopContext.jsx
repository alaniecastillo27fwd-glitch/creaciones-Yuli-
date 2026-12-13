import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const WorkshopContext = createContext(null);

export const CATEGORIAS_PEDIDO = [
  'Piñata',
  'Decoración de fiesta',
  'Toppers',
  'Centros de mesa',
  'Manualidad',
  'Maqueta',
  'Otro'
];

// Normaliza un registro de publicación de PostgreSQL al formato de la interfaz
const mapPublicacionFromApi = (pub) => ({
  id: pub.id_publicacion,
  id_publicacion: pub.id_publicacion,
  titulo: pub.titulo,
  categoria: pub.categoria,
  cliente_referencia: pub.cliente_referencia || 'Trabajo realizado en el taller',
  precio_referencia_crc: Number(pub.precio_referencia_crc || 0),
  fecha_publicacion: pub.created_at
    ? new Date(pub.created_at).toLocaleDateString('es-CR')
    : 'Reciente',
  descripcion: pub.descripcion,
  especificaciones: pub.especificaciones || {},
  imagen: pub.imagen || '/assets/creaciones/pinata-cola-sirena-50cm.jpg',
  imagen_portada_ia: pub.imagen_portada_ia || null,
  comentarios: Array.isArray(pub.comentarios)
    ? pub.comentarios.map((c) => ({
        id: c.id_comentario,
        id_comentario: c.id_comentario,
        autor: c.autor,
        texto: c.texto,
        fecha: c.created_at ? new Date(c.created_at).toLocaleDateString('es-CR') : 'Reciente'
      }))
    : []
});

// Normaliza un pedido + cotización real de PostgreSQL al formato de la interfaz
const mapPedidoFromApi = (ped) => {
  const estadoCot = ped.cotizacion?.estado;
  let estadoUI = 'pendiente';
  if (
    ped.estado_pedido === 'en_produccion' ||
    ped.estado_pedido === 'listo_entrega' ||
    ped.estado_pedido === 'entregado' ||
    estadoCot === 'aprobada'
  ) {
    estadoUI = 'aceptado';
  } else if (ped.estado_pedido === 'cancelado' || estadoCot === 'rechazada') {
    estadoUI = 'rechazado';
  }

  return {
    id_pedido: ped.id_pedido,
    id_cotizacion: ped.id_cotizacion,
    cliente_nombre: ped.cliente?.nombre_completo || `Usuario #${ped.id_usuario}`,
    cliente_email: ped.cliente?.email || '',
    cliente_telefono: ped.cliente?.telefono || '',
    categoria: ped.cotizacion?.categoria_texto || 'Personalizado',
    titulo_pedido: ped.cotizacion?.titulo_pedido || `Pedido #${ped.id_pedido}`,
    descripcion: ped.cotizacion?.especificaciones_personalizadas || '',
    fecha_entrega: ped.fecha_entrega_comprometida,
    presupuesto_estimado_crc: ped.cotizacion?.monto_estimado_crc
      ? Number(ped.cotizacion.monto_estimado_crc)
      : null,
    fotos_referencia: Array.isArray(ped.cotizacion?.fotos_referencia)
      ? ped.cotizacion.fotos_referencia
      : [],
    estado: estadoUI,
    estado_pedido: ped.estado_pedido,
    respuesta_admin: ped.cotizacion?.respuesta_admin || '',
    creado_en: ped.created_at ? String(ped.created_at).slice(0, 10) : ''
  };
};

export const WorkshopProvider = ({ children }) => {
  const { estaAutenticado } = useAuth();
  const [publicaciones, setPublicaciones] = useState([]);
  const [cotizaciones, setCotizaciones] = useState([]);
  const [cargandoDatos, setCargandoDatos] = useState(false);

  const cargarPublicaciones = useCallback(async () => {
    try {
      const res = await api.get('/publicaciones');
      setPublicaciones((res.data?.data || []).map(mapPublicacionFromApi));
    } catch {
      setPublicaciones([]);
    }
  }, []);

  const cargarPedidos = useCallback(async () => {
    if (!estaAutenticado) {
      setCotizaciones([]);
      return;
    }
    try {
      const res = await api.get('/pedidos');
      setCotizaciones((res.data?.data || []).map(mapPedidoFromApi));
    } catch {
      setCotizaciones([]);
    }
  }, [estaAutenticado]);

  useEffect(() => {
    setCargandoDatos(true);
    Promise.all([cargarPublicaciones(), cargarPedidos()]).finally(() => {
      setCargandoDatos(false);
    });
  }, [cargarPublicaciones, cargarPedidos]);

  // Refresca pedidos y comentarios cuando el usuario actualiza su perfil
  useEffect(() => {
    const handleProfileUpdated = () => {
      cargarPublicaciones();
      cargarPedidos();
    };
    window.addEventListener('cy:profile-updated', handleProfileUpdated);
    return () => window.removeEventListener('cy:profile-updated', handleProfileUpdated);
  }, [cargarPublicaciones, cargarPedidos]);

  // 1. CRUD DE PUBLICACIONES EN POSTGRESQL
  const crearPublicacion = async (datos) => {
    const res = await api.post(
      '/publicaciones',
      {
        titulo: datos.titulo,
        categoria: datos.categoria,
        cliente_referencia: datos.cliente_referencia,
        precio_referencia_crc: Number(datos.precio_referencia_crc) || 0,
        descripcion: datos.descripcion,
        especificaciones: datos.especificaciones || {},
        imagen: datos.imagen || null,
        imagen_portada_ia: datos.imagen_portada_ia || null,
        generar_portada_auto: datos.generar_portada_auto !== false,
        paleta_portada: datos.paleta_portada || 'auto'
      },
      { timeout: 90000 }
    );
    await cargarPublicaciones();
    return res.data?.data;
  };

  const editarPublicacion = async (id, cambios) => {
    await api.put(`/publicaciones/${id}`, cambios);
    await cargarPublicaciones();
  };

  const eliminarPublicacion = async (id) => {
    await api.delete(`/publicaciones/${id}`);
    setPublicaciones((prev) => prev.filter((pub) => pub.id !== id));
  };

  // 2. CRUD DE COMENTARIOS EN POSTGRESQL
  const agregarComentario = async (idPublicacion, texto) => {
    await api.post(`/publicaciones/${idPublicacion}/comentarios`, { texto });
    await cargarPublicaciones();
  };

  const editarComentario = async (idPublicacion, idComentario, nuevoTexto) => {
    await api.put(`/publicaciones/${idPublicacion}/comentarios/${idComentario}`, {
      texto: nuevoTexto
    });
    await cargarPublicaciones();
  };

  const eliminarComentario = async (idPublicacion, idComentario) => {
    await api.delete(`/publicaciones/${idPublicacion}/comentarios/${idComentario}`);
    await cargarPublicaciones();
  };

  // 3. PEDIDOS Y COTIZACIONES EN POSTGRESQL
  const crearPedidoConFotos = async (datosPedido) => {
    const res = await api.post('/pedidos', {
      id_producto: datosPedido.id_producto || null,
      categoria: datosPedido.categoria || 'Piñata',
      titulo_pedido: datosPedido.titulo_pedido,
      tematica: datosPedido.titulo_pedido,
      especificaciones: datosPedido.descripcion,
      fotos_referencia: datosPedido.fotos_referencia || [],
      presupuesto_estimado_crc: datosPedido.presupuesto_estimado_crc || null,
      fecha_deseada: datosPedido.fecha_entrega,
      metodo_pago: datosPedido.metodo_pago || 'sinpe_movil'
    });
    await cargarPedidos();
    return res.data?.data;
  };

  const resolverCotizacionAdmin = async (
    idPedido,
    decision,
    respuestaAdmin = '',
    montoCotizado = null
  ) => {
    const estado_pedido = decision === 'aceptado' ? 'en_produccion' : 'cancelado';
    await api.patch(`/pedidos/${idPedido}/estado`, {
      estado_pedido,
      respuesta_admin: respuestaAdmin,
      monto_estimado_crc: montoCotizado
    });
    await cargarPedidos();
  };

  const eliminarCotizacionAdmin = async (idPedido) => {
    await api.delete(`/pedidos/${idPedido}`);
    setCotizaciones((prev) => prev.filter((cot) => cot.id_pedido !== idPedido));
  };

  return (
    <WorkshopContext.Provider
      value={{
        publicaciones,
        cotizaciones,
        cargandoDatos,
        cargarPublicaciones,
        cargarPedidos,
        crearPublicacion,
        editarPublicacion,
        eliminarPublicacion,
        agregarComentario,
        editarComentario,
        eliminarComentario,
        crearPedidoConFotos,
        resolverCotizacionAdmin,
        eliminarCotizacionAdmin
      }}
    >
      {children}
    </WorkshopContext.Provider>
  );
};

export const useWorkshop = () => {
  const context = useContext(WorkshopContext);
  if (!context) {
    throw new Error('useWorkshop debe usarse dentro de un WorkshopProvider.');
  }
  return context;
};
