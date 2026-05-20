import { Routes } from '@angular/router';
import { LayoutFullComponent } from './layouts/layout-full/layout-full.component';
import { LayoutBlankComponent } from './layouts/layout-blank/layout-blank.component';
import { authGuard } from '@guards/auth.guard';
import { roleGuard } from '@guards/role.guard';

// As páginas usam `loadComponent` (lazy loading): cada rota vira um chunk
// separado, carregado sob demanda. Assim o bundle inicial (`main`) fica enxuto
// — só o shell, os layouts e o Angular/Material core — e o código pesado dos
// dashboards (Chart.js) só baixa quando o usuário abre o dashboard.
export const routes: Routes = [
  // Rotas com layout completo (navbar + footer)
  {
    path: '',
    component: LayoutFullComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('@pages/home/home.component').then((m) => m.HomeComponent),
        data: { title: 'Página Inicial' },
      },
      {
        path: 'doctors',
        canActivate: [authGuard],
        data: { title: 'Médicos' },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('@pages/doctors/doctor-list/doctor-list.component').then(
                (m) => m.DoctorListComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Lista de Médicos' },
          },
          {
            path: 'create',
            loadComponent: () =>
              import('@pages/doctors/doctor-create/doctor-create.component').then(
                (m) => m.DoctorCreateComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Novo Médico' },
          },
          {
            path: ':id/edit',
            loadComponent: () =>
              import('@pages/doctors/doctor-edit/doctor-edit.component').then(
                (m) => m.DoctorEditComponent,
              ),
            canActivate: [roleGuard(['ADMIN'])],
            data: { title: 'Editar Médico' },
          },
          {
            path: ':id/profile',
            loadComponent: () =>
              import('@pages/doctors/doctor-profile/doctor-profile.component').then(
                (m) => m.DoctorProfileComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA', 'MEDICO'])],
            data: { title: 'Perfil do Médico' },
          },
          {
            path: 'filter',
            loadComponent: () =>
              import(
                '@pages/doctors/doctor-filter/doctor-filter-home/doctor-filter-home.component'
              ).then((m) => m.DoctorFilterHomeComponent),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Filtrar Médico' },
          },
        ],
      },
      {
        path: 'patients',
        canActivate: [authGuard],
        data: { title: 'Pacientes' },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('@pages/patients/patient-list/patient-list.component').then(
                (m) => m.PatientListComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Lista de Pacientes' },
          },
          {
            path: 'create',
            loadComponent: () =>
              import('@pages/patients/patient-create/patient-create.component').then(
                (m) => m.PatientCreateComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Novo Paciente' },
          },
          {
            path: ':id/edit',
            loadComponent: () =>
              import('@pages/patients/patient-edit/patient-edit.component').then(
                (m) => m.PatientEditComponent,
              ),
            canActivate: [roleGuard(['ADMIN'])],
            data: { title: 'Editar Paciente' },
          },
          {
            path: ':id/profile',
            loadComponent: () =>
              import('@pages/patients/patient-profile/patient-profile.component').then(
                (m) => m.PatientProfileComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA', 'PACIENTE'])],
            data: { title: 'Perfil do Paciente' },
          },
          {
            path: 'filter',
            loadComponent: () =>
              import(
                '@pages/patients/patient-filter/patient-filter-home/patient-filter-home.component'
              ).then((m) => m.PatientFilterHomeComponent),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Filtrar Paciente' },
          },
        ],
      },
      {
        path: 'appointments',
        canActivate: [authGuard],
        data: { title: 'Consultas' },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('@pages/appointments/appointment-list/appointment-list.component').then(
                (m) => m.AppointmentListComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA', 'MEDICO', 'PACIENTE'])],
            data: { title: 'Lista de Consultas' },
          },
          {
            path: 'create',
            loadComponent: () =>
              import('@pages/appointments/appointment-create/appointment-create.component').then(
                (m) => m.AppointmentCreateComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA', 'MEDICO', 'PACIENTE'])],
            data: { title: 'Nova Consulta' },
          },
          {
            path: ':id/edit',
            loadComponent: () =>
              import('@pages/appointments/appointment-edit/appointment-edit.component').then(
                (m) => m.AppointmentEditComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Editar Consulta' },
          },
          {
            path: ':id/profile',
            loadComponent: () =>
              import('@pages/appointments/appointment-profile/appointment-profile.component').then(
                (m) => m.AppointmentProfileComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Perfil da Consulta' },
          },
          {
            path: 'filter',
            loadComponent: () =>
              import(
                '@pages/appointments/appointment-filter/appointment-filter-home/appointment-filter-home.component'
              ).then((m) => m.AppointmentFilterHomeComponent),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Filtrar Consulta' },
          },
        ],
      },
      {
        path: 'users',
        canActivate: [authGuard],
        data: { title: 'Usuários' },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('@pages/users/user-list/user-list.component').then(
                (m) => m.UserListComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Lista de Usuários' },
          },
          {
            path: 'create',
            loadComponent: () =>
              import('@pages/users/user-create/user-create.component').then(
                (m) => m.UserCreateComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Novo Usuário' },
          },
          {
            path: ':id/edit',
            loadComponent: () =>
              import('@pages/users/user-edit/user-edit.component').then(
                (m) => m.UserEditComponent,
              ),
            canActivate: [roleGuard(['ADMIN'])],
            data: { title: 'Editar Usuário' },
          },
          {
            path: ':id/profile',
            loadComponent: () =>
              import('@pages/users/user-profile/user-profile.component').then(
                (m) => m.UserProfileComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Perfil do Usuário' },
          },
          {
            path: 'filter',
            loadComponent: () =>
              import(
                '@pages/users/user-filter/user-filter-home/user-filter-home.component'
              ).then((m) => m.UserFilterHomeComponent),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Filtrar Usuários' },
          },
        ],
      },
      {
        path: 'dashboards',
        canActivate: [authGuard],
        data: { title: 'Dashboards' },
        children: [
          {
            path: 'operacional',
            loadComponent: () =>
              import('@pages/dashboards/operational/operational-dashboard.component').then(
                (m) => m.OperationalDashboardComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Dashboard Operacional' },
          },
          {
            path: 'financeiro',
            loadComponent: () =>
              import('@pages/dashboards/financial/financial-dashboard.component').then(
                (m) => m.FinancialDashboardComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Dashboard Financeiro' },
          },
          {
            path: 'consultas',
            loadComponent: () =>
              import('@pages/dashboards/appointments/appointments-dashboard.component').then(
                (m) => m.AppointmentsDashboardComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Dashboard de Consultas' },
          },
          {
            path: 'medico',
            loadComponent: () =>
              import('@pages/dashboards/medico/medico-dashboard.component').then(
                (m) => m.MedicoDashboardComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Dashboard Médico' },
          },
          {
            path: 'paciente',
            loadComponent: () =>
              import('@pages/dashboards/paciente/paciente-dashboard.component').then(
                (m) => m.PatientDashboardComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Dashboard de Pacientes' },
          },
          {
            path: 'produtividade',
            loadComponent: () =>
              import('@pages/dashboards/produtividade/produtividade-dashboard.component').then(
                (m) => m.ProdutividadeDashboardComponent,
              ),
            canActivate: [roleGuard(['ADMIN', 'RECEPCIONISTA'])],
            data: { title: 'Dashboard de Produtividade' },
          },
        ],
      },
      {
        path: 'perfil',
        loadComponent: () =>
          import('@pages/profile/profile.component').then((m) => m.ProfileComponent),
        canActivate: [authGuard],
        data: { title: 'Meu Perfil' },
      },
    ],
  },

  // Rotas com layout em branco (sem navbar/footer)
  {
    path: '',
    component: LayoutBlankComponent,
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('@pages/auth/login/login-home/login-home.component').then(
            (m) => m.LoginHomeComponent,
          ),
        data: { title: 'Login' },
      },
      {
        path: 'signup',
        loadComponent: () =>
          import('@pages/auth/signup/signup.component').then((m) => m.SignupComponent),
        data: { title: 'Criar conta' },
      },
      {
        path: 'forgot-password',
        loadComponent: () =>
          import('@pages/auth/forgot-password/forgot-password.component').then(
            (m) => m.ForgotPasswordComponent,
          ),
        data: { title: 'Recuperar senha' },
      },
      {
        path: 'reset-password',
        loadComponent: () =>
          import('@pages/auth/reset-password/reset-password.component').then(
            (m) => m.ResetPasswordComponent,
          ),
        data: { title: 'Redefinir senha' },
      },
      {
        path: 'logout',
        loadComponent: () =>
          import('@pages/logout/logout.component').then((m) => m.LogoutComponent),
        canActivate: [authGuard],
        data: { title: 'Logout' },
      },
    ],
  },

  // Rota coringa
  { path: '**', redirectTo: 'login' },
];
