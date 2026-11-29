import { useColorScheme } from '@mui/material/styles';
import { useUpdateProfile } from '@shm/data-access';
import type { ThemePreference } from '@shm/shared';
import { useCallback } from 'react';

export const THEME_MODE_STORAGE_KEY = 'shm-theme-mode';

export function useThemePreference() {
  const { mode, setMode } = useColorScheme();
  const updateProfile = useUpdateProfile();
  const setPreference = useCallback(
    (preference: ThemePreference) => {
      setMode(preference);
      updateProfile.mutate({ themePreference: preference });
    },
    [setMode, updateProfile],
  );
  return { preference: (mode ?? 'system') as ThemePreference, setPreference };
}
