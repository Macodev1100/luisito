import { Component, OnInit, inject, signal } from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BibliotecaService } from '../../services/biblioteca.service';

@Component({
  selector: 'app-miembro-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './miembro-form.component.html',
  styleUrls: ['../../styles/crud-form.css'],
})
export class MiembroFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly biblioteca = inject(BibliotecaService);

  readonly modoEdicion = signal(false);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);

  private miembroId: string | null = null;

  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    telefono: ['', Validators.maxLength(20)],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.miembroId = id;
    this.modoEdicion.set(!!id);

    if (id) {
      this.cargando.set(true);
      this.biblioteca.getMiembro(id).subscribe({
        next: (m) => {
          this.form.patchValue({
            nombre: m.nombre,
            email: m.email,
            telefono: m.telefono ?? '',
          });
          this.cargando.set(false);
        },
        error: () => {
          this.error.set('Miembro no encontrado.');
          this.cargando.set(false);
        },
      });
    }
  }

  get tituloPagina(): string {
    return this.modoEdicion() ? 'Editar miembro' : 'Registrar miembro';
  }

  enviar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { nombre, email, telefono } = this.form.getRawValue();
    const dto = {
      nombre: nombre.trim(),
      email: email.trim(),
      telefono: telefono.trim() || undefined,
    };

    this.guardando.set(true);
    this.error.set(null);

    const req =
      this.modoEdicion() && this.miembroId
        ? this.biblioteca.updateMiembro(this.miembroId, dto)
        : this.biblioteca.createMiembro(dto);

    req.subscribe({
      next: () => this.router.navigate(['/miembros']),
      error: (err) => {
        this.guardando.set(false);
        this.error.set(err?.error?.error ?? 'No se pudo guardar el miembro.');
      },
    });
  }

  cancelar(): void {
    this.router.navigate(['/miembros']);
  }

  mensajeError(campo: 'nombre' | 'email' | 'telefono'): string | null {
    const control = this.form.controls[campo];
    if (!control.touched && !control.dirty) return null;
    if (!control.errors) return null;
    if (control.errors['required']) return 'Este campo es obligatorio.';
    if (control.errors['email']) return 'Email no válido.';
    if (control.errors['minlength']) {
      return `Mínimo ${control.errors['minlength'].requiredLength} caracteres.`;
    }
    return 'Valor no válido.';
  }
}
