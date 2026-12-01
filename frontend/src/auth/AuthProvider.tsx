import { useCallback, useMemo, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AuthUser, ProfilePatch } from '../api/types';
import { AuthContext, type AuthValue } from './AuthContext';
import { clearLocalUser, createLocalUser, readLocalUser, writeLocalUser } from './localAuth';

async function fetchMe(): Promise<AuthUser | null> {
  // Локальная сессия используется, когда бэкенд недоступен (демо-режим).
  const localUser = readLocalUser();
  if (localUser) return localUser;

  const response = await fetch('/api/auth/me', { credentials: 'include' });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = (await response.json()) as { user: AuthUser };
  return data.user;
}

async function saveProfile(patch: ProfilePatch): Promise<AuthUser> {
  const response = await fetch('/api/auth/me', {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(patch),
  });

  const data = (await response.json().catch(() => null)) as
    | { user?: AuthUser; error?: string; issues?: Array<{ message: string }> }
    | null;

  if (!response.ok) {
    if (response.status === 401) throw new Error('Сессия истекла — войдите заново');
    throw new Error(data?.issues?.[0]?.message ?? 'Не удалось сохранить профиль');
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
      clearLocalUser();
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    },
    onSuccess: () => {
      queryClient.setQueryData(['auth', 'me'], null);
    },
  });

  const signInLocally = useCallback(() => {
    const user = createLocalUser();
    writeLocalUser(user);
    queryClient.setQueryData(['auth', 'me'], user);
  }, [queryClient]);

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
      signInLocally,
      updateProfile: async (patch) => {
        await updateProfileMutation.mutateAsync(patch);
      },
      isUpdatingProfile: updateProfileMutation.isPending,
    }),
    [meQuery.data, meQuery.isLoading, logoutMutation, updateProfileMutation, signInLocally]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
