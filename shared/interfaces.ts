/** Estados posibles de un préstamo */
export type EstadoPrestamo = 'activo' | 'devuelto' | 'vencido';

/** DTO para crear un libro */
export interface CrearLibroDTO {
  titulo: string;
  autor: string;
  isbn?: string;
  cantidadTotal: number;
}

/** DTO para actualizar un libro (campos parciales) */
export interface ActualizarLibroDTO {
  titulo?: string;
  autor?: string;
  isbn?: string;
  cantidadTotal?: number;
}

export interface Libro {
  id: string;
  titulo: string;
  autor: string;
  isbn?: string;
  cantidadDisponible: number;
  cantidadTotal: number;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

/** DTO para crear un miembro */
export interface CrearMiembroDTO {
  nombre: string;
  email: string;
  telefono?: string;
}

/** DTO para actualizar un miembro */
export interface ActualizarMiembroDTO {
  nombre?: string;
  email?: string;
  telefono?: string;
}

export interface Miembro {
  id: string;
  nombre: string;
  email: string;
  telefono?: string;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

/** DTO para registrar un préstamo */
export interface RegistrarPrestamoDTO {
  libroId: string;
  miembroId: string;
  diasPrestamo?: number;
}

export interface Prestamo {
  id: string;
  libroId: string;
  miembroId: string;
  fechaPrestamo: string;
  fechaVencimiento: string;
  estado: EstadoPrestamo;
  createdAt: string;
  updatedAt: string;
}

/** DTO para registrar una devolución */
export interface RegistrarDevolucionDTO {
  prestamoId: string;
  observaciones?: string;
}

export interface Devolucion {
  id: string;
  prestamoId: string;
  libroId: string;
  miembroId: string;
  fechaDevolucion: string;
  observaciones?: string;
  createdAt: string;
}

/** Resultado genérico de operaciones del servicio */
export type Resultado<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; codigo: 'NO_ENCONTRADO' | 'VALIDACION' | 'CONFLICTO' };
