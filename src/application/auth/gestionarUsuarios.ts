import { RolBase, Usuario } from '@/domain/entities/usuario';
import { validarCambioEstadoAdmin } from '@/domain/rules/permisos.rules';
import { IUsuarioRepository } from '@/domain/repositories/IUsuarioRepository';
import { hashearPin } from '@/infrastructure/security/pinHasher';

export interface EntradaCrearUsuario {
  nombre: string;
  username: string;
  pinInicial: string;
  rol: RolBase;
  debeCambiarPin?: boolean;
}

export interface EntradaEditarUsuario {
  id: number;
  nombre: string;
  username: string;
  rol: RolBase;
  activo: boolean;
}

export class GestionarUsuariosUseCase {
  constructor(private readonly usuarioRepo: IUsuarioRepository) {}

  async listarUsuarios(): Promise<Usuario[]> {
    return this.usuarioRepo.obtenerTodos();
  }

  async crearUsuario(entrada: EntradaCrearUsuario): Promise<number> {
    const nombre = entrada.nombre.trim();
    const username = entrada.username.trim().toLowerCase();

    if (!nombre || !username) {
      throw new Error('El nombre y el nombre de usuario son obligatorios.');
    }

    const existente = await this.usuarioRepo.obtenerPorUsername(username);
    if (existente) {
      throw new Error(`Ya existe un usuario con el nombre "${username}".`);
    }

    const pinHash = await hashearPin(entrada.pinInicial);
    const ahora = new Date().toISOString();

    const nuevoUsuario: Usuario = {
      nombre,
      username,
      pinHash,
      rol: entrada.rol,
      activo: true,
      debeCambiarPin: entrada.debeCambiarPin ?? true,
      creadoEn: ahora,
      actualizadoEn: ahora,
    };

    return this.usuarioRepo.guardar(nuevoUsuario);
  }

  async editarUsuario(entrada: EntradaEditarUsuario): Promise<void> {
    const actual = await this.usuarioRepo.obtenerPorId(entrada.id);
    if (!actual) {
      throw new Error('Usuario no encontrado.');
    }

    const todos = await this.usuarioRepo.obtenerTodos();
    validarCambioEstadoAdmin(actual, entrada.rol, entrada.activo, todos);

    const usernameLimpio = entrada.username.trim().toLowerCase();
    const duplicado = todos.find(
      (u) => u.id !== entrada.id && u.username.toLowerCase() === usernameLimpio
    );
    if (duplicado) {
      throw new Error(`El nombre de usuario "${usernameLimpio}" ya está en uso.`);
    }

    await this.usuarioRepo.actualizar({
      ...actual,
      nombre: entrada.nombre.trim(),
      username: usernameLimpio,
      rol: entrada.rol,
      activo: entrada.activo,
      actualizadoEn: new Date().toISOString(),
    });
  }

  async resetearPinPorAdmin(usuarioId: number, nuevoPin: string): Promise<void> {
    const usuario = await this.usuarioRepo.obtenerPorId(usuarioId);
    if (!usuario) {
      throw new Error('Usuario no encontrado.');
    }

    const pinHash = await hashearPin(nuevoPin);
    await this.usuarioRepo.actualizar({
      ...usuario,
      pinHash,
      debeCambiarPin: true,
      actualizadoEn: new Date().toISOString(),
    });
  }

  async cambiarPropioPin(usuarioId: number, nuevoPin: string): Promise<void> {
    const usuario = await this.usuarioRepo.obtenerPorId(usuarioId);
    if (!usuario) {
      throw new Error('Usuario no encontrado.');
    }

    const pinHash = await hashearPin(nuevoPin);
    await this.usuarioRepo.actualizar({
      ...usuario,
      pinHash,
      debeCambiarPin: false,
      actualizadoEn: new Date().toISOString(),
    });
  }
}