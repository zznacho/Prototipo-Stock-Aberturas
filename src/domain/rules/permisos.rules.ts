import { ConfiguracionRol, PermisoAccion, RolBase, Usuario } from '../entities/usuario';

export const TODOS_LOS_PERMISOS: PermisoAccion[] = [
  'ver_costos_y_valorizado',
  'editar_productos_y_precios',
  'ajustar_stock',
  'crear_presupuestos',
  'aplicar_descuentos_manuales',
  'gestionar_clientes_y_cobros',
  'exportar_importar_respaldos',
  'gestionar_usuarios_y_roles',
];

export function crearPermisosAdminCompletos(): Record<PermisoAccion, boolean> {
  return {
    ver_costos_y_valorizado: true,
    editar_productos_y_precios: true,
    ajustar_stock: true,
    crear_presupuestos: true,
    aplicar_descuentos_manuales: true,
    gestionar_clientes_y_cobros: true,
    exportar_importar_respaldos: true,
    gestionar_usuarios_y_roles: true,
  };
}

export function rolesPorDefecto(): ConfiguracionRol[] {
  return [
    {
      rol: 'admin',
      nombreVisible: 'Dueño / Admin',
      permisos: crearPermisosAdminCompletos(),
    },
    {
      rol: 'empleado',
      nombreVisible: 'Empleado',
      permisos: {
        ver_costos_y_valorizado: false,
        editar_productos_y_precios: false,
        ajustar_stock: true,
        crear_presupuestos: true,
        aplicar_descuentos_manuales: false,
        gestionar_clientes_y_cobros: true,
        exportar_importar_respaldos: false,
        gestionar_usuarios_y_roles: false,
      },
    },
    {
      rol: 'vendedor',
      nombreVisible: 'Vendedor',
      permisos: {
        ver_costos_y_valorizado: false,
        editar_productos_y_precios: false,
        ajustar_stock: false,
        crear_presupuestos: true,
        aplicar_descuentos_manuales: false,
        gestionar_clientes_y_cobros: false,
        exportar_importar_respaldos: false,
        gestionar_usuarios_y_roles: false,
      },
    },
  ];
}

export function tienePermiso(
  rol: RolBase,
  permiso: PermisoAccion,
  configuraciones: ConfiguracionRol[]
): boolean {
  if (rol === 'admin') {
    return true;
  }
  const config = configuraciones.find((c) => c.rol === rol);
  return Boolean(config?.permisos[permiso]);
}

export function validarCambioEstadoAdmin(
  usuarioObjetivo: Usuario,
  nuevoRol: RolBase,
  nuevoActivo: boolean,
  todosLosUsuarios: Usuario[]
): void {
  const eraAdminActivo = usuarioObjetivo.rol === 'admin' && usuarioObjetivo.activo;
  const seguiraSiendoAdminActivo = nuevoRol === 'admin' && nuevoActivo;

  if (eraAdminActivo && !seguiraSiendoAdminActivo) {
    const otrosAdminsActivos = todosLosUsuarios.filter(
      (u) => u.id !== usuarioObjetivo.id && u.rol === 'admin' && u.activo
    );
    if (otrosAdminsActivos.length === 0) {
      throw new Error(
        'Debe existir al menos un usuario Administrador activo en el sistema.'
      );
    }
  }
}