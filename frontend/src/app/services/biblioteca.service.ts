import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import type {
  ActualizarLibroDTO,
  ActualizarMiembroDTO,
  CrearLibroDTO,
  CrearMiembroDTO,
  Devolucion,
  EstadoPrestamo,
  Libro,
  Miembro,
  Prestamo,
  RegistrarDevolucionDTO,
  RegistrarPrestamoDTO,
} from '@shared/interfaces';

export interface ApiError {
  error: string;
}

export interface HealthResponse {
  status: string;
  servicio: string;
}

@Injectable({ providedIn: 'root' })
export class BibliotecaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  // ─── Libros ───────────────────────────────────────────────────────────────

  getLibros(incluirInactivos = false): Observable<Libro[]> {
    const params = incluirInactivos
      ? new HttpParams().set('incluirInactivos', 'true')
      : undefined;
    return this.http.get<Libro[]>(`${this.apiUrl}/libros`, { params });
  }

  getLibro(id: string): Observable<Libro> {
    return this.http.get<Libro>(`${this.apiUrl}/libros/${id}`);
  }

  createLibro(dto: CrearLibroDTO): Observable<Libro> {
    return this.http.post<Libro>(`${this.apiUrl}/libros`, dto);
  }

  updateLibro(id: string, dto: ActualizarLibroDTO): Observable<Libro> {
    return this.http.put<Libro>(`${this.apiUrl}/libros/${id}`, dto);
  }

  /** Soft delete por defecto; `fisico: true` elimina el registro permanentemente (204). */
  deleteLibro(id: string, fisico = false): Observable<Libro | void> {
    const params = fisico ? new HttpParams().set('fisico', 'true') : undefined;
    if (fisico) {
      return this.http.delete<void>(`${this.apiUrl}/libros/${id}`, { params });
    }
    return this.http.delete<Libro>(`${this.apiUrl}/libros/${id}`, { params });
  }

  // ─── Miembros ─────────────────────────────────────────────────────────────

  getMiembros(incluirInactivos = false): Observable<Miembro[]> {
    const params = incluirInactivos
      ? new HttpParams().set('incluirInactivos', 'true')
      : undefined;
    return this.http.get<Miembro[]>(`${this.apiUrl}/miembros`, { params });
  }

  getMiembro(id: string): Observable<Miembro> {
    return this.http.get<Miembro>(`${this.apiUrl}/miembros/${id}`);
  }

  createMiembro(dto: CrearMiembroDTO): Observable<Miembro> {
    return this.http.post<Miembro>(`${this.apiUrl}/miembros`, dto);
  }

  updateMiembro(id: string, dto: ActualizarMiembroDTO): Observable<Miembro> {
    return this.http.put<Miembro>(`${this.apiUrl}/miembros/${id}`, dto);
  }

  activarMiembro(id: string): Observable<Miembro> {
    return this.http.patch<Miembro>(`${this.apiUrl}/miembros/${id}/activar`, {});
  }

  desactivarMiembro(id: string): Observable<Miembro> {
    return this.http.patch<Miembro>(`${this.apiUrl}/miembros/${id}/desactivar`, {});
  }

  // ─── Préstamos ────────────────────────────────────────────────────────────

  getPrestamos(estado?: EstadoPrestamo): Observable<Prestamo[]> {
    const params = estado ? new HttpParams().set('estado', estado) : undefined;
    return this.http.get<Prestamo[]>(`${this.apiUrl}/prestamos`, { params });
  }

  getPrestamo(id: string): Observable<Prestamo> {
    return this.http.get<Prestamo>(`${this.apiUrl}/prestamos/${id}`);
  }

  registrarPrestamo(dto: RegistrarPrestamoDTO): Observable<Prestamo> {
    return this.http.post<Prestamo>(`${this.apiUrl}/prestamos`, dto);
  }

  // ─── Devoluciones ───────────────────────────────────────────────────────────

  getDevoluciones(): Observable<Devolucion[]> {
    return this.http.get<Devolucion[]>(`${this.apiUrl}/devoluciones`);
  }

  registrarDevolucion(dto: RegistrarDevolucionDTO): Observable<Devolucion> {
    return this.http.post<Devolucion>(`${this.apiUrl}/devoluciones`, dto);
  }

  // ─── Utilidad ───────────────────────────────────────────────────────────────

  healthCheck(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(`${this.apiUrl}/health`);
  }
}
