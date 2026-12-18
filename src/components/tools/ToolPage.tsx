'use client';

import { useTranslations } from 'next-intl';
import { Tool, ToolContent, HowToStep, UseCase, FAQ } from '@/types/tool';
import { getToolById } from '@/config/tools';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { type Locale } from '@/lib/i18n/config';
import { ToolProvider } from '@/lib/contexts/ToolContext';
import { ToolCard, ToolSymbol } from './ToolCard';
import { recentTools } from '@/lib/utils/recent-tools';
import './tool-detail.css';
import { FavoriteButton } from '@/components/ui/FavoriteButton';
import { useEffect, useMemo } from 'react';
import { sanitizeHtml } from '@/lib/utils/html-sanitizer';

export interface ToolPageProps {
  /** Tool data */
  tool: Tool;
  /** Tool content for SEO and documentation */
  content: ToolContent;
  /** Current locale */
  locale: string;
  /** Children for the tool interface area */
  children?: React.ReactNode;
  /** Localized content for related tools */
  localizedRelatedTools?: Record<string, { title: string; description: string }>;
}

/**
 * ToolPage layout component provides the structure for individual tool pages.
 * Includes tool interface, description, how-to, use cases, FAQ, and related tools.
 */
export function ToolPage({ tool, content, locale, children, localizedRelatedTools = {} }: ToolPageProps) {
  useEffect(() => { recentTools(tool.id); }, [tool.id]);

  const relatedTools = tool.relatedTools
    .map(id => getToolById(id))
    .filter((t): t is Tool => t !== undefined);

  const t = useTranslations();

  // Get tool display name
  const toolDisplayName = content.title || tool.id
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return (
    <ToolProvider toolSlug={tool.slug} toolName={toolDisplayName}>
      <div className="pdf-detail min-h-screen flex flex-col" data-testid="tool-page">
        <Header locale={locale as Locale} />

        <main id="main-content" className="flex-1" tabIndex={-1}>
          <div className="pdf-detail-body max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
            {/* Tool Header */}
            <ToolHeader tool={tool} content={content} />

            {/* Tool Interface Area */}
            <section
              className="mt-6"
              data-testid="tool-page-interface"
              aria-labelledby="tool-title"
            >
              {children}
            </section>

            <HowToUseSection steps={content.howToUse} />
            <details className="pdf-reference">
              <summary>{t('tools.about')}</summary>
              <DescriptionSection description={content.description} />
              <UseCasesSection useCases={content.useCases} />
            </details>

            {/* FAQ Section */}
            <FAQSection faq={content.faq} />

            {/* Related Tools Section */}
            <RelatedToolsSection
              tools={relatedTools}
              locale={locale}
              localizedRelatedTools={localizedRelatedTools}
            />
          </div>
        </main>

        <Footer locale={locale as Locale} />
      </div>
    </ToolProvider>
  );
}

/**
 * Tool header with icon, name, and brief description
 */
interface ToolHeaderProps {
  tool: Tool;
  content: ToolContent;
}

function ToolHeader({ tool, content }: ToolHeaderProps) {
  const toolName = tool.id
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return (
    <header className="flex items-start gap-4" data-testid="tool-page-header" itemScope itemType="https://schema.org/SoftwareApplication">
      <meta itemProp="applicationCategory" content="UtilitiesApplication" />
      <meta itemProp="operatingSystem" content="Web Browser" />
      <meta itemProp="offers" itemScope itemType="https://schema.org/Offer" content="" />
      <meta itemProp="price" content="0" />
      <meta itemProp="priceCurrency" content="USD" />
      <ToolSymbol tool={tool} />
      <div className="min-w-0 flex-1">
        <h1 id="tool-title" className="text-2xl sm:text-4xl tracking-tight font-bold" data-testid="tool-page-title" itemProp="name">
          {content.title || toolName}
        </h1>
        <p
          className="mt-1.5 text-sm text-[hsl(var(--color-muted-foreground))] leading-relaxed"
          data-testid="tool-page-subtitle"
          itemProp="description"
        >
          {content.metaDescription}
        </p>
      </div>
      <FavoriteButton toolId={tool.id} size="md" />
    </header>
  );
}

/**
 * Description section with detailed tool information
 */
interface DescriptionSectionProps {
  description: string;
}

function DescriptionSection({ description }: DescriptionSectionProps) {
  const t = useTranslations();
  const sanitizedDescription = useMemo(() => sanitizeHtml(description), [description]);
  if (!description) return null;

  return (
    <section
      className="mt-10"
      data-testid="tool-page-description"
      aria-label={t('tools.about')}
    >
        <div
          className="space-y-2 text-sm leading-6"
          dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
        />
    </section>
  );
}

/**
 * How to use section with numbered steps
 */
interface HowToUseSectionProps {
  steps: HowToStep[];
}

function HowToUseSection({ steps }: HowToUseSectionProps) {
  const t = useTranslations();
  if (!steps || steps.length === 0) return null;

  return (
    <section
      className="mt-10"
      data-testid="tool-page-how-to-use"
      aria-labelledby="how-to-use-heading"
      itemScope
      itemType="https://schema.org/HowTo"
    >
      <h2
        id="how-to-use-heading"
        className="text-lg font-semibold mb-4"
        itemProp="name"
      >
        {t('tools.howToUse')}
      </h2>
      <ol className={`grid gap-4 ${steps.length === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'}`} data-testid="how-to-use-steps">
        {steps.map((step) => (
          <li
            key={step.step}
            className="flex flex-col h-full"
            data-testid={`how-to-step-${step.step}`}
            id={`step-${step.step}`}
            itemScope
            itemProp="step"
            itemType="https://schema.org/HowToStep"
          >
            <meta itemProp="position" content={String(step.step)} />
            <div className="pdf-step">
              <div className="pdf-step-index"
                aria-hidden="true"
              >
                {String(step.step).padStart(2, '0')}
              </div>
              <h3 className="text-base font-semibold mb-1" itemProp="name">
                {step.title}
              </h3>
              <p className="text-sm text-[hsl(var(--color-muted-foreground))]" itemProp="text">
                {step.description}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * Use cases section with practical scenarios
 */
interface UseCasesSectionProps {
  useCases: UseCase[];
}

function UseCasesSection({ useCases }: UseCasesSectionProps) {
  const t = useTranslations();
  if (!useCases || useCases.length === 0) return null;

  return (
    <section
      className="mt-10"
      data-testid="tool-page-use-cases"
      aria-labelledby="use-cases-heading"
    >
      <h2
        id="use-cases-heading"
        className="text-lg font-semibold mb-4"
      >
        {t('tools.useCases')}
      </h2>
      <div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
        data-testid="use-cases-grid"
      >
        {useCases.map((useCase, index) => (
          <div key={index} data-testid={`use-case-${index}`}>
                <h3 className="font-semibold text-[hsl(var(--color-foreground))] mb-1">
                  {useCase.title}
                </h3>
                <p className="text-sm text-[hsl(var(--color-muted-foreground))]">
                  {useCase.description}
                </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * FAQ section with common questions and answers
 */
interface FAQSectionProps {
  faq: FAQ[];
}

function FAQSection({ faq }: FAQSectionProps) {
  const t = useTranslations();
  if (!faq || faq.length === 0) return null;

  return (
    <section
      className="mt-10"
      data-testid="tool-page-faq"
      aria-labelledby="faq-heading"
      itemScope
      itemType="https://schema.org/FAQPage"
    >
      <h2
        id="faq-heading"
        className="text-lg font-semibold mb-4"
      >
        {t('tools.faq')}
      </h2>
      <div className="pdf-faq" data-testid="faq-list">
        {faq.map((item, index) => (
          <details
            key={index}
            className="border-b border-[hsl(var(--color-border))]"
            data-testid={`faq-item-${index}`}
            itemScope
            itemProp="mainEntity"
            itemType="https://schema.org/Question"
          >
            <summary className="cursor-pointer py-4 font-semibold text-[hsl(var(--color-foreground))]" itemProp="name">
              {item.question}
            </summary>
            <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
              <p className="pb-4 text-sm leading-relaxed text-[hsl(var(--color-muted-foreground))]" itemProp="text">
                {item.answer}
              </p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

/**
 * Related tools section
 */
interface RelatedToolsSectionProps {
  tools: Tool[];
  locale: string;
  localizedRelatedTools: Record<string, { title: string; description: string }>;
}

function RelatedToolsSection({ tools, locale, localizedRelatedTools }: RelatedToolsSectionProps) {
  const t = useTranslations();
  if (!tools || tools.length === 0) return null;

  return (
    <section
      className="mt-10"
      data-testid="tool-page-related-tools"
      aria-labelledby="related-tools-heading"
    >
      <h2
        id="related-tools-heading"
        className="text-lg font-semibold mb-4"
      >
        {t('tools.relatedTools')}
      </h2>
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        data-testid="related-tools-grid"
      >
        {tools.map(tool => (
          <ToolCard key={tool.id} tool={tool} locale={locale}
            localizedContent={localizedRelatedTools[tool.id]} showFavorite={false} />
        ))}
      </div>
    </section>
  );
}

export default ToolPage;
