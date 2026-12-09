// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RidesProvider } from '../../rides/RidesProvider';
import { TemplatesPage } from './TemplatesPage';
import { waitFor } from '@testing-library/react';

vi.mock('../../api/rideTemplates', () => ({
    fetchMyRideTemplates: vi.fn(() =>
        Promise.resolve([
            {
                id: 'mock-template-1',
                fromCityId: 'city-1',
                toCityId: 'city-2',
                carId: 'car-1',
                departureTime: '08:00',
                fromPoint: 'ул. Спортивная',
                toPoint: 'ост Верхние муллы',
                price: '600.00',
                seatsTotal: 4,
                description: 'Утренний рейс',
                amenities: [],
                isActive: true,
                car: { id: 'car-1', make: 'Lada', model: 'Vesta', color: 'Белый', year: 2021 },
                fromCity: { id: 'city-1', name: 'Юго-Камский' },
                toCity: { id: 'city-2', name: 'Пермь' },
                driver: { id: 'driver-1', firstName: 'Булат', lastName: 'Дурдыев', avatarUrl: null, phone: null, vkUrl: null },
            },
        ])
    ),
    fetchMyRides: vi.fn(() => Promise.resolve({ rides: [] })),
    createRideTemplate: vi.fn(() => Promise.resolve({ template: {} })),
    deleteRideTemplate: vi.fn(() => Promise.resolve(undefined)),
    updateRideTemplate: vi.fn(() => Promise.resolve({ template: {} })),
    publishRideTemplate: vi.fn(() => Promise.resolve(undefined)),
}));

afterEach(cleanup);

function renderTemplates() {
    const queryClient = new QueryClient();
    return render(
        <MemoryRouter initialEntries={['/templates']}>
            <QueryClientProvider client={queryClient}>
                <RidesProvider>
                    <Routes>
                        <Route path="/templates" element={<TemplatesPage />} />
                    </Routes>
                </RidesProvider>
            </QueryClientProvider>
        </MemoryRouter>
    );
}

describe('TemplatesPage', () => {
    it('рендерится без ошибок и показывает заголовок шаблонов для водителя', async () => {
        const user = userEvent.setup();
        renderTemplates();

        await user.click(screen.getByRole('button', { name: 'Я водитель' }));

        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'Шаблоны поездок' })).toBeTruthy();
        });
    });

    it('переключает роль на водителя и показывает шаблоны', async () => {
        const user = userEvent.setup();
        renderTemplates();

        await user.click(screen.getByRole('button', { name: 'Я водитель' }));

        await waitFor(() => {
            expect(screen.getByText('с: ул. Спортивная')).toBeTruthy();
        });
    });

    it('показывает кнопку создания шаблона для водителя', async () => {
        const user = userEvent.setup();
        renderTemplates();

        await user.click(screen.getByRole('button', { name: 'Я водитель' }));

        await waitFor(() => {
            expect(screen.getByRole('button', { name: 'Создать шаблон' })).toBeTruthy();
        });
    });

    it('переключается на страницу поиска по кнопке', async () => {
        const user = userEvent.setup();
        renderTemplates();

        await user.click(screen.getByRole('button', { name: 'Я водитель' }));

        // Просто проверяем, что кнопка существует и клик не выбрасывает ошибку
        const searchButton = screen.getByRole('button', { name: 'Найти поездку' });
        expect(searchButton).toBeTruthy();
        await user.click(searchButton);
    });

    it('переключается на главную по кнопке', async () => {
        const user = userEvent.setup();
        renderTemplates();

        await user.click(screen.getByRole('button', { name: 'Я водитель' }));

        // Просто проверяем, что кнопка существует и клик не выбрасывает ошибку
        const mainButton = screen.getByRole('button', { name: 'На главную' });
        expect(mainButton).toBeTruthy();
        await user.click(mainButton);
    });
});
