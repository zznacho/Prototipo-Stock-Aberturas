export interface DimensionesAbertura {
  anchoMetros: number;
  altoMetros: number;
}

export function validarMedidaPositiva(valor: number, nombreMedida: string): number {
  if (!Number.isFinite(valor) || valor <= 0) {
    throw new Error(`La medida "${nombreMedida}" debe ser mayor a 0.`);
  }
  return Math.round(valor * 1000) / 1000; // Precisión hasta milímetros (3 decimales en metros)
}

export function calcularSuperficieM2(anchoMetros: number, altoMetros: number): number {
  const ancho = validarMedidaPositiva(anchoMetros, 'ancho');
  const alto = validarMedidaPositiva(altoMetros, 'alto');
  return Math.round(ancho * alto * 10000) / 10000;
}

export function calcularPerimetroLineal(anchoMetros: number, altoMetros: number): number {
  const ancho = validarMedidaPositiva(anchoMetros, 'ancho');
  const alto = validarMedidaPositiva(altoMetros, 'alto');
  return Math.round((ancho * 2 + alto * 2) * 1000) / 1000;
}