import { Routes } from '@angular/router';

import { LibroFormComponent } from './features/libros/libro-form.component';

import { LibroListComponent } from './features/libros/libro-list.component';

import { MiembroFormComponent } from './features/miembros/miembro-form.component';

import { MiembroListComponent } from './features/miembros/miembro-list.component';

import { PrestamoFormComponent } from './features/prestamos/prestamo-form.component';

import { PrestamoListComponent } from './features/prestamos/prestamo-list.component';



export const routes: Routes = [

  { path: '', pathMatch: 'full', redirectTo: 'libros' },

  {

    path: 'libros',

    children: [

      { path: '', component: LibroListComponent, title: 'Libros | Biblioteca' },

      { path: 'nuevo', component: LibroFormComponent, title: 'Nuevo libro | Biblioteca' },

      { path: ':id/editar', component: LibroFormComponent, title: 'Editar libro | Biblioteca' },

    ],

  },

  {

    path: 'miembros',

    children: [

      { path: '', component: MiembroListComponent, title: 'Miembros | Biblioteca' },

      { path: 'nuevo', component: MiembroFormComponent, title: 'Nuevo miembro | Biblioteca' },

      { path: ':id/editar', component: MiembroFormComponent, title: 'Editar miembro | Biblioteca' },

    ],

  },

  {

    path: 'prestamos',

    children: [

      { path: '', component: PrestamoListComponent, title: 'Préstamos | Biblioteca' },

      { path: 'nuevo', component: PrestamoFormComponent, title: 'Nuevo préstamo | Biblioteca' },

    ],

  },

  { path: '**', redirectTo: 'libros' },

];


