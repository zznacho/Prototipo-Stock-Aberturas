import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  ConfiguracionRol,
  PermisoAccion,
  Usuario,
} from '@/domain/entities/usuario';
import { rolesPorDefecto, tienePermiso } from '@/domain/rules/permisos.rules';

interface AuthContextValue {
  usuarioActual: Usuario | null;
  configuracionRol: ConfiguracionRol | null;
  iniciarSesion: (usuario: Usuario, configuracionRol: ConfiguracionRol) => void;
  cerrarSesion: () => void;
  actualizarUsuarioEnSesion: (usuario: Usuario) => void;
  puede: (permiso: PermisoAccion) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuarioActual, setUsuarioActual] = useState<Usuario | null>(null);
  const [configuracionRol, setConfiguracionRol] = useState<ConfiguracionRol | null>(null);

  const iniciarSesion = useCallback(
    (usuario: Usuario, config: ConfiguracionRol) => {
      setUsuarioActual(usuario);
      setConfiguracionRol(config);
    },
    []
  );

  const cerrarSesion = useCallback(() => {
    setUsuarioActual(null);
    setConfiguracionRol(null);
  }, []);

  const actualizarUsuarioEnSesion = useCallback((usuario: Usuario) => {
    setUsuarioActual(usuario);
  }, []);

  const puede = useCallback(
    (permiso: PermisoAccion) => {
      if (!usuarioActual) return false;
      const configs = configuracionRol ? [configuracionRol] : rolesPorDefecto();
      return tienePermiso(usuarioActual.rol, permiso, configs);
    },
    [usuarioActual, configuracionRol]
  );

  const value = useMemo(
    () => ({
      usuarioActual,
      configuracionRol,
      iniciarSesion,
      cerrarSesion,
      actualizarUsuarioEnSesion,
      puede,
    }),
    [
      usuarioActual,
      configuracionRol,
      iniciarSesion,
      cerrarSesion,
      actualizarUsuarioEnSesion,
      puede,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.');
  }
  return ctx;
}