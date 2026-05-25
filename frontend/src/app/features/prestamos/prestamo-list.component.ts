import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BibliotecaService } from '../../services/biblioteca.service';
import type { EstadoPrestamo, Libro, Miembro, Prestamo } from '@shared/interfaces';

@Component({
  selector: 'app-prestamo-list',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './prestamo-list.component.html',
  styleUrls: ['../../styles/crud-list.css'],
})
export class PrestamoListComponent implements OnInit {
  private readonly biblioteca = inject(BibliotecaService);

  readonly prestamos = signal<Prestamo[]>([]);
  readonly libros = signal<Libro[]>([]);
  readonly miembros = signal<Miembro[]>([]);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly filtroEstado = signal<EstadoPrestamo | ''>('');
  readonly devolviendoId = signal<string | null>(null);

  readonly prestamosFiltrados = computed(() => {
    const estado = this.filtroEstado();
    if (!estado) return this.prestamos();
    return this.prestamos().filter((p) => p.estado === estado);
  });

  private readonly librosMap = computed(() => {
    const map = new Map<string, Libro>();
    for (const l of this.libros()) map.set(l.id, l);
    return map;
  });

  private readonly miembrosMap = computed(() => {
    const map = new Map<string, Miembro>();
    for (const m of this.miembros()) map.set(m.id, m);
    return map;
  });

  ngOnInit(): void {
    this.cargarDatos();
  }

  onFiltroEstado(event: Event): void {
    const valor = (event.target as HTMLSelectElement).value as EstadoPrestamo | '';
    this.filtroEstado.set(valor);
  }

  cargarDatos(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.biblioteca.getLibros(true).subscribe({
      next: (libros) => {
        this.libros.set(libros);
        this.biblioteca.getMiembros(true).subscribe({
          next: (miembros) => {
            this.miembros.set(miembros);
            this.biblioteca.getPrestamos().subscribe({
              next: (prestamos) => {
                this.prestamos.set(prestamos);
                this.cargando.set(false);
              },
              error: () => this.falloCarga('No se pudieron cargar los préstamos.'),
            });
          },
          error: () => this.falloCarga('No se pudieron cargar los miembros.'),
        });
      },
      error: () => this.falloCarga('No se pudieron cargar los libros.'),
    });
  }

  nombreLibro(libroId: string): string {
    return this.librosMap().get(libroId)?.titulo ?? libroId;
  }

  nombreMiembro(miembroId: string): string {
    return this.miembrosMap().get(miembroId)?.nombre ?? miembroId;
  }

  formatoFecha(iso: string): string {
    return new Date(iso).toLocaleDateString('es-ES');
  }

  claseEstado(estado: EstadoPrestamo): string {
    switch (estado) {
      case 'activo':
        return 'badge badge--info';
      case 'devuelto':
        return 'badge badge--ok';
      default:
        return 'badge badge--warn';
    }
  }

  registrarDevolucion(prestamo: Prestamo): void {
    if (!confirm('¿Registrar devolución de este préstamo?')) return;

    this.devolviendoId.set(prestamo.id);
    this.biblioteca.registrarDevolucion({ prestamoId: prestamo.id }).subscribe({
      next: () => {
        this.devolviendoId.set(null);
        this.cargarDatos();
      },
      error: (err) => {
        this.devolviendoId.set(null);
        alert(err?.error?.error ?? 'No se pudo registrar la devolución.');
      },
    });
  }

  private falloCarga(mensaje: string): void {
    this.error.set(mensaje);
    this.cargando.set(false);
  }
}
