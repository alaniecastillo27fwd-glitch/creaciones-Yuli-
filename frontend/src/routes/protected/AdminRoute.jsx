import ProtectedRoute from './ProtectedRoute';

export default function AdminRoute({ children }) {
  return <ProtectedRoute allowedRoles={['Administrador']}>{children}</ProtectedRoute>;
}
