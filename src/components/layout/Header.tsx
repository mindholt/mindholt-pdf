'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { withBasePath } from '@/lib/utils/path';
import { Search, X } from 'lucide-react';
import { type Locale } from '@/lib/i18n/config';
import { searchTools, SearchResult } from '@/lib/utils/search';
import { getToolContent } from '@/config/tool-content';
import { getAllTools } from '@/config/tools';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageSelector } from '@/components/layout/LanguageSelector';

export interface HeaderProps {
  locale: Locale;
  showSearch?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ locale, showSearch = true }) => {
  const t = useTranslations('common');
  const router = useRouter();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [localizedTools, setLocalizedTools] = useState<
    Record<string, { title: string; description: string }>
  >({});
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showSearch) return;
    const allTools = getAllTools();
    const contentMap: Record<string, { title: string; description: string }> = {};
    allTools.forEach((tool) => {
      const content = getToolContent(locale, tool.id);
      if (content) {
        contentMap[tool.id] = {
          title: content.title,
          description: content.metaDescription,
        };
      }
    });
    setLocalizedTools(contentMap);
  }, [locale, showSearch]);

  useEffect(() => {
    if (searchQuery.trim()) {
      setSearchResults(searchTools(searchQuery, localizedTools).slice(0, 8));
      setSelectedIndex(-1);
    } else {
      setSearchResults([]);
      setSelectedIndex(-1);
    }
  }, [searchQuery, localizedTools]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
        setSearchQuery('');
        setSearchResults([]);
      }
    };
    if (isSearchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        const homeSearch = document.getElementById('workbench-tool-search') as HTMLInputElement | null;
        if (homeSearch) {
          e.preventDefault();
          homeSearch.focus();
          homeSearch.select();
          return;
        }
        if (showSearch) {
          e.preventDefault();
          setIsSearchOpen(true);
          setTimeout(() => searchInputRef.current?.focus(), 60);
        }
      }
    };
    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, [showSearch]);

  const navigateToTool = useCallback(
    (slug: string) => {
      router.push(`/${locale}/tools/${slug}`);
      setIsSearchOpen(false);
      setSearchQuery('');
      setSearchResults([]);
    },
    [locale, router],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.nativeEvent.isComposing) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, searchResults.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (selectedIndex >= 0 && searchResults[selectedIndex]) {
          navigateToTool(searchResults[selectedIndex].tool.slug);
        } else if (searchResults.length > 0) {
          navigateToTool(searchResults[0].tool.slug);
        }
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setSearchQuery('');
        setSearchResults([]);
      }
    },
    [searchResults, selectedIndex, navigateToTool],
  );

  return (
    <header
      className="sticky top-0 z-50 w-full h-16 border-b border-[hsl(var(--color-border))] bg-[hsl(var(--color-background))/0.94] backdrop-blur-md"
      role="banner"
    >
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        <Link
          href={`/${locale}`}
          className="inline-flex items-center gap-2 text-[15px] sm:text-lg font-bold tracking-tight shrink-0"
          aria-label={`${t('brand')} - ${t('navigation.home')}`}
        >
          <img src={withBasePath('/favicon.svg')} width="31" height="31" alt="" />
          <span data-testid="brand-name">{t('brand')}</span>
        </Link>

        {/* Right: Optional compact search (on tool subpages), Language selector, Theme toggle */}
        <div className="flex items-center gap-1.5">
          {showSearch && (
            <div className="sm:relative" ref={searchContainerRef}>
              {isSearchOpen ? (
                <div className="absolute inset-x-4 top-4 sm:relative sm:inset-auto sm:w-72 max-sm:z-20 max-sm:bg-[hsl(var(--color-background))]">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[hsl(var(--color-muted-foreground))]" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={t('search.placeholder') || 'Search tools...'}
                    className="w-full h-8 pl-8 pr-8 text-xs rounded-md border border-[hsl(var(--color-border))] bg-[hsl(var(--color-card))] focus:outline-none focus:border-[hsl(var(--color-primary))]"
                    aria-label="Search tools"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setIsSearchOpen(false);
                      setSearchQuery('');
                      setSearchResults([]);
                    }}
                    aria-label="Close search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[hsl(var(--color-muted-foreground))] hover:text-[hsl(var(--color-foreground))]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>

                  {searchResults.length > 0 && (
                    <div className="absolute top-full right-0 mt-1.5 w-full sm:w-80 bg-[hsl(var(--color-card))] border border-[hsl(var(--color-border))] rounded-md shadow-md overflow-hidden z-50 max-h-[60vh] overflow-y-auto">
                      <ul className="divide-y divide-[hsl(var(--color-border))]" role="listbox">
                        {searchResults.map((result, index) => {
                          const localized = localizedTools[result.tool.id];
                          const toolName =
                            localized?.title ||
                            result.tool.id
                              .replace(/-/g, ' ')
                              .replace(/\b\w/g, (c) => c.toUpperCase());
                          return (
                            <li key={result.tool.id}>
                              <button
                                type="button"
                                onClick={() => navigateToTool(result.tool.slug)}
                                onMouseEnter={() => setSelectedIndex(index)}
                                className={`w-full px-3 py-2 text-left transition-colors ${
                                  index === selectedIndex
                                    ? 'bg-[hsl(var(--color-primary)/0.08)] text-[hsl(var(--color-primary))]'
                                    : 'hover:bg-[hsl(var(--color-muted))] text-[hsl(var(--color-foreground))]'
                                }`}
                                role="option"
                                aria-selected={index === selectedIndex}
                              >
                                <div className="text-xs font-medium truncate">{toolName}</div>
                                <div className="text-[11px] text-[hsl(var(--color-muted-foreground))] truncate">
                                  {localized?.description || result.tool.features.slice(0, 3).join(' · ')}
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsSearchOpen(true);
                    setTimeout(() => searchInputRef.current?.focus(), 50);
                  }}
                  aria-label="Open search"
                  className="inline-flex items-center gap-1.5 h-8 px-2 sm:px-2.5 rounded-md border border-[hsl(var(--color-border))] bg-[hsl(var(--color-card))] text-xs text-[hsl(var(--color-muted-foreground))] hover:text-[hsl(var(--color-foreground))] transition-colors"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('search.placeholder')}</span>
                  <span className="hidden sm:inline font-mono text-[11px]">⌘K</span>
                </button>
              )}
            </div>
          )}

          <LanguageSelector currentLocale={locale} />
          <ThemeToggle />
          <div id="language-selector-slot" className="hidden" />
        </div>
      </div>
    </header>
  );
};

export default Header;
