/**
 * File export for the web app. Prefers the Web Share API with a file payload
 * (great on phones — opens the native share sheet), and falls back to a plain
 * browser download.
 */
export async function exportTextFile(
  filename: string,
  text: string,
  mime = 'text/csv',
): Promise<void> {
  const file = new File([text], filename, { type: mime });

  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (e: any) {
      if (e?.name === 'AbortError') return; // user closed the share sheet
      // fall through to download
    }
  }

  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
