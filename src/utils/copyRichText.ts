export async function copyRichText(html: string, text: string): Promise<boolean> {
  const cleanText = text || html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const cleanHtml = html || `<pre style="font-family:Arial,sans-serif;">${cleanText}</pre>`;

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof ClipboardItem !== 'undefined' &&
    typeof navigator.clipboard.write === 'function'
  ) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([cleanHtml], { type: 'text/html' }),
          'text/plain': new Blob([cleanText], { type: 'text/plain' }),
        }),
      ]);
      return true;
    } catch {
      // Fallback to plain text write below if rich clipboard item is blocked
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(cleanText);
    return true;
  }

  return false;
}
