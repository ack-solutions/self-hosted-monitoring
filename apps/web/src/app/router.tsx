import { createBrowserRouter } from 'react-router';
import { LoginPage } from '../features/auth/LoginPage.js';
import { RequireAuth } from '../features/auth/RequireAuth.js';
import { DashboardPage } from '../features/dashboard/DashboardPage.js';
import { IncidentsPage } from '../features/incidents/IncidentsPage.js';
import { MonitorDetailPage } from '../features/monitors/MonitorDetailPage.js';
import { MonitorFormPage } from '../features/monitors/MonitorFormPage.js';
import { MonitorsPage } from '../features/monitors/MonitorsPage.js';
import { SettingsPage } from '../features/settings/SettingsPage.js';
import { NotFoundPage } from '../features/NotFoundPage.js';
import { AppShell } from './AppShell.js';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'monitors', element: <MonitorsPage /> },
          { path: 'monitors/new', element: <MonitorFormPage mode="create" /> },
          { path: 'monitors/:id', element: <MonitorDetailPage /> },
          { path: 'monitors/:id/edit', element: <MonitorFormPage mode="edit" /> },
          { path: 'incidents', element: <IncidentsPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
