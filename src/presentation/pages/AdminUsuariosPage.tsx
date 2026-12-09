import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus, Key, Shield } from 'lucide-react';
import {
  ConfiguracionRol,
  PermisoAccion,
  RolBase,
  Usuario,
} from '@/domain/entities/usuario';
import { TODOS_LOS_PERMISOS } from '@/domain/rules/permisos.rules';
import { useAuth } from '@/presentation/context/AuthContext';
import { useAppServices } from '@/presentation/hooks/useAppServices';

const ETIQUETAS_PERMISOS: Record<PermisoAccion, string> = {
  ver_costos_y_valorizado: 'Ver costos y stock valorizado',
  editar_productos_y_precios: 'Crear/editar productos y precios',
  ajustar_stock: 'Registrar entradas/salidas/ajustes de stock',
  crear_presupuestos: 'Crear y gestionar presupuestos',
  aplicar_descuentos_manuales: 'Aplicar descuentos en presupuestos',
  gestionar_clientes_y_cobros: 'Gestionar clientes, anticipos y cuotas',
  exportar_importar_respaldos: 'Exportar/importar CSV y Excel',
  gestionar_usuarios_y_roles: 'Administrar usuarios y permisos por rol',
};

export function AdminUsuariosPage() {
  const { auth } = useAppServices();
  const { usuarioActual, actualizarUsuarioEnSesion } = useAuth();

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [roles, setRoles] = useState<ConfiguracionRol[]>([]);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Crear usuario
  const [nombre, setNombre] = useState('');
  const [username, setUsername] = useState('');
  const [rolNuevo, setRolNuevo] = useState<RolBase>('vendedor');
  const [pinInicial, setPinInicial] = useState('1234');
  const [debeCambiarPin, setDebeCambiarPin] = useState(true);

  // Reset PIN de otro usuario
  const [usuarioResetId, setUsuarioResetId] = useState<number>(0);
  const [nuevoPinReset, setNuevoPinReset] = useState('');

  // Cambio de PIN propio
  const [miNuevoPin, setMiNuevoPin] = useState('');

  const cargarTodo = useCallback(async () => {
    const [usrs, rls] = await Promise.all([
      auth.gestionarUsuarios.listarUsuarios(),
      auth.configurarPermisos.obtenerRoles(),
    ]);
    setUsuarios(usrs);
    setRoles(rls);
    if (usrs.length > 0 && !usuarioResetId) {
      setUsuarioResetId(usrs[0].id ?? 0);
    }
  }, [auth, usuarioResetId]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  const handleCrearUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    try {
      await auth.gestionarUsuarios.crearUsuario({
        nombre,
        username,
        rol: rolNuevo,
        pinInicial,
        debeCambiarPin,
      });
      setNombre('');
      setUsername('');
      setPinInicial('1234');
      setMensaje('Usuario creado correctamente.');
      await cargarTodo();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo crear el usuario.'
      );
    }
  };

  const handleToggleActivo = async (u: Usuario) => {
    if (!u.id) return;
    setError(null);
    setMensaje(null);
    try {
      await auth.gestionarUsuarios.editarUsuario({
        id: u.id,
        nombre: u.nombre,
        username: u.username,
        rol: u.rol,
        activo: !u.activo,
      });
      setMensaje(`Estado de "${u.nombre}" actualizado.`);
      await cargarTodo();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo actualizar el estado.'
      );
    }
  };

  const handleCambiarRolUsuario = async (u: Usuario, nuevoRol: RolBase) => {
    if (!u.id) return;
    setError(null);
    setMensaje(null);
    try {
      await auth.gestionarUsuarios.editarUsuario({
        id: u.id,
        nombre: u.nombre,
        username: u.username,
        rol: nuevoRol,
        activo: u.activo,
      });
      setMensaje(`Rol de "${u.nombre}" actualizado a ${nuevoRol}.`);
      await cargarTodo();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo cambiar el rol.'
      );
    }
  };

  const handleResetearPinOtro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuarioResetId) return;
    setError(null);
    setMensaje(null);
    try {
      await auth.gestionarUsuarios.resetearPinPorAdmin(
        usuarioResetId,
        nuevoPinReset
      );
      setNuevoPinReset('');
      setMensaje('PIN restablecido correctamente (marcado para cambio).');
      await cargarTodo();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo resetear el PIN.'
      );
    }
  };

  const handleCambiarMiPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuarioActual?.id) return;
    setError(null);
    setMensaje(null);
    try {
      await auth.gestionarUsuarios.cambiarPropioPin(
        usuarioActual.id,
        miNuevoPin
      );
      actualizarUsuarioEnSesion({
        ...usuarioActual,
        debeCambiarPin: false,
      });
      setMiNuevoPin('');
      setMensaje('Tu PIN o contraseña se actualizó correctamente.');
      await cargarTodo();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo cambiar tu PIN.'
      );
    }
  };

  const handleTogglePermiso = async (
    config: ConfiguracionRol,
    permiso: PermisoAccion
  ) => {
    if (config.rol === 'admin') return;
    setError(null);
    setMensaje(null);
    try {
      const actualizados = {
        ...config.permisos,
        [permiso]: !config.permisos[permiso],
      };
      await auth.configurarPermisos.actualizarPermisosRol(
        config.rol,
        config.nombreVisible,
        actualizados
      );
      setMensaje(`Permisos de "${config.nombreVisible}" guardados.`);
      await cargarTodo();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudieron guardar los permisos.'
      );
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Administración de Usuarios y Roles
        </h2>
        <p className="text-sm text-slate-600">
          Control total del Administrador sobre cuentas, PINs y permisos por rol
        </p>
      </div>

      {mensaje && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {mensaje}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Crear usuario */}
      <form
        onSubmit={handleCrearUsuario}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <h3 className="text-sm font-bold uppercase text-slate-700 flex items-center gap-2">
          <UserPlus className="w-4 h-4" />
          <span>Crear Nuevo Usuario</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nombre completo
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Carlos Gómez"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Usuario (login)
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="cgomez"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Rol
            </label>
            <select
              value={rolNuevo}
              onChange={(e) => setRolNuevo(e.target.value as RolBase)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="vendedor">Vendedor</option>
              <option value="empleado">Empleado</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              PIN / Contraseña inicial
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={pinInicial}
              onChange={(e) => setPinInicial(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={debeCambiarPin}
              onChange={(e) => setDebeCambiarPin(e.target.checked)}
            />
            <span>Solicitar cambio de PIN al iniciar sesión</span>
          </label>

          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
          >
            Crear Usuario
          </button>
        </div>
      </form>

      {/* Listado de usuarios */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-800">
          Usuarios del Sistema
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 px-4">Nombre</th>
                <th className="py-2.5 px-4">Usuario</th>
                <th className="py-2.5 px-4">Rol</th>
                <th className="py-2.5 px-4">Estado</th>
                <th className="py-2.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 px-4 font-semibold">{u.nombre}</td>
                  <td className="py-2.5 px-4 font-mono text-xs">{u.username}</td>
                  <td className="py-2.5 px-4">
                    <select
                      value={u.rol}
                      onChange={(e) =>
                        handleCambiarRolUsuario(u, e.target.value as RolBase)
                      }
                      className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                    >
                      <option value="admin">admin</option>
                      <option value="empleado">empleado</option>
                      <option value="vendedor">vendedor</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-4 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        u.activo
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleActivo(u)}
                      className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-semibold"
                    >
                      {u.activo ? 'Desactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Gestión de PINs (resetear a usuario y cambiar propio PIN) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={handleResetearPinOtro}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Key className="w-4 h-4" />
            <span>Restablecer PIN de un Usuario</span>
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Usuario
            </label>
            <select
              value={usuarioResetId}
              onChange={(e) => setUsuarioResetId(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              {usuarios.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre} ({u.username})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nuevo PIN temporal (mín. 4 caracteres)
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={nuevoPinReset}
              onChange={(e) => setNuevoPinReset(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            Guardar Nuevo PIN
          </button>
        </form>

        <form
          onSubmit={handleCambiarMiPin}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Key className="w-4 h-4" />
            <span>Cambiar Mi Propio PIN / Contraseña</span>
          </h3>
          <p className="text-xs text-slate-500">
            Sesión actual: <strong>{usuarioActual?.nombre}</strong>
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nuevo PIN / Contraseña (mín. 4 caracteres)
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={miNuevoPin}
              onChange={(e) => setMiNuevoPin(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
          >
            Actualizar Mi PIN
          </button>
        </form>
      </div>

      {/* Permisos por rol */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <Shield className="w-4 h-4" />
          <span>Permisos por Tipo de Usuario (Rol)</span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {roles.map((config) => {
            const esAdmin = config.rol === 'admin';
            return (
              <div
                key={config.rol}
                className="border border-slate-200 rounded-xl p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h4 className="font-bold text-sm text-slate-900">
                    {config.nombreVisible}
                  </h4>
                  <span className="text-[11px] font-mono uppercase text-slate-500">
                    {config.rol}
                  </span>
                </div>

                {TODOS_LOS_PERMISOS.map((permiso) => (
                  <label
                    key={permiso}
                    className="flex items-center justify-between gap-2 text-xs text-slate-700 cursor-pointer"
                  >
                    <span>{ETIQUETAS_PERMISOS[permiso]}</span>
                    <input
                      type="checkbox"
                      disabled={esAdmin}
                      checked={esAdmin ? true : Boolean(config.permisos[permiso])}
                      onChange={() => handleTogglePermiso(config, permiso)}
                    />
                  </label>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}