'use client';

import React, { useState, useCallback } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { FileUploader } from '../FileUploader';
import { ProcessingProgress } from '../ProcessingProgress';
import { DownloadButton } from '../DownloadButton';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { compressPDF, type CompressionQuality, type CompressionAlgorithm } from '@/lib/pdf/processors/compress';
import { useBatchProcessing } from '@/lib/hooks/useBatchProcessing';
import { DocumentProof } from '../DocumentProof';
import { Trash2, FileArchive } from 'lucide-react';

function formatBytes(bytes: number) {
  return bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1048576).toFixed(2)} MB`;
}

export interface CompressPDFToolProps {
  className?: string;
}

export function CompressPDFTool({ className = '' }: CompressPDFToolProps) {
  const zh = useLocale().startsWith('zh');
  const t = useTranslations('common');
  const tTools = useTranslations('tools');

  // Options
  const [algorithm, setAlgorithm] = useState<CompressionAlgorithm>('condense');
  const [quality, setQuality] = useState<CompressionQuality>('medium');
  const [removeMetadata, setRemoveMetadata] = useState(false);
  const [optimizeImages, setOptimizeImages] = useState(true);
  const [photonDpi, setPhotonDpi] = useState(150);
  const [error, setError] = useState<string | null>(null);

  // Batch processing hook
  const {
    files,
    isProcessing,
    overallProgress,
    completedCount,
    errorCount,
    addFiles,
    clearFiles,
    startProcessing,
    cancelProcessing,
    downloadAsZip,
  } = useBatchProcessing({
    maxConcurrent: 2,
  });

  const singleFile = files.length === 1 ? files[0].file : null;
  const handleFilesSelected = useCallback((selection: File[]) => {
    setError(null);
    addFiles(selection);
  }, [addFiles]);

  const handleClearFile = () => {
    clearFiles();
    setError(null);
  };

  /**
   * Compress processor for batch processing
   */
  const compressProcessor = useCallback(async (
    file: File,
    onProgress: (progress: number) => void
  ): Promise<Blob> => {
    const options = {
      algorithm,
      quality,
      removeMetadata,
      optimizeImages,
      removeUnusedObjects: true,
      photonDpi,
      photonFormat: 'jpeg' as const,
      photonQuality: quality === 'low' ? 60 : quality === 'medium' ? 75 : 85,
    };

    const output = await compressPDF(
      file,
      options,
      (prog) => onProgress(prog)
    );

    if (output.success && output.result) {
      return output.result as Blob;
    }

    throw new Error(output.error?.message || 'Failed to compress PDF file.');
  }, [algorithm, quality, removeMetadata, optimizeImages, photonDpi]);

  /**
   * Handle compress operation
   */
  const handleCompress = useCallback(async () => {
    if (files.length === 0) {
      setError('Please select PDF files to compress.');
      return;
    }
    setError(null);
    
    await startProcessing(compressProcessor);
  }, [files.length, startProcessing, compressProcessor]);

  /**
   * Handle download as ZIP
   */
  const handleDownloadZip = useCallback(async () => {
    await downloadAsZip('compressed-pdfs.zip');
  }, [downloadAsZip]);

  const hasFiles = files.length > 0;
  const canCompress = !isProcessing && files.some(item => item.status === 'pending');
  const compressed = singleFile && files[0]?.result;
  const allCompleted = hasFiles && completedCount === files.length;

  return (
    <div className={`space-y-6 ${className}`.trim()}>
      
      {/* File Upload Area */}
      {!hasFiles && (
        <FileUploader
          accept={['application/pdf', '.pdf']}
          multiple={true}
          maxFiles={10}
          onFilesSelected={handleFilesSelected}
          onError={setError}
          disabled={isProcessing}
          label={tTools('compressPdf.uploadLabel') || 'Upload PDF Files'}
          description={tTools('compressPdf.batchUploadDescription') || 'Drag and drop PDF files here. Support up to 10 files.'}
        />
      )}

      {/* Error Message */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400">
          <p className="text-sm font-semibold">{error}</p>
        </div>
      )}

      {/* File List / Multi-file Grid */}
      {hasFiles && !singleFile && (
        <Card variant="outlined" className="folio-panel">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[hsl(var(--color-foreground))]">
              {t('compress.waitingFiles', { count: files.length })}
            </h3>
            <Button variant="ghost" size="sm" onClick={handleClearFile} disabled={isProcessing}>
              {t('compress.clearAll')}
            </Button>
          </div>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {files.map((bf) => (
              <div key={bf.id} className="flex items-center justify-between p-3 bg-[hsl(var(--color-muted)/0.3)] border border-[hsl(var(--color-border))] rounded-xl">
                <span className="text-xs font-semibold truncate max-w-sm">{bf.file.name}</span>
                {bf.status === 'completed' && bf.result && (
                  <DownloadButton
                    file={bf.result}
                    filename={`${bf.file.name.replace(/\.pdf$/i, '')}_compressed.pdf`}
                    variant="ghost"
                    size="sm"
                  />
                )}
              </div>
            ))}
          </div>

          {/* Batch Processing Options & Start Button */}
          <fieldset disabled={!canCompress} className="mt-4 space-y-4">
            {/* Quality Options */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[hsl(var(--color-muted-foreground))] uppercase tracking-wider">
                {t('compress.qualityTitle')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['low', 'medium', 'high', 'maximum'] as CompressionQuality[]).map((q) => (
                  <button
                    key={q}
                    aria-pressed={quality === q} onClick={() => setQuality(q)}
                    disabled={isProcessing}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                      quality === q
                        ? 'border-[hsl(var(--color-primary))] bg-[hsl(var(--color-primary)/0.08)] text-[hsl(var(--color-foreground))]'
                        : 'border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-black/20 text-zinc-500'
                    }`}
                  >
                    {q === 'low' && t('compress.qualityLow')}
                    {q === 'medium' && t('compress.qualityMedium')}
                    {q === 'high' && t('compress.qualityHigh')}
                    {q === 'maximum' && t('compress.qualityMaximum')}
                  </button>
                ))}
              </div>
            </div>

            {/* Algorithm Options */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[hsl(var(--color-muted-foreground))] uppercase tracking-wider">
                {zh ? '压缩方式' : 'Compression algorithm'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['standard', 'condense', 'photon'] as CompressionAlgorithm[]).map((alg) => (
                  <button
                    key={alg}
                    onClick={() => setAlgorithm(alg)}
                    disabled={isProcessing}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                      algorithm === alg
                        ? 'border-[hsl(var(--color-primary))] bg-[hsl(var(--color-primary)/0.08)] text-[hsl(var(--color-foreground))]'
                        : 'border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-black/20 text-zinc-500'
                    }`}
                  >
                    {alg.charAt(0).toUpperCase() + alg.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Extra Options */}
            <div className="space-y-2">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={optimizeImages}
                  onChange={(e) => setOptimizeImages(e.target.checked)}
                  disabled={isProcessing}
                  className="w-4 h-4 rounded border-zinc-300 text-[hsl(var(--color-primary))] focus:ring-[hsl(var(--color-primary))]"
                />
                <span className="text-sm">{t('compress.optimizeGraphics')}</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={removeMetadata}
                  onChange={(e) => setRemoveMetadata(e.target.checked)}
                  disabled={isProcessing}
                  className="w-4 h-4 rounded border-zinc-300 text-[hsl(var(--color-primary))] focus:ring-[hsl(var(--color-primary))]"
                />
                <span className="text-sm">{t('compress.clearMetadata')}</span>
              </label>
            </div>

            {/* Start Compression Button */}
            <Button
              variant="primary"
              size="lg"
              className="w-full font-semibold"
              onClick={handleCompress}
              disabled={!canCompress}
              loading={isProcessing}
            >
              {isProcessing ? t('compress.processingButton') : (tTools('compressPdf.compressButton') || 'Compress PDF')}
            </Button>
          </fieldset>
        </Card>
      )}

      {/* Source document and settings */}
      {singleFile && canCompress && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          
          <DocumentProof file={singleFile} className="lg:col-span-7" />

          {/* Compression settings */}
          <div className="lg:col-span-5 flex flex-col space-y-6 justify-between">
            <Card variant="default" className="folio-panel flex flex-col justify-between h-full">
              
              <div className="space-y-6">
                
                <div className="folio-source">
                  <b>PDF</b>
                  <div className="min-w-0">
                    <h3>{singleFile.name}</h3>
                    <span>{formatBytes(singleFile.size)}</span>
                  </div>
                </div>

                {/* Quality options */}
                <div className="space-y-3.5">
                  <label className="text-xs font-bold text-[hsl(var(--color-muted-foreground))] uppercase tracking-wider flex items-center gap-1.5">
                    {t('compress.qualityTitle')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(['low', 'medium', 'high', 'maximum'] as CompressionQuality[]).map((q) => (
                      <button
                        key={q}
                        aria-pressed={quality === q} onClick={() => setQuality(q)}
                        className={`py-2 rounded-xl text-xs font-extrabold transition-all border ${
                          quality === q
                            ? 'border-[hsl(var(--color-primary))] bg-[hsl(var(--color-primary)/0.08)] text-[hsl(var(--color-foreground))]'
                            : 'border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-black/20 text-zinc-500'
                        }`}
                      >
                        {q === 'low' && t('compress.qualityLow')}
                        {q === 'medium' && t('compress.qualityMedium')}
                        {q === 'high' && t('compress.qualityHigh')}
                        {q === 'maximum' && t('compress.qualityMaximum')}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-[hsl(var(--color-muted-foreground))] leading-normal">
                    {quality === 'low' && t('compress.descLow')}
                    {quality === 'medium' && t('compress.descMedium')}
                    {quality === 'high' && t('compress.descHigh')}
                    {quality === 'maximum' && t('compress.descMaximum')}
                  </p>
                </div>

                {/* Extra Options */}
                <div className="space-y-2 border-t border-[hsl(var(--color-border))] pt-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optimizeImages}
                      onChange={(e) => setOptimizeImages(e.target.checked)}
                      className="w-4 h-4 rounded border-zinc-300 text-[hsl(var(--color-primary))] focus:ring-[hsl(var(--color-primary))]"
                    />
                    {t('compress.optimizeGraphics')}
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={removeMetadata}
                      onChange={(e) => setRemoveMetadata(e.target.checked)}
                      className="w-4 h-4 rounded border-zinc-300 text-[hsl(var(--color-primary))] focus:ring-[hsl(var(--color-primary))]"
                    />
                    {t('compress.clearMetadata')}
                  </label>
                </div>

              </div>

              {/* Compression Actions */}
              <div className="pt-6 border-t border-[hsl(var(--color-border))]">
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={handleClearFile} aria-label={t('buttons.remove')} disabled={isProcessing}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    className="flex-1 font-semibold"
                    onClick={handleCompress}
                    disabled={!canCompress}
                    loading={isProcessing}
                  >
                    {isProcessing ? t('compress.processingButton') : (tTools('compressPdf.compressButton') || 'Compress PDF')}
                  </Button>
                </div>
              </div>

            </Card>
          </div>

        </div>
      )}

      {/* Progress View */}
      {isProcessing && (
        <ProcessingProgress
          progress={overallProgress}
          status="processing"
          message={`${t('status.processing')} ${Math.min(completedCount + 1, files.length)}/${files.length}`}
          onCancel={cancelProcessing}
          showPercentage
        />
      )}

      {/* Download Zip Panel for Batch */}
      {allCompleted && !singleFile && (
        <Card variant="default" className="folio-panel folio-output text-center space-y-4">
          {t('compress.successTitle')}
          <div className="flex gap-2 justify-center">
            <Button variant="secondary" onClick={handleDownloadZip}>
              <FileArchive className="w-4 h-4 mr-2" />
              {t('compress.zipDownload', { count: completedCount })}
            </Button>
          </div>
        </Card>
      )}

      {errorCount > 0 && (
        <div role="alert" className="folio-panel">
          {files.filter(item => item.status === 'error').map(item => <p key={item.id}>{item.file.name} · {item.error}</p>)}
          <Button variant="outline" onClick={handleClearFile} disabled={isProcessing}>{t('buttons.clear')}</Button>
        </div>
      )}
      {allCompleted && singleFile && compressed && (
        <Card className="folio-panel folio-output space-y-4">
          <div className="folio-source" role="status">
            <b>PDF</b>
            <div className="min-w-0">
              <h3>{singleFile.name.replace(/\.pdf$/i, '')}_compressed.pdf</h3>
              <span>{formatBytes(singleFile.size)} → {formatBytes(compressed.size)} · {compressed.size < singleFile.size
                ? `${zh ? '节省' : 'Saved'} ${formatBytes(singleFile.size - compressed.size)}`
                : (zh ? '体积未减小，建议保留原件' : 'No size reduction. Keep the original.')}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 justify-end">
            <Button
              variant="secondary"
              size="lg"
              className="font-bold"
              onClick={handleClearFile}
            >
              {t('buttons.clear') || 'Clear'}
            </Button>
            <DownloadButton
              file={compressed}
              filename={`${singleFile.name.replace(/\.pdf$/i, '')}_compressed.pdf`}
              variant="primary"
              size="lg"
              className="font-semibold"
              showFileSize
            />
          </div>
        </Card>
      )}

    </div>
  );
}

export default CompressPDFTool;
