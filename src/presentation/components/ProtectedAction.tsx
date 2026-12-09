import React from 'react';
import { PermisoAccion } from '@/domain/entities/usuario';
import { useAuth } from '@/presentation/context/AuthContext';

interface ProtectedActionProps {
  permiso: PermisoAccion;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function ProtectedAction({
  permiso,
  children,
  fallback = null,
}: ProtectedActionProps) {
  const { puede } = useAuth();
  if (!puede(permiso)) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}