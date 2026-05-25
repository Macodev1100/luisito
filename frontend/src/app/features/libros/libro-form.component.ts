import { Component, OnInit, inject, signal } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BibliotecaService } from '../../services/biblioteca.service';
import type { Libro } from '@shared/interfaces';
import { isbnFormatoValidator, isbnUnicoValidator } from './libro-form.validators';

@Component({
  selector: 'app-libro-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './libro-form.component.html',
  styleUrl: './libro-form.component.css',
})
export class LibroFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly biblioteca = inject(BibliotecaService);

  readonly modoEdicion = signal(false);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);

  private libroId: string | null = null;
  private librosExistentes: Libro[] = [];
  private prestadosActuales = 0;

  readonly form = this.fb.group({
    titulo: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    autor: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    isbn: [''],
    cantidadTotal: [
      1,
      [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)],
    ],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.libroId = id;
    this.modoEdicion.set(!!id);

    this.cargando.set(true);
    this.biblioteca.getLibros(true).subscribe({
      next: (libros) => {
        this.librosExistentes = libros;
        this.configurarValidacionIsbn();

        if (id) {
          this.cargarLibro(id);
        } else {
          this.cargando.set(false);
        }
      },
      error: () => {
        this.error.set('No se pudo cargar el catálogo para validar el ISBN.');
        this.cargando.set(false);
      },
    });
  }

  get tituloPagina(): string {
    return this.modoEdicion() ? 'Editar libro' : 'Registrar nuevo libro';
  }

  enviar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { titulo, autor, isbn, cantidadTotal } = this.form.getRawValue();
    const isbnLimpio = isbn.trim() || undefined;

    this.guardando.set(true);
    this.error.set(null);

    if (this.modoEdicion() && this.libroId) {
      this.biblioteca
        .updateLibro(this.libroId, {
          titulo: titulo.trim(),
          autor: autor.trim(),
          isbn: isbnLimpio,
          cantidadTotal,
        })
        .subscribe({
          next: () => this.navegarAlListado(),
          error: (err) => this.manejarErrorGuardado(err),
        });
    } else {
      this.biblioteca
        .createLibro({
          titulo: titulo.trim(),
          autor: autor.trim(),
          isbn: isbnLimpio,
          cantidadTotal,
        })
        .subscribe({
          next: () => this.navegarAlListado(),
          error: (err) => this.manejarErrorGuardado(err),
        });
    }
  }

  cancelar(): void {
    this.navegarAlListado();
  }

  mensajeError(campo: 'titulo' | 'autor' | 'isbn' | 'cantidadTotal'): string | null {
    const control = this.form.controls[campo];
    if (!control.touched && !control.dirty) return null;
    if (!control.errors) return null;

    const errores = control.errors;
    if (errores['required']) return 'Este campo es obligatorio.';
    if (errores['minlength']) {
      const min = errores['minlength'].requiredLength;
      return `Mínimo ${min} caracteres.`;
    }
    if (errores['maxlength']) {
      const max = errores['maxlength'].requiredLength;
      return `Máximo ${max} caracteres.`;
    }
    if (errores['min']) {
      return `El valor mínimo es ${errores['min'].min}.`;
    }
    if (errores['pattern']) return 'Debe ser un número entero.';
    if (errores['isbnFormato']) {
      return 'ISBN inválido. Use 10 o 13 dígitos (ISBN-10 puede terminar en X).';
    }
    if (errores['isbnDuplicado']) return 'Este ISBN ya está registrado en otro libro.';
    return 'Valor no válido.';
  }

  private cargarLibro(id: string): void {
    this.biblioteca.getLibro(id).subscribe({
      next: (libro) => {
        this.prestadosActuales = libro.cantidadTotal - libro.cantidadDisponible;
        this.form.patchValue({
          titulo: libro.titulo,
          autor: libro.autor,
          isbn: libro.isbn ?? '',
          cantidadTotal: libro.cantidadTotal,
        });
        this.actualizarMinimoCantidad();
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('Libro no encontrado.');
        this.cargando.set(false);
      },
    });
  }

  private configurarValidacionIsbn(): void {
    const isbnControl = this.form.controls.isbn;
    isbnControl.setValidators([
      isbnFormatoValidator(),
      isbnUnicoValidator(
        () =>
          this.librosExistentes
            .filter((l) => !!l.isbn)
            .map((l) => ({ isbn: l.isbn!, id: l.id })),
        this.libroId ?? undefined,
      ),
    ]);
    isbnControl.updateValueAndValidity();
  }

  private actualizarMinimoCantidad(): void {
    const control = this.form.controls.cantidadTotal;
    const minimo = this.prestadosActuales;
    control.setValidators([
      Validators.required,
      Validators.min(minimo),
      Validators.pattern(/^\d+$/),
    ]);
    control.updateValueAndValidity();
  }

  private manejarErrorGuardado(err: { error?: { error?: string } }): void {
    this.guardando.set(false);
    this.error.set(err?.error?.error ?? 'No se pudo guardar el libro.');
  }

  private navegarAlListado(): void {
    this.router.navigate(['/libros']);
  }
}
