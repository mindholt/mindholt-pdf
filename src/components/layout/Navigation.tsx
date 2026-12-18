'use client';

import React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { type Locale } from '@/lib/i18n/config';

export interface NavigationProps {
  locale: Locale;
  currentPath: string;
}

export const Navigation: React.FC<NavigationProps> = ({ locale, currentPath }) => {
  const tCommon = useTranslations('common');
  const mainNavItems = [
    { href: `/${locale}/?category=all#tools`, label: locale.startsWith('zh') ? '所有工具' : 'Tools' },
    { href: `/${locale}/about`, label: tCommon('navigation.about') },
    { href: `/${locale}/faq`, label: tCommon('navigation.faq') },
  ];

  const isActive = (href: string) => {
    if (href === `/${locale}`) {
      return currentPath === `/${locale}` || currentPath === `/${locale}/`;
    }
    return currentPath.startsWith(href);
  };

  return (
    <nav 
      className="hidden md:flex items-center gap-1"
      role="navigation"
      aria-label="Main navigation"
    >
      {mainNavItems.map((item) => (
        <div key={item.href}>
            <Link
              href={item.href}
              className={`
                px-3 py-2 text-sm font-medium rounded-[var(--radius-md)]
                transition-colors
                ${isActive(item.href) 
                  ? 'text-[hsl(var(--color-primary))] bg-[hsl(var(--color-primary)/0.1)]' 
                  : 'text-[hsl(var(--color-foreground))] hover:text-[hsl(var(--color-primary))] hover:bg-[hsl(var(--color-muted))]'
                }
              `}
              aria-current={isActive(item.href) ? 'page' : undefined}
            >
              {item.label}
            </Link>
        </div>
      ))}
    </nav>
  );
};

export default Navigation;
