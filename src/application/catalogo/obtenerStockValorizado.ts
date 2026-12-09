import { Producto } from '@/domain/entities/producto';
import { IProductoRepository } from '@/domain/repositories/IProductoRepository';
import { redondearMoneda } from '@/domain/value-objects/dinero';

export interface FilaStockValorizado {
  producto: Producto;
  stockDisponible: number;
  valorCosto: number;
  valorPrecioBase: number;
  bajoMinimo: boolean;
}

export interface ResumenStockValorizado {
  filas: FilaStockValorizado[];
  totalCostoInventario: number;
  totalPrecioBaseInventario: number;
  productosBajoMinimo: number;
}

export class ObtenerStockValorizadoUseCase {
  constructor(private readonly productoRepo: IProductoRepository) {}

  async ejecutar(): Promise<ResumenStockValorizado> {
    const productos = await this.productoRepo.obtenerTodos(false);

    let totalCostoInventario = 0;
    let totalPrecioBaseInventario = 0;
    let productosBajoMinimo = 0;

    const filas: FilaStockValorizado[] = productos.map((producto) => {
      const stockDisponible = Math.max(0, producto.stockActual);
      const valorCosto = redondearMoneda(stockDisponible * producto.costoBase);
      const valorPrecioBase = redondearMoneda(stockDisponible * producto.precioBase);
      const bajoMinimo =
        producto.stockMinimo > 0 && producto.stockActual <= producto.stockMinimo;

      totalCostoInventario = redondearMoneda(totalCostoInventario + valorCosto);
      totalPrecioBaseInventario = redondearMoneda(
        totalPrecioBaseInventario + valorPrecioBase
      );
      if (bajoMinimo) {
        productosBajoMinimo += 1;
      }

      return {
        producto,
        stockDisponible,
        valorCosto,
        valorPrecioBase,
        bajoMinimo,
      };
    });

    return {
      filas,
      totalCostoInventario,
      totalPrecioBaseInventario,
      productosBajoMinimo,
    };
  }
}