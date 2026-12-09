// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext, type AuthValue } from '../../auth/AuthContext';
import { SessionBar } from './SessionBar';

afterEach(cleanup);

const user = {
  id: 'user-1',
  vkId: '123',
  firstName: 'Иван',
  lastName: 'Петров',
  email: null,
  avatarUrl: null,
  vkUrl: null,
  phone: null,
  bank: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

function createAuthValue(overrides: Partial<AuthValue> = {}): AuthValue {
  return {
    user,
    isLoading: false,
    logout: vi.fn().mockResolvedValue(undefined),
    isLoggingOut: false,
    updateProfile: vi.fn().mockResolvedValue(undefined),
    isUpdatingProfile: false,
    ...overrides,
  };
}

function renderBar(auth: AuthValue) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={['/']}>
        <SessionBar />
        <Routes>
          <Route path="/" element={<div>Главная</div>} />
          <Route path="/login" element={<div>Страница входа</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('SessionBar', () => {
  it('показывает имя пользователя и кнопку выхода', () => {
    renderBar(createAuthValue());

    expect(screen.getByText('Иван Петров')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Выйти' })).toBeTruthy();
  });

  it('по кнопке вызывает logout и переходит на /login', async () => {
    const auth = createAuthValue();
    const userEventInstance = userEvent.setup();

    renderBar(auth);
    await userEventInstance.click(screen.getByRole('button', { name: 'Выйти' }));

    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Страница входа')).toBeTruthy();
  });

  it('не показывается без авторизованного пользователя', () => {
    renderBar(createAuthValue({ user: null }));

    expect(screen.queryByRole('button', { name: 'Выйти' })).toBeNull();
  });
});
