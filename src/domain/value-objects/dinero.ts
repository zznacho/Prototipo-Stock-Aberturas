export function redondearMoneda(valor: number): number {
  if (!Number.isFinite(valor)) {
    throw new Error('El valor monetario debe ser un número finito.');
  }
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function validarMontoNoNegativo(valor: number, campo = 'monto'): number {
  if (!Number.isFinite(valor) || valor < 0) {
    throw new Error(`El campo "${campo}" no puede ser negativo.`);
  }
  return redondearMoneda(valor);
}

export function aplicarPorcentaje(monto: number, porcentaje: number): number {
  const montoValido = validarMontoNoNegativo(monto, 'monto');
  if (!Number.isFinite(porcentaje) || porcentaje < 0) {
    throw new Error('El porcentaje de descuento no puede ser negativo.');
  }
  return redondearMoneda((montoValido * porcentaje) / 100);
}