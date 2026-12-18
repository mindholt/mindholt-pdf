/**
 * In-memory client-side PDF handoff between the Dropzone-First homepage
 * and any individual tool page (zero server upload, zero serialization overhead).
 */

declare global {
  interface Window {
    __mindholtPendingFiles?: File[];
  }
}

let pendingFilesRef: File[] | null = null;

export function setPendingPdfFiles(files: File[]): void {
  pendingFilesRef = files.length > 0 ? [...files] : null;
  if (typeof window !== 'undefined') {
    window.__mindholtPendingFiles = pendingFilesRef ?? undefined;
  }
}

export function consumePendingPdfFiles(): File[] | null {
  const files =
    pendingFilesRef ??
    (typeof window !== 'undefined' ? window.__mindholtPendingFiles ?? null : null);
  pendingFilesRef = null;
  if (typeof window !== 'undefined') {
    delete window.__mindholtPendingFiles;
  }
  return files && files.length > 0 ? files : null;
}
