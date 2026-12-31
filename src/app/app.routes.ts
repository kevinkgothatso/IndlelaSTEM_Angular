import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, testYourselfGuard } from './core/auth/auth.guards';
import { NAME_LISTS } from './features/admin/reference/names/name-lists';
import { leaveGuard } from './shared/leave-guard';

const qaForm = () => import('./features/admin/qa/qa-form/qa-form').then((m) => m.QaForm);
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
        // Public, so visitors can browse the STEM fields from the nav bar (FR-FLD-01).
        path: 'home',
        loadComponent: () => import('./features/home/home').then((m) => m.Home),
        title: 'Home | Indlela STEM',
      },
      {
        path: 'fields/:slug',
        loadComponent: () =>
          import('./features/fields/field-page/field-page').then((m) => m.FieldPageComponent),
        title: 'STEM field | Indlela STEM',
      },
      {
        // FR-SPC: anyone can read the Information tab.
        path: 'specializations/:slug',
        canDeactivate: [leaveGuard],
        loadComponent: () =>
          import('./features/specializations/specialization-page/specialization-page').then(
            (m) => m.SpecializationPageComponent,
          ),
        title: 'Specialization | Indlela STEM',
      },
      {
        // FR-QUIZ: the same page, opened on the Comprehension quiz tab.
        path: 'specializations/:slug/quiz',
        canDeactivate: [leaveGuard],
        loadComponent: () =>
          import('./features/specializations/specialization-page/specialization-page').then(
            (m) => m.SpecializationPageComponent,
          ),
        data: { tab: 'quiz' },
        title: 'Comprehension quiz | Indlela STEM',
      },
      {
        // FR-VID: the same page, opened on the Videos tab.
        path: 'specializations/:slug/videos',
        canDeactivate: [leaveGuard],
        loadComponent: () =>
          import('./features/specializations/specialization-page/specialization-page').then(
            (m) => m.SpecializationPageComponent,
          ),
        data: { tab: 'videos' },
        title: 'Videos | Indlela STEM',
      },
      {
        // FR-SPC-12
        path: 'careers/:slug',
        loadComponent: () =>
          import('./features/careers/career-page/career-page').then((m) => m.CareerPageComponent),
        title: 'Career path | Indlela STEM',
      },
      {
        // FR-REG-05: public, because visitors read it before they register.
        path: 'privacy',
        loadComponent: () => import('./features/privacy/privacy-page').then((m) => m.PrivacyPage),
        title: 'Privacy notice | Indlela STEM',
      },
      {
        // FR-TEST: only when the user turned it on in their account.
        path: 'tests',
        canActivate: [authGuard, testYourselfGuard],
        loadComponent: () => import('./features/tests/test-list/test-list').then((m) => m.TestList),
        title: 'Test yourself | Indlela STEM',
      },
      {
        path: 'tests/:attemptId',
        canActivate: [authGuard, testYourselfGuard],
        loadComponent: () => import('./features/tests/test-page/test-page').then((m) => m.TestPage),
        title: 'Test | Indlela STEM',
      },
      {
        // FR-GRD
        path: 'grading',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/grading/grading-page/grading-page').then((m) => m.GradingPage),
        title: 'Grading | Indlela STEM',
      },
      {
        path: 'grading/:attemptId',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/grading/attempt-page/attempt-page').then((m) => m.AttemptPage),
        title: 'Your answers | Indlela STEM',
      },
      {
        // FR-ACC
        path: 'account',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/account/account-page/account-page').then((m) => m.AccountPage),
        title: 'Account | Indlela STEM',
      },
      {
        path: 'admin',
        canActivate: [adminGuard],
        children: [
          {
            // FR-STAT
            path: 'stats',
            loadComponent: () =>
              import('./features/admin/stats/admin-stats').then((m) => m.AdminStats),
            title: 'Stats | Indlela STEM',
          },
          {
            // FR-QA
            path: 'specializations',
            loadComponent: () =>
              import('./features/admin/qa/qa-list/qa-list').then((m) => m.QaList),
            title: 'Specializations | Indlela STEM',
          },
          {
            path: 'specializations/new',
            canDeactivate: [leaveGuard],
            loadComponent: qaForm,
            title: 'Add specialization | Indlela STEM',
          },
          {
            path: 'specializations/:id',
            canDeactivate: [leaveGuard],
            loadComponent: qaForm,
            title: 'Edit specialization | Indlela STEM',
          },
          {
            path: 'reference/fields',
            loadComponent: () =>
              import('./features/admin/fields/admin-fields').then((m) => m.AdminFields),
            title: 'STEM fields | Indlela STEM',
          },
          {
            // FR-REF
            path: 'reference/careers',
            loadComponent: () =>
              import('./features/admin/reference/careers/admin-careers').then(
                (m) => m.AdminCareers,
              ),
            title: 'Career paths | Indlela STEM',
          },
          ...Object.values(NAME_LISTS).map((list) => ({
            path: `reference/${list.type}`,
            loadComponent: () =>
              import('./features/admin/reference/names/admin-names').then((m) => m.AdminNames),
            data: { list },
            title: `${list.heading} | Indlela STEM`,
          })),
          {
            // FR-USR
            path: 'users',
            loadComponent: () =>
              import('./features/admin/users/admin-users').then((m) => m.AdminUsers),
            title: 'Users | Indlela STEM',
          },
          { path: 'reference', pathMatch: 'full', redirectTo: 'reference/fields' },
          // The addresses from before the page was called Specializations.
          { path: 'qa', pathMatch: 'full', redirectTo: 'specializations' },
          { path: 'qa/:id', redirectTo: 'specializations/:id' },
          { path: '', pathMatch: 'full', redirectTo: 'specializations' },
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
      {
        path: '**',
        loadComponent: errorPage,
        data: notFound,
        title: 'Page not found | Indlela STEM',
      },
    ],
  },
];
