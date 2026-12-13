import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth.guards';

const placeholder = () =>
  import('./shared/placeholder/placeholder-page').then((m) => m.PlaceholderPage);
const errorPage = () => import('./features/errors/error-page').then((m) => m.ErrorPage);
const notFound = {
  code: '404',
  heading: 'Page not found',
  message: 'The page you are looking for does not exist or has moved.',
};

export const routes: Routes = [
  // Auth pages have their own two-panel layout, outside the shell.
  // The base address shows the login page to visitors; logged-in users go to /home.
  {
    path: '',
    pathMatch: 'full',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
    title: 'Log in | Indlela STEM',
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
    title: 'Log in | Indlela STEM',
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register/register').then((m) => m.Register),
    title: 'Register | Indlela STEM',
  },
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
    title: 'Forgot password | Indlela STEM',
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password').then((m) => m.ResetPassword),
    title: 'Reset password | Indlela STEM',
  },

  // Everything else sits inside the shell (nav bar, account menu, footer).
  {
    path: '',
    loadComponent: () => import('./core/layout/shell').then((m) => m.Shell),
    children: [
      {
        path: 'home',
        canActivate: [authGuard],
        loadComponent: () => import('./features/home/home').then((m) => m.Home),
        title: 'Home | Indlela STEM',
      },
      {
        path: 'institutions',
        loadComponent: placeholder,
        data: { heading: 'Institutions', icon: 'account_balance' },
        title: 'Institutions | Indlela STEM',
      },
      {
        path: 'tests',
        canActivate: [authGuard],
        loadComponent: placeholder,
        data: { heading: 'Test yourself', icon: 'quiz' },
        title: 'Test yourself | Indlela STEM',
      },
      {
        path: 'grading',
        canActivate: [authGuard],
        loadComponent: placeholder,
        data: { heading: 'Grading', icon: 'grading' },
        title: 'Grading | Indlela STEM',
      },
      {
        path: 'account',
        canActivate: [authGuard],
        loadComponent: placeholder,
        data: { heading: 'Account', icon: 'person' },
        title: 'Account | Indlela STEM',
      },
      {
        path: 'admin',
        canActivate: [adminGuard],
        children: [
          {
            path: 'stats',
            loadComponent: placeholder,
            data: { heading: 'Stats', icon: 'insights' },
            title: 'Stats | Indlela STEM',
          },
          {
            path: 'qa',
            loadComponent: placeholder,
            data: { heading: 'Q and A', icon: 'edit_note' },
            title: 'Q and A | Indlela STEM',
          },
          { path: '', pathMatch: 'full', redirectTo: 'qa' },
        ],
      },
      {
        path: '403',
        loadComponent: errorPage,
        data: {
          code: '403',
          heading: 'Access denied',
          message: 'You do not have permission to open this page.',
        },
        title: 'Access denied | Indlela STEM',
      },
      {
        path: '404',
        loadComponent: errorPage,
        data: notFound,
        title: 'Page not found | Indlela STEM',
      },
      { path: '**', loadComponent: errorPage, data: notFound, title: 'Page not found | Indlela STEM' },
    ],
  },
];
