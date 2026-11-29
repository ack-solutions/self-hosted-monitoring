import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { onUnauthorized, queryKeys, useSession } from '@shm/data-access';
import { ErrorState } from '@shm/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';

export function FullPageSpinner() {
  return (
    <Box
      role="status"
      aria-label="Loading"
      sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}
    >
      <CircularProgress size={32} />
    </Box>
  );
}

export function RequireAuth() {
  const session = useSession();
  const location = useLocation();
  const client = useQueryClient();

  useEffect(() => onUnauthorized(() => client.setQueryData(queryKeys.session, null)), [client]);

  if (session.isPending) return <FullPageSpinner />;
  if (session.isError) {
    return (
      <Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
        <ErrorState
          title="Could not connect to the server"
          message="The application is not reachable right now. Please try again in a moment."
          onRetry={() => void session.refetch()}
        />
      </Box>
    );
  }
  if (!session.data) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/login" replace state={{ from }} />;
  }
  return <Outlet />;
}
