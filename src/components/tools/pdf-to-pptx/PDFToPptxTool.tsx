'use client';

import React, { useState, useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { AlertCircle } from 'lucide-react';
import { FileUploader } from '../FileUploader';
import type { ProcessingStatus } from '../ProcessingProgress';
import { OfficeExport } from '../OfficeExport';
import { pdfToPptx } from '@/lib/pdf/processors/pdf-to-pptx';
import type { UploadedFile, ProcessOutput } from '@/types/pdf';

/**
 * Generate a unique ID for files
 */
function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export interface PDFToPptxToolProps {
    /** Custom class name */
    className?: string;
}

/**
 * PDFToPptxTool Component
 * 
 * Converts PDF files to PowerPoint presentations (PPTX).
 */
export function PDFToPptxTool({ className = '' }: PDFToPptxToolProps) {
    const t = useTranslations('common');
    const tTools = useTranslations('tools');

    // State
    const [file, setFile] = useState<UploadedFile | null>(null);
    const [status, setStatus] = useState<ProcessingStatus>('idle');
    const [progress, setProgress] = useState(0);
    const [progressMessage, setProgressMessage] = useState('');
    const [result, setResult] = useState<Blob | Blob[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Options
    const [dpi, setDpi] = useState(150);

    // Ref for cancellation
    const cancelledRef = useRef(false);

    /**
     * Handle file selected from uploader
     */
    const handleFilesSelected = useCallback((newFiles: File[]) => {
        if (newFiles.length > 0) {
            const uploadedFile: UploadedFile = {
                id: generateId(),
                file: newFiles[0],
                status: 'pending' as const,
            };
            setFile(uploadedFile);
            setError(null);
            setResult(null);
            setStatus('idle');
            setProgress(0);
        }
    }, []);

    /**
     * Handle file upload error
     */
    const handleUploadError = useCallback((errorMessage: string) => {
        setError(errorMessage);
    }, []);

    /**
     * Remove the file
     */
    const handleRemoveFile = useCallback(() => {
        setFile(null);
        setResult(null);
        setError(null);
        setStatus('idle');
        setProgress(0);
    }, []);

    /**
     * Handle convert operation
     */
    const handleConvert = useCallback(async () => {
        if (!file) {
            setError(t('errors.uploadFile') || 'Please upload a PDF file.');
            return;
        }

        cancelledRef.current = false;
        setStatus('processing');
        setProgress(0);
        setError(null);
        setResult(null);

        try {
            const output: ProcessOutput = await pdfToPptx(
                file.file,
                { dpi },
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
                setResult(output.result);
                setStatus('complete');
            } else {
                setError(output.error?.message || t('errors.conversionFailed') || 'Failed to convert PDF to PowerPoint.');
                setStatus('error');
            }
        } catch (err) {
            if (!cancelledRef.current) {
                setError(err instanceof Error ? err.message : t('errors.unexpectedError') || 'An unexpected error occurred.');
                setStatus('error');
            }
        }
    }, [file, dpi, t]);

    /**
     * Handle cancel operation
     */
    const handleCancel = useCallback(() => {
        cancelledRef.current = true;
        setStatus('idle');
        setProgress(0);
    }, []);

    const isProcessing = status === 'processing' || status === 'uploading';

    return (
        <div className={`space-y-8 ${className}`.trim()}>
            {/* File Upload Area */}
            <FileUploader
                compact={!!file}
                accept={['application/pdf', '.pdf']}
                multiple={false}
                maxFiles={1}
                onFilesSelected={handleFilesSelected}
                onError={handleUploadError}
                disabled={isProcessing}
                label={tTools('pdfToPptx.uploadLabel') || 'Upload PDF'}
                description={tTools('pdfToPptx.uploadDescription') || 'Drag and drop a PDF file here, or click to browse.'}
            />

            {/* Error Message */}
            {error && (
                <div
                    className="p-4 rounded-xl bg-red-50/50 border border-red-200 text-red-700 flex items-start gap-3 animate-in fade-in slide-in-from-top-2"
                    role="alert"
                >
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <p className="text-sm font-medium">{error}</p>
                </div>
            )}

            {file && (
                <OfficeExport
                    file={file.file}
                    extension="pptx"
                    label={tTools('pdfToPptx.convertButton')}
                    success={tTools('pdfToPptx.successMessage')}
                    status={status}
                    progress={progress}
                    message={progressMessage}
                    result={Array.isArray(result) ? null : result}
                    onRemove={handleRemoveFile}
                    onConvert={handleConvert}
                    onCancel={handleCancel}
                >
                    <label htmlFor="slide-dpi" className="block text-sm font-medium text-[hsl(var(--color-foreground))] mb-2">
                        {tTools('pdfToPptx.dpiLabel') || 'Image Quality (DPI)'}
                    </label>
                    <select id="slide-dpi"
                        value={dpi}
                        onChange={(e) => { setDpi(Number(e.target.value)); setResult(null); setStatus('idle'); }}
                        disabled={isProcessing}
                        className="w-full px-3 py-2 rounded-[var(--radius-md)] border border-[hsl(var(--color-border))] bg-[hsl(var(--color-card))] text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--color-primary))]"
                    >
                        <option value="72">{tTools('pdfToPptx.lowSet') || 'Low (72 DPI - smaller file)'}</option>
                        <option value="150">{tTools('pdfToPptx.mediumSet') || 'Medium (150 DPI - balanced)'}</option>
                        <option value="200">{tTools('pdfToPptx.highSet') || 'High (200 DPI - better quality)'}</option>
                        <option value="300">{tTools('pdfToPptx.veryHighSet') || 'Very High (300 DPI - best quality)'}</option>
                    </select>
                    <p className="mt-1 text-xs text-[hsl(var(--color-muted-foreground))]">
                        {tTools('pdfToPptx.dpiHint') || 'Higher DPI produces better quality slides but larger file sizes.'}
                    </p>
                </OfficeExport>
            )}
        </div>
    );
}

export default PDFToPptxTool;
