import { createContext, useContext } from 'react';
import type { AuthUser, ProfilePatch } from '../api/types';

export type AuthValue = {
  user: AuthUser | null;
  isLoading: boolean;
  logout: () => Promise<void>;
  isLoggingOut: boolean;
  signInLocally: () => void;
  updateProfile: (patch: ProfilePatch) => Promise<void>;
  isUpdatingProfile: boolean;
};

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
