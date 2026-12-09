import { useMemo, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AuthUser, ProfilePatch } from '../api/types';
import { AuthContext, type AuthValue } from './AuthContext';

async function fetchMe(): Promise<AuthUser | null> {
  const response = await fetch('/api/auth/me', { credentials: 'include' });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = (await response.json()) as { user: AuthUser };
  return data.user;
}

async function saveProfile(patch: ProfilePatch): Promise<AuthUser> {
  const response = await fetch('/api/users/me', {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(patch),
  });

  const data = (await response.json().catch(() => null)) as
    | {
        user?: AuthUser;
        error?: { message?: string } | string;
        details?: Array<{ message: string }>;
      }
    | null;

  if (!response.ok) {
    if (response.status === 401) throw new Error('Сессия истекла — войдите заново');

    const message =
      typeof data?.error === 'string'
        ? data.error
        : data?.error?.message ??
          data?.details?.[0]?.message ??
          'Не удалось сохранить профиль';

    throw new Error(message);
  }

  if (!data?.user) throw new Error('Некорректный ответ сервера');
  return data.user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const meQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: fetchMe,
    retry: false,
    staleTime: 60_000,
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    },
    onSuccess: () => {
      queryClient.setQueryData(['auth', 'me'], null);
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: saveProfile,
    onSuccess: (user) => {
      queryClient.setQueryData(['auth', 'me'], user);
    },
  });

  const value = useMemo<AuthValue>(
    () => ({
      user: meQuery.data ?? null,
      isLoading: meQuery.isLoading,
      logout: async () => {
        await logoutMutation.mutateAsync();
      },
      isLoggingOut: logoutMutation.isPending,
      updateProfile: async (patch) => {
        await updateProfileMutation.mutateAsync(patch);
      },
      isUpdatingProfile: updateProfileMutation.isPending,
    }),
    [meQuery.data, meQuery.isLoading, logoutMutation, updateProfileMutation]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
