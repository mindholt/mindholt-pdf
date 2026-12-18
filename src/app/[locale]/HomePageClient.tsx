'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Undo2,
  Download,
  Plus,
  X,
  LockKeyhole,
  LoaderCircle,
  ArrowUpRight,
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import type { Locale } from '@/lib/i18n/config';
import { useWorkbench } from './useWorkbench';
import { ToolShelf } from './ToolShelf';
import './workbench.css';

interface HomePageClientProps {
  locale: Locale;
  localizedToolContent?: Record<string, { title: string; description: string }>;
}

export default function HomePageClient({ locale, localizedToolContent }: HomePageClientProps) {
  const zh = locale.startsWith('zh');
  const desk = useWorkbench(locale);
  const { pages, file, order, selected, busy, changed, move, output } = desk;
  const index = order.indexOf(selected);
  const input = useRef<HTMLInputElement>(null);
  const source = useRef<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [dropping, setDropping] = useState(false);
  const studio = file ? () => output('studio') : undefined;
  const pageLabel = (page: number, pos: number) =>
    zh ? `原第 ${page} 页，当前位置 ${pos}` : `Page ${page}, position ${pos}`;
  const moveSelected = (delta: number) => {
    move(index, index + delta);
    if (file)
      requestAnimationFrame(() =>
        document
          .getElementById('sheet-' + selected)
          ?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
      );
  };

  return (
    <div className="pdf-home">
      <Header locale={locale} showSearch={false} />
      <main id="main-content" className="max-w-6xl mx-auto px-4 sm:px-6" tabIndex={-1}>
        <section
          className="pdf-desk"
          data-dropping={dropping}
          aria-labelledby="workbench-title"
          aria-busy={busy}
          onDragOver={(e) => {
            e.preventDefault();
            if (e.dataTransfer.types.includes('Files')) setDropping(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDropping(false);
            desk.intake(e.dataTransfer.files);
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
              e.preventDefault();
              desk.undo();
            }
          }}
        >
          <div className="pdf-intro">
            <h1 id="workbench-title">{zh ? '整理 PDF 页面' : 'Arrange PDF pages'}</h1>
            {file ? (
              <div className="pdf-filename">
                <strong title={file.name}>{file.name}</strong>
                <button
                  disabled={busy}
                  onClick={desk.clear}
                  aria-label={zh ? '关闭文档' : 'Close document'}
                >
                  <X size={17} />
                </button>
              </div>
            ) : (
              <p>
                {zh
                  ? '选择一份文档来重排页面，或选择多份文件进入合并流程。'
                  : 'Choose a document to reorder pages, or select several to start a merge.'}
              </p>
            )}
            <input
              hidden
              ref={input}
              type="file"
              multiple
              accept=".pdf,application/pdf"
              onChange={(e) => {
                desk.intake(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="pdf-actions">
              <button className="pdf-open" disabled={busy} onClick={() => input.current?.click()}>
                {busy ? <LoaderCircle className="animate-spin" size={20} /> : <Plus size={21} />}
                {busy
                  ? zh
                    ? '处理中…'
                    : 'Working…'
                  : file
                    ? zh
                      ? '更换文件'
                      : 'Replace'
                    : zh
                      ? '选择 PDF 文件'
                      : 'Choose PDF files'}
              </button>
              <Link
                href={`/${locale}/studio`}
                prefetch={false}
                onNavigate={
                  studio
                    ? (e) => {
                        e.preventDefault();
                        studio();
                      }
                    : undefined
                }
              >
                {zh ? '页面编辑器' : 'Studio'} <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className="pdf-note">
              <LockKeyhole size={14} />
              {zh ? '文件在本机处理，无需上传' : 'Files stay on this device'}
            </div>
            {desk.error && <p role="alert">{desk.error}</p>}
          </div>
          <div className="pdf-preview">
            <div className="pdf-flow" aria-label={zh ? '文档操作流程' : 'Document workflow'}>
              <span><b>01</b>{zh ? '选择文件' : 'Choose'}</span>
              <i aria-hidden="true" />
              <span><b>02</b>{zh ? '调整页序' : 'Arrange'}</span>
              <i aria-hidden="true" />
              <span><b>03</b>{zh ? '导出 PDF' : 'Export'}</span>
            </div>
            <div className={file ? 'pdf-sheets pdf-strip' : 'pdf-sheets pdf-fan'} dir="ltr">
              {order.map((number, i) => {
                const page = pages[number - 1];
                return (
                  <button
                    key={number}
                    id={'sheet-' + number}
                    disabled={busy}
                    aria-label={pageLabel(number, i + 1)}
                    aria-pressed={number === selected}
                    className="pdf-sheet"
                    data-over={over === i}
                    draggable={!busy}
                    onClick={() => desk.setSelected(number)}
                    onKeyDown={(e) => {
                      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                      e.preventDefault();
                      move(i, i + (e.key === 'ArrowLeft' ? -1 : 1));
                      requestAnimationFrame(() => document.getElementById('sheet-' + number)?.focus());
                    }}
                    onDragStart={(e) => {
                      source.current = i;
                      e.dataTransfer.setData('text/plain', String(number));
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={(e) => {
                      if (source.current !== null) {
                        e.preventDefault();
                        setOver(i);
                      }
                    }}
                    onDragEnd={() => {
                      source.current = null;
                      setOver(null);
                    }}
                    onDrop={(e) => {
                      if (source.current !== null) {
                        e.preventDefault();
                        e.stopPropagation();
                        move(source.current, i);
                        source.current = null;
                        setOver(null);
                      }
                    }}
                  >
                    {page.thumbnail ? (
                      <img draggable={false} src={page.thumbnail} alt="" />
                    ) : (
                      <strong>{number}</strong>
                    )}
                      <span aria-label={pageLabel(number, i + 1)}>
                        <b>{String(i + 1).padStart(2, '0')}</b>
                        {number !== i + 1 && <em>{zh ? `原 ${number}` : `from ${number}`}</em>}
                        {number === i + 1 && <small>{zh ? '页' : 'page'}</small>}
                      </span>
                  </button>
                );
              })}
            </div>
            <div className="pdf-controls" role="group" aria-label={zh ? '页面排序操作' : 'Page order actions'} dir="ltr">
              <span>
                {changed ? (zh ? '页序已更改' : 'Reordered') : file
                  ? (zh ? `${order.length} 页` : `${order.length} pages`)
                  : (zh ? '三页示例' : '3-page sample')}
              </span>
              <span aria-live="polite" className="sr-only">{pageLabel(selected, index + 1)}</span>
              <button
                type="button"
                disabled={busy || index === 0}
                aria-label={zh ? '将所选页前移一位' : 'Move selected page earlier'}
                title={zh ? '向前移动一页 · 可拖动缩略页排序' : 'Move earlier · or drag a page to reorder'}
                onClick={() => moveSelected(-1)}
              >
                <ArrowLeft />
              </button>
              <button
                type="button"
                disabled={busy || index === order.length - 1}
                aria-label={zh ? '将所选页后移一位' : 'Move selected page later'}
                title={zh ? '向后移动一页 · 可拖动缩略页排序' : 'Move later · or drag a page to reorder'}
                onClick={() => moveSelected(1)}
              >
                <ArrowRight />
              </button>
              <button type="button" disabled={busy || !desk.canUndo} aria-label={zh ? '撤销页序更改' : 'Undo page order'} title={zh ? '撤销页序更改' : 'Undo page order'} onClick={desk.undo}>
                <Undo2 />
              </button>
              <button type="button" disabled={busy} aria-label={zh ? file ? changed ? '导出已调整页序' : '导出 PDF' : '导出示例 PDF' : file ? 'Download PDF' : 'Download sample PDF'} title={zh ? '按当前页序导出 PDF' : 'Export PDF in this order'} onClick={() => output()}>
                <Download />
              </button>
            </div>
          </div>
        </section>
        <ToolShelf locale={locale} content={localizedToolContent} onLaunch={file ? output : undefined} />
      </main>
      <Footer locale={locale} />
    </div>
  );
}
