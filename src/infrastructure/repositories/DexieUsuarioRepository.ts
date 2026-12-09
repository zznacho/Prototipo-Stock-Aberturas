import { ConfiguracionRol, RolBase, Usuario } from '@/domain/entities/usuario';
import { IUsuarioRepository } from '@/domain/repositories/IUsuarioRepository';
import { db } from '@/infrastructure/db/appDatabase';

export class DexieUsuarioRepository implements IUsuarioRepository {
  async obtenerTodos(): Promise<Usuario[]> {
    return db.usuarios.orderBy('nombre').toArray();
  }

  async obtenerPorId(id: number): Promise<Usuario | undefined> {
    return db.usuarios.get(id);
  }

  async obtenerPorUsername(username: string): Promise<Usuario | undefined> {
    const limpio = username.trim().toLowerCase();
    return db.usuarios.where('username').equalsIgnoreCase(limpio).first();
  }

  async guardar(usuario: Usuario): Promise<number> {
    return db.usuarios.add(usuario);
  }

  async actualizar(usuario: Usuario): Promise<void> {
    if (!usuario.id) {
      throw new Error('No se puede actualizar un usuario sin ID.');
    }
    await db.usuarios.put(usuario);
  }

  async obtenerConfiguracionRoles(): Promise<ConfiguracionRol[]> {
    return db.configuracionRoles.toArray();
  }

  async guardarConfiguracionRol(config: ConfiguracionRol): Promise<void> {
    await db.configuracionRoles.put(config);
  }

  async obtenerConfiguracionPorRol(rol: RolBase): Promise<ConfiguracionRol | undefined> {
    return db.configuracionRoles.get(rol);
  }
}