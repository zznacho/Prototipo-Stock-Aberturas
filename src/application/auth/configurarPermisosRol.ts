import { ConfiguracionRol, PermisoAccion, RolBase } from '@/domain/entities/usuario';
import { crearPermisosAdminCompletos } from '@/domain/rules/permisos.rules';
import { IUsuarioRepository } from '@/domain/repositories/IUsuarioRepository';

export class ConfigurarPermisosRolUseCase {
  constructor(private readonly usuarioRepo: IUsuarioRepository) {}

  async obtenerRoles(): Promise<ConfiguracionRol[]> {
    return this.usuarioRepo.obtenerConfiguracionRoles();
  }

  async actualizarPermisosRol(
    rol: RolBase,
    nombreVisible: string,
    permisos: Record<PermisoAccion, boolean>
  ): Promise<void> {
    const permisosFinales =
      rol === 'admin' ? crearPermisosAdminCompletos() : { ...permisos };

    await this.usuarioRepo.guardarConfiguracionRol({
      rol,
      nombreVisible: nombreVisible.trim() || rol,
      permisos: permisosFinales,
    });
  }
}