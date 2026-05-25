import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BibliotecaService } from '../../services/biblioteca.service';
import type { Libro } from '@shared/interfaces';

@Component({
  selector: 'app-libro-list',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './libro-list.component.html',
  styleUrl: './libro-list.component.css',
})
export class LibroListComponent implements OnInit {
  private readonly biblioteca = inject(BibliotecaService);

  readonly libros = signal<Libro[]>([]);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly busqueda = signal('');
  readonly eliminandoId = signal<string | null>(null);

  readonly librosFiltrados = computed(() => {
    const termino = this.busqueda().trim().toLowerCase();
    if (!termino) return this.libros();

    return this.libros().filter((libro) => {
      const titulo = libro.titulo.toLowerCase();
      const isbn = (libro.isbn ?? '').toLowerCase();
      return titulo.includes(termino) || isbn.includes(termino);
    });
  });

  ngOnInit(): void {
    this.cargarLibros();
  }

  onBusqueda(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.busqueda.set(valor);
  }

  cargarLibros(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.biblioteca.getLibros(true).subscribe({
      next: (lista) => {
        this.libros.set(lista);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar los libros. Verifica que el backend esté activo.');
        this.cargando.set(false);
      },
    });
  }

  eliminarLibro(libro: Libro): void {
    const confirmar = confirm(
      `¿Desactivar "${libro.titulo}"? El libro dejará de estar disponible para préstamos.`,
    );
    if (!confirmar) return;

    this.eliminandoId.set(libro.id);
    this.biblioteca.deleteLibro(libro.id).subscribe({
      next: () => {
        this.eliminandoId.set(null);
        this.cargarLibros();
      },
      error: (err) => {
        this.eliminandoId.set(null);
        const mensaje = err?.error?.error ?? 'No se pudo eliminar el libro.';
        alert(mensaje);
      },
    });
  }

  estadoEtiqueta(libro: Libro): string {
    if (!libro.activo) return 'Inactivo';
    if (libro.cantidadDisponible === 0) return 'Agotado';
    return 'Disponible';
  }

  claseEstado(libro: Libro): string {
    if (!libro.activo) return 'badge badge--muted';
    if (libro.cantidadDisponible === 0) return 'badge badge--warn';
    return 'badge badge--ok';
  }
}
