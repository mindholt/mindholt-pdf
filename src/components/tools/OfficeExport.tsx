'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { DocumentProof } from './DocumentProof';
import { DownloadButton } from './DownloadButton';
import { ProcessingProgress, type ProcessingStatus } from './ProcessingProgress';

interface OfficeExportProps {
  file: File;
  extension: 'docx' | 'xlsx' | 'pptx';
  label: string;
  success: string;
  status: ProcessingStatus;
  progress: number;
  message: string;
  result: Blob | null;
  onRemove: () => void;
  onConvert: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

export function OfficeExport({ file, extension, label, success, status, progress, message,
  result, onRemove, onConvert, onCancel, children }: OfficeExportProps) {
  const t = useTranslations('common');
  const busy = status === 'processing' || status === 'uploading';
  const filename = file.name.replace(/\.pdf$/i, '') + '.' + extension;
  const size = file.size < 1048576 ? `${(file.size / 1024).toFixed(1)} KB` : `${(file.size / 1048576).toFixed(1)} MB`;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <DocumentProof file={file} />
      <div className="folio-panel flex flex-col gap-6">
        <div className="flex items-center justify-between gap-2">
          <div className="folio-source min-w-0">
            <b>PDF</b>
            <div className="min-w-0"><h3>{file.name}</h3><span dir="ltr">{size}</span></div>
          </div>
          <Button variant="ghost" size="sm" disabled={busy} onClick={onRemove}>{t('buttons.remove')}</Button>
        </div>
        {children}
        <div className="mt-auto space-y-4 border-t border-[hsl(var(--color-border))] pt-5">
          <p dir="ltr" className="pdf-export-index">PDF → {extension.toUpperCase()}</p>
          {busy ? (
            <ProcessingProgress progress={progress} status={status} message={message} onCancel={onCancel} showPercentage />
          ) : result ? (
            <div className="pdf-export-state space-y-3">
              <p role="status" className="text-sm">{success}</p>
              <div className="pdf-export-item justify-between">
                <bdi className="pdf-export-index">{filename}</bdi>
                <DownloadButton file={result} filename={filename} showFileSize />
              </div>
            </div>
          ) : <Button className="w-full" size="lg" onClick={onConvert}>{label}</Button>}
        </div>
      </div>
    </div>
  );
}
