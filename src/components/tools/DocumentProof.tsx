'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { previewPages } from '@/lib/pdf/page-preview';

export function BlobPreview({ blob, alt }: { blob: Blob; alt: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return src ? <img src={src} alt={alt} /> : null;
}

export function DocumentProof({ file, className }: { file: File; className?: string }) {
  const zh = useLocale().startsWith('zh');
  const t = useTranslations('common');
  const pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  const [preview, setPreview] = useState<{ image?: string; count: number }>();
  useEffect(() => {
    if (!pdf) return;
    let active = true;
    previewPages(file, 1).then(pages => {
      if (active) setPreview({ image: pages[0]?.thumbnail, count: pages.length });
    }).catch(error => {
      console.error('Document preview failed', error);
      if (active) setPreview({ count: 0 });
    });
    return () => { active = false; };
  }, [file, pdf]);
  return (
    <figure className={`folio-mat folio-proof ${className || ''}`}>
      {!pdf ? <BlobPreview blob={file} alt={file.name} /> : !preview ? t('status.loading') :
        preview.image ? <img src={preview.image} alt={file.name} /> : (zh ? '无法预览首页' : 'Preview unavailable')}
      <figcaption>{zh ? '原稿' : 'Original'}{pdf && preview?.count ? ` · 01 / ${preview.count}` : ''}</figcaption>
    </figure>
  );
}
