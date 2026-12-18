'use client';

import Link from 'next/link';
import { getToolIcon } from '@/config/icons';
import type { Tool } from '@/types/tool';
import { FavoriteButton } from '@/components/ui/FavoriteButton';

export interface ToolCardProps {
  tool: Tool;
  locale: string;
  className?: string;
  localizedContent?: { title: string; description: string };
  onLaunch?: (path: string) => void;
  showFavorite?: boolean;
}

export function ToolSymbol({ tool }: { tool: Tool }) {
  const Icon = getToolIcon(tool.icon);
  return (
    <span
      data-testid="tool-card-icon"
      className="pdf-symbol"
      data-group={tool.category}
      data-tool={tool.id}
      aria-hidden="true"
    >
      <Icon data-icon={tool.icon} size={21} strokeWidth={2.1} />
    </span>
  );
}

export function ToolCard({
  tool,
  locale,
  className = '',
  localizedContent,
  onLaunch,
  showFavorite = true,
}: ToolCardProps) {
  const title =
    localizedContent?.title ||
    tool.id
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  const description =
    localizedContent?.description ||
    tool.features
      .slice(0, 3)
      .map((f) => f.replace(/-/g, ' '))
      .join(' · ');
  const path = 'tools/' + tool.slug;
  return (
    <div className={`pdf-tool ${className}`} data-testid="tool-card-container">
      <Link
        href={`/${locale}/${path}`}
        prefetch={false}
        data-testid="tool-card"
        onNavigate={
          onLaunch
            ? (e) => {
                e.preventDefault();
                onLaunch(path);
              }
            : undefined
        }
      >
        <ToolSymbol tool={tool} />
        <div className="min-w-0">
          <h3 data-testid="tool-card-name">{title}</h3>
          <p data-testid="tool-card-description">{description}</p>
        </div>
      </Link>
      {showFavorite && <FavoriteButton toolId={tool.id} size="sm" />}
    </div>
  );
}

export default ToolCard;
