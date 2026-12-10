import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth.service';
import { Shell } from './layout/shell';

const canCreate = roleGuard('ADMIN', 'LEADER');

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login').then((m) => m.LoginPage) },
  { path: 'register', loadComponent: () => import('./pages/register').then((m) => m.RegisterPage) },
  { path: 'forgot-password', loadComponent: () => import('./pages/forgot-password').then((m) => m.ForgotPasswordPage) },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard').then((m) => m.DashboardPage) },
      { path: 'projects', loadComponent: () => import('./pages/projects-list').then((m) => m.ProjectsListPage) },
      { path: 'projects/new', canActivate: [canCreate], loadComponent: () => import('./pages/project-form').then((m) => m.ProjectFormPage) },
      { path: 'projects/:id', loadComponent: () => import('./pages/project-detail').then((m) => m.ProjectDetailPage) },
      { path: 'projects/:id/edit', canActivate: [canCreate], loadComponent: () => import('./pages/project-form').then((m) => m.ProjectFormPage) },
      { path: 'tasks', loadComponent: () => import('./pages/tasks-list').then((m) => m.TasksListPage) },
      { path: 'tasks/new', canActivate: [canCreate], loadComponent: () => import('./pages/task-form').then((m) => m.TaskFormPage) },
      { path: 'tasks/:id', loadComponent: () => import('./pages/task-detail').then((m) => m.TaskDetailPage) },
      { path: 'tasks/:id/edit', canActivate: [canCreate], loadComponent: () => import('./pages/task-form').then((m) => m.TaskFormPage) },
      { path: 'users', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/users').then((m) => m.UsersPage) },
      { path: '**', loadComponent: () => import('./pages/not-found').then((m) => m.NotFoundPage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
