import loginHandler from './_handlers/auth/login.js';
import logoutHandler from './_handlers/auth/logout.js';
import registerHandler from './_handlers/auth/register.js';
import sessionHandler from './_handlers/auth/session.js';
import profileHandler from './_handlers/auth/profile.js';
import myDataHandler from './_handlers/auth/my-data.js';
import auditHandler from './_handlers/auth/audit.js';
import deleteRequestHandler from './_handlers/auth/delete-request.js';
import contribuyenteHandler from './_handlers/hacienda/contribuyente.js';
import tipoCambioHandler from './_handlers/hacienda/tipo-cambio.js';
import mollyHandler from './_handlers/ia/molly/index.js';
import mollyHistorialHandler from './_handlers/ia/molly/historial.js';
import agenteConsultarHandler from './_handlers/ia/agentes/consultar.js';
import inventarioHandler from './_handlers/inventario.js';
import pedidosHandler from './_handlers/pedidos.js';
import publicacionesHandler from './_handlers/publicaciones.js';
import publicacionDetailHandler from './_handlers/publicaciones/detail.js';
import publicacionComentariosHandler from './_handlers/publicaciones/comentarios.js';

const STATIC_ROUTES = {
  '/auth/login': loginHandler,
  '/auth/logout': logoutHandler,
  '/auth/register': registerHandler,
  '/auth/session': sessionHandler,
  '/auth/profile': profileHandler,
  '/auth/my-data': myDataHandler,
  '/auth/audit': auditHandler,
  '/auth/delete-request': deleteRequestHandler,
  '/hacienda/contribuyente': contribuyenteHandler,
  '/hacienda/tipo-cambio': tipoCambioHandler,
  '/ia/molly': mollyHandler,
  '/ia/molly/historial': mollyHistorialHandler,
  '/inventario': inventarioHandler,
  '/pedidos': pedidosHandler,
  '/publicaciones': publicacionesHandler
};

const parseRoutePath = (req) => {
  const rawUrl = String(req.url || '/');
  const urlObj = new URL(rawUrl, 'http://localhost');
  const pathname = urlObj.pathname.replace(/\/+$/, '') || '/';

  // Sincroniza query params desde la URL si el entorno no pobló req.query
  if (!req.query || typeof req.query !== 'object') {
    req.query = {};
  }
  for (const [k, v] of urlObj.searchParams.entries()) {
    if (req.query[k] === undefined) req.query[k] = v;
  }

  // Cuando Vercel reescribe /api/(.*) -> /api/index.js?__path=$1, prioriza __path
  if (req.query.__path) {
    const clean = `/${String(req.query.__path).replace(/^\/+|\/+$/g, '')}`;
    return clean;
  }

  if (pathname.startsWith('/api/')) {
    return pathname.slice(4) || '/';
  }
  if (pathname === '/api') {
    return '/';
  }
  return pathname;
};

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const route = parseRoutePath(req);

  // Ruta auxiliar de historial ARCO del usuario en Vercel
  if (route === '/auth/delete-request/mine' && req.method === 'GET') {
    return res.status(200).json({ ok: true, data: [] });
  }

  const staticHandler = STATIC_ROUTES[route];
  if (staticHandler) {
    return staticHandler(req, res);
  }

  // Rutas dinámicas: /publicaciones/:id/comentarios
  const matchComentarios = route.match(/^\/publicaciones\/([^/]+)\/comentarios$/);
  if (matchComentarios) {
    req.query = { ...(req.query || {}), id: decodeURIComponent(matchComentarios[1]) };
    return publicacionComentariosHandler(req, res);
  }

  // Rutas dinámicas: /publicaciones/:id
  const matchPubDetail = route.match(/^\/publicaciones\/([^/]+)$/);
  if (matchPubDetail) {
    req.query = { ...(req.query || {}), id: decodeURIComponent(matchPubDetail[1]) };
    return publicacionDetailHandler(req, res);
  }

  // Rutas dinámicas: /ia/agentes/:agentId/consultar
  const matchAgente = route.match(/^\/ia\/agentes\/([^/]+)\/consultar$/);
  if (matchAgente) {
    req.query = { ...(req.query || {}), agentId: decodeURIComponent(matchAgente[1]) };
    return agenteConsultarHandler(req, res);
  }

  return res.status(404).json({
    ok: false,
    mensaje: `Ruta API no encontrada: ${route}`
  });
}
