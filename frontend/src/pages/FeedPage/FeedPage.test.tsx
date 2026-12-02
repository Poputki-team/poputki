// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RidesProvider } from '../../rides/RidesProvider';
import { FeedPage } from './FeedPage';

afterEach(cleanup);

function renderFeed(role: 'passenger' | 'driver') {
  return render(
    <MemoryRouter initialEntries={[`/?role=${role}`]}>
      <RidesProvider>
        <Routes>
          <Route path="/" element={<FeedPage />} />
        </Routes>
      </RidesProvider>
    </MemoryRouter>
  );
}

describe('FeedPage', () => {
  it('попутчику показывает водителей выбранного направления', () => {
    renderFeed('passenger');

    expect(screen.getByText('с: ул. Спортивная')).toBeTruthy();
    expect(screen.queryByText('с: ост Верхние муллы')).toBeNull();
    expect(screen.getAllByLabelText('Водитель').length).toBeGreaterThan(0);
  });

  it('при смене направления показывает поездки другого направления', async () => {
    const user = userEvent.setup();
    renderFeed('passenger');

    await user.click(screen.getByRole('button', { name: 'Поменять направление поездки' }));

    expect(screen.getByText('с: ост Верхние муллы')).toBeTruthy();
    expect(screen.queryByText('с: ул. Спортивная')).toBeNull();
  });

  it('водителю показывает попутчиков выбранного направления без знака водителя', async () => {
    const user = userEvent.setup();
    renderFeed('passenger');

    await user.click(screen.getByRole('button', { name: 'Я водитель' }));

    expect(screen.getByText('с: школа')).toBeTruthy();
    expect(screen.queryByText('с: ул. Спортивная')).toBeNull();
    expect(screen.queryByLabelText('Водитель')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Поменять направление поездки' }));

    expect(screen.getByText('с: ост Хмели')).toBeTruthy();
    expect(screen.queryByText('с: школа')).toBeNull();
  });
});
