import { TipoMovimientoCta } from '@/domain/entities/cliente';
import { IClienteRepository } from '@/domain/repositories/IClienteRepository';
import { redondearMoneda, validarMontoNoNegativo } from '@/domain/value-objects/dinero';

export interface EntradaRegistrarPagoCta {
  clienteId: number;
  usuarioId: number;
  presupuestoId?: number;
  tipo: Extract<TipoMovimientoCta, 'anticipo' | 'pago_cuota'>;
  monto: number;
  detalle: string;
}

export class RegistrarAnticipoOPagoUseCase {
  constructor(private readonly clienteRepo: IClienteRepository) {}

  async ejecutar(entrada: EntradaRegistrarPagoCta): Promise<number> {
    const montoPositivo = validarMontoNoNegativo(entrada.monto, 'monto');
    if (montoPositivo <= 0) {
      throw new Error('El monto del anticipo o pago debe ser mayor a 0.');
    }

    const detalleLimpio = entrada.detalle.trim();
    if (!detalleLimpio) {
      throw new Error('Indicá un detalle (por ejemplo, "Cuota 1/3" o "Anticipo en efectivo").');
    }

    const cliente = await this.clienteRepo.obtenerPorId(entrada.clienteId);
    if (!cliente || !cliente.id) {
      throw new Error('Cliente no encontrado.');
    }

    const nuevoSaldo = redondearMoneda(cliente.saldoCtaCte - montoPositivo);

    await this.clienteRepo.guardarMovimiento({
      clienteId: cliente.id,
      presupuestoId: entrada.presupuestoId,
      usuarioId: entrada.usuarioId,
      tipo: entrada.tipo,
      monto: -montoPositivo,
      fecha: new Date().toISOString(),
      detalle: detalleLimpio,
    });

    await this.clienteRepo.actualizar({
      ...cliente,
      saldoCtaCte: nuevoSaldo,
    });

    return nuevoSaldo;
  }
}