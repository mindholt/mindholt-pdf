import { locales } from '@/lib/i18n/config';
import ReturnToShelf from './ReturnToShelf';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const metadata = { robots: { index: false, follow: true } };

export default async function LegacyPage({ params }: { params: Promise<{ locale: string }> }) {
  return <ReturnToShelf {...await params} />;
}
