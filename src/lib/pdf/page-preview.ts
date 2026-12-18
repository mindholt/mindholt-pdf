import type { PDFDocumentProxy } from 'pdfjs-dist';
import { loadPdfjs } from './loader';

export interface PagePreview {
  pageNumber: number;
  thumbnail?: string;
}

export function moveItem<T>(order: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || from >= order.length || to < 0 || to >= order.length) return order;
  const next = [...order];
  const [page] = next.splice(from, 1);
  next.splice(to, 0, page);
  return next;
}

// Limit rendering work, but keep every page in the export order.
export async function previewPages(
  file: File,
  limit = 100,
  readOutline?: (pdf: PDFDocumentProxy) => Promise<void>,
): Promise<PagePreview[]> {
  const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await task.promise;
    if (readOutline) await readOutline(pdf);
    const previews: PagePreview[] = Array.from({ length: pdf.numPages }, (_, i) => ({ pageNumber: i + 1 }));
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    for (const preview of previews.slice(0, limit)) {
      const page = await pdf.getPage(preview.pageNumber);
      const { width, height } = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(340 / width, 460 / height) });
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvasContext: context, viewport }).promise;
      preview.thumbnail = canvas.toDataURL('image/jpeg', 0.86);
      page.cleanup();
    }
    return previews;
  } finally {
    await task.destroy();
  }
}
