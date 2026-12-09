import { MaterialProducto, Producto, TipoVenta } from '@/domain/entities/producto';
import { IProductoRepository } from '@/domain/repositories/IProductoRepository';
import { validarMontoNoNegativo } from '@/domain/value-objects/dinero';

export interface EntradaGuardarProducto {
  id?: number;
  codigoPropio: string;
  nombre: string;
  material: MaterialProducto;
  tipoVenta: TipoVenta;
  esAMedida: boolean;
  atributosBase?: string;
  costoBase: number;
  precioBase: number;
  stockActual: number;
  stockMinimo: number;
  imagenThumb?: string;
  activo?: boolean;
}

export class GuardarProductoUseCase {
  constructor(private readonly productoRepo: IProductoRepository) {}

  async listar(incluirInactivos = false): Promise<Producto[]> {
    return this.productoRepo.obtenerTodos(incluirInactivos);
  }

  async guardar(entrada: EntradaGuardarProducto): Promise<number> {
    const codigoLimpio = entrada.codigoPropio.trim().toUpperCase();
    const nombreLimpio = entrada.nombre.trim();

    if (!codigoLimpio || !nombreLimpio) {
      throw new Error('El código propio y el nombre del producto son obligatorios.');
    }

    const costoBase = validarMontoNoNegativo(entrada.costoBase, 'costoBase');
    const precioBase = validarMontoNoNegativo(entrada.precioBase, 'precioBase');
    const stockMinimo = validarMontoNoNegativo(entrada.stockMinimo, 'stockMinimo');

    if (!Number.isFinite(entrada.stockActual)) {
      throw new Error('El stock inicial debe ser un número válido.');
    }

    const existentePorCodigo = await this.productoRepo.obtenerPorCodigoPropio(codigoLimpio);
    if (existentePorCodigo && existentePorCodigo.id !== entrada.id) {
      throw new Error(`Ya existe un producto con el código propio "${codigoLimpio}".`);
    }

    if (entrada.id) {
      const actual = await this.productoRepo.obtenerPorId(entrada.id);
      if (!actual) {
        throw new Error('Producto no encontrado.');
      }

      const productoActualizado: Producto = {
        ...actual,
        codigoPropio: codigoLimpio,
        nombre: nombreLimpio,
        material: entrada.material,
        tipoVenta: entrada.tipoVenta,
        esAMedida: entrada.esAMedida,
        atributosBase: entrada.atributosBase?.trim() || undefined,
        costoBase,
        precioBase,
        stockActual: entrada.stockActual,
        stockMinimo,
        imagenThumb: entrada.imagenThumb,
        activo: entrada.activo ?? actual.activo,
      };

      await this.productoRepo.actualizar(productoActualizado);
      return entrada.id;
    }

    const nuevoProducto: Producto = {
      codigoPropio: codigoLimpio,
      nombre: nombreLimpio,
      material: entrada.material,
      tipoVenta: entrada.tipoVenta,
      esAMedida: entrada.esAMedida,
      atributosBase: entrada.atributosBase?.trim() || undefined,
      costoBase,
      precioBase,
      stockActual: entrada.stockActual,
      stockMinimo,
      imagenThumb: entrada.imagenThumb,
      activo: entrada.activo ?? true,
    };

    return this.productoRepo.guardar(nuevoProducto);
  }

  async cambiarEstadoActivo(productoId: number, activo: boolean): Promise<void> {
    const prod = await this.productoRepo.obtenerPorId(productoId);
    if (!prod) {
      throw new Error('Producto no encontrado.');
    }
    await this.productoRepo.actualizar({ ...prod, activo });
  }
}