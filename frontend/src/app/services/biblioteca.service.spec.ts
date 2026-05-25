import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { BibliotecaService } from './biblioteca.service';
import { environment } from '../../environments/environment';
import type { Devolucion, Libro, Miembro, Prestamo } from '@shared/interfaces';

describe('BibliotecaService', () => {
  let service: BibliotecaService;
  let httpMock: HttpTestingController;
  const apiUrl = environment.apiUrl;

  const mockLibro: Libro = {
    id: 'libro-1',
    titulo: '1984',
    autor: 'George Orwell',
    isbn: '9780451524935',
    cantidadDisponible: 2,
    cantidadTotal: 3,
    activo: true,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  };

  const mockMiembro: Miembro = {
    id: 'miembro-1',
    nombre: 'Ana García',
    email: 'ana@ejemplo.com',
    activo: true,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  };

  const mockPrestamo: Prestamo = {
    id: 'prestamo-1',
    libroId: 'libro-1',
    miembroId: 'miembro-1',
    fechaPrestamo: '2025-01-02T00:00:00.000Z',
    fechaVencimiento: '2025-01-16T00:00:00.000Z',
    estado: 'activo',
    createdAt: '2025-01-02T00:00:00.000Z',
    updatedAt: '2025-01-02T00:00:00.000Z',
  };

  const mockDevolucion: Devolucion = {
    id: 'dev-1',
    prestamoId: 'prestamo-1',
    libroId: 'libro-1',
    miembroId: 'miembro-1',
    fechaDevolucion: '2025-01-10T00:00:00.000Z',
    createdAt: '2025-01-10T00:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [BibliotecaService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(BibliotecaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // ─── Libros ───────────────────────────────────────────────────────────────

  describe('Libros', () => {
    it('getLibros debe realizar GET sin parámetros por defecto', () => {
      service.getLibros().subscribe((libros) => {
        expect(libros).toEqual([mockLibro]);
      });

      const req = httpMock.expectOne(`${apiUrl}/libros`);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.keys().length).toBe(0);
      req.flush([mockLibro]);
    });

    it('getLibros debe enviar incluirInactivos=true cuando se solicita', () => {
      service.getLibros(true).subscribe();

      const req = httpMock.expectOne(
        (r) => r.url === `${apiUrl}/libros` && r.params.get('incluirInactivos') === 'true',
      );
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });

    it('getLibro debe realizar GET por id', () => {
      service.getLibro('libro-1').subscribe((libro) => {
        expect(libro).toEqual(mockLibro);
      });

      const req = httpMock.expectOne(`${apiUrl}/libros/libro-1`);
      expect(req.request.method).toBe('GET');
      req.flush(mockLibro);
    });

    it('createLibro debe realizar POST con el DTO', () => {
      const dto = {
        titulo: '1984',
        autor: 'George Orwell',
        isbn: '9780451524935',
        cantidadTotal: 3,
      };

      service.createLibro(dto).subscribe((libro) => {
        expect(libro).toEqual(mockLibro);
      });

      const req = httpMock.expectOne(`${apiUrl}/libros`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(dto);
      req.flush(mockLibro);
    });

    it('updateLibro debe realizar PUT con el DTO parcial', () => {
      const dto = { titulo: '1984 (edición revisada)', cantidadTotal: 5 };

      service.updateLibro('libro-1', dto).subscribe((libro) => {
        expect(libro.titulo).toBe(dto.titulo);
      });

      const req = httpMock.expectOne(`${apiUrl}/libros/libro-1`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(dto);
      req.flush({ ...mockLibro, ...dto });
    });

    it('deleteLibro debe realizar DELETE soft y devolver el libro', () => {
      const inactivo = { ...mockLibro, activo: false };

      service.deleteLibro('libro-1').subscribe((libro) => {
        expect(libro).toEqual(inactivo);
      });

      const req = httpMock.expectOne(`${apiUrl}/libros/libro-1`);
      expect(req.request.method).toBe('DELETE');
      expect(req.request.params.has('fisico')).toBeFalse();
      req.flush(inactivo);
    });

    it('deleteLibro con fisico=true debe realizar DELETE sin cuerpo de respuesta', () => {
      let resultado: unknown;
      service.deleteLibro('libro-1', true).subscribe((res) => {
        resultado = res;
      });

      const req = httpMock.expectOne(
        (r) => r.url === `${apiUrl}/libros/libro-1` && r.params.get('fisico') === 'true',
      );
      expect(req.request.method).toBe('DELETE');
      req.flush(null);

      expect(resultado).toBeNull();
    });
  });

  // ─── Miembros ─────────────────────────────────────────────────────────────

  describe('Miembros', () => {
    it('getMiembros debe realizar GET', () => {
      service.getMiembros().subscribe((miembros) => {
        expect(miembros).toEqual([mockMiembro]);
      });

      const req = httpMock.expectOne(`${apiUrl}/miembros`);
      expect(req.request.method).toBe('GET');
      req.flush([mockMiembro]);
    });

    it('createMiembro debe realizar POST', () => {
      const dto = { nombre: 'Ana García', email: 'ana@ejemplo.com' };

      service.createMiembro(dto).subscribe((miembro) => {
        expect(miembro).toEqual(mockMiembro);
      });

      const req = httpMock.expectOne(`${apiUrl}/miembros`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(dto);
      req.flush(mockMiembro);
    });

    it('updateMiembro debe realizar PUT', () => {
      const dto = { nombre: 'Ana López' };

      service.updateMiembro('miembro-1', dto).subscribe();

      const req = httpMock.expectOne(`${apiUrl}/miembros/miembro-1`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(dto);
      req.flush({ ...mockMiembro, nombre: 'Ana López' });
    });

    it('activarMiembro debe realizar PATCH', () => {
      service.activarMiembro('miembro-1').subscribe();

      const req = httpMock.expectOne(`${apiUrl}/miembros/miembro-1/activar`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});
      req.flush({ ...mockMiembro, activo: true });
    });

    it('desactivarMiembro debe realizar PATCH', () => {
      service.desactivarMiembro('miembro-1').subscribe();

      const req = httpMock.expectOne(`${apiUrl}/miembros/miembro-1/desactivar`);
      expect(req.request.method).toBe('PATCH');
      req.flush({ ...mockMiembro, activo: false });
    });
  });

  // ─── Préstamos y devoluciones ─────────────────────────────────────────────

  describe('Préstamos y devoluciones', () => {
    it('getPrestamos debe realizar GET con filtro de estado opcional', () => {
      service.getPrestamos('activo').subscribe((prestamos) => {
        expect(prestamos).toEqual([mockPrestamo]);
      });

      const req = httpMock.expectOne(
        (r) => r.url === `${apiUrl}/prestamos` && r.params.get('estado') === 'activo',
      );
      expect(req.request.method).toBe('GET');
      req.flush([mockPrestamo]);
    });

    it('registrarPrestamo debe realizar POST', () => {
      const dto = { libroId: 'libro-1', miembroId: 'miembro-1', diasPrestamo: 7 };

      service.registrarPrestamo(dto).subscribe((prestamo) => {
        expect(prestamo).toEqual(mockPrestamo);
      });

      const req = httpMock.expectOne(`${apiUrl}/prestamos`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(dto);
      req.flush(mockPrestamo);
    });

    it('getDevoluciones debe realizar GET', () => {
      service.getDevoluciones().subscribe((devoluciones) => {
        expect(devoluciones).toEqual([mockDevolucion]);
      });

      const req = httpMock.expectOne(`${apiUrl}/devoluciones`);
      expect(req.request.method).toBe('GET');
      req.flush([mockDevolucion]);
    });

    it('registrarDevolucion debe realizar POST', () => {
      const dto = { prestamoId: 'prestamo-1', observaciones: 'Buen estado' };

      service.registrarDevolucion(dto).subscribe((devolucion) => {
        expect(devolucion).toEqual(mockDevolucion);
      });

      const req = httpMock.expectOne(`${apiUrl}/devoluciones`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(dto);
      req.flush(mockDevolucion);
    });
  });

  describe('Utilidad', () => {
    it('healthCheck debe realizar GET a /health', () => {
      const health = { status: 'ok', servicio: 'biblioteca' };

      service.healthCheck().subscribe((res) => {
        expect(res).toEqual(health);
      });

      const req = httpMock.expectOne(`${apiUrl}/health`);
      expect(req.request.method).toBe('GET');
      req.flush(health);
    });
  });
});
