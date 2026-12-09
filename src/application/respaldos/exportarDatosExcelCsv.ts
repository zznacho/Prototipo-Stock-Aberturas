import { IClienteRepository } from '@/domain/repositories/IClienteRepository';
import { IPresupuestoRepository } from '@/domain/repositories/IPresupuestoRepository';
import { IProductoRepository } from '@/domain/repositories/IProductoRepository';
import {
  exportarFilasAArchivo,
  FormatoArchivoExportacion,
  serializarClientesParaRespaldo,
  serializarMovimientosCtaParaRespaldo,
  serializarPresupuestosParaRespaldo,
  serializarProductosParaRespaldo,
} from '@/infrastructure/io/excelCsvAdapter';

export type TipoRespaldo = 'productos' | 'clientes' | 'presupuestos' | 'cuenta_corriente';

export class ExportarDatosExcelCsvUseCase {
  constructor(
    private readonly productoRepo: IProductoRepository,
    private readonly clienteRepo: IClienteRepository,
    private readonly presupuestoRepo: IPresupuestoRepository
  ) {}

  async ejecutar(
    tipo: TipoRespaldo,
    formato: FormatoArchivoExportacion,
    incluirCostos: boolean
  ): Promise<number> {
    if (tipo === 'productos') {
      const productos = await this.productoRepo.obtenerTodos(true);
      const filas = serializarProductosParaRespaldo(productos, incluirCostos);
      exportarFilasAArchivo(filas, 'respaldo_productos', formato);
      return filas.length;
    }

    if (tipo === 'clientes') {
      const clientes = await this.clienteRepo.obtenerTodos();
      const filas = serializarClientesParaRespaldo(clientes);
      exportarFilasAArchivo(filas, 'respaldo_clientes', formato);
      return filas.length;
    }

    if (tipo === 'presupuestos') {
      const presupuestos = await this.presupuestoRepo.obtenerTodos();
      const filas = serializarPresupuestosParaRespaldo(presupuestos);
      exportarFilasAArchivo(filas, 'respaldo_presupuestos', formato);
      return filas.length;
    }

    const clientes = await this.clienteRepo.obtenerTodos();
    const todosMovimientos = [];
    for (const cli of clientes) {
      if (!cli.id) continue;
      const movs = await this.clienteRepo.obtenerMovimientosPorCliente(cli.id);
      todosMovimientos.push(...movs);
    }
    const filas = serializarMovimientosCtaParaRespaldo(todosMovimientos);
    exportarFilasAArchivo(filas, 'respaldo_cuenta_corriente', formato);
    return filas.length;
  }
}