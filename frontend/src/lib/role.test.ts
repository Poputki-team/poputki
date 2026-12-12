// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import {
  DEFAULT_ROLE,
  buildRoleSearch,
  parseRole,
  readStoredRole,
  resolveRole,
  writeStoredRole,
} from './role';

beforeEach(() => {
  window.localStorage.clear();
});

describe('parseRole', () => {
  it('распознаёт роль водителя и попутчика', () => {
    expect(parseRole('driver')).toBe('driver');
    expect(parseRole('passenger')).toBe('passenger');
  });

  it('возвращает роль по умолчанию для неизвестного значения', () => {
    expect(parseRole(null)).toBe(DEFAULT_ROLE);
    expect(parseRole('admin')).toBe(DEFAULT_ROLE);
  });
});

describe('readStoredRole', () => {
  it('возвращает роль по умолчанию, если ничего не сохранено', () => {
    expect(readStoredRole()).toBe(DEFAULT_ROLE);
  });

  it('читает сохранённую роль', () => {
    writeStoredRole('driver');

    expect(readStoredRole()).toBe('driver');
  });

  it('игнорирует некорректное значение в хранилище', () => {
    window.localStorage.setItem('poputki.role', 'admin');

    expect(readStoredRole()).toBe(DEFAULT_ROLE);
  });
});

describe('resolveRole', () => {
  it('использует значение из URL, если оно задано', () => {
    writeStoredRole('passenger');

    expect(resolveRole('driver')).toBe('driver');
  });

  it('без значения в URL читает сохранённую роль', () => {
    writeStoredRole('driver');

    expect(resolveRole(null)).toBe('driver');
  });
});

describe('buildRoleSearch', () => {
  it('формирует query-строку с ролью', () => {
    expect(buildRoleSearch('passenger')).toBe('?role=passenger');
    expect(buildRoleSearch('driver')).toBe('?role=driver');
  });
});
