import { useColorScheme } from '@mui/material/styles';
import { useSession } from '@shm/data-access';
import { useEffect, useRef } from 'react';

export function ThemeSync() {
  const session = useSession();
  const { setMode } = useColorScheme();
  const appliedFor = useRef<string | null>(null);
  const user = session.data?.user;
  useEffect(() => {
    if (user && appliedFor.current !== user.id) {
      appliedFor.current = user.id;
      setMode(user.themePreference);
    }
  }, [user, setMode]);
  return null;
}
