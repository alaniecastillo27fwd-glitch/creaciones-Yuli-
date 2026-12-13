import api from './api';

export const listarAgentesIA = async () => {
  const res = await api.get('/ia/agentes');
  return res.data?.data || [];
};

export const obtenerHistorialMolly = async (sesionChat) => {
  const res = await api.get('/ia/molly/historial', {
    params: { sesion: sesionChat }
  });
  return Array.isArray(res.data?.data) ? res.data.data : [];
};

export const limpiarHistorialMolly = async (sesionChat) => {
  const res = await api.delete('/ia/molly/historial', {
    params: { sesion: sesionChat }
  });
  return res.data;
};

export const consultarMolly = async (mensaje, { historial = [], sesionChat = '' } = {}) => {
  const res = await api.post(
    '/ia/molly',
    {
      mensaje,
      historial,
      sesion_chat: sesionChat
    },
    { timeout: 45000 }
  );
  return res.data?.data;
};

export const consultarAgenteIA = async (agentId, mensaje, { contexto = null, historial = [] } = {}) => {
  const res = await api.post(
    `/ia/agentes/${encodeURIComponent(agentId)}/consultar`,
    {
      mensaje,
      contexto,
      historial
    },
    { timeout: 60000 }
  );
  return res.data?.data;
};

export const generarPortadaEstudioIA = async (idPublicacion, paleta = 'auto') => {
  const res = await api.post(
    '/ia/estudio-imagenes/generar',
    {
      id_publicacion: Number(idPublicacion),
      paleta
    },
    { timeout: 60000 }
  );
  return res.data?.data;
};

export const previsualizarPortadaEstudioIA = async (imagen, paleta = 'auto', idPublicacion = null) => {
  const res = await api.post(
    '/ia/estudio-imagenes/previsualizar',
    {
      imagen,
      paleta,
      id_publicacion: idPublicacion
    },
    { timeout: 90000 }
  );
  return res.data?.data;
};

/**
 * Servicio del Asistente Inteligente de Creaciones Yuli conectado a DeepSeek vía /api/ia.
 */
export const consultarAsistentePersonal = async (
  pregunta,
  { totalCotizaciones = 0, pendientes = 0, agentId = 'molly_rag' } = {}
) => {
  try {
    const resultado = await consultarAgenteIA(agentId, pregunta, {
      contexto: {
        total_cotizaciones: totalCotizaciones,
        cotizaciones_pendientes: pendientes
      }
    });
    if (resultado?.respuesta) {
      return resultado.respuesta;
    }
  } catch {
    // Respaldo amigable si el servicio externo no responde temporalmente
  }

  return (
    `No pudimos completar la consulta con el asistente en este instante. ` +
    `Tienes ${totalCotizaciones} pedido(s) registrado(s) y ${pendientes} pendiente(s) de revisión.`
  );
};
