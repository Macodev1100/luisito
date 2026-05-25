import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LibroFormComponent } from './libro-form.component';
import { BibliotecaService } from '../../services/biblioteca.service';
import type { Libro } from '@shared/interfaces';

describe('LibroFormComponent', () => {
  let component: LibroFormComponent;
  let fixture: ComponentFixture<LibroFormComponent>;
  let bibliotecaSpy: jasmine.SpyObj<BibliotecaService>;
  let navigateSpy: jasmine.Spy;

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

  beforeEach(async () => {
    bibliotecaSpy = jasmine.createSpyObj<BibliotecaService>('BibliotecaService', [
      'getLibros',
      'getLibro',
      'createLibro',
      'updateLibro',
    ]);
    bibliotecaSpy.getLibros.and.returnValue(of([]));
    bibliotecaSpy.createLibro.and.returnValue(of(mockLibro));
    bibliotecaSpy.updateLibro.and.returnValue(of(mockLibro));

    await TestBed.configureTestingModule({
      imports: [LibroFormComponent],
      providers: [
        provideRouter([]),
        { provide: BibliotecaService, useValue: bibliotecaSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (_key: string) => null,
              },
            },
          },
        },
      ],
    }).compileComponents();

    navigateSpy = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);

    fixture = TestBed.createComponent(LibroFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crearse en modo registro (sin id en ruta)', () => {
    expect(component).toBeTruthy();
    expect(component.modoEdicion()).toBeFalse();
    expect(bibliotecaSpy.getLibros).toHaveBeenCalledWith(true);
  });

  it('debe ser inválido si los campos obligatorios están vacíos', () => {
    component.form.patchValue({
      titulo: '',
      autor: '',
      isbn: '',
      cantidadTotal: 1,
    });
    component.form.markAllAsTouched();
    fixture.detectChanges();

    expect(component.form.invalid).toBeTrue();
    expect(component.form.controls.titulo.hasError('required')).toBeTrue();
    expect(component.form.controls.autor.hasError('required')).toBeTrue();

    const submitBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    );
    expect(submitBtn.disabled).toBeTrue();
  });

  it('no debe llamar a createLibro si el formulario es inválido al enviar', () => {
    component.form.patchValue({ titulo: '', autor: '', cantidadTotal: 1 });
    component.enviar();

    expect(bibliotecaSpy.createLibro).not.toHaveBeenCalled();
    expect(bibliotecaSpy.updateLibro).not.toHaveBeenCalled();
  });

  it('debe llamar a createLibro cuando el formulario es válido y se hace clic en enviar', () => {
    component.form.patchValue({
      titulo: ' 1984 ',
      autor: ' George Orwell ',
      isbn: '',
      cantidadTotal: 5,
    });
    component.form.updateValueAndValidity();
    fixture.detectChanges();

    const submitBtn = fixture.debugElement.query(By.css('button[type="submit"]'));
    expect(submitBtn.nativeElement.disabled).toBeFalse();

    submitBtn.nativeElement.click();
    fixture.detectChanges();

    expect(bibliotecaSpy.createLibro).toHaveBeenCalledOnceWith({
      titulo: '1984',
      autor: 'George Orwell',
      isbn: undefined,
      cantidadTotal: 5,
    });
    expect(navigateSpy).toHaveBeenCalledWith(['/libros']);
  });

  it('debe mostrar mensaje de error para título requerido tras tocar el campo', () => {
    const tituloControl = component.form.controls.titulo;
    tituloControl.markAsTouched();
    fixture.detectChanges();

    expect(component.mensajeError('titulo')).toBe('Este campo es obligatorio.');
  });

  describe('modo edición', () => {
    beforeEach(async () => {
      TestBed.resetTestingModule();

      bibliotecaSpy = jasmine.createSpyObj<BibliotecaService>('BibliotecaService', [
        'getLibros',
        'getLibro',
        'createLibro',
        'updateLibro',
      ]);
      bibliotecaSpy.getLibros.and.returnValue(of([]));
      bibliotecaSpy.getLibro.and.returnValue(of(mockLibro));
      bibliotecaSpy.updateLibro.and.returnValue(of(mockLibro));

      await TestBed.configureTestingModule({
        imports: [LibroFormComponent],
        providers: [
          provideRouter([]),
          { provide: BibliotecaService, useValue: bibliotecaSpy },
          {
            provide: ActivatedRoute,
            useValue: {
              snapshot: {
                paramMap: {
                  get: (key: string) => (key === 'id' ? 'libro-1' : null),
                },
              },
            },
          },
        ],
      }).compileComponents();

      navigateSpy = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);

      fixture = TestBed.createComponent(LibroFormComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('debe cargar el libro y llamar a updateLibro al guardar', () => {
      expect(component.modoEdicion()).toBeTrue();
      expect(bibliotecaSpy.getLibro).toHaveBeenCalledWith('libro-1');
      expect(component.form.controls.titulo.value).toBe('1984');

      component.form.patchValue({ titulo: '1984 - Edición especial', cantidadTotal: 4 });
      fixture.detectChanges();

      const submitBtn = fixture.debugElement.query(By.css('button[type="submit"]'));
      submitBtn.nativeElement.click();
      fixture.detectChanges();

      expect(bibliotecaSpy.updateLibro).toHaveBeenCalledOnceWith('libro-1', {
        titulo: '1984 - Edición especial',
        autor: 'George Orwell',
        isbn: '9780451524935',
        cantidadTotal: 4,
      });
      expect(bibliotecaSpy.createLibro).not.toHaveBeenCalled();
      expect(navigateSpy).toHaveBeenCalledWith(['/libros']);
    });
  });
});
