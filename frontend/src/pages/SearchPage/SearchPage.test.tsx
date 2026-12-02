// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RidesProvider } from '../../rides/RidesProvider';
import { SearchPage } from './SearchPage';

afterEach(cleanup);

function renderSearch() {
  return render(
    <MemoryRouter initialEntries={['/search']}>
      <RidesProvider>
        <Routes>
          <Route path="/search" element={<SearchPage />} />
        </Routes>
      </RidesProvider>
    </MemoryRouter>
  );
}

describe('SearchPage', () => {
  it('показывает поездки выбранного направления', async () => {
    const user = userEvent.setup();
    renderSearch();

    expect(screen.getByText('с: ул. Спортивная')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Поменять направление поездки' }));

    expect(screen.getByText('с: ост Верхние муллы')).toBeTruthy();
    expect(screen.queryByText('с: ул. Спортивная')).toBeNull();
  });

  it('фильтрует поездки по выбранной точке', () => {
    renderSearch();

    fireEvent.change(screen.getByLabelText('Откуда'), {
      target: { value: 'школа' },
    });

    expect(screen.getByText('По выбранным точкам поездок пока нет.')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Откуда'), {
      target: { value: 'ул. Спортивная' },
    });

    expect(screen.getByText('с: ул. Спортивная')).toBeTruthy();
  });
});
