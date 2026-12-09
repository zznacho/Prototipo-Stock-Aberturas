import { ConfiguracionRol, RolBase, Usuario } from '../entities/usuario';

export interface IUsuarioRepository {
  obtenerTodos(): Promise<Usuario[]>;
  obtenerPorId(id: number): Promise<Usuario | undefined>;
  obtenerPorUsername(username: string): Promise<Usuario | undefined>;
  guardar(usuario: Usuario): Promise<number>;
  actualizar(usuario: Usuario): Promise<void>;
  obtenerConfiguracionRoles(): Promise<ConfiguracionRol[]>;
  guardarConfiguracionRol(config: ConfiguracionRol): Promise<void>;
  obtenerConfiguracionPorRol(rol: RolBase): Promise<ConfiguracionRol | undefined>;
}