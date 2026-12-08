import ProtectedRoute from './ProtectedRoute';

export default function ClientRoute({ children }) {
  return <ProtectedRoute allowedRoles={['Cliente']}>{children}</ProtectedRoute>;
}
