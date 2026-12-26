import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ children }) {
  const isAuthed = sessionStorage.getItem('saro_owner_auth') === 'true';
  if (!isAuthed) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

