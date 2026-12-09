// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RidesProvider } from '../../rides/RidesProvider';
import { SearchPage } from './SearchPage';

afterEach(cleanup);

function renderSearch() {
    const queryClient = new QueryClient();
    return render(
        <MemoryRouter initialEntries={['/search']}>
            <QueryClientProvider client={queryClient}>
                <RidesProvider>
                    <Routes>
                        <Route path="/search" element={<SearchPage />} />
                    </Routes>
                </RidesProvider>
            </QueryClientProvider>
        </MemoryRouter>
    );
}

describe('SearchPage', () => {
    it('рендерится без ошибок и показывает заголовок', () => {
        renderSearch();
        expect(screen.getByRole('heading', { name: 'Поиск поездки' })).toBeTruthy();
    });

    it('переключает направление через кнопку DirectionSwitch', async () => {
        const user = userEvent.setup();
        renderSearch();

        // Проверяем, что есть кнопка смены направления
        expect(screen.getByRole('button', { name: 'Поменять направление: Юго-Камский — Пермь' })).toBeTruthy();

        await user.click(screen.getByRole('button', { name: 'Поменять направление: Юго-Камский — Пермь' }));

        // После смены направления кнопка должна поменять надпись
        await waitFor(() => {
            expect(screen.getByRole('button', { name: 'Поменять направление: Пермь — Юго-Камский' })).toBeTruthy();
        });
    });
});
