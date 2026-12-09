import { Presupuesto } from '../entities/presupuesto';

export interface IPresupuestoRepository {
  obtenerTodos(): Promise<Presupuesto[]>;
  obtenerPorId(id: number): Promise<Presupuesto | undefined>;
  obtenerSiguienteNumero(): Promise<string>;
  guardar(presupuesto: Presupuesto): Promise<number>;
  actualizar(presupuesto: Presupuesto): Promise<void>;
}