import ProtectedRoute from './ProtectedRoute';

export default function StaffRoute({
  children,
  allowedRoles = ['Colaborador', 'Auditor', 'Administrador']
}) {
  return <ProtectedRoute allowedRoles={allowedRoles}>{children}</ProtectedRoute>;
}
