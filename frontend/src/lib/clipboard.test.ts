// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { copyToClipboard } from './clipboard';

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubClipboard(writeText: (text: string) => Promise<void>) {
  vi.stubGlobal('navigator', { clipboard: { writeText } });
}

describe('copyToClipboard', () => {
  it('копирует текст и возвращает true', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    stubClipboard(writeText);

    await expect(copyToClipboard('текст поездки')).resolves.toBe(true);

    expect(writeText).toHaveBeenCalledWith('текст поездки');
  });

  it('возвращает false, если буфер обмена недоступен', async () => {
    stubClipboard(vi.fn<(text: string) => Promise<void>>().mockRejectedValue(new Error('denied')));

    await expect(copyToClipboard('текст')).resolves.toBe(false);
  });
});
