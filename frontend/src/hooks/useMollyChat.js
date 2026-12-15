import { useState, useEffect, useCallback } from 'react';
import {
  obtenerHistorialMolly,
  consultarMolly,
  limpiarHistorialMolly
} from '../services/aiService';
import { generarRespuestaRespaldoMolly } from '../utils/mollyRespuestas';
import { useAuth } from '../context/AuthContext';

const SESSION_KEY = 'cy_molly_session_id';
const SYNC_EVENT = 'cy:molly-chat-sync';

export const SALUDO_INICIAL_MOLLY =
  '¡Guau! Hola, soy Molly, la perrita French Poodle y mascota oficial de Creaciones Yuli. Te ayudo con asesoría sobre nuestra página, ideas para tu fiesta, piñatas, cake toppers, decoraciones, horarios y cómo solicitar tu pedido.';

export const SALUDO_INICIAL_MOLLY_ADMIN =
  '¡Guau! Hola Yulieth, soy Molly en modo Administradora. Además de apoyarte con la publicidad y asesoría del catálogo, tengo permiso para revisar contigo todo el stock de materiales, tus cotizaciones y pedidos pendientes, datos del negocio y dar seguimiento al trabajo en la página.';

const obtenerOCrearSesion = () => {
  try {
    const existente = localStorage.getItem(SESSION_KEY);
    if (existente && existente.length >= 8) return existente;
    const nueva = `molly_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(SESSION_KEY, nueva);
    return nueva;
  } catch {
    return 'molly_visitante_local';
  }
};

const getStorageKey = (idUsuario, sesionChat, esAdmin = false) => {
  if (idUsuario) {
    return esAdmin ? `cy_molly_msgs_admin_${idUsuario}` : `cy_molly_msgs_user_${idUsuario}`;
  }
  return `cy_molly_msgs_guest_${sesionChat}`;
};

const leerCacheLocal = (storageKey) => {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Ignorar caché corrupto
  }
  return null;
};

const guardarCacheLocal = (storageKey, lista) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(lista.slice(-50)));
  } catch {
    // Ignorar cuota llena en almacenamiento local
  }
};

export function useMollyChat() {
  const { usuario, rol } = useAuth();
  const idUsuario = usuario?.id_usuario || null;
  const esAdmin = rol === 'Administrador';
  const saludoInicial = esAdmin ? SALUDO_INICIAL_MOLLY_ADMIN : SALUDO_INICIAL_MOLLY;
  const [sesionChat] = useState(() => obtenerOCrearSesion());
  const storageKey = getStorageKey(idUsuario, sesionChat, esAdmin);

  const [mensajes, setMensajes] = useState(() => {
    const cache = leerCacheLocal(storageKey);
    return cache || [{ emisor: 'molly', texto: saludoInicial }];
  });
  const [escribiendo, setEscribiendo] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const sincronizarLista = useCallback(
    (nuevaLista) => {
      setMensajes(nuevaLista);
      guardarCacheLocal(storageKey, nuevaLista);
      window.dispatchEvent(
        new CustomEvent(SYNC_EVENT, {
          detail: { storageKey, mensajes: nuevaLista }
        })
      );
    },
    [storageKey]
  );

  // Cargar historial persistido en PostgreSQL al montar o cambiar de cuenta
  useEffect(() => {
    let cancelado = false;

    const cargarDesdeServidor = async () => {
      const cache = leerCacheLocal(storageKey);
      if (cache) {
        setMensajes(cache);
      } else {
        setMensajes([{ emisor: 'molly', texto: saludoInicial }]);
      }

      try {
        const historialBD = await obtenerHistorialMolly(sesionChat);
        if (cancelado) return;
        if (historialBD.length > 0) {
          const normalizados = [
            { emisor: 'molly', texto: saludoInicial },
            ...historialBD.map((m) => ({
              id: m.id,
              emisor: m.emisor === 'molly' ? 'molly' : 'usuario',
              texto: m.texto
            }))
          ];
          setMensajes(normalizados);
          guardarCacheLocal(storageKey, normalizados);
        }
      } catch {
        // Si el backend no responde al cargar, mantiene el respaldo local sin borrar mensajes
      }
    };

    cargarDesdeServidor();
    return () => {
      cancelado = true;
    };
  }, [storageKey, sesionChat, saludoInicial]);

  // Mantener sincronizados el botón flotante y la pestaña "Habla con Molly" en tiempo real
  useEffect(() => {
    const onSync = (event) => {
      if (event.detail?.storageKey === storageKey && Array.isArray(event.detail?.mensajes)) {
        setMensajes(event.detail.mensajes);
      }
    };
    window.addEventListener(SYNC_EVENT, onSync);
    return () => window.removeEventListener(SYNC_EVENT, onSync);
  }, [storageKey]);

  const enviarMensaje = useCallback(
    async (textoCrudo) => {
      const texto = String(textoCrudo || '').trim();
      if (!texto || escribiendo) return false;

      setErrorMsg('');
      const historialPrevio = mensajes.slice(-8).map((m) => ({
        role: m.emisor === 'molly' ? 'assistant' : 'user',
        content: m.texto
      }));

      const conUsuario = [...mensajes, { emisor: 'usuario', texto }];
      setMensajes(conUsuario);
      setEscribiendo(true);

      try {
        const resultado = await consultarMolly(texto, {
          historial: historialPrevio,
          sesionChat
        });

        const textoRespuesta =
          resultado?.respuesta ||
          '¡Guau! No pude responder en este momento. Intenta preguntarme nuevamente.';

        const herramientasUsadas =
          esAdmin && Array.isArray(resultado?.traza?.herramientas_usadas)
            ? resultado.traza.herramientas_usadas
            : [];

        sincronizarLista([
          ...conUsuario,
          { emisor: 'molly', texto: textoRespuesta, herramientas: herramientasUsadas }
        ]);
        return true;
      } catch (error) {
        const status = error.response?.status;
        // Si se excedió el límite de peticiones (429) o fue un error de validación (400), mostrar aviso claro
        if (status === 400 || status === 429) {
          setMensajes(mensajes);
          setErrorMsg(
            error.response?.data?.mensaje ||
              'Espera unos segundos antes de enviar otro mensaje a Molly.'
          );
          return false;
        }

        // Si el backend remoto está fuera de línea o aún desplegando (ej. Vercel sin backend),
        // Molly responde inmediatamente con su guía oficial de Creaciones Yuli y guarda la charla
        const respuestaRespaldo = generarRespuestaRespaldoMolly(texto, {
          esAdmin,
          historial: historialPrevio
        });
        sincronizarLista([...conUsuario, { emisor: 'molly', texto: respuestaRespaldo }]);
        return true;
      } finally {
        setEscribiendo(false);
      }
    },
    [mensajes, escribiendo, sesionChat, sincronizarLista, esAdmin]
  );

  const reiniciarConversacion = useCallback(async () => {
    setErrorMsg('');
    const inicial = [{ emisor: 'molly', texto: saludoInicial }];
    sincronizarLista(inicial);
    try {
      await limpiarHistorialMolly(sesionChat);
    } catch {
      // Ya se limpió localmente
    }
  }, [sesionChat, sincronizarLista, saludoInicial]);

  return {
    esAdmin,
    mensajes,
    escribiendo,
    errorMsg,
    limpiarError: () => setErrorMsg(''),
    enviarMensaje,
    reiniciarConversacion
  };
}
