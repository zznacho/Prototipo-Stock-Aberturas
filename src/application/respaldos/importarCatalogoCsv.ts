import { Producto } from '@/domain/entities/producto';
import { IProductoRepository } from '@/domain/repositories/IProductoRepository';
import { leerArchivoCatalogo } from '@/infrastructure/io/excelCsvAdapter';

export interface ResultadoImportacionCatalogo {
  creados: number;
  actualizados: number;
  totalProcesados: number;
}

export class ImportarCatalogoCsvUseCase {
  constructor(private readonly productoRepo: IProductoRepository) {}

  async ejecutar(
    archivo: File,
    permitirActualizarCostos: boolean
  ): Promise<ResultadoImportacionCatalogo> {
    const filas = await leerArchivoCatalogo(archivo);
    if (filas.length === 0) {
      throw new Error(
        'No se encontraron filas válidas en el archivo. Verificá que existan las columnas "codigoPropio" y "nombre".'
      );
    }

    let creados = 0;
    let actualizados = 0;

    for (const fila of filas) {
      const existente = await this.productoRepo.obtenerPorCodigoPropio(fila.codigoPropio);

      if (existente && existente.id) {
        const actualizado: Producto = {
          ...existente,
          nombre: fila.nombre,
          material: fila.material,
          tipoVenta: fila.tipoVenta,
          esAMedida: fila.esAMedida,
          atributosBase: fila.atributosBase ?? existente.atributosBase,
          costoBase: permitirActualizarCostos ? fila.costoBase : existente.costoBase,
          precioBase: fila.precioBase,
          stockActual: fila.stockActual,
          stockMinimo: fila.stockMinimo,
        };
        await this.productoRepo.actualizar(actualizado);
        actualizados += 1;
      } else {
        const nuevo: Producto = {
          codigoPropio: fila.codigoPropio,
          nombre: fila.nombre,
          material: fila.material,
          tipoVenta: fila.tipoVenta,
          esAMedida: fila.esAMedida,
          atributosBase: fila.atributosBase,
          costoBase: permitirActualizarCostos ? fila.costoBase : 0,
          precioBase: fila.precioBase,
          stockActual: fila.stockActual,
          stockMinimo: fila.stockMinimo,
          activo: true,
        };
        await this.productoRepo.guardar(nuevo);
        creados += 1;
      }
    }

    return {
      creados,
      actualizados,
      totalProcesados: filas.length,
    };
  }
}