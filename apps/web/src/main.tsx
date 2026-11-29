import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/jetbrains-mono';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { createQueryClient } from '@shm/data-access';
import { createAppTheme } from '@shm/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { LinkBehavior } from './app/link-behavior.js';
import { NotificationProvider } from './app/notifications.js';
import { router } from './app/router.js';
import { THEME_MODE_STORAGE_KEY } from './app/theme-preference.js';
import { ThemeSync } from './app/ThemeSync.js';

const theme = createAppTheme(LinkBehavior);
const queryClient = createQueryClient();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider
      theme={theme}
      defaultMode="system"
      modeStorageKey={THEME_MODE_STORAGE_KEY}
      disableTransitionOnChange
    >
      <CssBaseline enableColorScheme />
      <QueryClientProvider client={queryClient}>
        <NotificationProvider>
          <ThemeSync />
          <RouterProvider router={router} />
        </NotificationProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
);
