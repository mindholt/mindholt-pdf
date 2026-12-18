'use client';

import React from 'react';
import { type Locale } from '@/lib/i18n/config';
import Link from 'next/link';

export interface FooterProps {
  locale: Locale;
}

export const Footer: React.FC<FooterProps> = ({ locale }) => {
  return (
    <footer
      className="w-full border-t border-[hsl(var(--color-border))] bg-[hsl(var(--color-background))] py-4"
      role="contentinfo"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-center sm:justify-between gap-2 text-[12px] text-[hsl(var(--color-muted-foreground))]">
        <p className="font-mono text-[12px] leading-normal text-center sm:text-left" data-testid="footer-brand-name">
          &copy; 2026{' '}
          <a
            href="https://mindholt.com/"
            rel="noopener noreferrer"
            className="hover:text-[hsl(var(--color-foreground))] transition-colors"
          >
            MindHolt
          </a>{' '}
          &middot; <Link href={`/${locale}/licenses`} className="underline underline-offset-2 hover:text-[hsl(var(--color-primary))]">{locale.startsWith('zh')?'开源许可与源码':'Open-source licenses'}</Link>
        </p>
        <a
          href="https://github.com/PDFCraftTool/pdfcraft"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[11px] opacity-75 hover:opacity-100 hover:text-[hsl(var(--color-foreground))] transition-all"
        >
          Based on PDFCraft
        </a>
      </div>
    </footer>
  );
};

export default Footer;
