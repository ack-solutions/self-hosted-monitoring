import type { SessionInfo, UserProfile } from '@shm/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiRequest } from '../api-client.js';
import { queryKeys } from '../query-keys.js';

export function useSession() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: async ({ signal }) => {
      try {
        return await apiRequest<SessionInfo>('/auth/session', { signal, silentUnauthorized: true });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 60_000,
  });
}

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      apiRequest<SessionInfo>('/auth/login', {
        method: 'POST',
        body: input,
        silentUnauthorized: true,
      }),
    onSuccess: (session) => {
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== 'session' });
      client.setQueryData(queryKeys.session, session);
    },
  });
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest<void>('/auth/logout', { method: 'POST', silentUnauthorized: true }),
    onSettled: () => {
      client.clear();
      client.setQueryData(queryKeys.session, null);
    },
  });
}

export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Pick<UserProfile, 'name' | 'email' | 'themePreference'>>) =>
      apiRequest<UserProfile>('/profile', { method: 'PATCH', body: input }),
    onSuccess: (user) => {
      client.setQueryData<SessionInfo | null>(queryKeys.session, (current) =>
        current ? { ...current, user } : current,
      );
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) =>
      apiRequest<void>('/profile/password', { method: 'PUT', body: input }),
  });
}
