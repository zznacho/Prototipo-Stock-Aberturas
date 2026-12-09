import { ReglaDescuento } from '../entities/precio';
import { DescuentoAplicadoSnapshot } from '../entities/presupuesto';
import { aplicarPorcentaje, redondearMoneda, validarMontoNoNegativo } from '../value-objects/dinero';

export type ModoCombinacionDescuento = 'cascada' | 'suma_directa';

export interface ResultadoDescuentos {
  descuentosAplicados: DescuentoAplicadoSnapshot[];
  totalDescontado: number;
  subtotalConDescuento: number;
}

export function reglaVigenteEnFecha(regla: ReglaDescuento, fechaIso: string): boolean {
  if (!regla.activa) return false;
  if (regla.tipo !== 'campana') return true;

  const fecha = fechaIso.slice(0, 10);
  if (regla.fechaInicio && fecha < regla.fechaInicio.slice(0, 10)) return false;
  if (regla.fechaFin && fecha > regla.fechaFin.slice(0, 10)) return false;
  return true;
}

export function calcularDescuentosSobreTotal(
  subtotalLista: number,
  reglasSeleccionadas: ReglaDescuento[],
  modo: ModoCombinacionDescuento = 'cascada',
  fechaReferenciaIso = new Date().toISOString()
): ResultadoDescuentos {
  const base = validarMontoNoNegativo(subtotalLista, 'subtotalLista');
  const reglasValidas = reglasSeleccionadas.filter((r) =>
    reglaVigenteEnFecha(r, fechaReferenciaIso)
  );

  if (reglasValidas.length === 0 || base === 0) {
    return {
      descuentosAplicados: [],
      totalDescontado: 0,
      subtotalConDescuento: base,
    };
  }

  if (modo === 'suma_directa') {
    const porcentajeTotal = Math.min(
      100,
      reglasValidas.reduce((acc, r) => acc + Math.max(0, r.porcentaje), 0)
    );
    const totalDescontado = aplicarPorcentaje(base, porcentajeTotal);
    const descuentosAplicados: DescuentoAplicadoSnapshot[] = reglasValidas.map((r) => ({
      reglaId: r.id,
      nombre: r.nombre,
      porcentaje: r.porcentaje,
      montoDescontado: aplicarPorcentaje(base, r.porcentaje),
    }));

    return {
      descuentosAplicados,
      totalDescontado,
      subtotalConDescuento: redondearMoneda(Math.max(0, base - totalDescontado)),
    };
  }

  // Modo 'cascada' (por defecto)
  let corriente = base;
  let acumulado = 0;
  const descuentosAplicados: DescuentoAplicadoSnapshot[] = [];

  for (const regla of reglasValidas) {
    const monto = aplicarPorcentaje(corriente, regla.porcentaje);
    corriente = redondearMoneda(Math.max(0, corriente - monto));
    acumulado = redondearMoneda(acumulado + monto);
    descuentosAplicados.push({
      reglaId: regla.id,
      nombre: regla.nombre,
      porcentaje: regla.porcentaje,
      montoDescontado: monto,
    });
  }

  return {
    descuentosAplicados,
    totalDescontado: acumulado,
    subtotalConDescuento: corriente,
  };
}