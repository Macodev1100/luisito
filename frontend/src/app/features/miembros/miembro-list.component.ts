import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BibliotecaService } from '../../services/biblioteca.service';
import type { Miembro } from '@shared/interfaces';

@Component({
  selector: 'app-miembro-list',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './miembro-list.component.html',
  styleUrls: ['../../styles/crud-list.css'],
})
export class MiembroListComponent implements OnInit {
  private readonly biblioteca = inject(BibliotecaService);

  readonly miembros = signal<Miembro[]>([]);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly busqueda = signal('');
  readonly procesandoId = signal<string | null>(null);

  readonly miembrosFiltrados = computed(() => {
    const termino = this.busqueda().trim().toLowerCase();
    if (!termino) return this.miembros();

    return this.miembros().filter((m) => {
      const nombre = m.nombre.toLowerCase();
      const email = m.email.toLowerCase();
      return nombre.includes(termino) || email.includes(termino);
    });
  });

  ngOnInit(): void {
    this.cargarMiembros();
  }

  onBusqueda(event: Event): void {
    this.busqueda.set((event.target as HTMLInputElement).value);
  }

  cargarMiembros(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.biblioteca.getMiembros(true).subscribe({
      next: (lista) => {
        this.miembros.set(lista);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar los miembros.');
        this.cargando.set(false);
      },
    });
  }

  desactivar(miembro: Miembro): void {
    if (
      !confirm(`¿Desactivar a "${miembro.nombre}"? No podrá recibir nuevos préstamos.`)
    ) {
      return;
    }
    this.procesandoId.set(miembro.id);
    this.biblioteca.desactivarMiembro(miembro.id).subscribe({
      next: () => {
        this.procesandoId.set(null);
        this.cargarMiembros();
      },
      error: (err) => {
        this.procesandoId.set(null);
        alert(err?.error?.error ?? 'No se pudo desactivar el miembro.');
      },
    });
  }

  activar(miembro: Miembro): void {
    this.procesandoId.set(miembro.id);
    this.biblioteca.activarMiembro(miembro.id).subscribe({
      next: () => {
        this.procesandoId.set(null);
        this.cargarMiembros();
      },
      error: (err) => {
        this.procesandoId.set(null);
        alert(err?.error?.error ?? 'No se pudo activar el miembro.');
      },
    });
  }

  estadoEtiqueta(miembro: Miembro): string {
    return miembro.activo ? 'Activo' : 'Inactivo';
  }

  claseEstado(miembro: Miembro): string {
    return miembro.activo ? 'badge badge--ok' : 'badge badge--muted';
  }
}
