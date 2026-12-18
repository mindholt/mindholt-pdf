'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

export default function ReturnToShelf({ locale, category }: { locale: string; category?: string }) {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const previous = new URLSearchParams(window.location.search);
    const target = new URL(link.current!.href);
    target.searchParams.set('category', category || previous.get('category') || 'all');
    const query = previous.get('q');
    if (query) target.searchParams.set('q', query);
    window.location.replace(target.href);
  }, [category]);

  return <Link ref={link} href={`/${locale}/?category=${category || 'all'}#tools`}>MindHolt PDF</Link>;
}
