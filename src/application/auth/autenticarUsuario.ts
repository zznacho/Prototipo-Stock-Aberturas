import { ConfiguracionRol, Usuario } from '@/domain/entities/usuario';
import { IUsuarioRepository } from '@/domain/repositories/IUsuarioRepository';
import { verificarPin } from '@/infrastructure/security/pinHasher';

export interface ResultadoAutenticacion {
  usuario: Usuario;
  configuracionRol: ConfiguracionRol;
}

export class AutenticarUsuarioUseCase {
  constructor(private readonly usuarioRepo: IUsuarioRepository) {}

  async ejecutar(username: string, pin: string): Promise<ResultadoAutenticacion> {
    const limpio = username.trim().toLowerCase();
    if (!limpio || !pin.trim()) {
      throw new Error('Ingresá tu usuario y PIN o contraseña.');
    }

    const usuario = await this.usuarioRepo.obtenerPorUsername(limpio);
    if (!usuario) {
      throw new Error('Usuario o PIN incorrecto.');
    }

    if (!usuario.activo) {
      throw new Error('Este usuario se encuentra desactivado. Consultá con el Administrador.');
    }

    const valido = await verificarPin(pin, usuario.pinHash);
    if (!valido) {
      throw new Error('Usuario o PIN incorrecto.');
    }

    const configRol = await this.usuarioRepo.obtenerConfiguracionPorRol(usuario.rol);
    if (!configRol) {
      throw new Error('No se encontró la configuración del rol asociado.');
    }

    return {
      usuario,
      configuracionRol: configRol,
    };
  }
}