import { v4 as uuidv4 } from 'uuid';
import type {
  ActualizarLibroDTO,
  ActualizarMiembroDTO,
  CrearLibroDTO,
  CrearMiembroDTO,
  Devolucion,
  Libro,
  Miembro,
  Prestamo,
  RegistrarDevolucionDTO,
  RegistrarPrestamoDTO,
  Resultado,
} from '../../shared/interfaces';

const DIAS_PRESTAMO_DEFAULT = 14;

export class BibliotecaService {
  private readonly libros = new Map<string, Libro>();
  private readonly miembros = new Map<string, Miembro>();
  private readonly prestamos = new Map<string, Prestamo>();
  private readonly devoluciones = new Map<string, Devolucion>();

  // ─── Libros ───────────────────────────────────────────────────────────────

  crearLibro(dto: CrearLibroDTO): Resultado<Libro> {
    const validacion = this.validarCantidad(dto.cantidadTotal);
    if (!validacion.ok) return validacion;

    const ahora = new Date().toISOString();
    const libro: Libro = {
      id: uuidv4(),
      titulo: dto.titulo.trim(),
      autor: dto.autor.trim(),
      isbn: dto.isbn?.trim(),
      cantidadDisponible: dto.cantidadTotal,
      cantidadTotal: dto.cantidadTotal,
      activo: true,
      createdAt: ahora,
      updatedAt: ahora,
    };

    this.libros.set(libro.id, libro);
    return { ok: true, data: libro };
  }

  obtenerLibros(incluirInactivos = false): Libro[] {
    return [...this.libros.values()].filter(
      (l) => incluirInactivos || l.activo,
    );
  }

  obtenerLibroPorId(id: string): Resultado<Libro> {
    const libro = this.libros.get(id);
    if (!libro) {
      return { ok: false, error: 'Libro no encontrado', codigo: 'NO_ENCONTRADO' };
    }
    return { ok: true, data: libro };
  }

  actualizarLibro(id: string, dto: ActualizarLibroDTO): Resultado<Libro> {
    const existente = this.obtenerLibroPorId(id);
    if (!existente.ok) return existente;

    const libro = existente.data;
    if (!libro.activo) {
      return { ok: false, error: 'No se puede actualizar un libro inactivo', codigo: 'VALIDACION' };
    }

    if (dto.cantidadTotal !== undefined) {
      const validacion = this.validarCantidad(dto.cantidadTotal);
      if (!validacion.ok) return validacion;

      const prestados = libro.cantidadTotal - libro.cantidadDisponible;
      if (dto.cantidadTotal < prestados) {
        return {
          ok: false,
          error: `La cantidad total no puede ser menor que los ejemplares prestados (${prestados})`,
          codigo: 'VALIDACION',
        };
      }
      libro.cantidadTotal = dto.cantidadTotal;
      libro.cantidadDisponible = dto.cantidadTotal - prestados;
    }

    if (dto.titulo !== undefined) libro.titulo = dto.titulo.trim();
    if (dto.autor !== undefined) libro.autor = dto.autor.trim();
    if (dto.isbn !== undefined) libro.isbn = dto.isbn.trim();
    libro.updatedAt = new Date().toISOString();

    this.libros.set(id, libro);
    return { ok: true, data: libro };
  }

  /** Soft delete: marca el libro como inactivo */
  eliminarLibro(id: string): Resultado<Libro> {
    const existente = this.obtenerLibroPorId(id);
    if (!existente.ok) return existente;

    const libro = existente.data;
    const prestamosActivos = [...this.prestamos.values()].filter(
      (p) => p.libroId === id && p.estado === 'activo',
    );

    if (prestamosActivos.length > 0) {
      return {
        ok: false,
        error: 'No se puede eliminar un libro con préstamos activos',
        codigo: 'CONFLICTO',
      };
    }

    libro.activo = false;
    libro.updatedAt = new Date().toISOString();
    this.libros.set(id, libro);
    return { ok: true, data: libro };
  }

  /** Eliminación física del registro */
  eliminarLibroFisico(id: string): Resultado<void> {
    const existente = this.obtenerLibroPorId(id);
    if (!existente.ok) return existente;

    const tienePrestamos = [...this.prestamos.values()].some((p) => p.libroId === id);
    if (tienePrestamos) {
      return {
        ok: false,
        error: 'No se puede eliminar físicamente un libro con historial de préstamos',
        codigo: 'CONFLICTO',
      };
    }

    this.libros.delete(id);
    return { ok: true, data: undefined };
  }

  // ─── Miembros ─────────────────────────────────────────────────────────────

  crearMiembro(dto: CrearMiembroDTO): Resultado<Miembro> {
    const email = dto.email.trim().toLowerCase();
    const duplicado = [...this.miembros.values()].find(
      (m) => m.email === email && m.activo,
    );
    if (duplicado) {
      return { ok: false, error: 'Ya existe un miembro activo con ese email', codigo: 'CONFLICTO' };
    }

    const ahora = new Date().toISOString();
    const miembro: Miembro = {
      id: uuidv4(),
      nombre: dto.nombre.trim(),
      email,
      telefono: dto.telefono?.trim(),
      activo: true,
      createdAt: ahora,
      updatedAt: ahora,
    };

    this.miembros.set(miembro.id, miembro);
    return { ok: true, data: miembro };
  }

  obtenerMiembros(incluirInactivos = false): Miembro[] {
    return [...this.miembros.values()].filter(
      (m) => incluirInactivos || m.activo,
    );
  }

  obtenerMiembroPorId(id: string): Resultado<Miembro> {
    const miembro = this.miembros.get(id);
    if (!miembro) {
      return { ok: false, error: 'Miembro no encontrado', codigo: 'NO_ENCONTRADO' };
    }
    return { ok: true, data: miembro };
  }

  actualizarMiembro(id: string, dto: ActualizarMiembroDTO): Resultado<Miembro> {
    const existente = this.obtenerMiembroPorId(id);
    if (!existente.ok) return existente;

    const miembro = existente.data;

    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      const duplicado = [...this.miembros.values()].find(
        (m) => m.id !== id && m.email === email && m.activo,
      );
      if (duplicado) {
        return { ok: false, error: 'Ya existe un miembro activo con ese email', codigo: 'CONFLICTO' };
      }
      miembro.email = email;
    }

    if (dto.nombre !== undefined) miembro.nombre = dto.nombre.trim();
    if (dto.telefono !== undefined) miembro.telefono = dto.telefono.trim();
    miembro.updatedAt = new Date().toISOString();

    this.miembros.set(id, miembro);
    return { ok: true, data: miembro };
  }

  activarMiembro(id: string): Resultado<Miembro> {
    return this.cambiarEstadoMiembro(id, true);
  }

  desactivarMiembro(id: string): Resultado<Miembro> {
    const prestamosActivos = [...this.prestamos.values()].filter(
      (p) => p.miembroId === id && p.estado === 'activo',
    );
    if (prestamosActivos.length > 0) {
      return {
        ok: false,
        error: 'No se puede desactivar un miembro con préstamos activos',
        codigo: 'CONFLICTO',
      };
    }
    return this.cambiarEstadoMiembro(id, false);
  }

  // ─── Préstamos y devoluciones ─────────────────────────────────────────────

  registrarPrestamo(dto: RegistrarPrestamoDTO): Resultado<Prestamo> {
    const libroResult = this.obtenerLibroPorId(dto.libroId);
    if (!libroResult.ok) return libroResult;

    const miembroResult = this.obtenerMiembroPorId(dto.miembroId);
    if (!miembroResult.ok) return miembroResult;

    const libro = libroResult.data;
    const miembro = miembroResult.data;

    if (!libro.activo) {
      return { ok: false, error: 'El libro no está disponible (inactivo)', codigo: 'VALIDACION' };
    }
    if (libro.cantidadDisponible <= 0) {
      return { ok: false, error: 'No hay ejemplares disponibles del libro', codigo: 'VALIDACION' };
    }
    if (!miembro.activo) {
      return { ok: false, error: 'El miembro no está activo', codigo: 'VALIDACION' };
    }

    const dias = dto.diasPrestamo ?? DIAS_PRESTAMO_DEFAULT;
    if (dias <= 0) {
      return { ok: false, error: 'Los días de préstamo deben ser mayores a 0', codigo: 'VALIDACION' };
    }

    const ahora = new Date();
    const fechaPrestamo = ahora.toISOString();
    const fechaVencimiento = new Date(
      ahora.getTime() + dias * 24 * 60 * 60 * 1000,
    ).toISOString();

    const prestamo: Prestamo = {
      id: uuidv4(),
      libroId: dto.libroId,
      miembroId: dto.miembroId,
      fechaPrestamo,
      fechaVencimiento,
      estado: 'activo',
      createdAt: fechaPrestamo,
      updatedAt: fechaPrestamo,
    };

    libro.cantidadDisponible -= 1;
    libro.updatedAt = fechaPrestamo;
    this.libros.set(libro.id, libro);
    this.prestamos.set(prestamo.id, prestamo);

    return { ok: true, data: prestamo };
  }

  obtenerPrestamos(estado?: Prestamo['estado']): Prestamo[] {
    const lista = [...this.prestamos.values()];
    return estado ? lista.filter((p) => p.estado === estado) : lista;
  }

  obtenerPrestamoPorId(id: string): Resultado<Prestamo> {
    const prestamo = this.prestamos.get(id);
    if (!prestamo) {
      return { ok: false, error: 'Préstamo no encontrado', codigo: 'NO_ENCONTRADO' };
    }
    return { ok: true, data: prestamo };
  }

  registrarDevolucion(dto: RegistrarDevolucionDTO): Resultado<Devolucion> {
    const prestamoResult = this.obtenerPrestamoPorId(dto.prestamoId);
    if (!prestamoResult.ok) return prestamoResult;

    const prestamo = prestamoResult.data;
    if (prestamo.estado === 'devuelto') {
      return { ok: false, error: 'El préstamo ya fue devuelto', codigo: 'CONFLICTO' };
    }

    const libroResult = this.obtenerLibroPorId(prestamo.libroId);
    if (!libroResult.ok) return libroResult;

    const ahora = new Date().toISOString();
    const devolucion: Devolucion = {
      id: uuidv4(),
      prestamoId: prestamo.id,
      libroId: prestamo.libroId,
      miembroId: prestamo.miembroId,
      fechaDevolucion: ahora,
      observaciones: dto.observaciones?.trim(),
      createdAt: ahora,
    };

    prestamo.estado = 'devuelto';
    prestamo.updatedAt = ahora;

    const libro = libroResult.data;
    libro.cantidadDisponible += 1;
    libro.updatedAt = ahora;

    this.prestamos.set(prestamo.id, prestamo);
    this.libros.set(libro.id, libro);
    this.devoluciones.set(devolucion.id, devolucion);

    return { ok: true, data: devolucion };
  }

  obtenerDevoluciones(): Devolucion[] {
    return [...this.devoluciones.values()];
  }

  // ─── Helpers privados ───────────────────────────────────────────────────────

  private cambiarEstadoMiembro(id: string, activo: boolean): Resultado<Miembro> {
    const existente = this.obtenerMiembroPorId(id);
    if (!existente.ok) return existente;

    const miembro = existente.data;
    miembro.activo = activo;
    miembro.updatedAt = new Date().toISOString();
    this.miembros.set(id, miembro);
    return { ok: true, data: miembro };
  }

  private validarCantidad(cantidad: number): Resultado<void> {
    if (!Number.isInteger(cantidad) || cantidad < 0) {
      return {
        ok: false,
        error: 'La cantidad debe ser un entero mayor o igual a 0',
        codigo: 'VALIDACION',
      };
    }
    return { ok: true, data: undefined };
  }
}
