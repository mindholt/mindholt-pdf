import { locales } from '@/lib/i18n/config';
import { TOOL_CATEGORIES } from '@/types/tool';
import ReturnToShelf from '../../ReturnToShelf';

export function generateStaticParams() {
    return locales.flatMap((locale) =>
        TOOL_CATEGORIES.map((category) => ({
            locale,
            category,
        }))
    );
}

export const metadata = { robots: { index: false, follow: true } };

export default async function LegacyPage({ params }: { params: Promise<{ locale: string; category: string }> }) {
  return <ReturnToShelf {...await params} />;
}
