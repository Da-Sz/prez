import { Routes } from '@angular/router';

/** Route stubs only — real screens arrive in I-09 through I-17 / Phase 2. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'library' },
  {
    path: 'login',
    title: 'Prez · Sign in',
    loadComponent: () => import('./routes/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'library',
    title: 'Prez · Library',
    loadComponent: () => import('./routes/library.component').then((m) => m.LibraryComponent),
  },
  {
    path: 'editor/:deckId',
    title: 'Prez · Editor',
    loadComponent: () => import('./routes/editor.component').then((m) => m.EditorComponent),
  },
  {
    path: 'present/:code',
    title: 'Prez · Present',
    loadComponent: () => import('./routes/present.component').then((m) => m.PresentComponent),
  },
  {
    path: 'join/:code',
    title: 'Prez · Join',
    loadComponent: () => import('./routes/join.component').then((m) => m.JoinComponent),
  },
  {
    path: 'history',
    title: 'Prez · History',
    loadComponent: () => import('./routes/history.component').then((m) => m.HistoryComponent),
  },
  { path: '**', redirectTo: 'library' },
];
