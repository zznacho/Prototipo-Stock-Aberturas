import { Cliente, MovimientoCta } from '@/domain/entities/cliente';
import { IClienteRepository } from '@/domain/repositories/IClienteRepository';

export interface EstadoCuentaCliente {
  cliente: Cliente;
  saldoActual: number;
  movimientos: MovimientoCta[];
}

export class ObtenerEstadoCuentaUseCase {
  constructor(private readonly clienteRepo: IClienteRepository) {}

  async ejecutar(clienteId: number): Promise<EstadoCuentaCliente> {
    const cliente = await this.clienteRepo.obtenerPorId(clienteId);
    if (!cliente || !cliente.id) {
      throw new Error('Cliente no encontrado.');
    }

    const movimientos = await this.clienteRepo.obtenerMovimientosPorCliente(cliente.id);

    return {
      cliente,
      saldoActual: cliente.saldoCtaCte,
      movimientos,
    };
  }
}