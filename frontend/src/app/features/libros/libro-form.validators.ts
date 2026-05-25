import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Normaliza ISBN eliminando guiones y espacios. */
export function normalizarIsbn(valor: string): string {
  return valor.replace(/[-\s]/g, '').toUpperCase();
}

/** Valida formato ISBN-10 o ISBN-13 (campo opcional si está vacío). */
export function isbnFormatoValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = (control.value as string | null)?.trim();
    if (!raw) return null;

    const normalizado = normalizarIsbn(raw);
    const isbn13 = /^\d{13}$/.test(normalizado);
    const isbn10 = /^\d{9}[\dX]$/.test(normalizado);

    return isbn13 || isbn10 ? null : { isbnFormato: true };
  };
}

/** Comprueba que el ISBN no esté registrado en otro libro. */
export function isbnUnicoValidator(
  obtenerIsbns: () => { isbn: string; id?: string }[],
  idActual?: string,
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = (control.value as string | null)?.trim();
    if (!raw) return null;

    const normalizado = normalizarIsbn(raw);
    const duplicado = obtenerIsbns().some((item) => {
      if (!item.isbn) return false;
      if (idActual && item.id === idActual) return false;
      return normalizarIsbn(item.isbn) === normalizado;
    });

    return duplicado ? { isbnDuplicado: true } : null;
  };
}
