import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { PageLoader } from './Loading';

export default function ProtectedRoute({
  children,
  requireRole,
}: {
  children: ReactNode;
  requireRole?: 'admin';
}) {
  const { user, profile, loading } = useAuth();

  if (loading) return <PageLoader label="Vérification de la session..." />;
  if (!user) return <Navigate to="/connexion" replace />;
  if (requireRole === 'admin' && profile?.role !== 'admin') return <Navigate to="/" replace />;
  return <>{children}</>;
}
