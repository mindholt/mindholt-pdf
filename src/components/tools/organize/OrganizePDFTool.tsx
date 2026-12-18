'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, ArrowRight, Copy, Trash2 } from 'lucide-react';
import { FileUploader } from '../FileUploader';
import { ProcessingProgress, ProcessingStatus } from '../ProcessingProgress';
import { DownloadButton } from '../DownloadButton';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { organizePDF } from '@/lib/pdf/processors/organize';
import { previewPages, moveItem, type PagePreview } from '@/lib/pdf/page-preview';
import type { ProcessOutput } from '@/types/pdf';

export interface OrganizePDFToolProps {
  /** Custom class name */
  className?: string;
}

/**
 * OrganizePDFTool Component
 * Requirements: 5.1, 5.2
 * 
 * Provides the UI for reordering PDF pages with drag-and-drop functionality.
 */
export function OrganizePDFTool({ className = '' }: OrganizePDFToolProps) {
  const t = useTranslations('common');
  const tTools = useTranslations('tools');
  const zh = useLocale().startsWith('zh');

  // State
  const [file, setFile] = useState<File | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [status, setStatus] = useState<ProcessingStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [result, setResult] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Page previews and order
  const [pagePreviews, setPagePreviews] = useState<PagePreview[]>([]);
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [isLoadingPreviews, setIsLoadingPreviews] = useState(false);

  // Drag state
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Ref for cancellation
  const cancelledRef = useRef(false);

  /**
   * Load PDF and generate page previews
   */
  const loadPdfPreviews = useCallback(async (pdfFile: File) => {
    setIsLoadingPreviews(true);
    setPagePreviews([]);

    try {
      const previews = await previewPages(pdfFile);
      setTotalPages(previews.length);
      setPageOrder(previews.map(page => page.pageNumber));
      setPagePreviews(previews);
    } catch (err) {
      console.error('Failed to load PDF previews:', err);
      setError('Failed to load PDF preview. The file may be corrupted or encrypted.');
    } finally {
      setIsLoadingPreviews(false);
    }
  }, []);

  /**
   * Handle file selected from uploader
   */
  const handleFilesSelected = useCallback((files: File[]) => {
    if (files.length > 0) {
      const selectedFile = files[0];
      setFile(selectedFile);
      setError(null);
      setResult(null);
      loadPdfPreviews(selectedFile);
    }
  }, [loadPdfPreviews]);

  /**
   * Handle file upload error
   */
  const handleUploadError = useCallback((errorMessage: string) => {
    setError(errorMessage);
  }, []);

  /**
   * Clear file and reset state
   */
  const handleClearFile = useCallback(() => {
    setFile(null);
    setTotalPages(0);
    setPagePreviews([]);
    setPageOrder([]);
    setResult(null);
    setError(null);
    setStatus('idle');
    setProgress(0);
  }, []);

  /**
   * Handle drag start
   */
  const handleDragStart = useCallback((e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    if (e.dataTransfer) {
      e.dataTransfer.setData('text/plain', String(index));
      e.dataTransfer.effectAllowed = 'move';
    }
  }, []);

  /**
   * Handle drag over
   */
  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
    if (draggedIndex !== null && draggedIndex !== index) {
      setDragOverIndex(index);
    }
  }, [draggedIndex]);

  const handleMovePage = useCallback((from: number, to: number) => {
    if (status === 'processing' || status === 'uploading' || to < 0 || to >= pageOrder.length || from === to) return;
    setPageOrder(prev => moveItem(prev, from, to));
    setResult(null);
    requestAnimationFrame(() => document.getElementById(`folio-${to}`)?.focus());
  }, [status, pageOrder.length]);

  /**
   * Handle drop
   */
  const handleDrop = useCallback((e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (draggedIndex !== null && draggedIndex !== targetIndex) {
      handleMovePage(draggedIndex, targetIndex);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  }, [draggedIndex, handleMovePage]);

  /**
   * Handle drag end
   */
  const handleDragEnd = useCallback(() => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  }, []);

  /**
   * Reset to original order
   */
  const handleResetOrder = useCallback(() => {
    setPageOrder(Array.from({ length: totalPages }, (_, i) => i + 1));
    setResult(null);
  }, [totalPages]);

  /**
   * Reverse page order
   */
  const handleReverseOrder = useCallback(() => {
    setPageOrder(prev => [...prev].reverse());
    setResult(null);
  }, []);

  /**
   * Duplicate a page at the given index
   */
  const handleDuplicatePage = useCallback((index: number) => {
    setPageOrder(prev => {
      const newOrder = [...prev];
      const pageToDuplicate = newOrder[index];
      newOrder.splice(index + 1, 0, pageToDuplicate);
      return newOrder;
    });
    setResult(null);
  }, []);

  /**
   * Delete a page at the given index
   */
  const handleDeletePage = useCallback((index: number) => {
    if (pageOrder.length <= 1) return; // Prevent deleting the last page
    setPageOrder(prev => {
      const newOrder = [...prev];
      newOrder.splice(index, 1);
      return newOrder;
    });
    setResult(null);
  }, [pageOrder.length]);

  /**
   * Check if order has changed
   */
  const hasOrderChanged = useCallback(() => {
    const originalOrder = Array.from({ length: totalPages }, (_, i) => i + 1);
    return JSON.stringify(pageOrder) !== JSON.stringify(originalOrder);
  }, [pageOrder, totalPages]);

  /**
   * Handle organize operation
   */
  const handleOrganize = useCallback(async () => {
    if (!file) {
      setError('Please upload a PDF file first.');
      return;
    }

    if (pageOrder.length === 0) {
      setError('No pages to organize.');
      return;
    }

    cancelledRef.current = false;
    setStatus('processing');
    setProgress(0);
    setError(null);
    setResult(null);

    try {
      const output: ProcessOutput = await organizePDF(
        file,
        pageOrder,
        (prog, message) => {
          if (!cancelledRef.current) {
            setProgress(prog);
            setProgressMessage(message || '');
          }
        }
      );

      if (cancelledRef.current) {
        setStatus('idle');
        return;
      }

      if (output.success && output.result) {
        setResult(output.result as Blob);
        setStatus('complete');
      } else {
        setError(output.error?.message || 'Failed to organize PDF file.');
        setStatus('error');
      }
    } catch (err) {
      if (!cancelledRef.current) {
        setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
        setStatus('error');
      }
    }
  }, [file, pageOrder]);

  /**
   * Handle cancel operation
   */
  const handleCancel = useCallback(() => {
    cancelledRef.current = true;
    setStatus('idle');
    setProgress(0);
  }, []);

  /**
   * Format file size
   */
  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  /**
   * Get preview for a page number
   */
  const getPreviewForPage = (pageNum: number): PagePreview | undefined => {
    return pagePreviews.find(p => p.pageNumber === pageNum);
  };

  const isProcessing = status === 'processing' || status === 'uploading';
  const canOrganize = file && totalPages > 0 && !isProcessing;

  return (
    <div className={`space-y-6 ${className}`.trim()}>
      {/* File Upload Area */}
      {!file && (
        <FileUploader
          accept={['application/pdf', '.pdf']}
          multiple={false}
          maxFiles={1}
          onFilesSelected={handleFilesSelected}
          onError={handleUploadError}
          disabled={isProcessing}
          label={tTools('organizePdf.uploadLabel') || 'Upload PDF File'}
          description={tTools('organizePdf.uploadDescription') || 'Drag and drop a PDF file here, or click to browse.'}
        />
      )}

      {/* Error Message */}
      {error && (
        <div
          className="p-4 rounded-[var(--radius-md)] bg-red-50 border border-red-200 text-red-700"
          role="alert"
        >
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* File Info */}
      {file && (
        <Card variant="outlined">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg className="w-10 h-10 text-red-500" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
                <path d="M14 2v6h6" fill="white" />
                <text x="7" y="17" fontSize="6" fill="white" fontWeight="bold">PDF</text>
              </svg>
              <div>
                <p className="font-medium text-[hsl(var(--color-foreground))]">{file.name}</p>
                <p className="text-sm text-[hsl(var(--color-muted-foreground))]">
                  {formatSize(file.size)} • {totalPages} {zh ? '页' : totalPages === 1 ? 'page' : 'pages'}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFile}
              disabled={isProcessing}
            >
              {t('buttons.remove') || 'Remove'}
            </Button>
          </div>
        </Card>
      )}

      {/* Page Reorder Grid */}
      {file && pagePreviews.length > 0 && (
        <Card variant="outlined" size="lg">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[hsl(var(--color-border))] pb-3">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[hsl(var(--color-foreground))]">
              <span className="font-mono text-xs text-[hsl(var(--color-primary))]">PDF</span>
              {tTools('organizePdf.reorderTitle') || 'Drag to Reorder Pages'}
            </h3>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReverseOrder}
                disabled={isProcessing}
              >
                {tTools('organizePdf.reverseOrder') || 'Reverse Order'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetOrder}
                disabled={isProcessing || !hasOrderChanged()}
              >
                {tTools('organizePdf.resetOrder') || 'Reset Order'}
              </Button>
            </div>
          </div>

          <p className="text-sm text-[hsl(var(--color-muted-foreground))] mb-4">
            {tTools('organizePdf.reorderHint') || 'Drag and drop pages to reorder them. Use the arrows to move pages up or down.'}
          </p>

          {isLoadingPreviews ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-[hsl(var(--color-primary))] border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-[hsl(var(--color-muted-foreground))]">
                  {t('status.loading') || 'Loading previews...'}
                </p>
              </div>
            </div>
          ) : (
            <div className="folio-grid" dir="ltr">
              {pageOrder.map((pageNum, index) => {
                const preview = getPreviewForPage(pageNum);
                const position = index + 1;
                const actions = [
                  { icon: ArrowLeft, label: zh ? '前移' : 'Earlier', disabled: !index, run: () => handleMovePage(index, index - 1) },
                  { icon: ArrowRight, label: zh ? '后移' : 'Later', disabled: position === pageOrder.length, run: () => handleMovePage(index, index + 1) },
                  { icon: Copy, label: zh ? '复制' : 'Duplicate', disabled: false, run: () => handleDuplicatePage(index) },
                  { icon: Trash2, label: zh ? '删除' : 'Delete', disabled: pageOrder.length <= 1, run: () => handleDeletePage(index) },
                ];
                return (
                  <div key={index} id={`folio-${index}`} className="folio-card" role="group"
                    tabIndex={isProcessing ? -1 : 0} draggable={!isProcessing}
                    data-over={dragOverIndex === index} data-moving={draggedIndex === index}
                    aria-label={zh ? `第 ${position} 页，原第 ${pageNum} 页，方向键移动` : `Position ${position}, original page ${pageNum}. Arrow keys to move.`}
                    onDragStart={e => handleDragStart(e, index)} onDragOver={e => handleDragOver(e, index)}
                    onDrop={e => handleDrop(e, index)} onDragEnd={handleDragEnd}
                    onKeyDown={e => {
                      if (e.target !== e.currentTarget || isProcessing) return;
                      const delta = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : 0;
                      if (!delta) return;
                      e.preventDefault();
                      handleMovePage(index, index + delta);
                    }}>
                    <div className="folio-preview">
                      {preview?.thumbnail ? <img src={preview.thumbnail} alt="" draggable={false} /> : pageNum}
                    </div>
                    <div className="folio-caption">
                      <b>{String(position).padStart(2, '0')}</b>
                      <span>{zh ? `原第 ${pageNum} 页` : `Original ${pageNum}`}</span>
                    </div>
                    <div className="folio-actions">
                      {actions.map(({ icon: Icon, label, disabled, run }) => (
                        <button key={label} type="button" disabled={isProcessing || disabled} onClick={run}
                          title={label} aria-label={zh ? `${label}第 ${position} 页` : `${label} · ${position}`}>
                          <Icon size={16} aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {hasOrderChanged() && !result && (
            <div className="mt-4 p-3 rounded-[var(--radius-md)] bg-blue-50 border border-blue-200">
              <p className="text-sm text-blue-700">
                {tTools('organizePdf.orderChanged') || 'Page order has been changed. Click "Apply Changes" to save.'}
              </p>
            </div>
          )}
        </Card>
      )}

      {/* Processing Progress */}
      {isProcessing && (
        <div className="pdf-job-state" data-task="processing">
          <div className="pdf-task-mark" aria-hidden="true">PDF</div>
          <div className="min-w-0 flex-1">
          <ProcessingProgress
          progress={progress}
          status={status}
          message={progressMessage}
          onCancel={handleCancel}
          showPercentage
        />
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {file && (
        <div className={result ? 'pdf-export-state' : 'pdf-task-actions'}>
          <div className="pdf-task-actions-main">
          {!result && <span className="pdf-task-mark" role="status">
            {zh ? `原文档 ${totalPages} 页 → 输出 ${pageOrder.length} 页` : `${totalPages} original → ${pageOrder.length} output pages`}
          </span>}
          <Button
            variant="primary"
            size="lg"
            onClick={handleOrganize}
            disabled={!canOrganize}
            loading={isProcessing}
          >
            {isProcessing
              ? (t('status.processing') || 'Processing...')
              : (tTools('organizePdf.applyButton') || 'Apply Changes')
            }
          </Button>

          {result && (
            <div className="pdf-export-item"><span className="pdf-export-index">{file.name.replace(/\.pdf$/i, '_organized.pdf')}</span><DownloadButton
              file={result}
              filename={file.name.replace(/\.pdf$/i, '_organized.pdf')}
              variant="secondary"
              size="lg"
              showFileSize
            /></div>
          )}
          </div>
        </div>
      )}

      {/* Success Message */}
      {status === 'complete' && result && (
        <div
          className="p-4 rounded-[var(--radius-md)] bg-green-50 border border-green-200 text-green-700"
          role="status"
        >
          <p className="text-sm font-medium">
            {tTools('organizePdf.successMessage') || 'PDF pages reorganized successfully! Click the download button to save your file.'}
          </p>
        </div>
      )}
    </div>
  );
}

export default OrganizePDFTool;
