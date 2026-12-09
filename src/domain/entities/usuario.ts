export type RolBase = 'admin' | 'empleado' | 'vendedor';

export type PermisoAccion =
  | 'ver_costos_y_valorizado'
  | 'editar_productos_y_precios'
  | 'ajustar_stock'
  | 'crear_presupuestos'
  | 'aplicar_descuentos_manuales'
  | 'gestionar_clientes_y_cobros'
  | 'exportar_importar_respaldos'
  | 'gestionar_usuarios_y_roles';

export interface ConfiguracionRol {
  rol: RolBase;
  nombreVisible: string;
  permisos: Record<PermisoAccion, boolean>;
}

export interface Usuario {
  id?: number;
  nombre: string;
  username: string;
  pinHash: string;
  rol: RolBase;
  activo: boolean;
  debeCambiarPin: boolean;
  creadoEn: string;
  actualizadoEn: string;
}