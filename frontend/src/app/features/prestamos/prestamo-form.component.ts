import { Component, OnInit, inject, signal } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BibliotecaService } from '../../services/biblioteca.service';
import type { Libro, Miembro } from '@shared/interfaces';

@Component({
  selector: 'app-prestamo-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './prestamo-form.component.html',
  styleUrls: ['../../styles/crud-form.css'],
})
export class PrestamoFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly biblioteca = inject(BibliotecaService);

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);
  readonly librosDisponibles = signal<Libro[]>([]);
  readonly miembrosActivos = signal<Miembro[]>([]);

  readonly form = this.fb.group({
    libroId: ['', Validators.required],
    miembroId: ['', Validators.required],
    diasPrestamo: [14, [Validators.required, Validators.min(1), Validators.max(90)]],
  });

  ngOnInit(): void {
    this.biblioteca.getLibros().subscribe({
      next: (libros) => {
        this.librosDisponibles.set(
          libros.filter((l) => l.activo && l.cantidadDisponible > 0),
        );
        this.biblioteca.getMiembros().subscribe({
          next: (miembros) => {
            this.miembrosActivos.set(miembros.filter((m) => m.activo));
            this.cargando.set(false);
            if (this.librosDisponibles().length === 0 || this.miembrosActivos().length === 0) {
              this.error.set(
                'Se requiere al menos un libro disponible y un miembro activo para registrar un préstamo.',
              );
            }
          },
          error: () => this.error.set('No se pudieron cargar los miembros.'),
        });
      },
      error: () => this.error.set('No se pudieron cargar los libros.'),
    });
  }

  enviar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { libroId, miembroId, diasPrestamo } = this.form.getRawValue();
    this.guardando.set(true);
    this.error.set(null);

    this.biblioteca.registrarPrestamo({ libroId, miembroId, diasPrestamo }).subscribe({
      next: () => this.router.navigate(['/prestamos']),
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.error ?? 'No se pudo registrar el préstamo.');
      },
    });
  }

  cancelar(): void {
    this.router.navigate(['/prestamos']);
  }
}
