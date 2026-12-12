// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import {
  DEFAULT_PROFILE,
  PROFILE_STORAGE_KEY,
  formatPhone,
  fullName,
  isValidPhone,
  loadProfile,
  saveProfile,
  toTelHref,
} from './profile';

beforeEach(() => {
  window.localStorage.clear();
});

describe('loadProfile', () => {
  it('возвращает профиль по умолчанию, если хранилище пустое', () => {
    expect(loadProfile()).toEqual(DEFAULT_PROFILE);
  });

  it('сохраняет и загружает профиль', () => {
    const profile = {
      firstName: 'Анна',
      lastName: 'Смирнова',
      vkUrl: 'https://vk.com/anna',
      phone: '+79990000000',
      about: 'Сбер',
    };

    saveProfile(profile);

    expect(loadProfile()).toEqual(profile);
  });

  it('возвращает значения по умолчанию для повреждённого JSON', () => {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, '{not-json');

    expect(loadProfile()).toEqual(DEFAULT_PROFILE);
  });

  it('возвращает значения по умолчанию, если сохранён не объект', () => {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, '"строка"');

    expect(loadProfile()).toEqual(DEFAULT_PROFILE);
  });

  it('дополняет отсутствующие поля значениями по умолчанию', () => {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ firstName: 'Анна' }));

    expect(loadProfile()).toEqual({ ...DEFAULT_PROFILE, firstName: 'Анна' });
  });

  it('игнорирует поля неверного типа', () => {
    window.localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({ firstName: 42, phone: true })
    );

    expect(loadProfile()).toEqual({
      ...DEFAULT_PROFILE,
      firstName: DEFAULT_PROFILE.firstName,
      phone: DEFAULT_PROFILE.phone,
    });
  });
});

describe('fullName', () => {
  it('склеивает имя и фамилию без лишних пробелов', () => {
    expect(fullName({ ...DEFAULT_PROFILE, firstName: 'Анна', lastName: 'Смирнова' })).toBe(
      'Анна Смирнова'
    );
    expect(fullName({ ...DEFAULT_PROFILE, firstName: '', lastName: '' })).toBe('');
  });
});

describe('isValidPhone', () => {
  it('принимает российские номера в разных форматах', () => {
    expect(isValidPhone('+7 (992) 237-87-45')).toBe(true);
    expect(isValidPhone('8 992 237 87 45')).toBe(true);
    expect(isValidPhone('9922378745')).toBe(true);
  });

  it('отклоняет слишком короткий номер', () => {
    expect(isValidPhone('123')).toBe(false);
    expect(isValidPhone('')).toBe(false);
  });
});

describe('formatPhone', () => {
  it('приводит номер к единому формату', () => {
    expect(formatPhone('89922378745')).toBe('+7 (992) 237-87-45');
    expect(formatPhone('9922378745')).toBe('+7 (992) 237-87-45');
  });

  it('возвращает исходную строку без изменений, если номер некорректен', () => {
    expect(formatPhone(' 123 ')).toBe('123');
  });
});

describe('toTelHref', () => {
  it('формирует ссылку tel с международным префиксом', () => {
    expect(toTelHref('89922378745')).toBe('tel:+79922378745');
  });

  it('для некорректного номера оставляет только цифры', () => {
    expect(toTelHref('12-34')).toBe('tel:1234');
  });
});
