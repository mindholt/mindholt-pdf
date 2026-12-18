import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { moveItem, previewPages, type PagePreview } from '@/lib/pdf/page-preview';
import { setPendingPdfFiles } from '@/lib/storage/pending-files';
import { withBasePath } from '@/lib/utils/path';
import type { Locale } from '@/lib/i18n/config';

const sample: PagePreview[] = [1, 2, 3].map((pageNumber) => ({
  pageNumber,
  thumbnail: withBasePath(`/samples/forma-${pageNumber}.png`),
}));

async function sampleFile() {
  const response = await fetch(withBasePath('/samples/forma.pdf'));
  if (!response.ok) throw new Error(`FORMA PDF: ${response.status}`);
  return new File([await response.blob()], 'Forma.pdf', { type: 'application/pdf' });
}

export function useWorkbench(locale: Locale) {
  const router = useRouter();
  const zh = locale.startsWith('zh');
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState(sample);
  const [order, setOrder] = useState(() => sample.map((p) => p.pageNumber));
  const [selected, setSelected] = useState(2);
  const [history, setHistory] = useState<number[][]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const changed = order.some((page, i) => page !== i + 1);

  useEffect(() => {
    if (!file || !changed) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [file, changed]);

  function reset(nextFile: File | null, previews: PagePreview[]) {
    setFile(nextFile);
    setPages(previews);
    setOrder(previews.map((page) => page.pageNumber));
    setSelected(nextFile ? 1 : 2);
    setHistory([]);
    setError('');
  }

  function confirmReplace() {
    return !file || !changed || window.confirm(zh ? '放弃当前的页序调整？' : 'Discard the new page order?');
  }

  function open(path: string, files: File[]) {
    setPendingPdfFiles(files);
    router.push(`/${locale}/${path}`);
  }

  async function intake(list: FileList | null) {
    if (busy || !list?.length) return;
    const files = Array.from(list);
    if (files.some((f) => !f.size || !(f.type === 'application/pdf' || /\.pdf$/i.test(f.name)))) {
      setError(zh ? '请选择非空的 PDF 文件。' : 'Choose non-empty PDF files.');
      return;
    }
    if (!confirmReplace()) return;
    if (files.length > 1) return open('tools/merge-pdf', files);
    setBusy(true);
    setError('');
    try {
      reset(files[0], await previewPages(files[0], 24));
    } catch (err) {
      console.error('PDF preview failed', err);
      setError(
        zh ? '无法预览，请检查文件是否损坏或加密。' : 'Cannot preview. Check for damage or encryption.',
      );
    } finally {
      setBusy(false);
    }
  }

  function move(from: number, to: number) {
    const next = moveItem(order, from, to);
    if (busy || next === order) return;
    setHistory((prev) => [...prev.slice(-49), order]);
    setSelected(order[from]);
    setOrder(next);
  }

  function undo() {
    if (!history.length || busy) return;
    setOrder(history[history.length - 1]);
    setHistory((prev) => prev.slice(0, -1));
  }

  async function output(path?: string) {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      let document = file ?? (await sampleFile());
      if (changed) {
        const { organizePDF } = await import('@/lib/pdf/processors/organize');
        const result = await organizePDF(document, order);
        if (!result.success || !(result.result instanceof Blob)) {
          throw new Error(result.error?.message || 'No PDF output');
        }
        document = new File([result.result], result.filename || document.name, { type: 'application/pdf' });
      }
      if (path) return open(path, [document]);
      const { saveBlobFile } = await import('@/lib/tauri-bridge');
      await saveBlobFile(document, document.name);
    } catch (err) {
      console.error('PDF export failed', err);
      setError(
        zh ? '无法生成 PDF，请检查文件后重试。' : 'Could not create the PDF. Check the file and try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  return {
    file,
    pages,
    order,
    selected,
    changed,
    setSelected,
    busy,
    error,
    intake,
    move,
    undo,
    canUndo: !!history.length,
    output,
    clear: () => {
      if (confirmReplace()) reset(null, sample);
    },
  };
}
