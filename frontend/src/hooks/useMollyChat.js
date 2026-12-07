import { useState, useEffect, useCallback } from 'react';
import {
  obtenerHistorialMolly,
  consultarMolly,
  limpiarHistorialMolly
} from '../services/aiService';
import { useAuth } from '../context/AuthContext';

const SESSION_KEY = 'cy_molly_session_id';
const SYNC_EVENT = 'cy:molly-chat-sync';

export const SALUDO_INICIAL_MOLLY =
  '¡Guau! Hola, soy Molly, la perrita French Poodle y mascota oficial de Creaciones Yuli. Pregúntame por ideas para tu fiesta, piñatas, cake toppers, decoraciones, horarios o cómo hacer tu pedido.';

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

const getStorageKey = (idUsuario, sesionChat) =>
  idUsuario ? `cy_molly_msgs_user_${idUsuario}` : `cy_molly_msgs_guest_${sesionChat}`;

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
  const { usuario } = useAuth();
  const idUsuario = usuario?.id_usuario || null;
  const [sesionChat] = useState(() => obtenerOCrearSesion());
  const storageKey = getStorageKey(idUsuario, sesionChat);

  const [mensajes, setMensajes] = useState(() => {
    const cache = leerCacheLocal(storageKey);
    return cache || [{ emisor: 'molly', texto: SALUDO_INICIAL_MOLLY }];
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
        setMensajes([{ emisor: 'molly', texto: SALUDO_INICIAL_MOLLY }]);
      }

      try {
        const historialBD = await obtenerHistorialMolly(sesionChat);
        if (cancelado) return;
        if (historialBD.length > 0) {
          const normalizados = [
            { emisor: 'molly', texto: SALUDO_INICIAL_MOLLY },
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
  }, [storageKey, sesionChat]);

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

        sincronizarLista([...conUsuario, { emisor: 'molly', texto: textoRespuesta }]);
        return true;
      } catch (error) {
        // Revertir la burbuja no enviada para evitar mensajes duplicados al reintentar
        setMensajes(mensajes);
        const status = error.response?.status;
        const mensajeServidor = error.response?.data?.mensaje || '';
        const esErrorTecnico =
          !status || status === 404 || status >= 500 || /ruta no encontrada|\/api\//i.test(mensajeServidor);

        setErrorMsg(
          !esErrorTecnico && mensajeServidor
            ? mensajeServidor
            : 'Molly está tomando un descansito y no pudo responder en este instante. Intenta de nuevo en unos segundos o escríbenos al WhatsApp 5714-7889.'
        );
        return false;
      } finally {
        setEscribiendo(false);
      }
    },
    [mensajes, escribiendo, sesionChat, sincronizarLista]
  );

  const reiniciarConversacion = useCallback(async () => {
    setErrorMsg('');
    const inicial = [{ emisor: 'molly', texto: SALUDO_INICIAL_MOLLY }];
    sincronizarLista(inicial);
    try {
      await limpiarHistorialMolly(sesionChat);
    } catch {
      // Ya se limpió localmente
    }
  }, [sesionChat, sincronizarLista]);

  return {
    mensajes,
    escribiendo,
    errorMsg,
    limpiarError: () => setErrorMsg(''),
    enviarMensaje,
    reiniciarConversacion
  };
}
