import * as XLSX from 'xlsx';
import { Cliente, MovimientoCta } from '@/domain/entities/cliente';
import { Presupuesto } from '@/domain/entities/presupuesto';
import { MaterialProducto, Producto, TipoVenta } from '@/domain/entities/producto';

export type FormatoArchivoExportacion = 'xlsx' | 'csv';

export interface FilaImportacionCatalogo {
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
}

/**
 * Exporta un arreglo de objetos planos a .xlsx o .csv y dispara la descarga en el navegador.
 */
export function exportarFilasAArchivo(
  filas: Record<string, string | number | boolean | undefined>[],
  nombreBase: string,
  formato: FormatoArchivoExportacion = 'xlsx'
): void {
  const hoja = XLSX.utils.json_to_sheet(filas);
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, 'Datos');

  const fecha = new Date().toISOString().slice(0, 10);
  const nombreArchivo = `${nombreBase}_${fecha}.${formato}`;

  if (formato === 'csv') {
    XLSX.writeFile(libro, nombreArchivo, { bookType: 'csv' });
  } else {
    XLSX.writeFile(libro, nombreArchivo, { bookType: 'xlsx' });
  }
}

/**
 * Serializa productos omitiendo imagenThumb para mantener el respaldo liviano.
 */
export function serializarProductosParaRespaldo(
  productos: Producto[],
  incluirCostos: boolean
): Record<string, string | number | boolean | undefined>[] {
  return productos.map((p) => {
    const fila: Record<string, string | number | boolean | undefined> = {
      codigoPropio: p.codigoPropio,
      nombre: p.nombre,
      material: p.material,
      tipoVenta: p.tipoVenta,
      esAMedida: p.esAMedida,
      atributosBase: p.atributosBase ?? '',
      precioBase: p.precioBase,
      stockActual: p.stockActual,
      stockMinimo: p.stockMinimo,
      activo: p.activo,
    };
    if (incluirCostos) {
      fila.costoBase = p.costoBase;
    }
    return fila;
  });
}

export function serializarClientesParaRespaldo(
  clientes: Cliente[]
): Record<string, string | number | boolean | undefined>[] {
  return clientes.map((c) => ({
    id: c.id,
    nombre: c.nombre,
    telefono: c.telefono ?? '',
    cuitDni: c.cuitDni ?? '',
    listaPrecioId: c.listaPrecioId,
    saldoCtaCte: c.saldoCtaCte,
  }));
}

export function serializarPresupuestosParaRespaldo(
  presupuestos: Presupuesto[]
): Record<string, string | number | boolean | undefined>[] {
  return presupuestos.map((pr) => ({
    numero: pr.numero,
    fechaEmision: pr.fechaEmision.slice(0, 10),
    fechaVencimiento: pr.fechaVencimiento.slice(0, 10),
    clienteNombre: pr.clienteNombre,
    estado: pr.estado,
    subtotalLista: pr.subtotalLista,
    impuestosMonto: pr.impuestosMonto,
    totalFinal: pr.totalFinal,
    condicionesPago: pr.condicionesPago,
    plazoEntrega: pr.plazoEntrega,
  }));
}

export function serializarMovimientosCtaParaRespaldo(
  movimientos: MovimientoCta[]
): Record<string, string | number | boolean | undefined>[] {
  return movimientos.map((m) => ({
    fecha: m.fecha.slice(0, 10),
    clienteId: m.clienteId,
    presupuestoId: m.presupuestoId ?? '',
    tipo: m.tipo,
    monto: m.monto,
    detalle: m.detalle,
  }));
}

/**
 * Lee un archivo .xlsx o .csv y normaliza las filas para actualizar/importar catálogo.
 */
export async function leerArchivoCatalogo(
  archivo: File
): Promise<FilaImportacionCatalogo[]> {
  const buffer = await archivo.arrayBuffer();
  const libro = XLSX.read(buffer, { type: 'array' });
  const primeraHoja = libro.SheetNames[0];
  if (!primeraHoja) {
    throw new Error('El archivo no contiene hojas de datos.');
  }

  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    libro.Sheets[primeraHoja]
  );

  const normalizados: (FilaImportacionCatalogo | null)[] = rawRows.map((row) => {
    const codigoPropio = String(row.codigoPropio ?? row.codigo ?? '').trim().toUpperCase();
    const nombre = String(row.nombre ?? '').trim();
    if (!codigoPropio || !nombre) return null;

    const materialRaw = String(row.material ?? 'aluminio').trim().toLowerCase();
    const material: MaterialProducto =
      materialRaw === 'chapa' || materialRaw === 'insumo' ? materialRaw : 'aluminio';

    const tipoRaw = String(row.tipoVenta ?? row.unidad ?? 'unidad').trim().toLowerCase();
    const tipoVenta: TipoVenta =
      tipoRaw === 'm2' || tipoRaw === 'metro_lineal' ? tipoRaw : 'unidad';

    const esAMedida =
      row.esAMedida === true ||
      String(row.esAMedida ?? '').toLowerCase() === 'true' ||
      String(row.esAMedida ?? '') === '1';

    const costoBase = Number(row.costoBase ?? 0);
    const precioBase = Number(row.precioBase ?? 0);
    const stockActual = Number(row.stockActual ?? 0);
    const stockMinimo = Number(row.stockMinimo ?? 0);

    const fila: FilaImportacionCatalogo = {
      codigoPropio,
      nombre,
      material,
      tipoVenta,
      esAMedida,
      costoBase: Number.isFinite(costoBase) && costoBase >= 0 ? costoBase : 0,
      precioBase: Number.isFinite(precioBase) && precioBase >= 0 ? precioBase : 0,
      stockActual: Number.isFinite(stockActual) ? stockActual : 0,
      stockMinimo: Number.isFinite(stockMinimo) && stockMinimo >= 0 ? stockMinimo : 0,
    };

    if (row.atributosBase) {
      fila.atributosBase = String(row.atributosBase).trim();
    }

    return fila;
  });

  return normalizados.filter(
    (item): item is FilaImportacionCatalogo => item !== null
  );
}