/**
 * Копирует текст в буфер обмена.
 * Возвращает false, если браузер не дал доступ к буферу.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
