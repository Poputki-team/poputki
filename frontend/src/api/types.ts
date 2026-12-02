export type AuthUser = {
  id: string;
  vkId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  avatarUrl: string | null;
  vkUrl: string | null;
  phone: string | null;
  bank: string | null;
  createdAt: string;
};

export type ProfilePatch = {
  firstName?: string;
  lastName?: string;
  vkUrl?: string | null;
  phone?: string | null;
  bank?: string | null;
};
